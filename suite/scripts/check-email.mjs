// Check email settings: `node scripts/check-email.mjs`. Quick: says whether email is connected (Gmail or your mail
// server), with the address it sends from and the server (not secret). The password belongs to send-email alone, so
// it's checked when an email is sent. It never waits for a connection.
import { done } from '../lib/desk.mjs';
import { mailService, placeholder } from '../lib/mailer.mjs';

const mail = await mailService({ wait: false });
if (!mail) {
  done("Email isn't connected yet: connect Gmail or your mail server in Settings, under Email. Everything else works without it.", { ready: false, via: null, host: null, from: null, port: null });
} else if (placeholder(mail.host) || placeholder(mail.user)) {
  done('Dev placeholders: emails are written to outbox/ instead of being sent.', { ready: false, dev: true });
} else if (!mail.from) {
  done(`Almost: ${mail.via} is connected, but the address emails come from isn't set. Add it in Settings, under Email.`, { ready: false, via: mail.via, host: mail.host, from: null, port: String(mail.port) });
} else {
  done(`Email is connected: ${mail.from} through ${mail.via === 'Gmail' ? 'Gmail' : `${mail.host}:${mail.port}`}. The password is checked when the first email is sent.`, { ready: true, via: mail.via, host: mail.host, from: mail.from, port: String(mail.port) });
}
