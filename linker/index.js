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
import { numberOf, isPrivateChat, forServer, tickOf, peopleFrom, checkedFrom } from './lib.js';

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
let tok = '', conf = {}; try { conf = JSON.parse(fs.readFileSync(CONF, 'utf8')); tok = conf.tok || ''; } catch { /* first time */ }
const keep = () => fs.writeFileSync(CONF, JSON.stringify({ ...conf, tok }), { mode: 0o600 });
let old = false; // George asked for his old chats and contacts too (set in the app)
/** What the server says with every answer: bring old chats?, and link again (WhatsApp hands over old chats only right after a scan). */
function heard(r) { old = !!r.old; if (r.relink && r.relink !== conf.relink) { conf.relink = r.relink; keep(); return again(); } }
let started = false;
function again() {
  if (!started) { fs.rmSync(KEYS, { recursive: true, force: true }); return; } // not connected yet: just begin with a new code
  say('Linking again to bring in the old chats. A new code is coming…');
  const s = sock; Promise.race([s.logout().catch(() => {}), sleep(8000)]).then(() => sleep(1500)).then(() => { fresh(s); }); // normally the 'link ended' message below does it
}
for (;;) {
  if (tok) try { heard(await call({ state: 'starting' })); break; } catch (e) {
    if (e.status !== 403) { say('Cannot reach the studio server. Trying again in 15 seconds… (' + e.message + ')'); await sleep(15_000); continue; }
    say('That PC code is not valid any more.');
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  tok = (await rl.question('\nIn the Studio app open WhatsApp → Link with QR code → Get a PC code.\nPaste the PC code here and press Enter: ')).trim(); rl.close();
  if (tok) { conf = {}; keep(); }
}

// what the server must hear, kept until it has it (the internet may drop)
const news = { in: [], sent: [], ticks: [], hist: [], people: [] };
let st = { state: 'starting', qr: '', number: '' }, pushing = false, stopped = false, histBad = 0;
async function push() {
  if (pushing) return; pushing = true;
  while (news.in.length || news.sent.length || news.ticks.length || news.hist.length || news.people.length || st.dirty) {
    const b = { in: news.in.slice(0, 20), sent: news.sent.slice(0, 50), ticks: news.ticks.slice(0, 100), people: news.people.slice(0, 500), hist: news.people.length ? [] : news.hist.slice(0, 200) }; st.dirty = false;
    try { heard(await call({ ...b, state: st.state, qr: st.qr, number: st.number }, 120_000)); news.hist.splice(0, b.hist.length); news.people.splice(0, b.people.length); if (b.hist.length && !news.hist.length) say('The old chats received so far are in the Studio app.'); news.in.splice(0, b.in.length); news.sent.splice(0, b.sent.length); news.ticks.splice(0, b.ticks.length); }
    catch (e) {
      st.dirty = true; if (e.status === 403) return off();
      // old chats must never hold up new messages: a batch the server refuses three times is left out
      if (e.status && (b.hist.length || b.people.length) && ++histBad >= 3) { histBad = 0; news.hist.splice(0, b.hist.length); news.people.splice(0, b.people.length); say('Some old chats could not be saved and were left out: ' + e.message); }
      await sleep(5000);
    }
  }
  pushing = false;
}
const setState = p => { st = { ...st, ...p, dirty: true }; push(); };
function off() { if (stopped) return; stopped = true; say('This PC was unlinked in the Studio app. Close this window, or start it again to link.'); fs.rmSync(CONF, { force: true }); sock?.logout().catch(() => {}).finally(() => { fs.rmSync(KEYS, { recursive: true, force: true }); process.exit(0); }); setTimeout(() => process.exit(0), 10_000); }

const mine = new Set(); // messages this program sent: not to be mistaken for ones typed on the phone
let sock;
let making = false;
/** Begin again with a new code, in place of connection s. Two of these at once would leave two connections fighting over one session. */
async function fresh(s) {
  if (making || sock !== s) return; making = true;
  try { s.ev.removeAllListeners(); try { await s.end?.(); } catch { /* already closed */ } await wipe(); await start(); } catch (e) { die(e); } finally { making = false; }
}
/** Windows can hold a file for a moment: try for a few seconds. */
const wipe = () => fs.promises.rm(KEYS, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
async function start() {
  started = true;
  const lids = new Map(), kept = new Map();
  const { state, saveCreds } = await useMultiFileAuthState(KEYS);
  const me = sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), browser: Browsers.windows('jOsei Studio'), autoConnect: false, markOnlineOnConnect: false, syncFullHistory: false, shouldSyncHistoryMessage: () => true, // needed for a steady link; what comes is thrown away unless George asked for it
    shouldIgnoreJid: j => !!j && !isPrivateChat(j) });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', u => {
    if (sock !== me) return; // an older connection has no say any more
    if (u.qr) { say('Scan this code: on your phone open WhatsApp → Linked devices → Link a device. It also shows in the Studio app.'); qrTerm.generate(u.qr, { small: true }); setState({ state: 'qr', qr: u.qr }); }
    if (u.connection === 'open') { const n = numberOf(sock.user?.id); say(`Linked to +${n}. Leave this window open: WhatsApp works in the Studio app while it runs.`); setState({ state: 'open', qr: '', number: n }); }
    if (u.connection === 'close') {
      const code = u.lastDisconnect?.error?.output?.statusCode;
      if (stopped) return;
      if (code === DisconnectReason.loggedOut) { say('WhatsApp ended the link (it was removed on the phone). A new code is coming…'); setState({ state: 'closed', qr: '', number: '' }); const s = sock; s.ev.removeAllListeners(); setTimeout(() => fresh(s), 1000); }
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
  // old chats and the contact list: right after a scan, newest first, at most 100 messages a chat
  const people = l => { if (old) { const p = peopleFrom(l, lids); if (p.length) { news.people.push(...p); push(); } } };
  sock.ev.on('contacts.upsert', people);
  sock.ev.on('messaging-history.set', async ({ messages = [], contacts = [], lidPnMappings = [] }) => {
    if (!old) return;
    for (const x of lidPnMappings) lids.set(x.lid, x.pn);
    people(contacts); let n = 0;
    for (const m of [...messages].sort((a, b) => Number(b.messageTimestamp) - Number(a.messageTimestamp))) try {
      if (!isPrivateChat(m.key?.remoteJid)) continue;
      const num = numberOf(m.key.remoteJid) || numberOf(lids.get(m.key.remoteJid)) || await other(m.key), had = kept.get(num) || 0;
      if (!num || had >= 100 || num === numberOf(sock.user?.id)) continue;
      const x = forServer(m, normalizeMessageContent(m.message), num, Date.now(), 400);
      if (x) { kept.set(num, had + 1); news.hist.push(x); n++; }
    } catch { /* one unreadable old message is no loss */ }
    if (n) { say(`${n} old messages received (${kept.size} chats so far). Sending them to the Studio app…`); push(); }
  });
  sock.ev.on('messages.update', l => { for (const x of l) { const t = x.key?.fromMe && tickOf(x.update?.status); if (t) news.ticks.push({ id: x.key.id, status: t }); } if (news.ticks.length) push(); });
  // not awaited: it settles only once linked. Being logged out is handled above, so it is no reason to stop
  me.connect().catch(e => { if (sock === me && !making && e?.output?.statusCode !== DisconnectReason.loggedOut) die(e); });
}
/** Text, or a file the server keeps for a few minutes for this PC. */
async function bodyOf(m) {
  if (!m.media) return { text: m.text };
  const r = await fetch(m.media.url, { signal: AbortSignal.timeout(90_000) }); if (!r.ok) throw new Error('The file could not be fetched');
  const buf = Buffer.from(await r.arrayBuffer()), t = m.media.type, caption = m.text || undefined;
  return t === 'image' ? { image: buf, caption } : t === 'video' ? { video: buf, caption, mimetype: m.media.mime } : t === 'audio' ? { audio: buf, mimetype: m.media.mime } : { document: buf, caption, mimetype: m.media.mime || 'application/octet-stream', fileName: m.media.name || 'file' };
}
/** Ask the server what to send. The call waits up to 20 seconds on the server, so answers go out within a second or two. */
async function outbox() {
  for (;;) {
    if (stopped) return;
    if (st.state !== 'open') { await sleep(2000); if (Date.now() - (st.beat || 0) > 30_000) { st.beat = Date.now(); setState({}); } continue; }
    let r; try { r = await call({ wait: true, state: st.state, number: st.number }); } catch (e) { if (e.status === 403) return off(); await sleep(5000); continue; }
    heard(r);
    for (const m of r.send || []) {
      try {
        const [hit] = await sock.onWhatsApp(m.num) || []; if (!hit?.exists) throw new Error('This number is not on WhatsApp');
        const id = generateMessageIDV2(sock.user?.id); mine.add(id); if (mine.size > 5000) mine.delete(mine.values().next().value);
        await sock.sendMessage(hit.jid, await bodyOf(m), { messageId: id });
        news.sent.push({ row: m.row, id });
      } catch (e) { news.sent.push({ row: m.row, err: String(e.message || 'Not sent').slice(0, 200) }); say(`Not sent to +${m.num}: ${e.message}`); }
      await push();
    }
    if (r.check?.length && !(r.send || []).length) await checkPeople(r.check);
  }
}
let checkedN = 0;
/** Ask WhatsApp which people of the phone book it knows: 50 at a time, once in every 20-second round. */
async function checkPeople(list) {
  let b;
  try {
    const hits = await Promise.race([sock.onWhatsApp(...new Set(list.flatMap(p => p.nums))), sleep(45_000).then(() => { throw new Error('WhatsApp did not answer'); })]);
    if (!hits) throw new Error('WhatsApp did not answer');
    const found = []; for (const h of hits) if (h.exists) { const n = numberOf(h.jid) || numberOf(await sock.signalRepository.lidMapping.getPNForLID(h.jid).catch(() => '')); if (!n) throw new Error('WhatsApp gave an answer that could not be read'); found.push(n); }
    if (!found.length && list.length >= 30) throw new Error('WhatsApp gave an empty answer'); // never mark a whole group as "not on WhatsApp" by mistake
    b = { checked: checkedFrom(list, found) };
  } catch (e) { b = { checkErr: String(e.message || 'failed').slice(0, 200) }; say('Phone book check: ' + b.checkErr); }
  try { await call({ ...b, state: st.state, number: st.number }); if (b.checked) { checkedN += list.length; if (checkedN % 500 < list.length) say(`Phone book: ${checkedN} people checked so far.`); } } catch { /* asked again in the next round */ }
}
const die = e => { console.error('Stopped:', e.message); process.exit(1); };
process.on('unhandledRejection', e => say('Small problem, carrying on: ' + (e?.message || e)));
say('jOsei WhatsApp link is starting…');
start().catch(die); outbox();
