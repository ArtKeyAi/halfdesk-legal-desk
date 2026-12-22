// Dates and a deadline's state. The state is worked out from the date and today, never read from the row: the stored
// status is only as fresh as the last deadline check. The same rule as deadlineStatus() in lib/desk.mjs (a dashboard
// can't import from lib/); test/deadlines.test.mjs keeps the two alike. No imports here, so the test can load it.

// ISO text, compared in UTC so a day never shifts.
const DAY = 86_400_000;
export const isIso = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
/** The person's own date, whatever the time zone. */
export function todayIso(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function daysUntil(iso: string, from: string): number {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
}

/** Due today or within this many days is "due soon". */
export const SOON_DAYS = 14;
/** Every state, most pressing first: the order a status column sorts by. */
export const DEADLINE_STATUSES = ['overdue', 'due soon', 'check date', 'upcoming', 'done', 'waived'] as const;
export type DeadlineStatus = (typeof DEADLINE_STATUSES)[number];

/** `stored` counts only for what a date can't say: done or waived. "Check date": the date is missing or isn't one. */
export function deadlineStatus(due: unknown, today: string, stored?: unknown): DeadlineStatus {
  if (stored === 'done' || stored === 'waived') return stored;
  if (!isIso(due)) return 'check date';
  const days = daysUntil(due, today);
  return days < 0 ? 'overdue' : days <= SOON_DAYS ? 'due soon' : 'upcoming';
}
