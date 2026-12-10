// Shared helpers for Legal Desk's pages: row fields, dates, money and the organisation's profile.
import { formatMoney, useDocument, useFiles, useParameters, writeFile, type InputValue, type RecordRow } from '@halfdesk/dashboard';

export const text = (row: RecordRow | undefined, key: string): string => {
  const value = row?.fields[key];
  return value === undefined || value === null ? '' : String(value);
};
export const num = (row: RecordRow | undefined, key: string): number | null => {
  const value = row?.fields[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};
export const flag = (row: RecordRow | undefined, key: string): boolean => row?.fields[key] === true;

// ---- Dates: ISO text, compared in UTC so a day never shifts ---------------------------------------------------
const DAY = 86_400_000;
export const isIso = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function daysUntil(iso: string, from = todayIso()): number {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
}
export function addDaysIso(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
/** "12 Dec 2026", or the text as it is when it isn't a date. */
export function formatDate(value: unknown): string {
  if (!isIso(value)) return value === undefined || value === null || value === '' ? '–' : String(value);
  return new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
/** "in 12 days", "today", "3 days ago". */
export function relativeDays(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

export function money(row: RecordRow | undefined): string {
  const value = num(row, 'value');
  if (value === null) return '–';
  const currency = /^[A-Z]{3}$/.test(text(row, 'currency')) ? text(row, 'currency') : 'USD';
  return formatMoney(value, currency);
}

/** The contract's name as people say it: "Fernhill Analytics, Inc. · MSA". */
export function contractLabel(row: RecordRow | undefined): string {
  if (!row) return '';
  const counterparty = text(row, 'counterparty');
  const title = text(row, 'title') || row.id;
  return counterparty ? `${counterparty}` : title;
}

export const KIND_LABEL: Record<string, string> = {
  nda: 'NDA',
  msa: 'MSA',
  saas: 'SaaS',
  services: 'Services',
  dpa: 'DPA',
  'order form': 'Order form',
  employment: 'Employment',
  contractor: 'Contractor',
  lease: 'Lease',
  license: 'Licence',
  partnership: 'Partnership',
  other: 'Other',
};
export const kindLabel = (kind: string) => KIND_LABEL[kind] ?? (kind ? kind.charAt(0).toUpperCase() + kind.slice(1) : '–');
export const sentence = (value: string) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : '–');

/**
 * Contracts whose dates matter: in force, being negotiated, or just added (the quick read already found their end and
 * notice dates). Not drafts, and not ones that have ended or were declined.
 */
export const LIVE = new Set(['new', 'extracted', 'in review', 'reviewed', 'negotiating', 'signed', 'active']);

// ---- The organisation's profile (desk/profile.md) -------------------------------------------------------------
// Its legal name, who signs, the legal email and the currency, edited on Settings. Desks from before 1.1.0 also kept
// the side, the jurisdiction and the playbook's numbers here; those are preferences now (usePreferences).
export interface Profile {
  company?: string;
  side?: string;
  jurisdiction?: string;
  jurisdictionLabel?: string;
  state?: string;
  currency?: string;
  email?: string;
  signatory?: string;
  signatoryTitle?: string;
  cap_months?: number;
  nda_years?: number;
  net_days?: number;
  notice_days?: number;
  [key: string]: InputValue | undefined | unknown;
}

export const PROFILE_PATH = 'desk/profile.md';

export async function saveProfile(profile: Profile, body = '') {
  // The first-run fields of the old onboarding go: the setup chat replaced it.
  const { onboarding: _step, acknowledged: _ack, ...fields } = profile;
  await writeFile({ path: PROFILE_PATH, text: `${frontmatter({ ...fields, updated: todayIso() })}\n${body || 'Your organisation, as Legal Desk and its agents see it. Edit it in Settings.'}\n` });
}

/** The profile, `null` while there is none (first run), `undefined` while loading. */
export function useProfile(): { profile: Profile | null | undefined; body: string; error: string | null } {
  // Look for the file first: reading one that isn't there yet (the first run) would be a failed call.
  const listing = useFiles('desk/*.md');
  const exists = listing.data?.some((file) => file.path === PROFILE_PATH) ?? false;
  const doc = useDocument(exists ? PROFILE_PATH : null);
  if (listing.data === undefined) return { profile: undefined, body: '', error: listing.error };
  if (!exists) return { profile: null, body: '', error: null };
  if (doc.data === undefined) return { profile: undefined, body: '', error: doc.error };
  return { profile: (doc.data.fields ?? {}) as Profile, body: doc.data.body ?? '', error: null };
}

export interface Preferences {
  side: string;
  governingLaw: string;
  capMonths: number;
  ndaYears: number;
  netDays: number;
  noticeDays: number;
  playbookLink: string;
  /** False while the parameters or the profile are still loading. */
  ready: boolean;
}

/**
 * The preferences the setup chat asks (parameters, changed on Settings): the usual side, the governing law, the
 * standard playbook's numbers and a link to the person's own playbook. Before 1.1.0 they lived in desk/profile.md,
 * which still counts while a preference isn't set. The same order as the scripts' preferences().
 */
export function usePreferences(): Preferences {
  const parameters = useParameters();
  const saved = useProfile().profile;
  const values = parameters.data?.values ?? {};
  const old = saved ?? {};
  const pick = (name: string, oldName: string, fallback: string) => String(values[name] || old[oldName] || fallback);
  const number = (name: string, oldName: string, fallback: number) => {
    const value = Number(pick(name, oldName, String(fallback)));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };
  return {
    side: pick('side', 'side', 'customer'),
    governingLaw: pick('governingLaw', 'jurisdictionLabel', '') || String(old.jurisdiction ?? ''),
    capMonths: number('capMonths', 'cap_months', 12),
    ndaYears: number('ndaYears', 'nda_years', 2),
    netDays: number('netDays', 'net_days', 30),
    noticeDays: number('noticeDays', 'notice_days', 60),
    playbookLink: String(values.playbookLink ?? '').trim(),
    // A failed read counts as loaded: the defaults then apply.
    ready: (parameters.data !== undefined || parameters.error !== null) && saved !== undefined,
  };
}

/** YAML frontmatter from plain values, as the scripts write it. */
export function frontmatter(fields: Record<string, unknown>): string {
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}: ${typeof value === 'number' || typeof value === 'boolean' ? String(value) : JSON.stringify(String(value))}`);
  return `---\n${lines.join('\n')}\n---\n`;
}

export function slug(value: string, max = 48): string {
  const base = value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '');
  return base || 'contract';
}

export const DISCLAIMER = 'Information, not legal advice. Have a qualified lawyer check anything you rely on.';
