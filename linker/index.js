// jOsei WhatsApp link: runs on the studio PC and keeps WhatsApp linked (like WhatsApp Web). Start it with "Start WhatsApp link.cmd".
// It passes messages between WhatsApp and the jOsei Studio server, and does nothing by itself: what to send comes from the app.
// The link's keys stay on this PC, in <your user folder>/.josei-whatsapp. Never copy or share that folder.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline/promises';
import makeWASocket, { useMultiFileAuthState, normalizeMessageContent, generateMessageIDV2, DisconnectReason, Browsers } from 'baileys';
import pino from 'pino';
import qrTerm from 'qrcode-terminal';
import { numberOf, isPrivateChat, forServer, tickOf } from './lib.js';

const LIVE = 'https://obvcwjufhlsaefrxqhsu.supabase.co/functions/v1/studio-public';
const TRY = process.env.JOSEI_TRY_SERVER || '', SERVER = /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(TRY) ? TRY : LIVE; // a trial server on this PC only
const HOME = path.join(os.homedir(), SERVER === LIVE ? '.josei-whatsapp' : '.josei-whatsapp-try'), CONF = path.join(HOME, 'pc.json'), KEYS = path.join(HOME, 'session');
const say = t => console.log(`${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}  ${t}`);
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(HOME, { recursive: true });

async function call(body, ms = 60_000) {
  const r = await fetch(SERVER, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a: 'lkpc', tok, ...body }), signal: AbortSignal.timeout(ms) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'The studio server said no (' + r.status + ')'), { status: r.status });
  return j;
}
let tok = ''; try { tok = JSON.parse(fs.readFileSync(CONF, 'utf8')).tok || ''; } catch { /* first time */ }
for (;;) {
  if (tok) try { await call({ state: 'starting' }); break; } catch (e) {
    if (e.status !== 403) { say('Cannot reach the studio server. Trying again in 15 seconds… (' + e.message + ')'); await sleep(15_000); continue; }
    say('That PC code is not valid any more.');
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  tok = (await rl.question('\nIn the Studio app open WhatsApp → Link with QR code → Get a PC code.\nPaste the PC code here and press Enter: ')).trim(); rl.close();
  if (tok) fs.writeFileSync(CONF, JSON.stringify({ tok }), { mode: 0o600 });
}

// what the server must hear, kept until it has it (the internet may drop)
const news = { in: [], sent: [], ticks: [] };
let st = { state: 'starting', qr: '', number: '' }, pushing = false, stopped = false;
async function push() {
  if (pushing) return; pushing = true;
  while (news.in.length || news.sent.length || news.ticks.length || st.dirty) {
    const b = { in: news.in.slice(0, 20), sent: news.sent.slice(0, 50), ticks: news.ticks.slice(0, 100) }; st.dirty = false;
    try { await call({ ...b, state: st.state, qr: st.qr, number: st.number }); news.in.splice(0, b.in.length); news.sent.splice(0, b.sent.length); news.ticks.splice(0, b.ticks.length); }
    catch (e) { st.dirty = true; if (e.status === 403) return off(); await sleep(5000); }
  }
  pushing = false;
}
const setState = p => { st = { ...st, ...p, dirty: true }; push(); };
function off() { if (stopped) return; stopped = true; say('This PC was unlinked in the Studio app. Close this window, or start it again to link.'); fs.rmSync(CONF, { force: true }); sock?.logout().catch(() => {}).finally(() => { fs.rmSync(KEYS, { recursive: true, force: true }); process.exit(0); }); setTimeout(() => process.exit(0), 10_000); }

const mine = new Set(); // messages this program sent: not to be mistaken for ones typed on the phone
let sock;
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState(KEYS);
  sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), browser: Browsers.windows('jOsei Studio'), autoConnect: false, markOnlineOnConnect: false, syncFullHistory: false, shouldSyncHistoryMessage: () => false, shouldIgnoreJid: j => !!j && !isPrivateChat(j) });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', u => {
    if (u.qr) { say('Scan this code: on your phone open WhatsApp → Linked devices → Link a device. It also shows in the Studio app.'); qrTerm.generate(u.qr, { small: true }); setState({ state: 'qr', qr: u.qr }); }
    if (u.connection === 'open') { const n = numberOf(sock.user?.id); say(`Linked to +${n}. Leave this window open: WhatsApp works in the Studio app while it runs.`); setState({ state: 'open', qr: '', number: n }); }
    if (u.connection === 'close') {
      const code = u.lastDisconnect?.error?.output?.statusCode;
      if (stopped) return;
      if (code === DisconnectReason.loggedOut) { say('WhatsApp ended the link (it was removed on the phone). A new code is coming…'); setState({ state: 'closed', qr: '', number: '' }); sock.ev.removeAllListeners(); fs.rmSync(KEYS, { recursive: true, force: true }); setTimeout(() => start().catch(die), 3000); }
      else if (code === DisconnectReason.connectionReplaced || code === DisconnectReason.forbidden) { say(code === DisconnectReason.forbidden ? 'WhatsApp refused this link. Check WhatsApp on your phone for a message about your account. This program has stopped.' : 'This link is already open in another window. This one has stopped.'); setState({ state: 'closed', qr: '' }); setTimeout(() => process.exit(1), 5000); }
      else setState({ state: 'reconnecting', qr: '' });
    }
  });
  const other = async key => numberOf(key.remoteJid) || numberOf(key.remoteJidAlt) || (/@lid$/.test(key.remoteJid || '') ? numberOf(await sock.signalRepository.lidMapping.getPNForLID(key.remoteJid).catch(() => '')) : '');
  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const m of messages) try {
      if (!isPrivateChat(m.key?.remoteJid) || mine.has(m.key.id)) continue;
      const x = forServer(m, normalizeMessageContent(m.message), await other(m.key));
      if (x && x.num !== numberOf(sock.user?.id)) { news.in.push(x); push(); }
    } catch (e) { say('A message could not be read: ' + e.message); }
  });
  sock.ev.on('messages.update', l => { for (const x of l) { const t = x.key?.fromMe && tickOf(x.update?.status); if (t) news.ticks.push({ id: x.key.id, status: t }); } if (news.ticks.length) push(); });
  await sock.connect();
}
/** Ask the server what to send. The call waits up to 20 seconds on the server, so answers go out within a second or two. */
async function outbox() {
  for (;;) {
    if (stopped) return;
    if (st.state !== 'open') { await sleep(2000); if (Date.now() - (st.beat || 0) > 30_000) { st.beat = Date.now(); setState({}); } continue; }
    let r; try { r = await call({ wait: true, state: st.state, number: st.number }); } catch (e) { if (e.status === 403) return off(); await sleep(5000); continue; }
    for (const m of r.send || []) {
      try {
        const [hit] = await sock.onWhatsApp(m.num) || []; if (!hit?.exists) throw new Error('This number is not on WhatsApp');
        const id = generateMessageIDV2(sock.user?.id); mine.add(id); if (mine.size > 5000) mine.delete(mine.values().next().value);
        await sock.sendMessage(hit.jid, { text: m.text }, { messageId: id });
        news.sent.push({ row: m.row, id });
      } catch (e) { news.sent.push({ row: m.row, err: String(e.message || 'Not sent').slice(0, 200) }); say(`Not sent to +${m.num}: ${e.message}`); }
      await push();
    }
  }
}
const die = e => { console.error('Stopped:', e.message); process.exit(1); };
process.on('unhandledRejection', e => say('Small problem, carrying on: ' + (e?.message || e)));
say('jOsei WhatsApp link is starting…');
start().catch(die); outbox();
