// Which mail service Legal Desk sends through: Gmail (its mail server, smtp.gmail.com, with an app password) when it's
// connected, otherwise your own mail server. Both are connected in Halfdesk's setup, and scripts reach them through the
// connection helper (services.mjs, copied from the kit). Outside Halfdesk (a script run by hand, `halfdesk run`) the
// helper answers null and the settings come from the environment, under the same names.
import { connect } from './services.mjs';

const GMAIL = ['GMAIL_ADDRESS', 'GMAIL_APP_PASSWORD'];
const SMTP = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'EMAIL_FROM'];

async function find(service, names, wait) {
  const connection = await connect(service, { wait });
  const keys = Object.fromEntries(names.map((name) => [name, String(connection?.keys?.[name] ?? process.env[name] ?? '').trim()]));
  return { connected: connection !== null, keys };
}

/** A value from the dev kit's placeholder settings: nothing is sent then. */
export const placeholder = (value) => String(value ?? '').startsWith('dev-placeholder');

/**
 * The mail service to send with, `{ via, host, port, user, pass, from }`, or null when none is connected. Gmail is
 * asked first without waiting; then the mail server, and with `wait` Halfdesk pauses the run and asks for it. `pass` is
 * empty for an action the password isn't reserved to (only Send email gets it, after its approval).
 */
export async function mailService({ wait = false } = {}) {
  const gmail = await find('gmail', GMAIL, false);
  if (gmail.connected || gmail.keys.GMAIL_ADDRESS) {
    const address = gmail.keys.GMAIL_ADDRESS;
    // Google shows an app password in groups of four: the spaces aren't part of it.
    return { via: 'Gmail', host: 'smtp.gmail.com', port: 465, user: address, pass: gmail.keys.GMAIL_APP_PASSWORD.replace(/\s+/g, ''), from: address };
  }
  const smtp = await find('smtp', SMTP, wait);
  if (!smtp.keys.SMTP_HOST) return null;
  const { SMTP_HOST: host, SMTP_PORT: port, SMTP_USER: user, SMTP_PASSWORD: pass, EMAIL_FROM: from } = smtp.keys;
  return { via: 'your mail server', host, port: Number(port) || 587, user, pass, from: from || user };
}
