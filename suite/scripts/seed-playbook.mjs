// Use the standard playbook: `node scripts/seed-playbook.mjs`. Adds playbook/default.json's positions (15 clause
// types) to the positions collection, with its {{...}} numbers set from your preferences (the setup's answers: the
// liability cap, the NDA term, payment days, renewal notice and governing law). A position you already have is never
// changed, so it's safe to run again, and an imported playbook keeps its own wording. No network, no agent.
import { readFileSync } from 'node:fs';
import { change, done, fail, preferences, records } from '../lib/desk.mjs';

let playbook;
try {
  playbook = JSON.parse(readFileSync('playbook/default.json', 'utf8'));
} catch (error) {
  fail(`Couldn't read the standard playbook (playbook/default.json): ${error.message}`);
}

const prefs = preferences();
const dials = {
  cap_months: String(prefs.capMonths),
  nda_years: String(prefs.ndaYears),
  net_days: String(prefs.netDays),
  notice_days: String(prefs.noticeDays),
  governing_law: prefs.governingLaw || 'your home jurisdiction',
};
const have = new Set((records().positions ?? []).map((row) => String(row.clause ?? row.id ?? '').toLowerCase()));

const added = [];
for (const position of playbook.positions ?? []) {
  const clause = String(position.clause ?? '').trim();
  if (!clause || have.has(clause.toLowerCase())) continue;
  const fields = {};
  for (const [key, value] of Object.entries(position)) fields[key] = typeof value === 'string' ? value.replace(/\{\{(\w+)\}\}/g, (_, name) => dials[name] ?? name) : value;
  change('positions', 'upsert', clause, fields);
  added.push(position.title ?? clause);
}

const kept = (playbook.positions ?? []).length - added.length;
done(
  added.length === 0
    ? 'Your playbook already has every standard position: nothing changed.'
    : `Added ${added.length} standard ${added.length === 1 ? 'position' : 'positions'} (a ${prefs.capMonths}-month liability cap, ${prefs.ndaYears}-year NDAs, net ${prefs.netDays}, ${prefs.noticeDays} days' renewal notice)${kept ? `, and kept the ${kept} you had` : ''}.`,
  { added: added.length, kept },
);
