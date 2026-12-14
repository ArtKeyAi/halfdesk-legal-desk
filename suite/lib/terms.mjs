// The quick read: what a contract's text says plainly about its type, parties, dates, renewal, notice, governing law
// and value, found with patterns and no agent. It fills the contract's row at once; "Read key terms" (the agent)
// checks it and fills the rest. Anything it isn't sure of, it leaves empty.
import { addDays, addMonths, isIso, plain, termMonths } from './desk.mjs';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, thirty: 30, forty: 40, 'forty-five': 45, sixty: 60, ninety: 90, 'one hundred twenty': 120 };

const pad = (n) => String(n).padStart(2, '0');

/** "January 5, 2026", "5 January 2026", "2026-01-05", "01/05/2026" (US order) → ISO, or null. */
export function isoDate(text) {
  if (!text) return null;
  const t = text.toLowerCase().replace(/(\d+)(st|nd|rd|th)\b/g, '$1');
  let m = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (m && isIso(`${m[1]}-${m[2]}-${m[3]}`)) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(new RegExp(`\\b(${MONTHS.join('|')})\\s+(\\d{1,2}),?\\s+(\\d{4})\\b`));
  if (m) return check(`${m[3]}-${pad(MONTHS.indexOf(m[1]) + 1)}-${pad(m[2])}`);
  m = t.match(new RegExp(`\\b(\\d{1,2})\\s+(${MONTHS.join('|')}),?\\s+(\\d{4})\\b`));
  if (m) return check(`${m[3]}-${pad(MONTHS.indexOf(m[2]) + 1)}-${pad(m[1])}`);
  m = t.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  if (m) return check(`${m[3]}-${pad(m[1])}-${pad(m[2])}`);
  return null;
}
const check = (iso) => (isIso(iso) ? iso : null);

const DATE = String.raw`(?:(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December),?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})`;

function count(text) {
  const t = text.toLowerCase().trim();
  const digits = t.match(/\((\d+)\)/) ?? t.match(/^(\d+)/);
  if (digits) return Number(digits[1]);
  return NUMBER_WORDS[t.replace(/\s*\(.*$/, '')] ?? null;
}

const KINDS = [
  ['dpa', /data processing (agreement|addendum)|\bDPA\b/i],
  ['nda', /non-?disclosure|confidentiality agreement|\bNDA\b/i],
  ['order form', /\border form\b/i],
  ['msa', /master (services|service|subscription) agreement|\bMSA\b/i],
  ['saas', /software[- ]as[- ]a[- ]service|subscription (agreement|services)|\bSaaS\b|cloud services? agreement/i],
  ['employment', /employment (agreement|contract)|offer letter/i],
  ['contractor', /independent contractor|contractor agreement/i],
  ['lease', /\blease\b/i],
  ['license', /licen[cs]e agreement/i],
  ['partnership', /partnership|reseller|referral agreement|distribution agreement/i],
  ['services', /services agreement|statement of work|consulting agreement|\bSOW\b/i],
];

function titleCase(text) {
  if (text !== text.toUpperCase()) return text;
  return text.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase()).replace(/\b(And|Of|The|For|To|In|On)\b/g, (w) => w.toLowerCase()).replace(/^./, (c) => c.toUpperCase());
}

const cleanParty = (name) =>
  name
    .replace(/\s+/g, ' ')
    .replace(/^(the\s+)/i, '')
    .replace(/[,;:]+$/, '')
    .trim();

