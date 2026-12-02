// Check deadlines: `node scripts/scan-deadlines.mjs [--days 60]`. Meant for a daily schedule.
// - Contracts: works out each notice-by date (end minus notice days); an auto-renewing contract whose term has ended
//   rolls to its next term; a fixed-term one that has ended becomes expired.
// - Obligations: due within 14 days become "due soon", past due "overdue"; a repeating one that's done moves to its
//   next date.
// - Writes reminders/<today>.md, the digest of what needs attention in the look-ahead window.
import { addDays, addMonths, args, change, daysBetween, done, frontmatter, isIso, records, termMonths, today, writeText } from '../lib/desk.mjs';

const lookAhead = Math.max(1, Math.min(365, Number(args().days) || 60));
const now = today();
const rows = records();
const contracts = rows.contracts ?? [];
const obligations = rows.obligations ?? [];
const live = new Set(['signed', 'active']);

const notes = { renewed: [], expired: [], notices: [], ending: [], dueSoon: [], overdue: [] };
for (const row of contracts) {
  if (!isIso(row.end)) continue;
  const fields = {};
  let end = row.end;
  if (live.has(row.status) && daysBetween(now, end) < 0) {
    const months = termMonths(row.renewalTerm) ?? termMonths(row.term) ?? 12;
    if (row.autoRenew) {
      let guard = 0;
      while (daysBetween(now, end) < 0 && guard < 50) {
        end = addMonths(end, months);
        guard += 1;
      }
      fields.end = end;
      fields.status = 'active';
      notes.renewed.push(`${row.title ?? row.id} renewed automatically; the term now ends ${end}.`);
    } else {
      fields.status = 'expired';
      notes.expired.push(`${row.title ?? row.id} ended on ${end}.`);
    }
  }
  const noticeDays = Number(row.noticeDays);
  if (noticeDays > 0) {
    const noticeBy = addDays(end, -noticeDays);
    if (noticeBy !== row.noticeBy) fields.noticeBy = noticeBy;
    const left = daysBetween(now, noticeBy);
    if (row.autoRenew && fields.status !== 'expired' && left >= 0 && left <= lookAhead) {
      notes.notices.push({ id: row.id, text: `**${row.title ?? row.id}** renews on ${addDays(end, 1)} unless notice arrives by **${noticeBy}** (${left === 0 ? 'today' : `${left} days`}).` });
    }
  }
  const ending = daysBetween(now, end);
  if (!row.autoRenew && live.has(row.status) && ending >= 0 && ending <= lookAhead) notes.ending.push({ id: row.id, text: `**${row.title ?? row.id}** ends on ${end} (${ending} days).` });
  if (Object.keys(fields).length > 0) change('contracts', 'upsert', row.id, fields);
}

const step = { monthly: 1, quarterly: 3, yearly: 12 };
for (const row of obligations) {
  if (!isIso(row.due) || row.status === 'waived') continue;
  let { due } = row;
  let status = row.status ?? 'upcoming';
  if (status === 'done') {
    if (!step[row.recurs] || daysBetween(now, due) >= 0) continue;
    while (daysBetween(now, due) < 0) due = addMonths(due, step[row.recurs]);
    status = 'upcoming';
  }
  const left = daysBetween(now, due);
  const next = left < 0 ? 'overdue' : left <= 14 ? 'due soon' : 'upcoming';
  if (next !== row.status || due !== row.due) change('obligations', 'upsert', row.id, { due, status: next });
  const title = contracts.find((c) => c.id === row.contract)?.title;
  const line = `**${row.title}**${title ? ` (${title})` : ''}: due ${due}${left < 0 ? `, ${-left} days ago` : left === 0 ? ', today' : `, in ${left} days`}.`;
  if (next === 'overdue') notes.overdue.push(line);
  else if (left <= lookAhead && next === 'due soon') notes.dueSoon.push(line);
}

const sections = [
  ['Overdue', notes.overdue],
  ['Notice dates coming up', notes.notices.map((item) => item.text)],
  ['Due in the next 14 days', notes.dueSoon],
  ['Ending without renewal', notes.ending.map((item) => item.text)],
  ['Changed today', [...notes.renewed, ...notes.expired]],
].filter(([, items]) => items.length > 0);
const total = notes.overdue.length + notes.notices.length + notes.dueSoon.length + notes.ending.length;
writeText(
  `reminders/${now}.md`,
  `${frontmatter({ title: `Deadlines, ${now}`, date: now, lookAhead, overdue: notes.overdue.length, notices: notes.notices.length, dueSoon: notes.dueSoon.length, ending: notes.ending.length })}\n${
    sections.length === 0 ? `Nothing needs attention in the next ${lookAhead} days.` : sections.map(([title, items]) => `## ${title}\n\n${items.map((item) => `- ${item}`).join('\n')}`).join('\n\n')
  }\n`,
);
done(
  total === 0
    ? `Nothing due in the next ${lookAhead} days.`
    : [
        notes.overdue.length ? `${notes.overdue.length} overdue` : null,
        notes.notices.length ? `${notes.notices.length} notice date${notes.notices.length === 1 ? '' : 's'} within ${lookAhead} days` : null,
        notes.dueSoon.length ? `${notes.dueSoon.length} due within 14 days` : null,
        notes.ending.length ? `${notes.ending.length} ending` : null,
      ]
        .filter(Boolean)
        .join(', ') + '.',
  { date: now, digest: `reminders/${now}.md`, ...Object.fromEntries(Object.entries(notes).map(([key, items]) => [key, items.length])) },
);
