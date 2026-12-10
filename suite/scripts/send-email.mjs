// Send email: `node scripts/send-email.mjs --to <address> --subject <text> --body <text> [--attach <file>]`.
// The one thing in Legal Desk that leaves the computer. It runs only after a person approves its send gate, and only
// it gets the mail password (SMTP_PASSWORD or GMAIL_APP_PASSWORD). It sends through Gmail or your mail server, whichever
// is connected (lib/mailer.mjs; with neither, Halfdesk pauses the run and asks for the mail server), over SMTP with
// nodemailer (bundled in lib/mail.mjs), then keeps a copy of what was sent (without the attachment) in outbox/. With
// the dev kit's placeholder settings it sends nothing and writes the email to outbox/ instead.
import { existsSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { args, done, fail, frontmatter, inside, slug, today, writeText } from '../lib/desk.mjs';
import { mailService, placeholder } from '../lib/mailer.mjs';

const { to, subject, body, attach } = args();
const addresses = String(to ?? '')
  .split(/[,;]/)
  .map((item) => item.trim())
  .filter(Boolean);
const EMAIL = /^[^\s@<>()"',;]+@[^\s@<>()"',;]+\.[A-Za-z]{2,}$/;
if (addresses.length === 0) fail('Give who it goes to, such as --to counsel@example.com. Nothing was sent.');
const bad = addresses.find((address) => !EMAIL.test(address));
if (bad) fail(`"${bad}" isn't an email address. Nothing was sent.`);
if (addresses.length > 10) fail('Send to at most 10 addresses at once. Nothing was sent.');
if (!subject) fail('Give the email a subject. Nothing was sent.');
if (!body) fail('Give the email a message. Nothing was sent.');

let attachment = null;
if (attach) {
  let path;
  try {
    path = inside(attach);
  } catch (error) {
    fail(`${error.message} Nothing was sent.`);
  }
  if (!existsSync(path) || !statSync(path).isFile()) fail(`There's no ${attach} to attach. Nothing was sent.`);
  if (statSync(path).size > 15_000_000) fail(`${attach} is over 15 MB, too big to email. Nothing was sent.`);
  if (/(^|[\\/])(\.halfdesk|\.halfdesk-dev|\.git|\.env)/.test(attach)) fail(`${attach} can't be attached. Nothing was sent.`);
  attachment = { filename: basename(path), path };
}

const mail = await mailService({ wait: true });
const from = mail?.from ?? '';
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const record = (status) =>
  writeText(
    `outbox/${stamp}-${slug(subject, 40)}.md`,
    `${frontmatter({ title: subject, to: addresses.join(', '), from: from ?? '', attachment: attach ?? '', status, date: today() })}\n${body}\n`,
  );

if (!mail) fail('Email isn\'t connected: connect Gmail or your mail server in Settings, under Email. Nothing was sent.');
if (placeholder(mail.host) || placeholder(mail.user)) {
  record('not sent (dev placeholder settings)');
  done(`Dev mode: the email to ${addresses.join(', ')} was written to outbox/, not sent.`, { to: addresses, subject, attach: attach ?? null, sent: false });
  process.exit(0);
}
if (!from || !EMAIL.test(from)) fail(`Set the address emails come from (${mail.via === 'Gmail' ? 'your Gmail address' : 'the mail server\'s From address'}) in Settings, under Email. Nothing was sent.`);
if (mail.via === 'Gmail' && !mail.pass) fail('Gmail needs its app password: connect Gmail again in Settings, under Email. Nothing was sent.');

const { createTransport } = await import('../lib/mail.mjs');
const { host, port, user, pass } = mail;
const transport = createTransport({
  host,
  port,
  secure: port === 465,
  auth: user && pass ? { user, pass } : undefined,
  connectionTimeout: 20_000,
  greetingTimeout: 20_000,
  socketTimeout: 40_000,
});
let info;
try {
  info = await transport.sendMail({ from, to: addresses, subject, text: body, attachments: attachment ? [attachment] : [] });
} catch (error) {
  fail(`${mail.via === 'Gmail' ? 'Gmail' : 'The mail server'} refused it: ${String(error.message).split('\n')[0].slice(0, 200)}. Nothing was sent.`);
}
record('sent');
done(`Sent "${subject}" to ${addresses.join(', ')}${attachment ? ` with ${attachment.filename}` : ''}, through ${mail.via}.`, { to: addresses, subject, attach: attach ?? null, sent: true, id: info?.messageId ?? null });