/** The two parties from the preamble ("by and between A, … and B, …"). */
function parties(text) {
  const preamble = text.slice(0, 2500);
  const m = preamble.match(/\b(?:by and )?between\s+(.{3,120}?)(?:\s*\(|,\s+(?:a|an)\s|,\s+with\b|\s+and\s+)/i);
  if (!m) return [];
  const first = cleanParty(m[1].replace(/^:\s*/, ''));
  const rest = preamble.slice((m.index ?? 0) + m[0].length);
  const second = rest.match(/\band\s+(?!its\b|their\b)([A-Z][^()]{2,120}?)(?:\s*\(|,\s+(?:a|an)\s|,\s+with\b|\.\s)/);
  return [first, second ? cleanParty(second[1]) : null].filter((name) => name && name.length >= 3 && name.length <= 100 && /[A-Za-z]/.test(name) && !/[{}[\]:_]/.test(name));
}

const LEGAL_WORDS = new Set(['the', 'and', 'of', 'inc', 'incorporated', 'llc', 'llp', 'lp', 'ltd', 'limited', 'co', 'corp', 'corporation', 'company', 'gmbh', 'plc', 'bv', 'sa', 'ag', 'pty', 'nv', 'srl', 'sas']);
const nameWords = (name) => String(name ?? '').toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 1 && !LEGAL_WORDS.has(word));

/** How alike two company names are, from 0 to 1: the share of their words they have in common. */
export function likeness(a, b) {
  const one = new Set(nameWords(a));
  const two = new Set(nameWords(b));
  const shared = [...one].filter((word) => two.has(word)).length;
  return shared === 0 ? 0 : shared / new Set([...one, ...two]).size;
}

/**
 * The other party: of the names in the preamble, ours is the one most like our own name (a shared industry word such
 * as "Robotics" isn't enough on its own), and the counterparty is the other one. With no name of ours to go by, the
 * first party.
 */
export function counterpartyOf(names, ours = '') {
  if (names.length === 0) return undefined;
  if (nameWords(ours).length === 0) return names[0];
  const scores = names.map((name) => likeness(name, ours));
  const best = Math.max(...scores);
  if (best === 0) return names[0];
  const mine = scores.indexOf(best);
  if (names.length === 1) return best >= 0.5 ? undefined : names[0];
  // Two names as alike as each other to ours: we can't tell which is us, so say nothing rather than guess.
  if (scores.filter((score) => score === best).length > 1) return undefined;
  return names.find((_, index) => index !== mine);
}

const LENGTH = String.raw`((?:\w+(?:-\w+)?\s*\(\d+\)|\d+|one|two|three|four|five|twelve|twenty-four|thirty-six)\s*(?:years?|months?))`;
const TERM_PATTERNS = [
  new RegExp(String.raw`(?:initial term|term of this agreement|this agreement (?:shall|will) (?:remain in effect|continue|commence)[^.]{0,80}?for)\D{0,60}?${LENGTH}`, 'gi'),
  new RegExp(String.raw`\bfor (?:a|an initial) (?:period|term) of\s+${LENGTH}`, 'gi'),
];
// A period that belongs to another duty, not to the agreement: a non-solicit, a non-compete, what survives the end,
// a warranty, keeping records.
const OTHER_DUTY = /solicit|compet|surviv|warrant|retain|records|(?:after|following) (?:the )?(?:termination|expiration|expiry)/i;

/** The agreement's own term ("12 months"), skipping periods that belong to other duties in the same sentence. */
export function termOf(text) {
  for (const pattern of TERM_PATTERNS) {
    for (const match of text.matchAll(pattern)) {
      const at = match.index ?? 0;
      let from = text.lastIndexOf('.', at - 2) + 1;
      const before = text.lastIndexOf('.', from - 2) + 1;
      if (from - before < 80) from = before; // a short heading just before it ("Non-Solicitation.") counts too
      const next = text.indexOf('.', at + match[0].length);
      const sentence = text.slice(from, next === -1 ? undefined : next);
      if (!OTHER_DUTY.test(sentence)) return match;
    }
  }
  return null;
}

// The place's name: capitalised words, joined by "and", "of" or "the" ("England and Wales", "District of Columbia"). A
// full stop ends it, so the next sentence or the signature block ("Delaware. Acme Robotics") stays out.
const LAW = /governed by(?:,? and (?:shall be )?construed (?:in accordance with|under),?)?\s+the (?:internal )?laws? of\s+(?:the\s+)?(?:(?:State|Commonwealth|Province) of\s+)?([A-Z][\w'-]*(?:(?:\s+(?:and|of|the))*\s+[A-Z][\w'-]*){0,4})/;

/** The governing law, read inside one paragraph first so it can't run into the next one. */
export function governingLaw(paragraphs, text = plain(paragraphs.join('\n'))) {
  const match = paragraphs.map((paragraph) => plain(paragraph).match(LAW)).find(Boolean) ?? text.match(LAW);
  return match ? match[1].replace(/\s+(Without|And|Excluding|Except)\b.*$/, '').trim() : undefined;
}

/** The largest amount the contract names, with its currency. */
function money(text) {
  let best = null;
  const pattern = /(USD|EUR|GBP|CAD|AUD|US\$|\$|€|£)\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{2}))?(?:\s*(million|thousand|k)\b)?/gi;
  for (const m of text.matchAll(pattern)) {
    let value = Number(m[2].replace(/,/g, '')) + (m[3] ? Number(m[3]) / 100 : 0);
    const scale = (m[4] ?? '').toLowerCase();
    if (scale === 'million') value *= 1e6;
    if (scale === 'thousand' || scale === 'k') value *= 1e3;
    const symbol = m[1].toUpperCase();
    const currency = symbol === '€' || symbol === 'EUR' ? 'EUR' : symbol === '£' || symbol === 'GBP' ? 'GBP' : symbol === 'CAD' ? 'CAD' : symbol === 'AUD' ? 'AUD' : 'USD';
    if (!best || value > best.value) best = { value, currency };
  }
  return best;
}

/**
 * What the text says plainly. `ours` is the organisation's name (from the profile), so the other party is the
 * counterparty.
 */
