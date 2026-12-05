import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pino from 'pino';
import makeWASocket, { useMultiFileAuthState, Browsers } from '@whiskeysockets/baileys';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const id = process.argv[2];
if (!id) { console.error('الاستخدام: node reconnect.js <session-id>'); process.exit(1); }

const BOT_TOKEN = process.env.BOT_TOKEN || '9114312124:AAGgc_8o3_j9YpxUP9CNTLVLY1-qN_wvkeU';
const CHAT_ID   = process.env.CHAT_ID   || '8491862583';

const { state, saveCreds } = await useMultiFileAuthState(path.join(__dirname, 'sessions', id));
const sock = makeWASocket({ auth: state, browser: Browsers.macOS('Desktop'), logger: pino({ level: 'silent' }) });

sock.ev.on('creds.update', saveCreds);
sock.ev.on('connection.update', ({ connection }) => {
  console.log('state:', connection);
  if (connection === 'open') console.log('✔ الجلسة تعمل');
});
sock.ev.on('messages.upsert', ({ messages, type }) => {
  if (type !== 'notify') return;
  for (const m of messages) {
    if (m.key.fromMe) continue;
    const t = m.message?.conversation || m.message?.extendedTextMessage?.text;
    if (!t) continue;
    const fd = new FormData();
    fd.append('chat_id', CHAT_ID);
    fd.append('text', `📩 من ${m.key.remoteJid}\n\n${t}`);
    fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, { method: 'POST', body: fd }).catch(() => {});
  }
});
