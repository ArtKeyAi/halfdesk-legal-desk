// Check email settings: `node scripts/check-email.mjs`. Quick: says which email settings are set up, and the server
// and sender (not secret). The user name and password belong to send-email alone, so they're checked when it sends.
import { done } from '../lib/desk.mjs';

const host = process.env.SMTP_HOST?.trim();
const from = process.env.SMTP_FROM?.trim();
const port = process.env.SMTP_PORT?.trim();
if (!host || !from) {
  const missing = [!host ? 'Mail server' : null, !from ? 'Send from' : null].filter(Boolean).join(' and ');
  done(`Email isn't set up yet: add ${missing} under Connect. Everything else works without it.`, { ready: false, host: host ?? null, from: from ?? null, port: port ?? null });
} else if (host.startsWith('dev-placeholder')) {
  done('Dev placeholders: emails are written to outbox/ instead of being sent.', { ready: false, dev: true });
} else {
  done(`Email is set up: ${from} through ${host}:${port || 587}. The password is checked when the first email is sent.`, { ready: true, host, from, port: port || '587' });
}