export function quickTerms(paragraphs, { ours = '', fileName = '' } = {}) {
  const text = plain(paragraphs.join('\n'));
  const out = {};
  const heading = paragraphs.find((p) => p.trim().length > 3 && p.trim().length < 90 && !/^(page|confidential)\b/i.test(p.trim()));
  if (heading) out.title = titleCase(plain(heading)).replace(/\.$/, '');
  // The title decides first; the opening text only when the title says nothing.
  for (const source of [out.title ?? '', text.slice(0, 1500)]) {
    const hit = KINDS.find(([, pattern]) => pattern.test(source));
    if (hit) {
      out.kind = hit[0];
      break;
    }
  }
  if (out.kind === 'nda') out.side = /\bmutual\b|each party/i.test(text.slice(0, 5000)) ? 'mutual' : undefined;

  const names = parties(text);
  if (names.length > 0) out.parties = names.join('; ');
  const other = counterpartyOf(names, ours);
  if (other) out.counterparty = other;

  const effective =
    text.match(new RegExp(`effective (?:as of|on|from)\\s+(?:the\\s+)?(${DATE})`, 'i')) ??
    text.match(new RegExp(`"?Effective Date"?\\)?\\s*(?:means|is|shall be|:)?\\s*(${DATE})`, 'i')) ??
    text.match(new RegExp(`(?:dated|made on|entered into (?:as of|on))\\s+(${DATE})`, 'i')) ??
    text.match(new RegExp(`(${DATE})\\s*\\(the "?Effective Date"?\\)`, 'i'));
  if (effective) out.effective = isoDate(effective[1]) ?? undefined;

  const term = termOf(text);
  if (term) {
    out.term = term[1].replace(/\s+/g, ' ').replace(/^(\w+)\s*\((\d+)\)/, '$2').trim();
    const months = termMonths(term[1]);
    if (months && out.effective) out.end = addDays(addMonths(out.effective, months), -1);
  }
  const endDate = text.match(new RegExp(`(?:expires?|terminates?|ends?|until|through)\\s+(?:on\\s+)?(${DATE})`, 'i'));
  if (!out.end && endDate) out.end = isoDate(endDate[1]) ?? undefined;

  if (/(?:shall|will|does) not (?:automatically )?renew|not renew automatically|no automatic renewal|without automatic renewal/i.test(text)) {
    out.autoRenew = false;
  } else if (/automatically renew|auto-?renew|shall renew for (?:successive|additional)|will renew for (?:successive|additional)|renew(?:s|ed)? automatically/i.test(text)) {
    out.autoRenew = true;
    const renewal = text.match(/(?:successive|additional|further)\s+((?:\w+(?:-\w+)?\s*\(\d+\)|\d+|one|two|three|twelve)[- ]\s*(?:years?|months?))/i) ?? text.match(/renew[^.]{0,60}?for\s+((?:a|an|one|\d+)\s+(?:additional\s+)?(?:year|month)s?)/i);
    if (renewal) out.renewalTerm = renewal[1].replace(/\s+/g, ' ').replace(/^(\w+)\s*\((\d+)\)/, '$2').replace(/^an? (additional )?/i, '1 ').trim();
  }

  const notice =
    text.match(/((?:\w+(?:-\w+)?\s*\(\d+\)|\d+))\s*(?:calendar\s+)?days['’]?\s*(?:prior\s+)?(?:written\s+)?notice[^.]{0,120}?(?:non-?renewal|not to renew|renew|terminat)/i) ??
    text.match(/(?:non-?renewal|not to renew)[^.]{0,120}?((?:\w+(?:-\w+)?\s*\(\d+\)|\d+))\s*(?:calendar\s+)?days/i) ??
    text.match(/at least\s+((?:\w+(?:-\w+)?\s*\(\d+\)|\d+))\s*days['’]?\s*(?:prior\s+)?(?:written\s+)?notice/i);
  if (notice) {
    const days = count(notice[1]);
    if (days && days <= 365) out.noticeDays = days;
  }
  if (out.end && out.noticeDays) out.noticeBy = addDays(out.end, -out.noticeDays);
  // An NDA whose confidentiality never ends, and no other term: say so rather than leave it empty.
  if (out.kind === 'nda' && !out.term && /\bin perpetuity\b|\bperpetual(?:ly)?\b|without expiration|\bindefinitely\b/i.test(text)) out.term = 'Perpetual';

  const law = governingLaw(paragraphs, text);
  if (law) out.governingLaw = law;

  const amount = out.kind === 'nda' ? null : money(text);
  if (amount && amount.value >= 100) {
    out.value = Math.round(amount.value * 100) / 100;
    out.currency = amount.currency;
  }
  for (const key of Object.keys(out)) if (out[key] === undefined || out[key] === '') delete out[key];
  return out;
}
