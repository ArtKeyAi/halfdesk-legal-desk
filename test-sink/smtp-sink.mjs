// A fake mail server for testing Legal Desk's send-email action: `node test-sink/smtp-sink.mjs [port]` (default 9640).
// Listens on 127.0.0.1 only, accepts any login, and saves each message it receives to test-sink/received/<time>.eml.
// Nothing is delivered anywhere. Point the suite's keys at it: Mail server 127.0.0.1, port 9640, any user and password.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const port = Number(process.argv[2]) || 9640;
const dir = fileURLToPath(new URL('./received/', import.meta.url));
mkdirSync(dir, { recursive: true });

createServer((socket) => {
  socket.setEncoding('utf8');
  let buffer = '';
  let data = null;
  let envelope = { from: '', to: [] };
  let auth = null;
  const say = (line) => socket.write(`${line}\r\n`);
  say('220 legal-desk-sink ESMTP ready');
  socket.on('data', (chunk) => {
    buffer += chunk;
    let at;
    while ((at = buffer.indexOf('\r\n')) >= 0) {
      const line = buffer.slice(0, at);
      buffer = buffer.slice(at + 2);
      if (data !== null) {
        if (line === '.') {
          const file = `${dir}${new Date().toISOString().replace(/[:.]/g, '-')}.eml`;
          writeFileSync(file, `X-Sink-From: ${envelope.from}\r\nX-Sink-To: ${envelope.to.join(', ')}\r\n${data.join('\r\n')}\r\n`);
          console.log(`received: from ${envelope.from} to ${envelope.to.join(', ')} -> ${file}`);
          data = null;
          envelope = { from: '', to: [] };
          say('250 2.0.0 Saved by the test sink, not delivered');
        } else data.push(line.startsWith('..') ? line.slice(1) : line);
        continue;
      }
      if (auth === 'user') {
        auth = 'pass';
        say('334 UGFzc3dvcmQ6');
        continue;
      }
      if (auth === 'pass') {
        auth = null;
        say('235 2.7.0 Accepted (any login works here)');
        continue;
      }
      const verb = line.slice(0, 4).toUpperCase();
      if (verb === 'EHLO') say('250-legal-desk-sink\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME');
      else if (verb === 'HELO') say('250 legal-desk-sink');
      else if (verb === 'AUTH') {
        if (/LOGIN/i.test(line) && !line.trim().split(' ')[2]) {
          auth = 'user';
          say('334 VXNlcm5hbWU6');
        } else say('235 2.7.0 Accepted (any login works here)');
      } else if (verb === 'MAIL') {
        envelope.from = line.replace(/^MAIL FROM:\s*/i, '');
        say('250 2.1.0 OK');
      } else if (verb === 'RCPT') {
        envelope.to.push(line.replace(/^RCPT TO:\s*/i, ''));
        say('250 2.1.5 OK');
      } else if (verb === 'DATA') {
        data = [];
        say('354 End data with <CR><LF>.<CR><LF>');
      } else if (verb === 'RSET') {
        envelope = { from: '', to: [] };
        say('250 OK');
      } else if (verb === 'NOOP') say('250 OK');
      else if (verb === 'QUIT') {
        say('221 Bye');
        socket.end();
      } else say('502 5.5.2 Not implemented');
    }
  });
  socket.on('error', () => {});
}).listen(port, '127.0.0.1', () => console.log(`Legal Desk test mail sink on 127.0.0.1:${port}; messages go to ${dir}`));
