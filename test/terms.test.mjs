// The quick read of a contract (suite/lib/terms.mjs): who the counterparty is, and the agreement's own term.
// Run with `npm test`. The fixtures are the synthetic files from the QA audit.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { counterpartyOf, likeness, quickTerms } from '../suite/lib/terms.mjs';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8').split(/\r?\n/);

test('a counterparty sharing one word with our name is still the counterparty', () => {
  const terms = quickTerms(fixture('urgent-renewal.txt'), { ours: 'Northstar Robotics Inc.' });
  assert.equal(terms.counterparty, 'Summit Robotics Sensors Inc.');
  assert.equal(terms.end, '2026-12-22');
  assert.equal(terms.noticeBy, '2026-12-07');
  assert.equal(terms.autoRenew, true);
});

test('the counterparty is found whichever order the parties come in', () => {
  assert.equal(counterpartyOf(['Summit Robotics Sensors Inc.', 'Northstar Robotics Inc.'], 'Northstar Robotics Inc.'), 'Summit Robotics Sensors Inc.');
  assert.equal(counterpartyOf(['Northstar Robotics Inc.', 'Summit Robotics Sensors Inc.'], 'Northstar Robotics Inc.'), 'Summit Robotics Sensors Inc.');
});

test('a short form of our own name is still us', () => {
  assert.equal(counterpartyOf(['Northstar Inc.', 'Summit Robotics Sensors Inc.'], 'Northstar Robotics Inc.'), 'Summit Robotics Sensors Inc.');
  assert.equal(counterpartyOf(['Harbor and Pine', 'Maple & Rye Bakery LLC'], 'Harbor & Pine Coffee Co.'), 'Maple & Rye Bakery LLC');
});

test('without our name, the first party; with only our name, no counterparty', () => {
  assert.equal(counterpartyOf(['Acme Corp', 'Beta LLC'], ''), 'Acme Corp');
  assert.equal(counterpartyOf(['Northstar Robotics Inc.'], 'Northstar Robotics Inc.'), undefined);
  assert.equal(counterpartyOf(['Summit Robotics Sensors Inc.'], 'Northstar Robotics Inc.'), 'Summit Robotics Sensors Inc.');
  assert.equal(counterpartyOf([], 'Northstar Robotics Inc.'), undefined);
});

test('likeness ignores legal suffixes and counts shared words', () => {
  assert.equal(likeness('Northstar Robotics Inc.', 'NORTHSTAR ROBOTICS, INC'), 1);
  assert.equal(likeness('Summit Robotics Sensors Inc.', 'Northstar Robotics Inc.'), 0.25);
  assert.equal(likeness('Acme', 'Beta'), 0);
});

test("an NDA's non-solicit period is not its term", () => {
  const terms = quickTerms(fixture('partner-nda.txt'), { ours: 'Northstar Robotics Inc.' });
  assert.equal(terms.kind, 'nda');
  assert.equal(terms.counterparty, 'Horizon Actuator Partner Corp.');
  assert.equal(terms.term, 'Perpetual');
  assert.equal(terms.end, undefined);
});

test('a plain initial term is still read', () => {
  const lines = ['MASTER SERVICES AGREEMENT', 'This Agreement is entered into as of January 1, 2026 by and between Acme Corp ("Customer") and Beta LLC ("Vendor").', '2. Term. This Agreement shall continue for an initial term of twelve (12) months.', '3. Non-Solicitation. For a period of two (2) years, neither party shall solicit the other party\'s employees.'];
  const terms = quickTerms(lines, { ours: 'Acme Corp' });
  assert.equal(terms.term, '12 months');
  assert.equal(terms.end, '2026-12-31');
  assert.equal(terms.counterparty, 'Beta LLC');
});

test('a term found only next to a non-solicit is skipped, the real one used', () => {
  const lines = ['SERVICES AGREEMENT', 'Made as of March 1, 2026 between Acme Corp ("Client") and Beta LLC ("Provider").', 'Non-Solicitation. For a period of five (5) years after signing, Provider shall not solicit Client staff.', 'Term. Services run for a period of one (1) year from the Effective Date.'];
  const terms = quickTerms(lines, { ours: 'Acme Corp' });
  assert.equal(terms.term, '1 year');
});
