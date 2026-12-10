// The setup format of 1.1.0: preferences (the setup chat's answers) with the old desk/profile.md as a fallback, the
// standard playbook set to them, and the mail service the scripts send with. Run with `npm test`. Synthetic data only.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { preferences } from '../suite/lib/desk.mjs';
import { mailService } from '../suite/lib/mailer.mjs';

const suite = fileURLToPath(new URL('../suite/', import.meta.url));

function desk({ prefs, profile } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'legal-desk-'));
  mkdirSync(join(dir, 'desk'));
  mkdirSync(join(dir, 'playbook'));
  copyFileSync(join(suite, 'playbook/default.json'), join(dir, 'playbook/default.json'));
  if (prefs) writeFileSync(join(dir, 'preferences.md'), `---\n${prefs}\n---\n`);
  if (profile) writeFileSync(join(dir, 'desk/profile.md'), `---\n${profile}\n---\n\nA made-up company.\n`);
  return dir;
}

function inDesk(dir, fn) {
  const before = process.cwd();
  process.chdir(dir);
  try {
    return fn();
  } finally {
    process.chdir(before);
  }
}

test('the preferences win over a desk set up before 1.1.0, and the old profile still counts', () => {
  const old = 'side: "vendor"\njurisdictionLabel: "the State of Oregon"\ncap_months: 24\nnda_years: 3';
  assert.deepEqual(inDesk(desk({ profile: old }), preferences), { side: 'vendor', governingLaw: 'the State of Oregon', capMonths: 24, ndaYears: 3, netDays: 30, noticeDays: 60 });
  const both = inDesk(desk({ profile: old, prefs: 'side: customer\ngoverningLaw: England and Wales\ncapMonths: 6' }), preferences);
  assert.equal(both.side, 'customer');
  assert.equal(both.governingLaw, 'England and Wales');
  assert.equal(both.capMonths, 6);
  assert.equal(both.ndaYears, 3);
});

test('a new desk without answers gets the defaults', () => {
  assert.deepEqual(inDesk(desk(), preferences), { side: 'customer', governingLaw: '', capMonths: 12, ndaYears: 2, netDays: 30, noticeDays: 60 });
});

test('the standard playbook is set to the preferences and never changes a position you have', () => {
  const dir = desk({ prefs: 'capMonths: 24\ngoverningLaw: England and Wales' });
  writeFileSync(join(dir, 'records.json'), JSON.stringify({ positions: [{ id: 'payment', clause: 'payment', standard: 'Ours.' }] }));
  writeFileSync(join(dir, 'out.jsonl'), '');
  const env = { ...process.env, HALFDESK_RECORDS_IN: join(dir, 'records.json'), HALFDESK_RECORDS_OUT: join(dir, 'out.jsonl') };
  const said = execFileSync(process.execPath, [join(suite, 'scripts/seed-playbook.mjs')], { cwd: dir, env, encoding: 'utf8' });
  assert.match(said, /Added 14 standard positions .*kept the 1 you had/);
  const rows = readFileSync(join(dir, 'out.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  assert.equal(rows.length, 14);
  assert.ok(!rows.some((row) => row.id === 'payment'));
  const text = JSON.stringify(rows);
  assert.ok(!text.includes('{{'));
  assert.match(text, /in the 24 months before/);
  assert.match(text, /laws of England and Wales/);
});

test('email goes through Gmail when it is connected, else the mail server, else nowhere', async () => {
  const names = ['HALFDESK_SERVICES_URL', 'GMAIL_ADDRESS', 'GMAIL_APP_PASSWORD', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'EMAIL_FROM'];
  const saved = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  const set = (values) => {
    for (const name of names) delete process.env[name];
    Object.assign(process.env, values);
  };
  try {
    set({});
    assert.equal(await mailService(), null);
    set({ SMTP_HOST: 'mail.example.net', SMTP_USER: 'legal@example.net', SMTP_PASSWORD: 'x' });
    assert.deepEqual(await mailService(), { via: 'your mail server', host: 'mail.example.net', port: 587, user: 'legal@example.net', pass: 'x', from: 'legal@example.net' });
    set({ SMTP_HOST: 'mail.example.net', GMAIL_ADDRESS: 'legal@example.com', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop' });
    const gmail = await mailService();
    assert.equal(gmail.via, 'Gmail');
    assert.equal(gmail.host, 'smtp.gmail.com');
    assert.equal(gmail.pass, 'abcdefghijklmnop');
  } finally {
    set(Object.fromEntries(Object.entries(saved).filter(([, value]) => value !== undefined)));
  }
});
