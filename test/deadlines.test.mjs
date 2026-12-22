// A deadline's state: worked out from its date and today, the same on the pages (suite/dashboard/deadlines.ts) and in
// the deadline check (suite/lib/desk.mjs, scan-deadlines). Run with `npm test`. Synthetic data only.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DEADLINE_STATUSES, deadlineStatus, todayIso } from '../suite/dashboard/deadlines.ts';
import { addDays, deadlineStatus as scriptStatus } from '../suite/lib/desk.mjs';

const suite = fileURLToPath(new URL('../suite/', import.meta.url));
const TODAY = '2026-12-22';

test('a date gives its state, whatever the row has stored', () => {
  const cases = { '2026-01-05': 'overdue', '2026-12-21': 'overdue', '2026-12-22': 'due soon', '2027-01-05': 'due soon', '2027-01-06': 'upcoming', '2028-02-29': 'upcoming' };
  for (const [due, expected] of Object.entries(cases)) {
    for (const stored of [undefined, 'upcoming', 'due soon', 'overdue']) assert.equal(deadlineStatus(due, TODAY, stored), expected, `${due}, stored ${stored}`);
  }
});

test('done and waived stay as they are, with any date', () => {
  for (const due of ['2026-01-05', TODAY, '2027-06-01', undefined, 'next spring']) {
    assert.equal(deadlineStatus(due, TODAY, 'done'), 'done');
    assert.equal(deadlineStatus(due, TODAY, 'waived'), 'waived');
  }
});

test('a missing or bad date asks for a look instead of guessing', () => {
  for (const due of [undefined, null, '', 'next spring', '2026-13-01', '22/12/2026', '2026-12-22T00:00:00Z', 20261222]) {
    assert.equal(deadlineStatus(due, TODAY, 'due soon'), 'check date', String(due));
  }
});

test('the scripts use the same rule', () => {
  const dues = [undefined, '', 'soon', '2026-13-01', '2026-02-31', ...Array.from({ length: 61 }, (_, i) => addDays(TODAY, i - 30))];
  for (const due of dues) for (const stored of [undefined, ...DEADLINE_STATUSES]) assert.equal(scriptStatus(due, TODAY, stored), deadlineStatus(due, TODAY, stored), `${due}, stored ${stored}`);
});

test("today is the person's own date on both sides of UTC, on the pages and in the scripts", () => {
  // 03:30 UTC on the 22nd: still the 21st in Los Angeles. 22:30 UTC on the 21st: already the 22nd in Auckland.
  const code = `
    import { todayIso } from ${JSON.stringify(pathToFileURL(join(suite, 'dashboard/deadlines.ts')).href)};
    import { today } from ${JSON.stringify(pathToFileURL(join(suite, 'lib/desk.mjs')).href)};
    const RealDate = Date;
    const at = process.env.AT;
    globalThis.Date = class extends RealDate { constructor(...args) { super(...(args.length ? args : [at])); } };
    console.log(todayIso(), today());`;
  const run = (TZ, AT) => {
    const env = { ...process.env, TZ, AT };
    delete env.LEGAL_DESK_TODAY;
    return execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', code], { env, encoding: 'utf8' }).trim();
  };
  assert.equal(run('America/Los_Angeles', '2026-12-22T03:30:00Z'), '2026-12-21 2026-12-21');
  assert.equal(run('Pacific/Auckland', '2026-12-21T22:30:00Z'), '2026-12-22 2026-12-22');
  assert.equal(todayIso(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('the deadline check corrects a stale status, leaves done and waived alone, and puts missed ones under Overdue', () => {
  const dir = mkdtempSync(join(tmpdir(), 'legal-desk-'));
  const obligations = [
    { id: 'missed', title: 'Send the certificate', due: '2026-12-15', status: 'due soon' },
    { id: 'today', title: 'Pay the rent', due: TODAY, status: 'upcoming' },
    { id: 'edge', title: 'Answer the notice', due: '2027-01-05', status: 'upcoming' },
    { id: 'later', title: 'File the report', due: '2027-01-06', status: 'due soon' },
    { id: 'done', title: 'Old duty', due: '2026-12-01', status: 'done' },
    { id: 'waived', title: 'Dropped duty', due: '2026-12-01', status: 'waived' },
    { id: 'undated', title: 'No date yet', status: 'upcoming' },
  ];
  writeFileSync(join(dir, 'in.json'), JSON.stringify({ contracts: [], obligations }));
  writeFileSync(join(dir, 'out.jsonl'), '');
  const env = { ...process.env, LEGAL_DESK_TODAY: TODAY, HALFDESK_RECORDS_IN: join(dir, 'in.json'), HALFDESK_RECORDS_OUT: join(dir, 'out.jsonl') };
  execFileSync(process.execPath, [join(suite, 'scripts/scan-deadlines.mjs')], { cwd: dir, env, encoding: 'utf8' });
  const changed = readFileSync(join(dir, 'out.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  assert.deepEqual(Object.fromEntries(changed.map((row) => [row.id, row.fields.status])), { missed: 'overdue', today: 'due soon', edge: 'due soon', later: 'upcoming' });
  const digest = readFileSync(join(dir, `reminders/${TODAY}.md`), 'utf8');
  const section = (title) => digest.split(`## ${title}\n`)[1]?.split('\n## ')[0] ?? '';
  assert.match(section('Overdue'), /Send the certificate.*7 days ago/);
  assert.match(section('Due in the next 14 days'), /Pay the rent[\s\S]*Answer the notice/);
  assert.ok(!section('Due in the next 14 days').includes('Send the certificate'));
});
