// Public side of jOsei Studio (no sign-in): the portfolio, online booking, client reviews, galleries,
// contracts to e-sign (#sign/<id>), questionnaires (#q/<id>) and discount codes.
// It only ever hands out what is meant to be public: business name/intro/contacts, shown albums,
// shown reviews, and (for a review link) the client's first name and the service.
// Deploy without JWT checks:  supabase functions deploy studio-public --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { CAT26, liveCat, SLOT_START } from './catalog.js';
import { SHIRT_DEFAULTS, acctPick, siteTab, loyalty, albumPrice, shirtPrice, bookingMoney, bookPrice, cleanRects, couponCheck, findCoupon, framePrice, parseLocs, PB_FX, PB_GAPS, PB_LAYOUTS, pbSpace, readyWindow, scheduleState, galAct, galAlertNow, galActLabel, selRevision, selBrief, LEAD_OPEN, chatSignals, crmOf, clientStats, seqDue, SEQ_DEF, fuToday, fuStats, morningReport, campMessage, campCheck, offerDates, LEAD_FU, leadFuDue, notifCat, notifWants, inQuiet, workFor, waWindow, waNumOf, WA_STOP, WA_START, waAutoOf, waParams, WAAI_DEF, waAiSkip, isWish, wishOnly, greetName } from './logic.js';
import { replyChat, holdReply } from './crmai.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });
const today = () => new Date(Date.now() + 0).toISOString().slice(0, 10); // Ghana is UTC
const keepLines = (v: unknown, n: number) => String(v ?? '').replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, n);
const clean = (v: unknown, n = 300) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const phoneKey = (p: string) => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; };
const intl = (p: string) => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.length === 10 && d[0] === '0') d = '233' + d.slice(1); if (d.length === 9) d = '233' + d; return d.length >= 11 && d.length <= 15 ? d : ''; };
const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
/* ---------- limits against abuse (counters live in studio_otp rows named rl:…, already expired so they never
   count as live codes) ---------- */
const ipOf = (req: Request) => clean((req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || '').split(',')[0], 60) || 'unknown';
async function hitsIn(id: string, ms: number) {
  const now = Date.now();
  const { data } = await db.from('studio_otp').select('sent').eq('id', id).maybeSingle();
  return ((data?.sent || []) as string[]).filter(t => now - Date.parse(t) < ms);
}
async function addHit(id: string, list: string[]) {
  const now = Date.now();
  await db.from('studio_otp').upsert({ id, phone: '-', hash: '-', tries: 0, sent: [...list.slice(-999), new Date(now).toISOString()], expires: new Date(now - 1000).toISOString() });
  if (Math.random() < 0.02) await db.from('studio_otp').delete().like('id', 'rl:%').lt('expires', new Date(now - 2 * 86400_000).toISOString());
}
// true = allowed (and counted); false = over the limit
async function allow(id: string, max: number, ms: number) {
  const list = await hitsIn('rl:' + id, ms);
  if (list.length >= max) return false;
  await addHit('rl:' + id, list);
  return true;
}
// Texts the public side can trigger to any number: per phone, per visitor's internet address and a daily total.
async function smsAllowed(to: string, ip: string) {
  return await allow('sms:' + to, 3, 3600_000) && await allow('smsday:' + to, 8, 86400_000)
    && await allow('smsip:' + ip, 6, 3600_000) && await allow('smsall:' + today(), 300, 86400_000);
}
// PINs: after 10 wrong tries in an hour the PIN stops working for that hour, so it cannot be guessed.
async function pinCheck(key: string, want: unknown, got: string): Promise<'ok' | 'bad' | 'locked'> {
  const w = String(want ?? '').trim();
  if (!w) return 'ok';
  const id = 'rl:pin:' + key, fails = await hitsIn(id, 3600_000);
  if (fails.length >= 10) return 'locked';
  if (got === w) return 'ok';
  if (got) await addHit(id, fails);
  return 'bad';
}
const PIN_LOCKED = 'Too many wrong PINs. Please try again in an hour or WhatsApp us.';
// First name for a text to a customer: letters only, so the name box cannot carry a link or a message.
const firstName = (who: string) => (String(who || '').split(/\s+/)[0].match(/^[\p{L}'-]{1,20}/u)?.[0]) || 'there';
// A one-time discount code is claimed before the order is saved; if two requests race, only one wins.
async function claimCoupon(cp: Row) {
  const { data } = await db.from('studio_rows').update({ data: { ...cp.data, uses: (+cp.data.uses || 0) + 1 } }).eq('id', cp.id).eq('updated_at', cp.updated_at).select('id');
  return !!data?.length;
}

/* ---------- gallery photo codes ----------
   In a gallery whose downloads are not open to everyone (balance owed, photos for sale, download PIN or downloads off),
   the page never sees a photo's Google Drive id: with the id anyone can fetch the full-size original. It gets a code
   instead (the id locked with a key only this server knows), sees the photos at screen size through this function
   (GET ?gi=<code>&w=<width>), and gets the real ids only for photos it may download (action gorig). */
const replyRaw = reply;
let tkAes: CryptoKey | null = null, tkMac: CryptoKey | null = null;
const tokCache = new Map<string, string>();
async function tokKeys() {
  if (!tkAes) {
    const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const raw = async (p: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(p + secret)));
    tkAes = await crypto.subtle.importKey('raw', await raw('gallery-photo-aes:'), 'AES-GCM', false, ['encrypt', 'decrypt']);
    tkMac = await crypto.subtle.importKey('raw', await raw('gallery-photo-iv:'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  }
}
const b64u = (a: Uint8Array) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
const TOK = /^p_[\w-]{40,200}$/;
async function tokOf(id: string) {
  const hit = tokCache.get(id); if (hit) return hit;
  await tokKeys();
  const pt = new TextEncoder().encode(id);
  const iv = new Uint8Array(await crypto.subtle.sign('HMAC', tkMac!, pt)).slice(0, 12); // the same photo always gets the same code (browsers can cache it)
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, tkAes!, pt));
  const t = 'p_' + b64u(new Uint8Array([...iv, ...ct]));
  if (tokCache.size > 50000) tokCache.clear();
  tokCache.set(id, t);
  return t;
}
async function idOf(t: string) {
  if (!TOK.test(t)) return '';
  try {
    await tokKeys();
    const a = unb64u(t.slice(2));
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, tkAes!, a.slice(12)));
  } catch { return ''; }
}
// Swap every photo id in a reply for its code (values and object keys).
async function toCodes(v: unknown, ids: Set<string>): Promise<unknown> {
  if (typeof v === 'string') return ids.has(v) ? await tokOf(v) : v;
  if (Array.isArray(v)) return Promise.all(v.map(x => toCodes(x, ids)));
  if (v && typeof v === 'object') {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[ids.has(k) ? await tokOf(k) : k] = await toCodes(x, ids);
    return o;
  }
  return v;
}
// And back: codes the page sends become this gallery's photo ids again (anything else is left as it is).
async function fromCodes(v: unknown, ids: Set<string>): Promise<unknown> {
  const one = async (s: string) => { if (!TOK.test(s)) return s; const id = await idOf(s); return id && ids.has(id) ? id : s; };
  if (typeof v === 'string') return one(v);
  if (Array.isArray(v)) return Promise.all(v.map(x => fromCodes(x, ids)));
  if (v && typeof v === 'object') {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[await one(k)] = await fromCodes(x, ids);
    return o;
  }
  return v;
}
// GET ?gi=<code>&w=<width>: the photo at screen size (never the original), fetched from Drive here.
async function photoByCode(url: URL) {
  const id = await idOf(String(url.searchParams.get('gi') || ''));
  if (!/^[\w-]{20,80}$/.test(id)) return new Response('Not found', { status: 404, headers: CORS });
  const w = [200, 300, 400, 600, 800, 1024, 1280, 1600].find(x => x >= Math.round(+(url.searchParams.get('w') || 0) || 0)) || 1600;
  for (const src of [`https://lh3.googleusercontent.com/d/${id}=w${w}`, `https://drive.google.com/thumbnail?id=${id}&sz=w${w}`]) {
    const r = await fetch(src).catch(() => null);
    const type = r?.headers.get('content-type') || '';
    if (r && r.ok && type.startsWith('image/')) {
      return new Response(r.body, { status: 200, headers: { ...CORS, 'content-type': type, 'cache-control': 'public, max-age=2592000, immutable', 'x-content-type-options': 'nosniff' } });
    }
  }
  return new Response('Not available', { status: 502, headers: CORS });
}

// SMS through Arkesel (Ghana). The API key is saved by the admin in Settings and kept in studio_private.
async function sendSMS(to: string, message: string) {
  const { data } = await db.from('studio_private').select('value').eq('key', 'sms').maybeSingle();
  const c = (data?.value || {}) as Record<string, string>;
  if (!c.key || !c.sender) throw new Error('SMS codes are not set up yet. Please WhatsApp us.');
  const r = await fetch('https://sms.arkesel.com/api/v2/sms/send', { method: 'POST', headers: { 'api-key': c.key, 'content-type': 'application/json' }, body: JSON.stringify({ sender: c.sender, message, recipients: [to] }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.status !== 'success') throw new Error('We could not send the SMS' + (j.message ? ` (${j.message})` : '') + '. Please check the number or WhatsApp us.');
}
// Day-of greetings (the studio can change them in Settings → Automatic reminders → Edit the wishes). Plain text, no emoji (keeps SMS cheap).
const GREET: Record<string, string> = {
  Birthday: 'Happy birthday, {name}! From all of us at {studio}, we wish you joy, good health and many beautiful moments this year.',
  'Wedding Anniversary': 'Happy wedding anniversary, {name}! Wishing you many more years of love and laughter. From all of us at {studio}.',
  'Family Birthday': 'Hello {name}, please help us wish {who} a very happy birthday today! From all of us at {studio}.',
  "Child's Birthday": 'Hello {name}, happy birthday to {who}! Wishing them joy, good health and a wonderful year ahead. From all of us at {studio}.',
  'Company Anniversary': 'Congratulations on another great year, {name}! We are proud to work with you. From all of us at {studio}.',
  'Ordination Anniversary': 'Happy ordination anniversary, {name}! Thank you for your service. May God continue to bless your ministry. From all of us at {studio}.',
  Graduation: 'Congratulations on your graduation anniversary, {name}! From all of us at {studio}.',
  Memorial: 'Dear {name}, we remember with you today. Our thoughts and prayers are with you and your family. From all of us at {studio}.',
  Other: 'Hello {name}, we remember that today is a special day for you{what}. Wishing you a beautiful day! From all of us at {studio}.',
  bmonth: 'Hello {name}, it is your birthday month! Celebrate it with a birthday photo shoot at {studio}. {offer} Call or WhatsApp {phone} to book your date.',
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Row = { id: string; kind: string; data: Record<string, any>; deleted: boolean; updated_at: string };
async function rows(kind: string): Promise<Row[]> {
  const { data, error } = await db.from('studio_rows').select('id,kind,data,deleted,updated_at').eq('kind', kind).eq('deleted', false).limit(10000);
  if (error) throw error;
  return data as Row[];
}
function nextCode(list: Row[], prefix: string, width = 4) {
  let max = 0;
  for (const r of list) { const m = String(r.data.code || '').match(/(\d+)$/); if (m && String(r.data.code).startsWith(prefix)) max = Math.max(max, +m[1]); }
  return prefix + String(max + 1).padStart(width, '0');
}
async function insert(kind: string, data: Record<string, unknown>) {
  const { data: r, error } = await db.from('studio_rows').insert({ id: crypto.randomUUID(), kind, data, deleted: false }).select('id').single();
  if (error) throw error;
  return r.id as string;
}
/* ---------- phone notifications (Web Push) and email (Resend). Both stay off until their keys are set as
   Supabase secrets: VAPID_PUBLIC + VAPID_PRIVATE for push, RESEND_API_KEY (+ EMAIL_FROM) for email. ---------- */
const VAPID_PUB = Deno.env.get('VAPID_PUBLIC') || '', VAPID_PRIV = Deno.env.get('VAPID_PRIVATE') || '';
const RESEND = Deno.env.get('RESEND_API_KEY') || '', MAIL_FROM = Deno.env.get('EMAIL_FROM') || 'jOsei Studio <onboarding@resend.dev>';
const APP_URL = 'https://joseimediahub.github.io/josei-studio/';
const pushOn = () => !!(VAPID_PUB && VAPID_PRIV);
async function webPush(sub: any, payload: unknown, urgency = 'normal') {
  const d: any = webpush.generateRequestDetails(sub, JSON.stringify(payload), { vapidDetails: { subject: APP_URL, publicKey: VAPID_PUB, privateKey: VAPID_PRIV }, TTL: 86400, urgency });
  const r = await fetch(d.endpoint, { method: 'POST', headers: d.headers, body: d.body });
  return r.status;
}
/** A person's phones and computers that said yes to notifications. */
async function subsOf(uid: string) {
  const { data } = await db.from('studio_private').select('key,value').like('key', 'push:%');
  return ((data || []) as any[]).filter(x => x.value?.uid === uid);
}
async function pushUser(uid: string, payload: Record<string, unknown>, urgency = 'normal') {
  let n = 0;
  for (const s of await subsOf(uid)) {
    const st = await webPush(s.value.sub, payload, urgency).catch(() => 0);
    if (st === 404 || st === 410) await db.from('studio_private').delete().eq('key', s.key); // that phone unsubscribed
    else if (st >= 200 && st < 300) n++;
  }
  return n;
}
async function sendMail(to: string[], subject: string, text: string, attachments?: { filename: string; content: string }[]) {
  const list = [...new Set(to.filter(e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];
  if (!RESEND || !list.length) return false;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + RESEND, 'content-type': 'application/json' },
    body: JSON.stringify({ from: MAIL_FROM, to: list, subject: subject.slice(0, 200), text, ...(attachments ? { attachments } : {}) }) }).catch(() => null);
  if (!r || !r.ok) console.error('email failed', r && r.status, r && await r.text().catch(() => ''));
  return !!(r && r.ok);
}
async function staffAll() {
  const { data } = await db.from('studio_staff').select('user_id,name,email,phone,access,active,prefs,perms');
  return ((data || []) as any[]).filter(x => x.active);
}
async function cronOk(secret: unknown) {
  const { data: kc } = await db.from('studio_private').select('value').eq('key', 'cron').maybeSingle();
  return !!kc?.value?.secret && clean(secret, 100) === kc.value.secret;
}

/* ---------- WhatsApp Business Platform (Meta's Cloud API). Off until its secrets are set:
   WA_TOKEN (a permanent System User token), WA_PHONE_ID, WA_WABA_ID, WA_APP_SECRET (checks that webhooks really come from Meta). ---------- */
const WA_TOKEN = Deno.env.get('WA_TOKEN') || '', WA_PHONE_ID = Deno.env.get('WA_PHONE_ID') || '', WA_WABA_ID = Deno.env.get('WA_WABA_ID') || '', WA_APP_SECRET = Deno.env.get('WA_APP_SECRET') || '';
const GRAPH = 'https://graph.facebook.com/v21.0';
const waOn = () => !!(WA_TOKEN && WA_PHONE_ID);
/* The other way to connect: the studio number linked by QR code, like WhatsApp Web, through a small program on the studio PC (linker/).
   studio_private 'walink' = the PC's code (only its hash); 'walinks' = what the PC last said (state, QR, number). Messages to send wait
   in studio_wa_msgs as 'queued' until the PC takes them. The official connection wins when both exist. */
const LINK_GAP = 45_000, LINK_DAY = 80; // campaign messages through the link: one at a time, and this many a day at most…
const linkMax = (l: any) => +l?.fast > Date.now() ? 500 : +l?.book > Date.now() ? 200 : LINK_DAY; // …unless George chose "all today"
const linkFast = (l: any) => +l?.fast > Date.now(); // then also quicker: 20 to 30 seconds apart, never the same pause, about 120 people an hour
async function linkState() {
  if (waOn()) return null;
  const [k, l] = await Promise.all([priv('walink'), priv('walinks')]);
  if (!k?.hash) return null;
  const online = !!l?.seen && Date.now() - Date.parse(l.seen) < 90_000;
  return { online, state: online ? String(l!.state || '') : 'offline', qr: online && l!.state === 'qr' ? String(l!.qr || '') : '', number: String(l?.number || ''), open: online && ['open', 'reconnecting'].includes(l!.state) };
}
async function graph(path: string, init: RequestInit = {}) {
  const r = await fetch(GRAPH + path, { ...init, headers: { Authorization: 'Bearer ' + WA_TOKEN, ...(init.body && typeof init.body === 'string' ? { 'content-type': 'application/json' } : {}), ...(init.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as any)?.error?.error_data?.details || (j as any)?.error?.message || 'WhatsApp said no (' + r.status + ')');
  return j as any;
}
/** The verify token Meta asks for when the webhook is set up (made once, shown to admins). */
async function waVerify() {
  const { data } = await db.from('studio_private').select('value').eq('key', 'wa').maybeSingle();
  if (data?.value?.verify) return String(data.value.verify);
  const v = 'jos-' + crypto.randomUUID().replace(/-/g, '').slice(0, 24);
  await db.from('studio_private').upsert({ key: 'wa', value: { ...(data?.value || {}), verify: v } });
  return v;
}
/** The chat for a number: made the first time, linked to the client with that number (or a new lead). */
/** George's phone book by number (last 9 digits). */
async function phoneBook() {
  const out = new Map<string, { id: string; name: string; labels: string[] }>();
  for (let i = 0; ; i += 1000) {
    const { data, error } = await db.from('studio_contacts').select('id,name,phone,phones,labels').order('id').range(i, i + 999);
    if (error) throw error;
    for (const c of data || []) for (const p of [c.phone, ...(c.phones || [])]) { const k = phoneKey(p); if (k && !out.has(k)) out.set(k, { id: c.id, name: c.name, labels: c.labels || [] }); }
    if ((data || []).length < 1000) return out;
  }
}
/** Old chats and contacts George asked for when he linked his phone. Quietly: no unread marks, no notifications, no leads, no answers. */
async function linkOld(people: any[], hist: any[]) {
  const book = await phoneBook();
  const add = new Map<string, any>();
  for (const p of people) {
    const num = waNumOf(p?.num), name = clean(p?.name, 80), k = phoneKey(num); if (!num || !name || !k) continue;
    if (!book.has(k)) { book.set(k, { id: 'wa-' + num, name, labels: ['WhatsApp'] }); add.set(num, { id: 'wa-' + num, name, phone: '+' + num, phones: ['+' + num], labels: ['WhatsApp'] }); }
  }
  if (add.size) { const { error } = await db.from('studio_contacts').upsert([...add.values()], { onConflict: 'id', ignoreDuplicates: true }); if (error) throw error; }
  const by = new Map<string, any[]>();
  for (const m of hist) { const num = waNumOf(m?.num); if (num && m.id && +m.ts && /^[a-z]{1,20}$/.test(m.type || '')) by.set(num, [...(by.get(num) || []), m]); }
  if (!by.size) return;
  const ids = [...by.keys()].map(n => 'wc-' + n), { data: have, error: e1 } = await db.from('studio_rows').select('id,data').in('id', ids); if (e1) throw e1;
  const convs = new Map((have || []).map(r => [r.id, r.data as Record<string, any>])), clients = new Map<string, string>();
  for (const c of await rows('client')) for (const p of [c.data.phone, c.data.wa]) { const k = phoneKey(p); if (k) clients.set(k, c.id); }
  const fresh: any[] = [], msgs: any[] = [], touch: [string, Record<string, unknown>][] = [];
  for (const [num, l] of by) {
    const id = 'wc-' + num, had = convs.get(id); if (had?.priv) continue;
    l.sort((a, b) => +a.ts - +b.ts);
    const iso = (m: any) => new Date(+m.ts * 1000).toISOString(), last = l[l.length - 1], at = iso(last), lin = l.filter(m => !m.me).pop(), lout = l.filter(m => m.me).pop();
    const k = phoneKey(num), client = had?.client || clients.get(k) || '', max = (a: any, b: string) => (String(a || '') > b ? a : b);
    const patch: Record<string, unknown> = { ...(lin ? { lastIn: max(had?.lastIn, iso(lin)) } : {}), ...(lout ? { lastOut: max(had?.lastOut, iso(lout)) } : {}) };
    // a chat that went quiet long ago is not "waiting for an answer"
    if (!had?.lastAt || at > had.lastAt) Object.assign(patch, { lastAt: at, last: (last.type === 'text' ? '' : '📎 ') + clean(last.body || last.type, 120), lastDir: last.me ? 'out' : Date.now() - +last.ts * 1000 < 14 * 864e5 ? 'in' : '' });
    if (had) touch.push([id, patch]);
    else fresh.push({ id, kind: 'waconv', deleted: false, data: { phone: '+' + num, name: book.get(k)?.name || clean(l.map(m => m.name).filter(Boolean).pop(), 80), client, ...(client ? {} : { own: true }), old: true, unread: 0, at, ...patch } });
    for (const m of l) msgs.push({ conv: id, dir: m.me ? 'out' : 'in', waid: clean(m.id, 200), type: m.type, body: clean(m.body, 4096), status: m.me ? 'sent' : 'received', by: m.me ? 'Phone' : null, at: iso(m) });
  }
  // the chats first: they say who may see the messages
  if (fresh.length) { const { error } = await db.from('studio_rows').upsert(fresh, { onConflict: 'id', ignoreDuplicates: true }); if (error) throw error; }
  if (msgs.length) { const { error } = await db.from('studio_wa_msgs').upsert(msgs, { onConflict: 'waid', ignoreDuplicates: true }); if (error) throw error; }
  for (let i = 0; i < touch.length; i += 10) await Promise.all(touch.slice(i, i + 10).map(([id, p]) => waSave(id, p)));
}
async function waConv(num: string, name = '', make = true) {
  const id = 'wc-' + num;
  const { data: r } = await db.from('studio_rows').select('data').eq('id', id).maybeSingle();
  if (r) return { id, c: r.data as Record<string, any> };
  if (!make) return { id, c: null };
  const key = phoneKey(num);
  const hit = (await rows('client')).find(c => phoneKey(c.data.wa) === key || phoneKey(c.data.phone) === key);
  if (!hit && !waOn()) { // on George's own linked phone, a person he filed under Family and Friends is not a new lead
    const p = (await phoneBook()).get(key);
    if (p?.labels?.includes('Family and Friends')) { const c: Record<string, any> = { phone: '+' + num, name: p.name || clean(name, 80), client: '', own: true, unread: 0, at: new Date().toISOString() }; await db.from('studio_rows').upsert({ id, kind: 'waconv', data: c, deleted: false }); return { id, c }; }
  }
  const client = hit?.id || await leadFrom({ name: name || '+' + num, phone: '+' + num, src: 'WhatsApp', pref: 'WhatsApp' });
  const c: Record<string, any> = { phone: '+' + num, name: clean(name, 80), client, unread: 0, at: new Date().toISOString() };
  await db.from('studio_rows').upsert({ id, kind: 'waconv', data: c, deleted: false });
  return { id, c };
}
async function waSave(id: string, patch: Record<string, unknown>) {
  const { data: r } = await db.from('studio_rows').select('data').eq('id', id).maybeSingle();
  await db.from('studio_rows').update({ data: { ...(r?.data || {}), ...patch } }).eq('id', id);
}
/** Send one WhatsApp message and keep it in the chat. msg: {text} | {tpl:{name,lang,params}} | {media:{id,type,name,caption}} */
async function waSend(num: string, msg: Record<string, any>, by: string, ref = '', force = false) {
  const conv = await waConv(num);
  const c = conv.c || {};
  if (c.optout && !force) throw new Error('This client replied STOP to WhatsApp messages. They will get messages again only if they write START.');
  if (!waOn()) {
    const l = await linkState();
    if (!l) throw new Error('WhatsApp is not connected yet.');
    if (!l.open) throw new Error('The WhatsApp link on the studio PC is not running. Start it, then try again.');
    if (msg.tpl) throw new Error('Templates need the official connection. Send a normal message.');
    const md = msg.media && /^st:[\w.-]+$/.test(String(msg.media.id)) ? { id: String(msg.media.id), mime: clean(msg.media.mime, 80), name: clean(msg.media.name, 120) } : null;
    if (msg.media && !md) throw new Error('Please add the file again.');
    const type = md ? (['image', 'video', 'audio', 'document'].includes(msg.media.type) ? msg.media.type : 'document') : 'text';
    const t = String((md ? msg.media.caption : msg.text) || '').slice(0, md ? 1000 : 4096), at = new Date().toISOString(); if (!md && !t.trim()) throw new Error('Type a message first.');
    const { error } = await db.from('studio_wa_msgs').insert({ conv: conv.id, dir: 'out', type, body: t, media: md, status: 'queued', by, ref: (msg.bulk ? 'bulk:' : '') + clean(ref, 75) || null, at });
    if (error) throw new Error(error.message);
    await waSave(conv.id, { lastAt: at, last: (md ? '📎 ' : '') + (t || type).slice(0, 120), lastDir: 'out', lastOut: at });
    return null;
  }
  let body: Record<string, unknown>, type = 'text', text = '';
  if (msg.tpl) {
    type = 'template'; text = `[${msg.tpl.name}] ` + (msg.tpl.params || []).join(' · ');
    body = { type: 'template', template: { name: clean(msg.tpl.name, 120), language: { code: clean(msg.tpl.lang, 20) || 'en' }, components: (msg.tpl.params || []).length ? [{ type: 'body', parameters: msg.tpl.params.map((t: string) => ({ type: 'text', text: String(t).slice(0, 1000) })) }] : [] } };
  } else if (msg.media) {
    type = ['image', 'video', 'audio', 'document'].includes(msg.media.type) ? msg.media.type : 'document'; text = clean(msg.media.caption, 1000);
    body = { type, [type]: { id: clean(msg.media.id, 100), ...(text && type !== 'audio' ? { caption: text } : {}), ...(type === 'document' ? { filename: clean(msg.media.name, 120) || 'file' } : {}) } };
  } else {
    text = String(msg.text || '').slice(0, 4096);
    if (!text.trim()) throw new Error('Type a message first.');
    body = { type: 'text', text: { body: text, preview_url: true } };
  }
  if (type !== 'template' && !waWindow(c)) throw Object.assign(new Error('It is more than 24 hours since this client last wrote, so WhatsApp only allows an approved template now. Pick one, or open WhatsApp on your phone.'), { needTpl: true });
  const j = await graph(`/${WA_PHONE_ID}/messages`, { method: 'POST', body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to: num, ...body }) });
  const waid = j?.messages?.[0]?.id || null, at = new Date().toISOString();
  await db.from('studio_wa_msgs').insert({ conv: conv.id, dir: 'out', waid, type, body: text, media: msg.media ? { id: msg.media.id, mime: clean(msg.media.mime, 80), name: clean(msg.media.name, 120) } : null, status: 'sent', by, ref: clean(ref, 80) || null, at });
  await waSave(conv.id, { lastAt: at, last: (type === 'text' ? '' : type === 'template' ? '📋 ' : '📎 ') + text.slice(0, 120), lastDir: 'out', lastOut: at });
  return waid;
}

/* ---------- CRM follow-up sequences: queue the steps that are due, send the approved ones (Africa/Accra = UTC) ---------- */
/** Scheduled campaigns (CRM phase 5): at their time, each client still allowed to get offers goes into Scheduled Messages. */
async function campRun(now: Date, dry = false) {
  const out: string[] = [], iso = now.toISOString();
  const cR = await rows('campaign'), due = cR.map(r => ({ ...r.data, id: r.id }) as any).filter(x => x.status === 'Scheduled' && x.when && String(x.when) <= iso);
  if (!due.length) return out;
  const s = await settings(), sys = (s.system || {}) as Record<string, any>, S = { ...SEQ_DEF, ...(sys.seq || {}) } as Record<string, any>, biz = (s.business || {}).name || 'jOsei Media Hub';
  const [clR, wR, qR] = await Promise.all(['client', 'waconv', 'fuq'].map(k => rows(k)));
  const D = (l: Row[]) => l.map(r => ({ ...r.data, id: r.id })) as any[];
  const convs = D(wR), queue = D(qR), cl = new Map(clR.map(r => [r.id, { ...r.data, id: r.id } as any]));
  const key9 = (p: string) => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; };
  const convOf = (c: any) => convs.find(w => w.client === c.id || (key9(c.wa || c.phone) && key9(w.phone || String(w.id).replace(/^wc-/, '')) === key9(c.wa || c.phone))) || null;
  const offers = (offerDates as any)({ campaigns: cR.map(r => ({ ...r.data, id: r.id })), fuq: queue }), ago = new Date(now.getTime() - 30 * 864e5).toISOString();
  for (const x of due) {
    let made = 0; const skip: Record<string, number> = {};
    const sms = x.chan === 'sms';
    if ((sms || x.direct) && !dry) { // these go out without another look, so only George may have set them up
      const { data: own } = await db.from('studio_rows').select('updated_by').eq('id', x.id).maybeSingle();
      if (!(await staffAll()).some(p => p.access === 'admin' && p.user_id === own?.updated_by)) { const { id: _i, ...b0 } = x; await db.from('studio_rows').update({ data: { ...b0, status: 'Draft', note: 'Only an administrator can schedule this' } }).eq('id', x.id); out.push(`campaign ${clean(x.name, 40)}: not by an administrator`); continue; }
    }
    if (Array.isArray(x.chats)) { // everyone George has a WhatsApp chat with, saved or not: he picked them himself, so no agreement is asked for; STOP, private and "do not contact" still count
      const have = new Set(queue.map(q => q.id));
      const add: any[] = [];
      for (const t of x.chats.slice(0, 2000)) {
        const id = clean(t?.id, 40), w0 = convs.find(v => v.id === id), w = w0 || (x.book && /^wc-\d{11,15}$/.test(id) ? { id, phone: '+' + id.slice(3), name: clean(t.name, 80) } as any : null), c = w0?.client ? cl.get(w0.client) : x.book && w ? [...cl.values()].find(k => key9(k.wa || k.phone) === key9(id)) || null : null;
        const why = !w || !x.direct ? 'No chat' : x.book && w0 && (w0.lastIn || w0.lastOut) ? 'Has a chat already' : w.optout ? 'Wrote STOP' : w.priv ? 'Private chat' : c && (c.dnc === 'Yes' || c.updates === 'No') ? 'Do not contact' : '';
        if (why) { skip[why] = (skip[why] || 0) + 1; continue; }
        const nm = clean(t.nm, 60), qid = ('cq-' + x.id + '-' + id).slice(0, 180); if (have.has(qid)) continue; have.add(qid);
        add.push({ id: qid, kind: 'fuq', deleted: false, data: { client: w.client || '', conv: id, who: clean(w.name || c?.name || w.phone, 80), own: true, seq: 'K', step: 0, key: 'K:' + x.id, label: 'WhatsApp chats: ' + clean(x.name || 'Message', 80), why: 'Sent to your chats', text: (campMessage as any)(x, nm ? { nick: nm } : { anon: true }, biz), promo: true, state: 'approved', made: iso, mode: S.mode, camp: x.id, direct: true, ...(x.book ? { book: true, ord: +t.ord || 1, perDay: Math.min(200, Math.max(1, +x.perDay || 100)) } : {}), ...(x.pic?.id ? { pic: x.pic } : {}) } });
      }
      made = add.length; out.push(`chats ${clean(x.name, 40)}: ${made} queued`);
      if (dry) continue;
      // one still being looked at by another round cannot be added twice: the ids are fixed
      for (let i = 0; i < add.length; i += 200) { const { error } = await db.from('studio_rows').upsert(add.slice(i, i + 200), { onConflict: 'id', ignoreDuplicates: true }); if (error) throw error; }
      if (x.book && made) { const l = await priv('walinkb') || {}; await db.from('studio_private').upsert({ key: 'walinkb', value: { ...l, book: Date.now() + 14 * 864e5 } }); }
      if (x.fast) { const l = await priv('walinkb') || {}; await db.from('studio_private').upsert({ key: 'walinkb', value: { ...l, fast: Date.now() + 20 * 36e5 } }); }
      const { id: _c, ...b1 } = x; await db.from('studio_rows').update({ data: { ...b1, status: 'Queued', queued: made, skipped: skip, queuedAt: iso } }).eq('id', x.id).eq('data->>status', 'Scheduled');
      continue;
    }
    // special wishes are planned months ahead: whoever has agreed to messages by that day gets them
    const ids: string[] = x.everyone ? clR.filter(r => r.data.updates === 'Yes').map(r => r.id) : Array.isArray(x.ids) ? x.ids : [];
    for (const id of ids) {
      const c = cl.get(id); if (!c) { skip['Deleted'] = (skip['Deleted'] || 0) + 1; continue; }
      const madeHere = queue.filter(q => q.client === id && q.promo && String(q.made || '') >= ago).length;
      const why = (campCheck as any)(c, { conv: convOf(c), offers30: Math.max(madeHere, ((offers.get(id) || []) as string[]).filter(a => a >= ago).length), max: S.maxPromo30, chan: sms ? 'sms' : 'wa' });
      if (why) { skip[why] = (skip[why] || 0) + 1; continue; }
      const qid = ('cq-' + x.id + '-' + id).replace(/[^\w:.-]/g, '_').slice(0, 180);
      const data = { client: id, seq: 'K', step: 0, key: 'K:' + x.id, label: 'Campaign: ' + clean(x.name || 'Campaign', 80), why: 'Scheduled campaign', text: (campMessage as any)(x, c, biz), promo: true, state: S.mode === 'auto' || sms || x.direct ? 'approved' : 'pending', made: iso, mode: S.mode, camp: x.id, ...(sms ? { chan: 'sms' } : x.direct ? { direct: true, ...(x.pic?.id ? { pic: x.pic } : {}) } : {}) };
      if (dry) { made++; continue; }
      const { error } = await db.from('studio_rows').insert({ id: qid, kind: 'fuq', data, deleted: false });
      if (!error) { made++; queue.push({ ...data, id: qid }); }
    }
    out.push(`campaign ${clean(x.name, 40)}: ${made} queued${Object.keys(skip).length ? ', left out ' + JSON.stringify(skip) : ''}`);
    if (dry) continue;
    const { id: _id, ...base } = x;
    await db.from('studio_rows').update({ data: { ...base, status: 'Queued', queued: made, skipped: skip, queuedAt: iso } }).eq('id', x.id);
  }
  return out;
}
/** Is WhatsApp unhappy with the messages to the phone book? '' when all is well. */
async function bookTrouble(camp: string) {
  const { data } = await db.from('studio_wa_msgs').select('conv,status,err,at').eq('ref', 'bulk:' + clean(camp, 75)).order('id', { ascending: false }).limit(200);
  const l = (data || []).filter(m => m.status !== 'queued' && !/not on WhatsApp|wrote STOP/i.test(m.err || ''));
  if (l.slice(0, 10).filter(m => m.status === 'failed').length >= 4) return 'Several messages in a row could not be sent';
  const old = l.filter(m => ['sent', 'delivered', 'read'].includes(m.status) && String(m.at) < new Date(Date.now() - 2 * 36e5).toISOString()).slice(0, 40);
  if (old.length >= 20 && old.filter(m => m.status === 'sent').length > old.length * 0.75) return 'Most messages are not arriving';
  const ids = (data || []).map(m => m.conv); let stops = 0;
  for (let i = 0; i < ids.length; i += 50) { const { data: c } = await db.from('studio_rows').select('data').in('id', ids.slice(i, i + 50)); stops += (c || []).filter(r => r.data?.optout).length; }
  return stops >= 5 ? 'Several people wrote STOP' : '';
}
/** Stop a message to many: what the PC has not taken yet stays unsent. */
async function stopCamp(id: string, why: string) {
  const { data: r } = await db.from('studio_rows').select('data').eq('id', id).maybeSingle(), at = new Date().toISOString();
  if (r) await db.from('studio_rows').update({ data: { ...r.data, status: 'Stopped', stoppedAt: at, note: why } }).eq('id', id);
  await db.from('studio_wa_msgs').update({ status: 'failed', err: 'Stopped: ' + why }).eq('status', 'queued').eq('ref', 'bulk:' + clean(id, 75));
  const left = (await rows('fuq')).filter(q => q.data.camp === id && q.data.state === 'approved');
  for (let i = 0; i < left.length; i += 25) await Promise.all(left.slice(i, i + 25).map(q => db.from('studio_rows').update({ data: { ...q.data, state: 'skipped', note: why, at } }).eq('id', q.id).eq('data->>state', 'approved')));
  for (const x of (await staffAll()).filter(p => p.access === 'admin')) await db.from('studio_rows').insert({ id: crypto.randomUUID(), kind: 'notif', deleted: false, data: { to: x.name, title: 'Messages to your Phone book stopped', body: why + '. Nobody else gets one.', ref: '', type: 'wa', at, by: 'jOsei Studio', read: '', arch: '' } });
}
async function seqRun(now: Date, { dry = false, send = true, report = false } = {}) {
  const s = await settings(), sys = (s.system || {}) as Record<string, any>, S = { ...SEQ_DEF, ...(sys.seq || {}) } as Record<string, any>;
  const out: string[] = [], day = now.toISOString().slice(0, 10), hhmm = now.toISOString().slice(11, 16), ago = (n: number) => new Date(now.getTime() - n * 864e5).toISOString();
  const [cR, bR, jR, pR, rR, fR, wR, qR] = await Promise.all(['client', 'booking', 'job', 'payment', 'rate', 'followup', 'waconv', 'fuq'].map(k => rows(k)));
  const { data: rl } = await db.from('studio_rows').select('data').eq('kind', 'remlog').gte('updated_at', ago(30)).limit(5000);
  const D = (l: Row[]) => l.map(r => ({ ...r.data, id: r.id })) as any[];
  const bookings = D(bR), jobs = D(jR), payments = D(pR), rates = D(rR), fus = D(fR), convs = D(wR), queue = D(qR);
  const key9 = (p: string) => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; };
  const convOf = new Map<string, any>(); for (const w of convs) { if (w.client) convOf.set(w.client, w); const k = key9(w.phone || String(w.id).replace(/^wc-/, '')); if (k) convOf.set('p' + k, w); }
  const autoOn = (sys.auto || {}) as Record<string, any>, crmS = sys.crm || {};
  const inHours = (promo: boolean) => promo ? hhmm >= (S.promoFrom || '09:00') && hhmm < (S.promoTo || '19:00') : hhmm >= (S.from || '08:00') && hhmm < (S.to || '20:00');
  let made = 0;
  const want = inHours(false), list: any[] = [];
  if (want || report) for (const r of cR) {
    const c = { ...r.data, id: r.id } as Record<string, any>, ph = key9(c.wa || c.phone);
    const bks = bookings.filter(b => b.client === c.id), ids = new Set(bks.map(b => b.id));
    const st = (clientStats as any)(c, { bookings, jobs, payments, followups: fus, rates, S: sys }, day);
    const owedNow = bks.filter(b => ['Confirmed', 'Rescheduled', 'Completed'].includes(b.status) && /^\d{4}-\d\d-\d\d$/.test(b.sdate || '') && b.sdate <= day)
      .reduce((t, b) => t + Math.max(0, (bookingMoney as any)(b, { rates, payments: payments.filter(p => p.booking === b.id), S: sys }).balance), 0);
    const conv = convOf.get(c.id) || (ph ? convOf.get('p' + ph) : null) || null;
    const crm = (crmOf as any)(c, { bks, st, owedNow, conv, today: day, S: crmS });
    list.push({ c, x: crm, st, owedNow });
    if (!want) continue;
    const q = queue.filter(x => x.client === c.id), sent = new Set(q.map(x => x.key));
    const n7 = q.filter(x => x.state !== 'skipped' && String(x.made || '') >= ago(7)).length + (rl || []).filter((d: any) => key9(d.data?.to) === ph && ph && String(d.data?.at || '') >= ago(7)).length;
    const p30 = q.filter(x => x.promo && x.state !== 'skipped' && String(x.made || '') >= ago(30)).length;
    const handled = fus.some(f => f.client === c.id && f.who && !['Done', 'Cancelled', 'No Response'].includes(f.status));
    const quoteNudged = (rl || []).some((d: any) => /^quote:/.test(String(d.data?.key || '')) && ids.has(String(d.data.key).split(':')[1]) && String(d.data.at || '') >= ago(3));
    const res: any = (seqDue as any)(c, { bks, jobs: jobs.filter(j => ids.has(j.booking)), conv, crm, today: day, S: { ...S, on: { ...SEQ_DEF.on, ...(S.on || {}) } }, sent, n7, p30, handled, autoOn, quoteNudged, info: { biz: (s.business || {}).name || 'jOsei Media Hub', me: S.me || 'George', link: S.link || '' } });
    let room = Math.max(0, S.maxPer7 - n7);
    for (const d of res.due) {
      if (room-- <= 0) break;
      const id = ('sq-' + c.id + '-' + d.key).replace(/[^\w:.-]/g, '_').slice(0, 180);
      const data = { client: c.id, seq: d.seq, step: d.i, key: d.key, label: d.label, why: d.why, text: d.text, promo: d.promo, state: S.mode === 'auto' ? 'approved' : 'pending', made: now.toISOString(), mode: S.mode };
      out.push(`queue ${clean(c.name, 40)}: ${d.label}`);
      if (dry) continue;
      const { error } = await db.from('studio_rows').insert({ id, kind: 'fuq', data, deleted: false });
      if (!error) { made++; queue.push({ ...data, id }); }
    }
  }
  // send what was approved (or queued in automatic mode), inside the sending hours
  // (an SMS campaign was confirmed by George when it was scheduled, so it goes in every mode; at most 80 SMS a round)
  let smsLeft = 80;
  const link = !!(await linkState())?.open;
  // through the QR link everyone gets their own message, one by one: hand over a few a round and keep the rest here, so nobody is lost to the daily limit
  let linkLeft = 0;
  if (link) {
    const [l, { data: wq }] = await Promise.all([priv('walinkb'), db.from('studio_wa_msgs').select('id').eq('status', 'queued').like('ref', 'bulk:%').limit(200)]);
    const waiting = (wq || []).length;
    linkLeft = Math.max(0, Math.min((linkFast(l) ? 30 : 15) - waiting, linkMax(l) - (l.d === today() ? +l.n || 0 : 0) - waiting));
  }
  // the phone book goes last, in its own order (clients and family first), a set number a day, and stops by itself at the first sign of trouble
  const bookLeft = new Map<string, number>();
  if (send && link && !dry && inHours(true)) for (const id of new Set(queue.filter(q => q.book && q.state === 'approved').map(q => q.camp))) {
    const why = await bookTrouble(id);
    if (why) { await stopCamp(id, why); queue.forEach(q => { if (q.camp === id && q.state === 'approved') q.state = 'skipped'; }); out.push(`phone book stopped: ${why}`); continue; }
    const l = queue.filter(q => q.camp === id); bookLeft.set(id, (l.find(q => q.perDay)?.perDay || 100) - l.filter(q => ['sent', 'sending', 'failed'].includes(q.state) && String(q.at || '').slice(0, 10) === day).length);
  }
  queue.sort((a, b) => (+a.ord || 0) - (+b.ord || 0));
  if (send) for (const q of queue.filter(q => q.state === 'approved' && (q.chan === 'sms' || q.direct || S.mode !== 'manual'))) {
    if (!inHours(!!q.promo)) continue;
    if (q.book && !((bookLeft.get(q.camp) || 0) > 0)) continue;
    if (q.chan === 'sms' && smsLeft-- <= 0) continue;
    const c = ((cR.find(r => r.id === q.client) || {}) as Row).data || {} as Record<string, any>, to = q.conv ? waNumOf(String(q.conv).slice(3)) : intl(c.wa || c.phone || '');
    const conv = q.conv ? convs.find(w => w.id === q.conv) : convOf.get(q.client) || (to ? convOf.get('p' + key9(to)) : null);
    const stop = !to ? 'No phone number' : q.book && conv && (conv.lastIn || conv.lastOut) ? 'Has a chat already' : q.book && !conv ? (c.dnc === 'Yes' || c.updates === 'No' ? 'Opted out' : '') : q.conv ? (!conv || conv.priv ? 'Private chat' : conv.optout || c.dnc === 'Yes' || c.updates === 'No' ? 'Opted out' : '') : c.dnc === 'Yes' || c.updates === 'No' || conv?.optout ? 'Opted out' : q.promo && c.updates !== 'Yes' ? 'No consent for offers'
      : ['A', 'B'].includes(q.seq) && [c.lastHeard, c.lastIn, conv?.lastIn].some(v => v && String(v) > String(q.made)) ? 'They replied after it was queued' : '';
    const { id: _id, ...base } = q;
    const upd = async (patch: Record<string, unknown>) => { out.push(`${q.key}: ${patch.state || ''} ${patch.note || ''}`); if (!dry) await db.from('studio_rows').update({ data: { ...base, ...patch } }).eq('id', q.id); };
    if (stop) { await upd({ state: 'skipped', note: stop, at: now.toISOString() }); continue; }
    if (q.chan === 'sms' || q.direct) {
      if (dry) { out.push(`${q.key}: ${q.chan === 'sms' ? 'SMS' : 'WhatsApp'}`); continue; }
      const tplD = ((sys.wa || {}).auto || {}).seq || {}, free = waOn() ? !!(conv && waWindow(conv)) : link;
      if (q.book && !link) continue; // only through George's own linked phone
      if (q.chan !== 'sms' && !free && !(waOn() && tplD.tpl)) { if (q.note !== 'Waiting for WhatsApp') await upd({ note: 'Waiting for WhatsApp' }); continue; }
      if (q.chan !== 'sms' && !waOn() && linkLeft-- <= 0) continue;
      // claimed first, so two rounds at the same moment can never text someone twice
      const { data: mine } = await db.from('studio_rows').update({ data: { ...base, state: 'sending', at: now.toISOString() } }).eq('id', q.id).eq('data->>state', 'approved').select('id');
      if (!mine?.length) continue;
      if (q.book) bookLeft.set(q.camp, (bookLeft.get(q.camp) || 0) - 1);
      try {
        // a personal chat, not a new lead, unless this is a client
        if (q.book && !conv) await db.from('studio_rows').upsert({ id: q.conv, kind: 'waconv', deleted: false, data: { phone: '+' + to, name: clean(q.who, 80), client: q.client || '', ...(q.client ? {} : { own: true }), unread: 0, at: now.toISOString() } }, { onConflict: 'id', ignoreDuplicates: true });
        if (q.chan === 'sms') await sendSMS(to, q.text);
        else if (q.pic && !free) throw new Error('A picture can only go to someone who wrote in the last 24 hours');
        else await waSend(to, q.pic ? { media: { ...q.pic, caption: q.text }, bulk: true } : free ? { text: q.text, bulk: true } : { tpl: { name: tplD.tpl, lang: tplD.lang || 'en', params: waParams(tplD.params || [], q.text, (s.business || {}).name || '') } }, 'Campaign', q.camp || '');
        await upd({ state: 'sent', via: q.chan === 'sms' ? 'SMS' : 'WhatsApp', note: '', at: now.toISOString() });
      }
      catch (e) { await upd({ state: 'failed', note: clean((e as Error).message, 200), at: now.toISOString() }); }
      continue;
    }
    if (S.test) { await upd({ state: 'test', note: 'Test mode: not sent', at: now.toISOString() }); continue; }
    const wcfg = ((sys.wa || {}).auto || {}).seq || {};
    try {
      if (waOn() && conv && waWindow(conv)) { await waSend(to, { text: q.text }, 'Follow-up sequence', q.client); await upd({ state: 'sent', via: 'WhatsApp', at: now.toISOString() }); continue; }
      if (waOn() && wcfg.tpl) { await waSend(to, { tpl: { name: wcfg.tpl, lang: wcfg.lang || 'en', params: waParams(wcfg.params || [], q.text, (s.business || {}).name || '') } }, 'Follow-up sequence', q.client); await upd({ state: 'sent', via: 'WhatsApp template', at: now.toISOString() }); continue; }
      if (link && linkLeft-- <= 0) continue;
      if (link) { await waSend(to, { text: q.text, bulk: true }, 'Follow-up sequence', q.client); await upd({ state: 'sent', via: 'WhatsApp', at: now.toISOString() }); continue; }
      if (S.sms) { await sendSMS(to, q.text); await upd({ state: 'sent', via: 'SMS', at: now.toISOString() }); continue; }
      if (q.note !== 'Waiting for WhatsApp') await upd({ note: 'Waiting for WhatsApp' });
    } catch (e) { await upd({ state: 'failed', note: clean((e as Error).message, 200), at: now.toISOString() }); }
  }
  // the 8 am opportunity report: the same figures as the Follow-Up Centre
  let rep: any = null;
  if (report) {
    const sd = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d || '') && (now.getTime() - Date.parse(d)) / 864e5 <= 365;
    const done = bookings.filter(b => b.status === 'Completed' && sd(b.sdate)).map(b => (bookingMoney as any)(b, { rates, payments: payments.filter(p => p.booking === b.id), S: sys }).total).filter((v: number) => v > 0);
    const avgJob = done.length ? done.reduce((a: number, b: number) => a + b, 0) / done.length : 1500;
    rep = { list, bookings, items: (fuToday as any)(list, { followups: fus, convs, today: day }), S: (fuStats as any)(list, { followups: fus, convs, bookings, payments, today: day, avgJob }) };
  }
  return { report: rep, out, made, waiting: queue.filter(q => q.state === 'pending').length, mode: S.mode, test: !!S.test };
}

/* ---------- leads: anyone who leaves their details becomes a lead (a client record with a stage) ---------- */
const VID = /^[0-9a-f-]{20,40}$/i;
/** Mark a client as a (new) lead. A client already in follow-up keeps their stage, and we note we heard from them. */
async function markLead(id: string, l: { src: string; interest?: string; edate?: string; loc?: string; pref?: string; offers?: boolean; vid?: string; extra?: Record<string, unknown> }) {
  const { data: r } = await db.from('studio_rows').select('data').eq('id', id).maybeSingle();
  const c = (r?.data || {}) as Record<string, any>, now = new Date().toISOString();
  const open = LEAD_OPEN.includes(c.stage);
  const d: Record<string, unknown> = { ...c, ...(l.extra || {}), lastHeard: now };
  if (!open) Object.assign(d, { stage: 'New Lead', leadAt: now, leadSrc: l.src, fuStop: '' });
  if (l.interest) d.interest = String(l.interest).slice(0, 160);
  if (l.edate && /^\d{4}-\d\d-\d\d$/.test(l.edate)) d.edate = l.edate;
  if (l.loc) d.evloc = String(l.loc).slice(0, 160);
  if (l.pref) d.pref = l.pref;
  if (l.offers && !c.updates) d.updates = 'Yes';
  await db.from('studio_rows').update({ data: d }).eq('id', id);
  if (l.vid && VID.test(l.vid)) await db.from('studio_rows').update({ data: { ...(((await db.from('studio_rows').select('data').eq('id', 'wv-' + l.vid).maybeSingle()).data?.data) || {}), client: id } }).eq('id', 'wv-' + l.vid);
}
/** Find the client by phone (or email), or add them; then mark them as a lead. Returns the client id. */
async function leadFrom(l: { name: string; phone: string; email?: string; src: string; interest?: string; edate?: string; loc?: string; pref?: string; offers?: boolean; vid?: string; extra?: Record<string, unknown> }) {
  const key = phoneKey(l.phone), em = String(l.email || '').trim().toLowerCase();
  if (!key && !em) return '';
  const clients = await rows('client');
  const hit = clients.find(c => (key && (phoneKey(c.data.phone) === key || phoneKey(c.data.wa) === key)) || (em && String(c.data.email || '').trim().toLowerCase() === em));
  const id = hit?.id || await insert('client', { code: nextCode(clients, 'CL-'), name: clean(l.name, 80) || 'Website visitor', phone: clean(l.phone, 30), email: clean(l.email, 120), ctype: 'Individual', source: l.src, pref: l.pref || 'WhatsApp', active: 'Active', added: today() });
  await markLead(id, l);
  return id;
}
const PREFS = ['WhatsApp', 'Call', 'SMS', 'Email'];
async function settings() {
  const { data } = await db.from('studio_settings').select('data').eq('id', 1).maybeSingle();
  return (data?.data ?? {}) as Record<string, any>;
}
const monYear = (d: string) => (/^\d{4}-\d\d/.test(d || '') ? new Date(d.slice(0, 7) + '-15').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '');

/* ---------- Google Drive from the server (same connection George made under Settings) ---------- */
let gTok: { token: string; exp: number } | null = null;
async function driveToken() {
  if (gTok && Date.now() < gTok.exp - 120_000) return gTok.token;
  const [{ data: g }, { data: c }] = await Promise.all([db.from('studio_private').select('value').eq('key', 'google').maybeSingle(), db.from('studio_private').select('value').eq('key', 'drive').maybeSingle()]);
  const cfg = (g?.value || {}) as any, conn = (c?.value || {}) as any;
  if (!cfg.clientId || !cfg.secret || !conn.refresh) throw new Error('Uploads are not set up yet. Please WhatsApp us.');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.secret, refresh_token: conn.refresh, grant_type: 'refresh_token' }) });
  const j = await r.json();
  if (!r.ok) throw new Error('Uploads are not available right now. Please WhatsApp us.');
  gTok = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return gTok.token;
}

/* ---------- online payments through Paystack (MoMo and card, GH₵) ----------
   George saves his Paystack secret key under Settings (it stays in studio_private).
   Money is worked out here, never trusted from the page. Each Paystack reference is recorded
   once (row 'pl:<ref>'), whether it arrives by the page coming back or by Paystack's webhook. */
async function priv(key: string) { const { data } = await db.from('studio_private').select('value').eq('key', key).maybeSingle(); return ((data?.value || {}) as Record<string, any>); }
// a client page token (#me/<tok>, and the key to a website account): 28 random letters and digits, as the app makes them
const newTok = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 28); };
async function psKey() { const { data } = await db.from('studio_private').select('value').eq('key', 'paystack').maybeSingle(); return String((data?.value as any)?.secret || ''); }
async function ps(path: string, init: RequestInit = {}) {
  const key = await psKey();
  if (!key) throw new Error('Online payment is not set up yet. Please pay by MoMo or WhatsApp us.');
  const r = await fetch('https://api.paystack.co' + path, { ...init, headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.status) throw new Error('Paystack said: ' + (j.message || r.status));
  return j.data;
}
const BACK_OK = /^(https:\/\/joseimediahub\.github\.io\/josei-studio\/|http:\/\/localhost:\d+\/)/;
async function bookingMoneyOf(id: string) {
  const { data: bk } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'booking').eq('deleted', false).maybeSingle();
  if (!bk) return null;
  const s = await settings();
  const pays = (await rows('payment')).filter(p => p.data.booking === bk.id).map(p => p.data);
  const rates = (await rows('rate')).map(r => r.data);
  return { bk, m: bookingMoney({ ...bk.data, id: bk.id }, { rates, payments: pays, S: s.system || {} }) };
}
/** What can be paid, and how much: booking deposit/balance, a print order, or digital photos. */
async function payable(b: Record<string, any>) {
  const what = clean(b.for, 10);
  if (what === 'booking') {
    const x = UUID.test(clean(b.id, 40)) ? await bookingMoneyOf(clean(b.id, 40)) : null;
    if (!x || ['Cancelled', 'Lost'].includes(x.bk.data.status)) throw new Error('This payment link is not valid. Please WhatsApp us.');
    const dep = Math.max(0, x.m.depReq - x.m.paid);
    const amount = b.part === 'deposit' && dep > 0 ? dep : x.m.balance;
    if (!(amount > 0)) throw new Error('Nothing is owed on this booking. Thank you!');
    const { data: cl } = await db.from('studio_rows').select('data').eq('id', x.bk.data.client || '00000000-0000-0000-0000-000000000000').maybeSingle();
    // an optional tip, only with the final balance (Fotostudio-style "tips on invoices")
    const isBal = !(b.part === 'deposit' && dep > 0), sys = (await settings()).system || {};
    const tip = isBal && ![false, 'No'].includes(sys.tips) ? Math.max(0, Math.min(5000, Math.round(amount * 0.5), Math.round(+b.tip || 0))) : 0;
    return { amount: amount + tip, label: `${isBal ? 'Balance' : 'Deposit'} for ${x.bk.data.code} (${x.bk.data.service || 'booking'})${tip ? ` + GH₵ ${tip} tip` : ''}`, meta: { for: 'booking', id: x.bk.id, ...(tip ? { tip } : {}) }, email: cl?.data?.email || '' };
  }
  if (what === 'order') {
    const { data: o } = await db.from('studio_rows').select('id,data').eq('id', clean(b.id, 40)).eq('kind', 'order').eq('deleted', false).maybeSingle();
    // from checkout (the visitor id) or later from the tracking page (the random tracking code in the client's SMS)
    const tc = clean(b.t, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!o || !((o.data.vid && o.data.vid === clean(b.v, 40)) || (tc.length >= 6 && o.data.track === tc))) throw new Error('This order was not found.');
    if (o.data.status === 'Cancelled') throw new Error('This order was cancelled. Please WhatsApp us.');
    const amount = Math.round(((+o.data.total || 0) - (+o.data.paid || 0)) * 100) / 100;
    if (!(amount > 0)) throw new Error('This order is already paid. Thank you!');
    return { amount, label: `${o.data.book || o.data.pbook ? "Photobook" : o.data.frame || o.data.frames ? "Frame order" : "Print order"} ${o.data.code}`, meta: { for: 'order', id: o.id }, email: o.data.email || '' };
  }
  if (what === 'photos') {
    const { data: gr } = await db.from('studio_rows').select('id,data').eq('kind', 'gallery').eq('deleted', false).eq('data->>slug', clean(b.s, 24)).limit(1).maybeSingle();
    const price = +(gr?.data?.dprice || 0), vid = clean(b.v, 40);
    if (!gr || !(price > 0) || !/^[a-z0-9-]{8,40}$/i.test(vid)) throw new Error('These photos are not for sale.');
    const have = new Set((gr.data.sets || []).flatMap((x: any) => (x.files || []).filter((f: any) => !f.v).map((f: any) => f.id)));
    const asked = await Promise.all((Array.isArray(b.ids) ? b.ids.slice(0, 2000) : []).map(async (x: unknown) => (TOK.test(String(x)) ? await idOf(String(x)) : String(x))));
    const ids = [...new Set(asked.filter((x: string) => have.has(x)))].slice(0, 500);
    if (!ids.length) throw new Error('Please choose the photos first.');
    const all = +(gr.data.dall || 0), amount = all > 0 && ids.length * price >= all ? all : ids.length * price;
    return { amount, label: `${ids.length} digital photo${ids.length === 1 ? '' : 's'} from ${gr.data.title || 'your gallery'}`, meta: { for: 'photos', id: gr.id, vid, ids }, email: '' };
  }
  if (what === 'kitty') {
    const x = UUID.test(clean(b.id, 40)) ? await bookingMoneyOf(clean(b.id, 40)) : null;
    if (!x || ['Cancelled', 'Lost'].includes(x.bk.data.status) || x.bk.data.kitty !== 'Yes') throw new Error('This group kitty is closed. Please WhatsApp us.');
    const amount = Math.round(+b.amount || 0), name = clean(b.name, 60);
    if (!name) throw new Error('Please add your name.');
    if (!(amount >= 5)) throw new Error('Please choose an amount (from GH₵ 5).');
    if (amount > x.m.balance) throw new Error(x.m.balance > 0 ? `Only ${x.m.balance} is left to collect.` : 'The kitty is complete. Thank you!');
    return { amount, label: `Group kitty for ${x.bk.data.code} (${x.bk.data.kittyFor || x.bk.data.service || 'a session'})`, meta: { for: 'booking', id: x.bk.id, kname: name, kmsg: clean(b.msg, 200) }, email: '' };
  }
  if (what === 'plink') {
    const L = await plinkOf(clean(b.id, 40));
    if (!L) throw new Error('This payment link is closed. Please WhatsApp us.');
    const name = clean(b.name, 60), phone = clean(b.phone, 30), r = plinkPrice(L.data, b);
    if (!name || phone.replace(/\D/g, '').length < 9) throw new Error('Please add your name and phone number.');
    if (r.error) throw new Error(r.error);
    return { amount: r.amount, label: `${clean(L.data.title, 80)}${r.qty > 1 ? ' × ' + r.qty : ''}`, meta: { for: 'plink', id: L.id, qty: r.qty, pname: name, pphone: phone, pnote: clean(b.note, 300) }, email: '' };
  }
  if (what === 'gift') {
    const { data: g } = await db.from('studio_rows').select('id,data').eq('id', clean(b.id, 40)).eq('kind', 'gift').eq('deleted', false).maybeSingle();
    if (!g || g.data.status !== 'Unpaid') throw new Error('This gift voucher is already paid, or was not found.');
    return { amount: +g.data.amount, label: `Gift voucher for ${g.data.to || 'someone special'}`, meta: { for: 'gift', id: g.id }, email: g.data.email || '' };
  }
  throw new Error('Unknown payment.');
}
/** Reusable payment links (#buy/<id>), like Pixieset's: a fixed price (with a quantity) or an amount the client chooses. */
async function plinkOf(id: string) {
  if (!UUID.test(id)) return null;
  const { data: L } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'paylink').eq('deleted', false).maybeSingle();
  if (!L || L.data.active === 'No' || (+L.data.limit > 0 && (+L.data.sold || 0) >= +L.data.limit)) return null;
  return L;
}
function plinkPrice(L: any, b: any) {
  if (L.ptype === 'free') {
    const lo = Math.max(1, +L.min || 1), hi = +L.max > 0 ? +L.max : 100000, amount = Math.round((+b.amount || 0) * 100) / 100;
    if (!(amount >= lo && amount <= hi)) return { error: `Please choose an amount from GH₵ ${lo}${+L.max > 0 ? ' to GH₵ ' + hi : ''}.`, amount: 0, qty: 1 };
    return { amount, qty: 1 };
  }
  const price = +L.amount || 0, most = L.qty === 'Yes' ? Math.max(1, Math.min(50, +L.maxQty || 10)) : 1;
  const left = +L.limit > 0 ? Math.max(0, +L.limit - (+L.sold || 0)) : most;
  const qty = Math.max(1, Math.min(most, left, Math.round(+b.qty || 1)));
  if (!(price > 0)) return { error: 'This payment link has no price yet.', amount: 0, qty };
  return { amount: Math.round(price * qty * 100) / 100, qty };
}
const plinkPublic = (id: string, L: any) => ({ id, title: clean(L.title, 100), about: clean(L.about, 1000), ptype: L.ptype === 'free' ? 'free' : 'fixed', amount: +L.amount || 0, min: Math.max(1, +L.min || 1), max: +L.max || 0,
  sugg: String(L.sugg || '').split(/[,\s]+/).map(Number).filter(x => x > 0).slice(0, 6), qty: L.qty === 'Yes', maxQty: Math.max(1, Math.min(50, +L.maxQty || 10)),
  left: +L.limit > 0 ? Math.max(0, +L.limit - (+L.sold || 0)) : null, cover: clean(L.cover, 300), btn: clean(L.btn, 40), ask: clean(L.ask, 100) });
/** A paid gift voucher becomes a one-time GH₵ coupon (works on bookings and prints) and is counted as money in. */
async function giftIssue(id: string, g: any, how: string, ref: string) {
  const cps = await rows('coupon');
  const cp = await insert('coupon', { code: nextCode(cps, 'CP-', 3), ccode: g.gcode, type: 'amt', value: +g.amount, where: 'all', max: 1, uses: 0, active: 'Yes', expires: g.expires || '', notes: `Gift voucher from ${g.from || 'a client'} to ${g.to || ''}`, gift: id });
  await db.from('studio_rows').update({ data: { ...g, status: 'Paid', paidAt: new Date().toISOString(), method: how, ref, coupon: cp } }).eq('id', id);
  const pays = await rows('payment');
  await insert('payment', { code: nextCode(pays, 'RC-'), booking: '', date: today(), amount: +g.amount, method: how, ref, recv: 'Online', notes: `Gift voucher ${g.gcode} (${g.from || ''} → ${g.to || ''})` });
}
async function recordPay(tx: any) {
  if (!tx || tx.status !== 'success' || tx.currency !== 'GHS') return { ok: false };
  const ref = clean(tx.reference, 80), amount = Math.round(+tx.amount) / 100, meta = tx.metadata || {};
  const { error: dupe } = await db.from('studio_rows').insert({ id: 'pl:' + ref, kind: 'paylog', data: { ref, amount, meta, at: new Date().toISOString(), channel: clean(tx.channel, 30) }, deleted: false });
  if (dupe) return { ok: true, amount, again: true }; // already recorded
  const how = tx.channel === 'mobile_money' ? 'MoMo (Paystack)' : tx.channel === 'card' ? 'Card (Paystack)' : 'Paystack';
  if (meta.for === 'booking') {
    const pays = await rows('payment');
    const tip = Math.max(0, Math.min(amount, +meta.tip || 0));
    if (tip) {
      const { data: tb } = await db.from('studio_rows').select('data').eq('id', meta.id).maybeSingle();
      await insert('payment', { code: nextCode(pays, 'RC-'), booking: '', date: today(), amount: tip, method: how, ref: ref + '-TIP', recv: 'Online', tip: true, notes: `Tip with the balance for ${tb?.data?.code || 'a booking'}. Thank you!` });
      pays.push({ id: '', data: { code: nextCode(pays, 'RC-') } } as any);
    }
    await insert('payment', { code: nextCode(pays, 'RC-'), booking: meta.id, date: today(), amount: amount - tip, method: how, ref, recv: 'Online', notes: meta.kname ? `Group kitty: ${clean(meta.kname, 60)}${meta.kmsg ? ' (' + clean(meta.kmsg, 200) + ')' : ''}` : 'Paid online through Paystack', ...(meta.kname ? { kname: clean(meta.kname, 60), kmsg: clean(meta.kmsg, 200) } : {}) });
    // Pixsilos-style automation: once the deposit is in, the booking is Confirmed and gets its job.
    const x = await bookingMoneyOf(meta.id);
    if (x && ['New Enquiry', 'Quote Sent', 'Awaiting Deposit'].includes(x.bk.data.status) && x.m.paid >= x.m.depReq) {
      await db.from('studio_rows').update({ data: { ...x.bk.data, status: 'Confirmed' } }).eq('id', x.bk.id);
      const jobs = await rows('job');
      if (!jobs.some(j => j.data.booking === x.bk.id)) await insert('job', { code: nextCode(jobs, 'JB-'), booking: x.bk.id, status: 'Confirmed', prio: 'Normal', photog: x.bk.data.staff || '' });
    }
  } else if (meta.for === 'order') {
    const { data: o } = await db.from('studio_rows').select('id,data').eq('id', meta.id).maybeSingle();
    if (o) { const paid = Math.round(((+o.data.paid || 0) + amount) * 100) / 100; await db.from('studio_rows').update({ data: { ...o.data, paid, method: how, ref, status: paid >= +o.data.total && ['New', 'Confirmed'].includes(o.data.status) ? 'Paid' : o.data.status } }).eq('id', o.id); }
  } else if (meta.for === 'plink') {
    const { data: L } = await db.from('studio_rows').select('id,data').eq('id', meta.id).maybeSingle();
    const pays = await rows('payment'), qty = Math.max(1, +meta.qty || 1);
    await insert('payment', { code: nextCode(pays, 'RC-'), booking: '', date: today(), amount, method: how, ref, recv: 'Online', plink: meta.id, pname: clean(meta.pname, 60), pphone: clean(meta.pphone, 30),
      notes: `${clean(L?.data?.title, 80) || 'Payment link'}${qty > 1 ? ' × ' + qty : ''} · ${clean(meta.pname, 60)} (${clean(meta.pphone, 30)})${meta.pnote ? ' · ' + clean(meta.pnote, 300) : ''}` });
    if (L) await db.from('studio_rows').update({ data: { ...L.data, sold: (+L.data.sold || 0) + qty, total: Math.round(((+L.data.total || 0) + amount) * 100) / 100 } }).eq('id', L.id);
    const s = await settings(), to2 = String(s.business?.notifyPhone || '').trim();
    if (to2) await sendSMS(intl(to2), `jOsei Studio: ${clean(meta.pname, 60)} paid GH₵ ${amount} for ${clean(L?.data?.title, 60) || 'a payment link'}${qty > 1 ? ' × ' + qty : ''}. Phone ${clean(meta.pphone, 30)}.`).catch(() => {});
  } else if (meta.for === 'gift') {
    const { data: g } = await db.from('studio_rows').select('id,data').eq('id', meta.id).maybeSingle();
    if (g && g.data.status === 'Unpaid') await giftIssue(g.id, g.data, how, ref);
  } else if (meta.for === 'photos') {
    const sid = 'gs-' + meta.id;
    const { data: sr } = await db.from('studio_rows').select('data').eq('id', sid).maybeSingle();
    const st = (sr?.data || { views: 0, fav: {} }) as Record<string, any>;
    st.bought = st.bought || {};
    st.bought[meta.vid] = [...new Set([...(st.bought[meta.vid] || []), ...(meta.ids || [])])];
    st.sales = [...(st.sales || []), { vid: meta.vid, n: (meta.ids || []).length, amount, ref, at: new Date().toISOString(), email: clean(tx.customer?.email, 120) }].slice(-500);
    await db.from('studio_rows').upsert({ id: sid, kind: 'gstat', data: st, deleted: false });
  }
  return { ok: true, amount };
}

/* ---------- the assistant answers clients (Settings on the WhatsApp page; off until George switches it on) ---------- */
/** A chat needs a person: mark it, keep the assistant quiet for a while, and tell the office (or whoever has the chat). */
async function waNeeds(id: string, c: Record<string, any>, why: string, draft = '', hours = 12) {
  const at = new Date();
  await waSave(id, { needs: clean(why, 200), needsAt: at.toISOString(), draft: keepLines(draft, 3000), aiUntil: new Date(at.getTime() + hours * 36e5).toISOString() });
  const who = c.assigned ? [c.assigned] : (await staffAll()).filter(x => ['admin', 'secretary'].includes(x.access)).map(x => x.name);
  for (const n of who) await db.from('studio_rows').insert({ id: crypto.randomUUID(), kind: 'notif', deleted: false, data: { to: n, title: `${c.name || c.phone || 'A client'} needs you on WhatsApp`, body: clean(why, 200), ref: id, type: 'wa', prio: 'high', at: at.toISOString(), by: 'jOsei Studio', read: '', arch: '' } });
}
/** A person answered: the chat no longer waits, and the assistant stays quiet for the hours set. */
async function waPersonOn() {
  const S = { ...WAAI_DEF, ...(((await settings()).system || {}).waai || {}) } as Record<string, any>;
  return { needs: '', draft: '', aiUntil: new Date(Date.now() + Math.max(1, +S.pauseH || 12) * 36e5).toISOString() };
}
async function waAnswer(id: string, num: string, msg: { waid: string; type: string; body: string; at: string }) {
  const S = { ...WAAI_DEF, ...(((await settings()).system || {}).waai || {}) } as Record<string, any>;
  if (S.mode !== 'draft' && S.mode !== 'auto') return;
  await new Promise(r => setTimeout(r, 7000)); // people often send two or three short messages: answer them together
  const load = async () => (await db.from('studio_rows').select('data').eq('id', id).maybeSingle()).data?.data as Record<string, any> | undefined;
  const newest = async () => (await db.from('studio_wa_msgs').select('waid').eq('conv', id).order('at', { ascending: false }).order('id', { ascending: false }).limit(1).maybeSingle()).data?.waid;
  if (await newest() !== msg.waid) return; // something newer came in, or a person already answered
  const c = await load(); if (!c || c.own) return; // George's personal chats are never answered
  const auto = S.mode === 'auto', first = clean(String(c.name || '').split(' ')[0], 40), pause = Math.max(1, +S.pauseH || 12);
  const hold = async (why: string, draft = '') => {
    if (auto) await waSend(num, { text: holdReply(first) }, 'AI assistant').catch(() => {});
    await waNeeds(id, c, why, draft, pause);
  };
  if (S.who === 'known') { // only people already saved as clients (not someone who became a lead by writing just now)
    const { data: cr } = c.client ? await db.from('studio_rows').select('data').eq('id', c.client).maybeSingle() : { data: null };
    if (!cr?.data || (cr.data.leadSrc === 'WhatsApp' && cr.data.stage === 'New Lead')) return;
  }
  const skip = (waAiSkip as any)(c, S, msg);
  if (skip === 'person') return hold(msg.body && ['text', 'button', 'interactive'].includes(msg.type) ? 'The assistant has answered them many times today' : `They sent a ${msg.type === 'audio' ? 'voice note' : msg.type}`);
  if (skip) return;
  if (!await allow('waai', Math.max(1, +S.maxDay || 150), 86400_000)) return hold('The assistant reached its daily limit');
  let r: any;
  try {
    const { data: ms } = await db.from('studio_wa_msgs').select('at,dir,body,type').eq('conv', id).order('at', { ascending: false }).limit(30);
    const res = await fetch(Deno.env.get('SUPABASE_URL') + '/functions/v1/studio-ai', { method: 'POST', headers: { 'content-type': 'application/json', 'x-inside': String((await priv('cron')).secret || '') },
      body: JSON.stringify({ action: 'reply', chat: (replyChat as any)((ms || []).reverse()), first, know: S.know, bot: S.name }), signal: AbortSignal.timeout(100_000) });
    r = await res.json(); if (!res.ok) throw new Error(r.error || 'no answer');
  } catch (e) { console.error('wa ai', (e as Error).message); return hold('The assistant could not answer: ' + (e as Error).message); }
  // while it was thinking: did the client write again, a person answer, or someone pause it?
  const c2 = await load();
  if (!c2 || await newest() !== msg.waid || (waAiSkip as any)(c2, S, { ...msg, at: '' })) return;
  if (!auto) { await waSave(id, { draft: keepLines(r.draft || r.reply, 3000), ...(r.handover ? { needs: clean(r.why, 200), needsAt: new Date().toISOString() } : {}) }); return; }
  try { await waSend(num, { text: r.reply }, 'AI assistant'); } catch (e) { return waNeeds(id, c, 'The answer could not be sent: ' + (e as Error).message, r.reply, pause); }
  const d = today();
  await waSave(id, { aiDay: { d, n: (c2.aiDay?.d === d ? +c2.aiDay.n || 0 : 0) + 1 } });
  if (r.handover) await waNeeds(id, c, r.why, r.draft, pause);
}

const privChat = async (num: string) => !!(await db.from('studio_rows').select('data').eq('id', 'wc-' + num).maybeSingle()).data?.data?.priv;
/** What the PC may take now: ordinary answers at once, campaign messages one by one. Taken messages are claimed, so none goes twice. */
async function linkOutbox() {
  const { data: q } = await db.from('studio_wa_msgs').select('id,conv,type,body,media,ref,at').eq('dir', 'out').eq('status', 'queued').order('at').limit(300);
  if (!q?.length) return [];
  const old = new Date(Date.now() - 12 * 36e5).toISOString(), out: { row: number; num: string; text: string; media?: Record<string, string> }[] = [];
  const isBulk = (m: any) => String(m.ref || '').startsWith('bulk:');
  const pick = q.filter(m => !isBulk(m)).slice(0, 5), b = q.find(isBulk);
  if (b) {
    const l = await priv('walinkb') || {}, d = today(), n = l.d === d ? +l.n || 0 : 0;
    if (n < linkMax(l) && Date.now() - (+l.last || 0) >= (String(b.ref).startsWith('bulk:pb-') ? 25_000 + (+l.gap || 25_000) : linkFast(l) ? +l.gap || 25_000 : LINK_GAP)) { pick.push(b); await db.from('studio_private').upsert({ key: 'walinkb', value: { ...l, d, n: n + 1, last: Date.now(), gap: 20_000 + Math.floor(Math.random() * 10_000) } }); }
  }
  for (const m of q.filter(m => String(m.at) < old)) await db.from('studio_wa_msgs').update({ status: 'failed', err: 'Not sent within 12 hours' }).eq('id', m.id).eq('status', 'queued');
  for (const m of pick) {
    if (String(m.at) < old) continue;
    const { data: c } = await db.from('studio_rows').select('data').eq('id', m.conv).maybeSingle();
    if (isBulk(m) && c?.data?.optout) { await db.from('studio_wa_msgs').update({ status: 'failed', err: 'They wrote STOP' }).eq('id', m.id); continue; }
    const { data: got } = await db.from('studio_wa_msgs').update({ status: 'sending' }).eq('id', m.id).eq('status', 'queued').select('id');
    if (!got?.length) continue;
    let media: Record<string, string> | undefined;
    if (m.media?.id) {
      const { data: u } = await db.storage.from('wa-media').createSignedUrl(String(m.media.id).slice(3), 600);
      if (!u?.signedUrl) { await db.from('studio_wa_msgs').update({ status: 'failed', err: 'The file is no longer there' }).eq('id', m.id); continue; }
      media = { url: u.signedUrl, type: m.type, mime: m.media.mime || '', name: m.media.name || '' };
    }
    out.push({ row: m.id, num: String(m.conv).slice(3), text: m.body || '', ...(media ? { media } : {}) });
  }
  return out;
}

/** The next people of the phone book for the PC to look up on WhatsApp. Nothing while messages to many people are still going out. */
async function checkNext(k: any) {
  if (!k?.check?.on) return [];
  const [{ data: a }, { data: w }] = await Promise.all([db.from('studio_rows').select('id').eq('kind', 'fuq').eq('data->>state', 'approved').eq('data->>direct', 'true').is('data->>book', null).limit(1), db.from('studio_wa_msgs').select('id').eq('status', 'queued').like('ref', 'bulk:%').limit(1)]);
  if (a?.length || w?.length) return [];
  for (let i = 0; i < 10; i++) {
    const { data, error } = await db.from('studio_contacts').select('id,phone,phones').is('wa', null).order('id').limit(50); if (error) throw error;
    if (!data?.length) { await db.from('studio_private').upsert({ key: 'walink', value: { ...(await priv('walink')), check: { on: false, done: new Date().toISOString() } } }); return []; }
    const l = data.map(c => ({ id: c.id, nums: [...new Set([c.phone, ...(c.phones || [])].map((p: string) => waNumOf(p)).filter(Boolean))].slice(0, 4) })), none = l.filter(c => !c.nums.length).map(c => c.id);
    if (none.length) await db.from('studio_contacts').update({ wa: 'no' }).in('id', none); // no usable number
    const out = l.filter(c => c.nums.length); if (out.length) return out;
  }
  return [];
}
/** Someone who has not been wished yet sends a Christmas or New Year wish: thank them once, with George's flyer. True when it did. */
async function wishBack(conv: { id: string }, num: string, m: { type: string; body: string; ts: number }) {
  if (!['text', 'image', 'video'].includes(m.type) || !wishOnly(m.body) || Date.now() - m.ts > 12 * 36e5) return false;
  const { data: on } = await db.from('studio_rows').select('id,data').eq('kind', 'campaign').eq('deleted', false).eq('data->>status', 'On').eq('data->>onWish', 'true').limit(1);
  const x = on?.[0]?.data; if (!x || String(x.until || '') < new Date().toISOString()) return false;
  // wished already (from the app, a campaign or the phone itself), or about to be: nothing
  const [{ data: said }, { data: soon }] = await Promise.all([
    db.from('studio_wa_msgs').select('body').eq('conv', conv.id).eq('dir', 'out').gte('at', new Date(Date.now() - 14 * 864e5).toISOString()).order('at', { ascending: false }).limit(300),
    db.from('studio_rows').select('id,data').eq('kind', 'fuq').eq('data->>conv', conv.id).in('data->>state', ['approved', 'sending', 'sent']).limit(20)]);
  const wait = (soon || []).filter(s => s.data?.book && s.data.state === 'approved');
  if ((said || []).some(s => isWish(s.body)) || (soon || []).some(s => !wait.includes(s) && isWish(s.data?.text) && String(s.data?.made || '') > new Date(Date.now() - 14 * 864e5).toISOString())) return false;
  const key = 'xw:' + on![0].id + ':' + conv.id, { error } = await db.from('studio_rows').insert({ id: key, kind: 'nlog', data: { at: new Date().toISOString() }, deleted: false });
  if (error) return false; // once per person, also when two wishes come together
  const nm = greetName((await phoneBook()).get(num.slice(-9))?.name || '');
  try { await waSend(num, { media: { ...x.pic, caption: (campMessage as any)({ body: x.body, stop: false }, nm ? { nick: nm } : { anon: true }, '') } }, 'Campaign', on![0].id); }
  catch (e) { await db.from('studio_rows').delete().eq('id', key); throw e; }
  for (const s of wait) await db.from('studio_rows').update({ data: { ...s.data, state: 'skipped', note: 'Wished first and was thanked', at: new Date().toISOString() } }).eq('id', s.id).eq('data->>state', 'approved');
  return true;
}
async function waHook(ev: any) {
  for (const en of ev?.entry || []) for (const ch of en?.changes || []) {
    const v = ch?.value || {};
    for (const st of v.statuses || []) {
      const err = (st.errors || [])[0];
      const RANK: Record<string, number> = { sending: 0, sent: 1, delivered: 2, read: 3, failed: 4 };
      const { data: m } = await db.from('studio_wa_msgs').select('id,status').eq('waid', clean(st.id, 200)).maybeSingle();
      if (m && (RANK[st.status] || 0) > (RANK[m.status] || 0)) await db.from('studio_wa_msgs').update({ status: clean(st.status, 20), err: err ? clean(err.error_data?.details || err.title || err.message, 300) : null }).eq('id', m.id);
    }
    const names = new Map((v.contacts || []).map((c: any) => [String(c.wa_id), String(c.profile?.name || '')]));
    // messages the team sends from the WhatsApp Business app on the phone (when the number is on both): keep them, and the assistant stays quiet
    for (const m of v.message_echoes || []) {
      const num = waNumOf(m.to); if (!num || !m.id || ['revoke', 'edit'].includes(m.type) || await privChat(num)) continue;
      const md = m[m.type] || {}, text = clean(m.type === 'text' ? md.body : md.caption || '', 4096), at = new Date((+m.timestamp || Date.now() / 1000) * 1000).toISOString();
      const { error: dup } = await db.from('studio_wa_msgs').insert({ conv: 'wc-' + num, dir: 'out', waid: clean(m.id, 200), type: clean(m.type, 20) || 'text', body: text, media: md.id ? { id: clean(md.id, 100), mime: clean(md.mime_type, 80), name: clean(md.filename, 120) } : null, status: 'sent', by: 'Phone', at });
      if (dup) continue;
      const conv = await waConv(num);
      await waSave(conv.id, { lastAt: at, last: (text || m.type).slice(0, 120), lastDir: 'out', lastOut: at, ...await waPersonOn() });
    }
    for (const m of v.messages || []) {
      const num = waNumOf(m.from); if (!num || await privChat(num)) continue;
      const name = clean(names.get(String(m.from)) || '', 80);
      const t = m.type, md = m[t] || {};
      const text = clean(t === 'text' ? md.body : t === 'button' ? md.text : t === 'interactive' ? (md.button_reply?.title || md.list_reply?.title) : t === 'location' ? `📍 ${md.name || ''} https://maps.google.com/?q=${md.latitude},${md.longitude}` : t === 'reaction' ? `Reacted ${md.emoji || ''}` : md.caption || '', 4096);
      const media = ['image', 'video', 'audio', 'document', 'sticker', 'voice'].includes(t) && md.id ? { id: clean(md.id, 100), mime: clean(md.mime_type, 80), name: clean(md.filename, 120) } : null;
      const { error: dup } = await db.from('studio_wa_msgs').insert({ conv: 'wc-' + num, dir: 'in', waid: clean(m.id, 200), type: t, body: text, media, status: 'received', at: new Date((+m.timestamp || Date.now() / 1000) * 1000).toISOString() });
      if (dup) continue; // Meta sends some twice
      const conv = await waConv(num, name);
      const c = conv.c || {}, at = new Date().toISOString();
      const patch: Record<string, unknown> = { lastIn: at, lastAt: at, last: (media ? '📎 ' : '') + (text || t).slice(0, 120), lastDir: 'in', unread: (+c.unread || 0) + 1, ...(name && !c.name ? { name } : {}) };
      // what they asked for (prices, a date, how to pay…) feeds the contact's category and score in All Contacts
      if (text) { const sg = chatSignals([...(c.lastOut ? [{ at: c.lastOut, from: 'us' }] : []), { at, t: text, from: 'them' }]); if (Object.keys(sg).length) patch.sig = { ...(c.sig || {}), ...sg }; }
      if (t === 'text' && WA_STOP.test(text)) { patch.optout = at; }
      if (t === 'text' && WA_START.test(text)) { patch.optout = ''; }
      await waSave(conv.id, patch);
      if (c.client) await db.from('studio_rows').select('data').eq('id', c.client).maybeSingle().then(({ data }) => data && db.from('studio_rows').update({ data: { ...data.data, lastHeard: at } }).eq('id', c.client));
      if (patch.optout) await waSend(num, { text: 'You will not get any more WhatsApp messages from us. Write START any time to hear from us again.' }, 'Automatic', '', true).catch(() => {});
      else if (patch.optout === '') await waSend(num, { text: 'Welcome back! You will get our WhatsApp messages again.' }, 'Automatic').catch(() => {});
      // tell whoever looks after this chat (or the office) once per batch of unread messages
      if (!(+c.unread)) {
        const who = c.assigned ? [c.assigned] : (await staffAll()).filter(x => (c.own ? ['admin'] : ['admin', 'secretary']).includes(x.access)).map(x => x.name);
        for (const n of who) await db.from('studio_rows').insert({ id: crypto.randomUUID(), kind: 'notif', deleted: false, data: { to: n, title: `WhatsApp from ${c.name || name || '+' + num}`, body: (text || t).slice(0, 200), ref: conv.id, type: 'wa', at, by: c.name || name || '+' + num, read: '', arch: '' } });
      }
      const wished = patch.optout === undefined && !c.optout && await wishBack(conv, num, { type: t, body: text, ts: (+m.timestamp || Date.now() / 1000) * 1000 }).catch(e => { console.error('wish', (e as Error).message); return false; });
      if (patch.optout === undefined && !wished) {
        const go = waAnswer(conv.id, num, { waid: clean(m.id, 200), type: t, body: text, at: new Date((+m.timestamp || Date.now() / 1000) * 1000).toISOString() }).catch(e => console.error('wa ai', (e as Error).message));
        const rt = (globalThis as any).EdgeRuntime; if (rt?.waitUntil) rt.waitUntil(go); // Meta gets its answer at once; the assistant works on
      }
    }
  }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method === 'GET') {
    const u = new URL(req.url);
    if (u.searchParams.has('gi')) return photoByCode(u);
    // Meta checks the WhatsApp webhook address once, when it is set up
    if (u.searchParams.get('hub.mode') === 'subscribe') return u.searchParams.get('hub.verify_token') === await waVerify() ? new Response(u.searchParams.get('hub.challenge') || '', { status: 200 }) : new Response('no', { status: 403 });
  }
  if (req.method !== 'POST') return reply(405, { error: 'POST only' });
  const raw = await req.text();
  // Paystack's webhook: signed with the secret key (HMAC SHA-512 of the body).
  const sig = req.headers.get('x-paystack-signature');
  if (sig) {
    const key = await psKey();
    if (!key) return reply(400, { error: 'not set up' });
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
    const mac = [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(raw)))].map(x => x.toString(16).padStart(2, '0')).join('');
    if (mac !== sig) return reply(401, { error: 'bad signature' });
    try {
      const ev = JSON.parse(raw);
      if (ev.event === 'charge.success') await recordPay(await ps('/transaction/verify/' + encodeURIComponent(ev.data.reference)));
    } catch (e) { return reply(500, { error: (e as Error).message }); }
    return reply(200, { ok: true });
  }
  // WhatsApp's webhook: incoming messages, and sent / delivered / read ticks. Signed with the app secret.
  const wsig = req.headers.get('x-hub-signature-256');
  if (wsig) {
    if (!WA_APP_SECRET || !waOn()) return reply(200, { ok: true });
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(WA_APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const mac = 'sha256=' + [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(raw)))].map(x => x.toString(16).padStart(2, '0')).join('');
    if (mac !== wsig) return reply(401, { error: 'bad signature' });
    try { await waHook(JSON.parse(raw)); } catch (e) { console.error('wa hook', (e as Error).message); }
    return reply(200, { ok: true });
  }
  let b: Record<string, any>;
  try { b = JSON.parse(raw); } catch { return reply(400, { error: 'Bad request' }); }

  try {
    /* ----- client upload link: #up/<id> (Playbook-style drop link). Files go straight to George's Drive ----- */
    if (b.a === 'drop' || b.a === 'upinit' || b.a === 'updone') {
      const GONE = 'This upload link is not valid. Please ask us for a new one.';
      const id = clean(b.id, 40);
      if (!UUID.test(id)) return reply(404, { error: GONE });
      const { data: dr } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'drop').eq('deleted', false).maybeSingle();
      if (!dr || dr.data.status === 'Closed') return reply(404, { error: GONE });
      const k = dr.data as Record<string, any>, s = await settings(), biz = s.business || {};
      if (k.expire && k.expire < today()) return reply(410, { error: 'This upload link has ended. Please WhatsApp us for a new one.' });
      const pv = await pinCheck('drop:' + dr.id, k.pin, clean(b.pin, 40)); if (pv === 'locked') return reply(429, { error: PIN_LOCKED });
      if (pv === 'bad' || (k.pin && !b.pin)) return reply(200, { need: 'pin', wrong: !!b.pin, title: clean(k.title, 120) });
      const files = Array.isArray(k.files) ? k.files : [];
      if (b.a === 'drop') return reply(200, { title: clean(k.title, 120), note: keepLines(k.note, 1000), count: files.length, studio: { name: biz.name || 'jOsei Media Hub', whatsapp: biz.whatsapp || '' } });
      const who = clean(b.name, 60);
      if (who.length < 2) return reply(400, { error: 'Please type your name first.' });
      if (b.a === 'upinit') {
        if (files.length >= 1000) return reply(429, { error: 'This link has received the most files it can. Please WhatsApp us.' });
        const size = Math.round(+b.size || 0), name = clean(b.name2, 200) || 'file';
        if (!(size > 0) || size > 5 * 1024 ** 3) return reply(400, { error: `${name} is too big (5 GB is the most).` });
        const origin = clean(req.headers.get('origin'), 200);
        if (!/^(https:\/\/joseimediahub\.github\.io|http:\/\/localhost:\d+)$/.test(origin)) return reply(400, { error: 'Bad page.' });
        if (!await allow('dropup:' + ipOf(req), 400, 3600_000)) return reply(429, { error: 'That is a lot of uploads at once. Please try again in an hour or WhatsApp us.' });
        const tok = await driveToken();
        let folder = k.folder;
        if (!folder) {
          const root = (s.drive || {}).root;
          const f = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ name: `Uploads · ${clean(k.title, 80) || k.code}`, mimeType: 'application/vnd.google-apps.folder', ...(root ? { parents: [root] } : {}) }) });
          folder = (await f.json()).id;
          if (!folder) throw new Error('Could not make the upload folder.');
          k.folder = folder;
          await db.from('studio_rows').update({ data: { ...k } }).eq('id', id);
        }
        // A resumable upload session for this one file; the browser sends the bytes straight to Google.
        const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size', {
          method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-length': String(size), 'x-upload-content-type': clean(b.type, 100) || 'application/octet-stream', origin },
          body: JSON.stringify({ name: `${who} - ${name}`, parents: [folder], description: `Sent by ${who} through ${k.code || 'an upload link'}` }),
        });
        if (!r.ok) throw new Error('Google Drive did not accept the file. Please try again.');
        return reply(200, { url: r.headers.get('location') });
      }
      // updone: note what arrived, for the list in the app
      const f = { name: clean(b.name2, 200), size: Math.round(+b.size || 0), by: who, fid: clean(b.fid, 80), at: new Date().toISOString() };
      const { data: fresh } = await db.from('studio_rows').select('data').eq('id', id).maybeSingle();
      const d2 = (fresh?.data || k) as Record<string, any>;
      await db.from('studio_rows').update({ data: { ...d2, files: [...(Array.isArray(d2.files) ? d2.files : []), f].slice(-1000), last: f.at } }).eq('id', id);
      return reply(200, { ok: true });
    }

    /* ----- brand kit: #kit/<id> (one page with a client's logos, colours, fonts and approved photos) ----- */
    if (b.a === 'kit') {
      const id = clean(b.id, 40);
      if (!UUID.test(id)) return reply(404, { error: 'This page was not found.' });
      const { data: kr } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'kit').eq('deleted', false).maybeSingle();
      if (!kr || kr.data.show === 'No') return reply(404, { error: 'This page was not found.' });
      const k = kr.data as Record<string, any>, s = await settings();
      const pv = await pinCheck('kit:' + kr.id, k.pin, clean(b.pin, 40)); if (pv === 'locked') return reply(429, { error: PIN_LOCKED });
      if (pv === 'bad' || (k.pin && !b.pin)) return reply(200, { need: 'pin', wrong: !!b.pin, title: clean(k.title, 120) });
      const o: Record<string, string> = {};
      for (const [f, n] of [['title', 160], ['intro', 2000], ['logos', 4000], ['colours', 3000], ['fonts', 2000], ['photos', 12000], ['docs', 3000], ['rules', 4000]] as [string, number][]) if (k[f]) o[f] = keepLines(k[f], n);
      return reply(200, { ...o, studio: { name: s.business?.name || 'jOsei Media Hub', whatsapp: s.business?.whatsapp || '' } });
    }

    /* ----- automatic reminders (Pixsilos-style), run every morning by pg_cron -----
       Each reminder goes out once (row 'rl:<key>'). George switches each kind on under Settings. */
    if (b.a === 'cron') {
      const { data: kc } = await db.from('studio_private').select('value').eq('key', 'cron').maybeSingle();
      if (!kc?.value?.secret || clean(b.secret, 100) !== kc.value.secret) return reply(403, { error: 'no' });
      const s = await settings(), biz = s.business || {}, auto = (s.system || {}).auto || {};
      const PUB = 'https://joseimediahub.github.io/josei-studio/?p=1';
      let t = today(); if (b.dry && /^\d{4}-\d\d-\d\d$/.test(String(b.dryToday || ''))) t = String(b.dryToday);
      const sent: string[] = [];
      const clients = new Map((await rows('client')).map(c => [c.id, c.data]));
      const phoneOf = (cid: string) => { const c = clients.get(cid); return c ? String(c.wa || c.phone || '') : ''; };
      const first = (cid: string) => String(clients.get(cid)?.nick || clients.get(cid)?.name || '').trim().split(' ')[0] || 'there';
      const once = async (key: string, to: string, text: string, what: string) => {
        if (!to || String(to).replace(/\D/g, '').length < 9) return;
        if (b.dry) { sent.push(`${what} -> ${text}`); return; } // test run: show what would go, send nothing
        const { error } = await db.from('studio_rows').insert({ id: 'rl:' + key, kind: 'remlog', data: { key, to, text, what, at: new Date().toISOString() }, deleted: false });
        if (error) return; // already sent
        const wcfg = (((s.system || {}).wa || {}).auto || {})[waAutoOf(key)] || {};
        if (waOn() && wcfg.tpl && intl(to)) {
          try { await waSend(intl(to), { tpl: { name: wcfg.tpl, lang: wcfg.lang || 'en', params: waParams(wcfg.params || [], text, name) } }, 'Automatic', key.split(':')[1] || ''); sent.push(what + ' (WhatsApp)'); return; }
          catch (e) { console.error('wa auto', key, (e as Error).message); } // falls back to SMS
        }
        try { await sendSMS(intl(to), text); sent.push(what); }
        catch (e) { await db.from('studio_rows').update({ data: { key, to, text, what, at: new Date().toISOString(), error: (e as Error).message } }).eq('id', 'rl:' + key); }
      };
      const name = biz.name || 'jOsei Media Hub';
      const days = (a: string, z: string) => Math.round((Date.parse(z) - Date.parse(a)) / 864e5);
      const nice = (d: string) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      if (auto.pay || auto.quote) {
        const pays = await rows('payment'), rates = (await rows('rate')).map(r => r.data);
        for (const bk of await rows('booking')) {
          const k = bk.data;
          if (['Cancelled', 'Lost', 'Completed'].includes(k.status)) continue;
          if (auto.pay && Array.isArray(k.sched) && k.sched.length) {
            const m = bookingMoney({ ...k, id: bk.id }, { rates, payments: pays.filter(p => p.data.booking === bk.id).map(p => p.data), S: s.system || {} });
            for (const r of scheduleState(k.sched, m.paid, t, 2)) {
              if (!['overdue', 'today', 'soon'].includes(r.state) || !r.due) continue;
              const late = r.state === 'overdue';
              if (late && days(r.due, t) > 21) continue;
              await once(`pay:${bk.id}:${r.due}:${late ? 'late' : 'due'}`, phoneOf(k.client),
                `Hello ${first(k.client)}, a reminder from ${name}: GH₵ ${r.owe} for ${k.code} (${r.label}) ${late ? `was due on ${nice(r.due)}` : r.state === 'today' ? 'is due today' : `is due on ${nice(r.due)}`}. Pay by MoMo or card: ${PUB}#pay/${bk.id} Thank you!`, `Payment ${k.code}`);
            }
          }
          if (auto.quote && k.qsent && !k.qacc && ['New Enquiry', 'Quote Sent'].includes(k.status) && days(String(k.qsent).slice(0, 10), t) >= 3)
            await once(`quote:${bk.id}:${String(k.qsent).slice(0, 10)}`, phoneOf(k.client), `Hello ${first(k.client)}, did you see your quotation from ${name}? You can accept it here: ${PUB}#quote/${bk.id} Or reply on WhatsApp with any changes.`, `Quote ${k.code}`);
        }
      }
      // Session workflow (like Fotostudio's): questionnaire chaser D-7, shoot reminder D-1, thank-you D+1, review request after delivery.
      if (auto.shoot || auto.thanks || auto.review || auto.questA) {
        const [bks, jbs, qs, rvs] = await Promise.all([rows('booking'), rows('job'), auto.questA ? rows('quest') : Promise.resolve([]), auto.review ? rows('review') : Promise.resolve([])]);
        const bkMap = new Map(bks.map(x => [x.id, x.data])), reviewed = new Set(rvs.map(r => String(r.data.job || '')));
        const tm = (s: string) => { const m = /^(\d\d):(\d\d)/.exec(String(s || '')); if (!m) return ''; const h = +m[1]; return `${h % 12 || 12}${m[2] === '00' ? '' : ':' + m[2]}${h < 12 ? 'am' : 'pm'}`; };
        const rd = Math.min(60, Math.max(3, +((s.system || {}).reviewDays) || 7));
        for (const bk of bks) {
          const k = bk.data, sd = String(k.sdate || '');
          if (!/^\d{4}-\d\d-\d\d$/.test(sd) || ['Cancelled', 'Lost', 'New Enquiry', 'Quote Sent'].includes(k.status)) continue;
          const what = clean(k.etype || k.service || 'session', 40).toLowerCase();
          if (auto.shoot && days(t, sd) === 1)
            await once(`shoot:${bk.id}:${sd}`, phoneOf(k.client), `Hello ${first(k.client)}, a reminder from ${name}: your ${what} is tomorrow, ${nice(sd)}${tm(k.stime) ? ' at ' + tm(k.stime) : ''}${k.loc ? ', ' + clean(k.loc, 60) : ''}. See you there! Reply on WhatsApp if anything changes.`, `Shoot reminder ${k.code || ''}`);
          if (auto.thanks && days(sd, t) === 1)
            await once(`thanks:${bk.id}:${sd}`, phoneOf(k.client), `Hello ${first(k.client)}, thank you for choosing ${name} for your ${what} yesterday. It was a joy! We are working on your photos and will send them soon.`, `Thank you ${k.code || ''}`);
        }
        if (auto.review) for (const jr of jbs) {
          const j = jr.data, k = bkMap.get(j.booking); if (!k || !['Delivered', 'Closed'].includes(j.status) || reviewed.has(jr.id)) continue;
          const since = String(j.delivered || j.dset || k.sdate || '').slice(0, 10);
          if (!/^\d{4}-\d\d-\d\d$/.test(since) || days(since, t) < rd || days(since, t) > rd + 30) continue;
          await once(`review:${jr.id}`, phoneOf(k.client), `Hello ${first(k.client)}, we hope you love your photos from ${name}! Please take one minute to tell us how we did: ${PUB}#review/${jr.id} Thank you!`, `Review request ${k.code || ''}`);
        }
        if (auto.questA) for (const qr of qs) {
          const q = qr.data; if (q.status === 'Answered') continue;
          const j = jbs.find(x => x.id === q.job), k = j && bkMap.get(j.data.booking); if (!k || !k.sdate) continue;
          const d = days(t, String(k.sdate));
          if (d === 7 || d === 3) await once(`quest:${qr.id}:${d}`, phoneOf(q.client || k.client), `Hello ${first(q.client || k.client)}, to prepare for your shoot on ${nice(String(k.sdate))}, please answer a few questions from ${name}: ${PUB}#q/${qr.id} Thank you!`, `Questionnaire ${q.code || ''}`);
        }
      }
      if (auto.gallery || auto.sel) {
        for (const gr of await rows('gallery')) {
          const g = gr.data, link = `${PUB}#g/${g.slug}`;
          if (auto.gallery && g.expire && g.client && days(t, g.expire) === 3)
            await once(`gexp:${gr.id}:${g.expire}`, phoneOf(g.client), `Hello ${first(g.client)}, your gallery "${clean(g.title, 50)}" from ${name} closes on ${nice(g.expire)}. Please download your photos before then: ${link}`, `Gallery ${g.code || ''}`);
          if (auto.sel && g.sel === 'Yes' && g.selDue && g.client && days(t, g.selDue) === 2) {
            const { data: sr } = await db.from('studio_rows').select('data').eq('id', 'gs-' + gr.id).maybeSingle();
            const anySent = Object.values((sr?.data as any)?.fav || {}).some((p: any) => p.sent);
            if (!anySent) await once(`gsel:${gr.id}:${g.selDue}`, phoneOf(g.client), `Hello ${first(g.client)}, please choose your photos in "${clean(g.title, 50)}" by ${nice(g.selDue)} so we can start: ${link}`, `Selection ${g.code || ''}`);
          }
        }
      }
      // Greetings on the day (birthdays, anniversaries, Important dates) and the birthday-month shoot offer.
      // Only to clients who said Yes to greetings ("Important only" too for wishes, if the studio turned that on).
      if (b.dry && b.dryAuto) Object.assign(auto, b.dryAuto);
      // Orders not paid (like Pixieset's abandoned-cart reminder): the day after, and 3 days after, with the tracking page's Pay button.
      if (auto.cart && await psKey()) {
        for (const or of await rows('order')) {
          const o = or.data, owe = Math.round(((+o.total || 0) - (+o.paid || 0)) * 100) / 100, dt = String(o.date || '').slice(0, 10);
          if (!(owe > 0) || !o.track || !o.phone || !['New', 'Confirmed'].includes(o.status) || !/^\d{4}-\d\d-\d\d$/.test(dt)) continue;
          const d = days(dt, t); if (d !== 1 && d !== 3) continue;
          await once(`cart:${or.id}:${d}`, String(o.phone), `Hello ${String(o.name || '').trim().split(' ')[0] || 'there'}, your order ${o.code || ''} from ${name} is waiting for payment of GH₵ ${owe}. Pay by MoMo or card here: ${PUB}#frames/track/${o.track} Or WhatsApp us if you changed your mind.`, `Unpaid order ${o.code || ''}`);
        }
      }
      if (auto.greet || auto.bmonth) {
        const G: Record<string, string> = { ...GREET, ...((s.system || {}).greet || {}) };
        const md = t.slice(5), y = +t.slice(0, 4), leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
        const isToday = (d: string) => { const x = /^\d{4}-\d\d-\d\d$/.test(d || '') ? d.slice(5) : ''; return !!x && (x === md || (x === '02-29' && !leap && md === '02-28')); };
        const fillT = (txt: string, v: Record<string, string>) => txt.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
        const callName = (c: any) => String(c.nick || '').trim() || String(c.name || '').trim().split(' ')[0] || 'there';
        const okC = (c: any, offer = false) => c && c.active !== 'Inactive' && (c.updates === 'Yes' || (!offer && auto.greetImp && c.updates === 'Important only'));
        const phoneTxt = String(biz.whatsapp || biz.phone || '').replace(/\D/g, '').replace(/^233(\d{9})$/, '0$1');
        const greet = (cid: string, c: any, occ: string, who: string, part: string) => {
          const what = who && who !== 'a special day' ? ` (${who})` : '';
          return once(`greet:${cid}:${part}:${t}`, String(c.wa || c.phone || ''), fillT(G[occ] || G.Other, { name: callName(c), who: who || 'your loved one', what, studio: name, phone: phoneTxt }).slice(0, 320), `${occ} wish · ${callName(c)}`);
        };
        if (auto.greet) {
          for (const [cid, c] of clients) {
            if (!okC(c)) continue;
            if (isToday(c.bday)) await greet(cid, c, 'Birthday', '', 'bday');
            if (isToday(c.wed)) await greet(cid, c, 'Wedding Anniversary', '', 'wed');
            if (isToday(c.coann)) await greet(cid, c, 'Company Anniversary', '', 'coann');
            if (isToday(c.chbday)) await greet(cid, c, "Child's Birthday", c.child || 'your little one', 'chbday');
            if (isToday(c.odate)) await greet(cid, c, 'Other', c.olabel || 'a special day', 'odate');
          }
          for (const d of await rows('date')) {
            const k = d.data, c = clients.get(k.client);
            if (!okC(c) || !(k.repeat === 'No' ? k.date === t : isToday(k.date))) continue;
            await greet(k.client, c, G[k.occasion] ? k.occasion : 'Other', clean(k.person, 60), 'd' + d.id);
          }
        }
        if (auto.bmonth && t.slice(8) === '01') {
          const offer = clean((s.system || {}).bmOffer, 160);
          for (const [cid, c] of clients) {
            if (!okC(c, true) || !/^\d{4}-\d\d-\d\d$/.test(c.bday || '') || c.bday.slice(5, 7) !== t.slice(5, 7)) continue;
            await once(`bmonth:${cid}:${t.slice(0, 7)}`, String(c.wa || c.phone || ''), fillT(G.bmonth, { name: callName(c), studio: name, offer, phone: phoneTxt }).replace(/\s+/g, ' ').slice(0, 320), `Birthday-month offer · ${callName(c)}`);
          }
        }
      }
      // Lead follow-ups (Settings → Website visitors and leads): a reminder for the team, never a message to the client.
      const LS = (s.system || {}).leads || {};
      if (LS.fu !== false) {
        const hours = (Array.isArray(LS.hours) && LS.hours.length ? LS.hours : LEAD_FU.map(h => h[0])).map(Number);
        const [bks, fus] = await Promise.all([rows('booking'), rows('followup')]);
        const { data: staffRows } = await db.from('studio_staff').select('name,access,active').eq('active', true);
        const office = ((staffRows || []) as any[]).filter(x => ['admin', 'secretary'].includes(x.access)).map(x => String(x.name));
        const nowMs = b.dry && b.dryNow ? Date.parse(String(b.dryNow)) : Date.now();
        for (const cr of await rows('client')) {
          const c = cr.data as Record<string, any>;
          if (!LEAD_OPEN.includes(c.stage)) continue;
          const mine = bks.filter(x => x.data.client === cr.id);
          const booked = mine.some(x => ['Confirmed', 'Rescheduled', 'Completed'].includes(x.data.status) && String(x.data.edate || x.data.sdate || '9999') >= String(c.leadAt || '').slice(0, 10));
          const quoteAt = mine.map(x => String(x.data.qsent || '')).filter(Boolean).sort().pop() || '';
          const { h, start } = leadFuDue(c, { now: nowMs, hours, quoteAt, booked });
          if (!h) continue;
          const label = (LEAD_FU.find(x => x[0] === h) || [h, h + ' hours'])[1];
          const text = `Follow up ${c.name || 'this lead'} (${label} since ${start === c.leadAt ? 'they got in touch' : 'the quote'})${c.interest ? ': ' + c.interest : ''}.`;
          if (b.dry) { sent.push('Lead follow-up -> ' + text); continue; }
          const open = fus.find(f => f.data.client === cr.id && f.data.reason === 'Lead follow-up' && !['Done', 'Cancelled'].includes(f.data.status));
          if (open) await db.from('studio_rows').update({ data: { ...open.data, due: t, outcome: text } }).eq('id', open.id);
          else await insert('followup', { code: nextCode(fus, 'FU-'), created: t, client: cr.id, related: clean(c.interest, 60), reason: 'Lead follow-up', due: t, status: 'Open', outcome: text });
          await db.from('studio_rows').update({ data: { ...c, stage: c.stage === 'New Lead' ? 'Contact Pending' : c.stage, fuDone: { ...(c.fuDone || {}), [start!]: h } } }).eq('id', cr.id);
          const at = new Date().toISOString();
          if (office.length) await db.from('studio_rows').insert(office.map(n => ({ id: crypto.randomUUID(), kind: 'notif', deleted: false, data: { to: n, title: `Follow up ${c.name || 'a lead'}`, body: `${label} · ${c.interest || c.leadSrc || ''}`, ref: cr.id, type: 'lead', at, by: 'Leads', read: '', arch: '' } })));
          sent.push('Lead follow-up ' + (c.name || cr.id));
        }
      }
      // Website visitor data is kept only as long as Settings says (default 180 days).
      if (!b.dry) {
        const keep = Math.max(30, +((s.system || {}).web || {}).keep || 180), cut = new Date(Date.now() - keep * 864e5).toISOString();
        await db.from('studio_rows').delete().eq('kind', 'wstat').lt('id', 'ws-' + cut.slice(0, 10));
        await db.from('studio_rows').delete().eq('kind', 'wvis').lt('data->>last', cut);
      }
      return reply(200, { ok: true, sent });
    }

    /* ----- online payment: start (returns Paystack's page) and confirm when the client comes back ----- */
    if (b.a === 'pay') {
      const p = await payable(b);
      const back = String(b.back || '');
      if (!BACK_OK.test(back)) return reply(400, { error: 'Bad return address.' });
      const s = await settings();
      const email = [clean(b.email, 120), p.email, s.business?.email].find(e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e || '')) || '';
      if (!email) return reply(400, { error: 'Please add your email for the receipt.' });
      const ref = 'JMH' + Date.now().toString(36).toUpperCase() + crypto.randomUUID().slice(0, 6).toUpperCase();
      const d = await ps('/transaction/initialize', { method: 'POST', body: JSON.stringify({ email, amount: Math.round(p.amount * 100), currency: 'GHS', reference: ref, callback_url: back, channels: ['mobile_money', 'card'], metadata: { ...p.meta, label: p.label, custom_fields: [{ display_name: 'For', variable_name: 'for', value: p.label }] } }) });
      return reply(200, { url: d.authorization_url, amount: p.amount, label: p.label });
    }
    if (b.a === 'payinfo') {
      const p = await payable(b);
      return reply(200, { amount: p.amount, label: p.label, on: !!(await psKey()) });
    }
    if (b.a === 'payok') {
      const ref = clean(b.ref, 80);
      if (!/^[A-Za-z0-9_-]{6,80}$/.test(ref)) return reply(400, { error: 'Bad reference' });
      const tx = await ps('/transaction/verify/' + encodeURIComponent(ref));
      if (tx.status !== 'success') return reply(200, { ok: false, status: tx.status, msg: tx.gateway_response || '' });
      const r = await recordPay(tx);
      return reply(200, { ok: true, amount: r.amount, label: tx.metadata?.label || '' });
    }

    /* ----- days already fully booked (only the dates, nothing about who) ----- */
    if (b.a === 'busy') {
      const s = await settings(), sys = s.system || {}, max = Math.max(0, +sys.maxPerDay || 0);
      const n: Record<string, number> = {}, taken: Record<string, string[][]> = {};
      const hm = (t: string) => /^\d\d?:\d\d/.test(t || '') ? t.slice(0, 5).padStart(5, '0') : '';
      for (const x of await rows('booking')) {
        const d = x.data;
        if (!['Awaiting Deposit', 'Confirmed', 'Rescheduled', 'New Enquiry'].includes(d.status) || !/^\d{4}-\d\d-\d\d$/.test(d.sdate || '') || d.sdate < today()) continue;
        if (d.status !== 'New Enquiry') n[d.sdate] = (n[d.sdate] || 0) + 1;
        const st = hm(d.stime); if (!st) continue;
        let en = hm(d.etime); if (!en || en <= st) { const m = +st.slice(0, 2) * 60 + +st.slice(3) + 120; en = `${String(Math.min(23, Math.floor(m / 60))).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
        (taken[d.sdate] ||= []).push([st, en]); // only times, never who booked
      }
      const hours = { from: Math.min(23, Math.max(0, +sys.bookFrom || 8)), to: Math.min(23, Math.max(0, +sys.bookTo || 17)), step: Math.max(15, +sys.slotMins || 60) };
      const off = (Array.isArray(sys.off) ? sys.off : []).filter((o: any) => /^\d{4}-\d\d-\d\d$/.test(o?.from || '') && (o.to || o.from) >= today()).slice(0, 60).map((o: any) => ({ from: o.from, to: /^\d{4}-\d\d-\d\d$/.test(o.to || '') ? o.to : o.from, note: clean(o.note, 80) }));
      const dow = (Array.isArray(sys.closedDow) ? sys.closedDow : []).map((x: any) => +x).filter((x: number) => x >= 0 && x <= 6);
      return reply(200, { days: max ? Object.keys(n).filter(d => n[d] >= max) : [], taken, hours, off, dow });
    }

    /* ----- mini sessions (like Fotostudio/CloudSpot): #mini lists them, #mini/<id> books one short slot ----- */
    if (b.a === 'minis' || b.a === 'mini' || b.a === 'minibook') {
      const s = await settings(), biz = s.business || {}, payOn = !!(await psKey());
      const mins = (x: string) => /^\d\d:\d\d$/.test(x || '') ? +x.slice(0, 2) * 60 + +x.slice(3) : NaN, hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      const pub = (m: Row) => ({ id: m.id, title: clean(m.data.title, 100), date: clean(m.data.date, 10), loc: clean(m.data.loc, 160), price: +m.data.price || 0, len: +m.data.len || 20, desc: clean(m.data.desc, 1500), cover: clean(m.data.cover, 80), incl: clean(m.data.incl, 300) });
      const open = (m: Row) => m.data.on !== 'No' && /^\d{4}-\d\d-\d\d$/.test(m.data.date || '') && m.data.date >= today();
      if (b.a === 'minis') {
        const ms = (await rows('mini')).filter(open).sort((x, y) => String(x.data.date).localeCompare(String(y.data.date))).slice(0, 30);
        return reply(200, { minis: ms.map(pub), biz: { name: clean(biz.name, 80) || 'jOsei Media Hub' } });
      }
      const id = clean(b.id, 40); if (!UUID.test(id)) return reply(404, { error: 'This mini session was not found.' });
      const { data: mr } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'mini').eq('deleted', false).maybeSingle();
      if (!mr || !open(mr as Row)) return reply(404, { error: 'This mini session is closed or over. Please WhatsApp us.' });
      const m = mr.data as any, len = Math.max(5, +m.len || 20), step = len + Math.max(0, +m.gap || 0), from = mins(m.from), to = mins(m.to);
      const bks = (await rows('booking')).filter(x => x.data.mini === id && !['Cancelled', 'Lost'].includes(x.data.status));
      const taken = new Set(bks.map(x => x.data.stime));
      const slots: { t: string, free: boolean }[] = [];
      if (!isNaN(from) && !isNaN(to)) for (let x = from; x + len <= to && slots.length < 80; x += step) slots.push({ t: hhmm(x), free: !taken.has(hhmm(x)) });
      if (b.a === 'mini') return reply(200, { ...pub(mr as Row), slots, payOn, dep: Math.round((+m.dep || 0)), biz: { name: clean(biz.name, 80) || 'jOsei Media Hub', whatsapp: clean(biz.whatsapp, 30) } });
      // minibook: one slot, first come first served
      const time = clean(b.time, 5), slot = slots.find(x => x.t === time);
      if (!slot) return reply(400, { error: 'Please choose a time.' });
      if (!slot.free) return reply(409, { error: 'Sorry, someone just took that time. Please choose another.' });
      const name = clean(b.name, 80), phone = clean(b.phone, 30), key = phoneKey(phone);
      if (!name || !key) return reply(400, { error: 'Please add your name and a phone number.' });
      if (!await allow('mini:' + ipOf(req), 4, 86400_000)) return reply(429, { error: 'You already have times at this mini session. WhatsApp us to change them.' });
      if (bks.filter(x => x.data.mphone === key).length >= 2) return reply(429, { error: 'You already have a time at this mini session. WhatsApp us to change it.' });
      const [clients, bookings] = await Promise.all([rows('client'), rows('booking')]);
      const client = clients.find(c => phoneKey(c.data.phone) === key || phoneKey(c.data.wa) === key);
      const clientId = client?.id || await insert('client', { code: nextCode(clients, 'CL-'), name, phone, email: clean(b.email, 120), ctype: 'Individual', source: 'Mini session', pref: 'WhatsApp', active: 'Active', added: today() });
      const code = nextCode(bookings, 'BK-'), price = +m.price || 0, dep = Math.min(price, Math.max(0, +m.dep || 0));
      const bid = await insert('booking', { code, edate: today(), client: clientId, service: clean(m.service, 60) || 'Mini session', etype: clean(m.title, 100), package: clean(m.title, 100), qty: 1, sdate: m.date, stime: time, etime: hhmm(mins(time) + len),
        loc: clean(m.loc, 200), source: 'Mini session', pprice: price, depp: price ? Math.round(dep / price * 100) / 100 : 0, mini: id, mphone: key, status: price && dep ? 'Awaiting Deposit' : 'Confirmed', notes: clean(b.notes, 600), by: 'Mini session page' });
      // the slot could have been taken in the same second: the later one is cancelled again
      const again = (await rows('booking')).filter(x => x.data.mini === id && x.data.stime === time && !['Cancelled', 'Lost'].includes(x.data.status)).sort((x, y) => String(x.data.code).localeCompare(String(y.data.code)));
      if (again.length > 1 && again[0].id !== bid) { await db.from('studio_rows').update({ deleted: true }).eq('id', bid); return reply(409, { error: 'Sorry, someone just took that time. Please choose another.' }); }
      if (!(price && dep)) { const jobs = await rows('job'); await insert('job', { code: nextCode(jobs, 'JB-'), booking: bid, status: 'Confirmed', prio: 'Normal' }); }
      const to2 = String(biz.notifyPhone || '').trim();
      if (to2) await sendSMS(intl(to2), `jOsei Studio: ${name} booked ${m.title} at ${time} on ${m.date} (${code}).`).catch(() => {});
      return reply(200, { id: bid, code, pay: payOn && price > 0 });
    }

    /* ----- booking pay page: #pay/<booking id> ----- */
    if (b.a === 'paypage') {
      const x = UUID.test(clean(b.id, 40)) ? await bookingMoneyOf(clean(b.id, 40)) : null;
      if (!x || ['Cancelled', 'Lost'].includes(x.bk.data.status)) return reply(404, { error: 'This payment link is not valid. Please WhatsApp us.' });
      const s = await settings(), biz = s.business || {};
      const { data: cl } = await db.from('studio_rows').select('data').eq('id', x.bk.data.client || '00000000-0000-0000-0000-000000000000').maybeSingle();
      return reply(200, {
        code: x.bk.data.code, service: clean(x.bk.data.service, 80), pkg: clean(x.bk.data.package, 80), date: clean(x.bk.data.sdate, 10), first: clean(String(cl?.data?.nick || cl?.data?.name || '').split(' ')[0], 40), email: !!cl?.data?.email,
        total: x.m.total, paid: x.m.paid, balance: x.m.balance, dep: Math.max(0, x.m.depReq - x.m.paid), on: !!(await psKey()), tips: ![false, 'No'].includes((s.system || {}).tips),
        studio: { name: biz.name || 'jOsei Media Hub', whatsapp: biz.whatsapp || '', momo: biz.momo || '', momoName: biz.momoName || '' },
      });
    }

    /* ----- portfolio ----- */
    /* ----- photobook maker: #photobook (books and covers, a Drive upload session per photo, the order with its page layout) ----- */
    /* ----- the photobook link (#photobook/proof/<tracking code>): flip through the ordered book, pin notes, approve ----- */
    if (b.a === 'pproof' || b.a === 'pnote' || b.a === 'papprove') {
      const tc = clean(b.code, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (tc.length < 6) return reply(400, { error: 'This link is not complete. Please open it from your SMS again.' });
      const { data: row } = await db.from('studio_rows').select('id,data').eq('kind', 'order').eq('deleted', false).eq('data->>track', tc).limit(1).maybeSingle();
      const d = row?.data as Record<string, any> | undefined;
      if (!row || !d?.pbook) return reply(404, { error: 'We could not find this photobook. Please check the link, or WhatsApp us.' });
      const pf = (d.proof && typeof d.proof === 'object' ? d.proof : {}) as Record<string, any>;
      const notes = Array.isArray(pf.notes) ? pf.notes : [];
      if (b.a === 'pnote') {
        const t = clean(b.t, 500), by = clean(b.by, 60), sp = Math.round(+b.s);
        if (pf.ok) return reply(400, { error: 'This book is already approved. Please WhatsApp us for changes.' });
        if (t.length < 2) return reply(400, { error: 'Please type your note.' });
        if (!(sp >= 0 && sp <= 101)) return reply(400, { error: 'Please choose a spread.' });
        if (notes.length >= 80) return reply(429, { error: 'There are a lot of notes on this book. Please WhatsApp us the rest.' });
        notes.push({ s: sp, t, by, at: new Date().toISOString() });
        await db.from('studio_rows').update({ data: { ...d, proof: { ...pf, notes } } }).eq('id', row.id);
        return reply(200, { ok: true, notes });
      }
      if (b.a === 'papprove') {
        if (!pf.ok) {
          pf.ok = { at: new Date().toISOString(), name: clean(b.by, 60) };
          await db.from('studio_rows').update({ data: { ...d, proof: { ...pf, notes } } }).eq('id', row.id);
          const biz = (await settings()).business || {}, to = String(biz.notifyPhone || '').trim();
          if (to) await sendSMS(intl(to), `jOsei Studio: ${pf.ok.name || d.name} approved photobook ${d.code} (${notes.length} note${notes.length === 1 ? '' : 's'}). Ready to print.`).catch(() => {});
        }
        return reply(200, { ok: pf.ok });
      }
      const B = d.pbook;
      return reply(200, {
        code: clean(d.code, 20), first: clean(String(d.name || '').split(' ')[0], 40), status: clean(d.status, 20),
        album: B.album, cover: B.cover, title: clean(B.title, 60), sub: clean(B.sub, 60), gap: PB_GAPS[B.gap] ? B.gap : 'classic', sp: B.sp || null,
        cs: B.cs || null, cd: B.cd || '', cc: B.cc || '', cx: B.cx || [], pages: (B.pages || []).slice(0, 200), photos: (B.photos || []).map((p: any) => clean(p.id, 80)), notes, ok: pf.ok || null,
      });
    }

    if (b.a === 'pbdrive') {
      // New album → Google Drive: the photos in a folder the client shared "anyone with the link".
      // Folders that belong to the studio itself are refused, so a gallery's own folder can't be read around its rules.
      const id = clean(b.folder, 80), rk = clean(b.rk, 80);
      if (!/^[\w-]{10,80}$/.test(id) || (rk && !/^[\w-]{1,80}$/.test(rk))) return reply(400, { error: 'That is not a Google Drive folder link.' });
      const tok = await driveToken();
      const H: Record<string, string> = { authorization: 'Bearer ' + tok };
      if (rk) H['x-goog-drive-resource-keys'] = `${id}/${rk}`;
      const fr = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?fields=name,mimeType,ownedByMe&supportsAllDrives=true`, { headers: H });
      const shareMsg = 'We could not open that folder. In Google Drive press Share, set General access to "Anyone with the link", copy the link and paste it again.';
      if (!fr.ok) return reply(400, { error: shareMsg });
      const fo = await fr.json();
      if (fo.mimeType !== 'application/vnd.google-apps.folder') return reply(400, { error: 'That link is to one file, not a folder. Paste the folder’s link, or use Paste a link for single photos.' });
      if (fo.ownedByMe) return reply(400, { error: 'This folder is one of ours. Use "My online gallery" and paste your gallery link instead.' });
      const files: any[] = []; let page = '', more = false;
      for (let i = 0; i < 3; i++) {
        const q = encodeURIComponent(`'${id}' in parents and trashed=false and (mimeType='image/jpeg' or mimeType='image/png' or mimeType='image/webp')`);
        const lr = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=name_natural&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true&fields=nextPageToken,files(id,name,imageMediaMetadata(time))${page ? '&pageToken=' + page : ''}`, { headers: H });
        if (!lr.ok) return reply(400, { error: shareMsg });
        const lj = await lr.json();
        for (const f of lj.files || []) {
          const t = Date.parse(String(f.imageMediaMetadata?.time || '').replace(/^(\d{4}):(\d\d):(\d\d) /, '$1-$2-$3T'));
          files.push({ id: clean(f.id, 80), n: clean(f.name, 120), t: Number.isFinite(t) ? t : 0 });
        }
        page = lj.nextPageToken || '';
        if (!page) break;
        if (files.length >= 1500) { more = true; break; }
      }
      return reply(200, { name: clean(fo.name, 80), files: files.slice(0, 1500), more: more || files.length > 1500 });
    }

    if (b.a === 'pbook' || b.a === 'pbup' || b.a === 'porder') {
      const s = await settings(), biz = s.business || {};
      const albums = (s.store?.albums || []).filter((x: any) => x && x.name && +x.price > 0).map((x: any) => ({ id: clean(x.id, 24), name: clean(x.name, 80), w: +x.w || 30, h: +x.h || 30, price: +x.price, pages: Math.max(2, Math.round(+x.pages || 20)), extra: +x.extra || 0, desc: clean(x.desc, 200) }));
      const covers = (s.store?.covers || []).filter((x: any) => x && x.name).map((x: any) => ({ id: clean(x.id, 24), name: clean(x.name, 60), type: clean(x.type, 10), colour: clean(x.colour, 12), price: +x.price || 0, out: !!x.out }));
      const cases = (s.store?.cases || []).filter((x: any) => x && x.name).map((x: any) => ({ id: clean(x.id, 24), name: clean(x.name, 60), price: Math.max(0, +x.price || 0), desc: clean(x.desc, 160) }));
      const speeds = (s.store?.speeds || []).filter((x: any) => x && x.name).map((x: any) => ({ id: clean(x.id, 24), name: clean(x.name, 60), days: clean(x.days, 12), add: Math.max(0, +x.add || 0), mult: Math.max(0, Math.min(5, +x.mult || 0)), desc: clean(x.desc, 160) }));
      if (b.a === 'pbook') return reply(200, { albums, covers, cases, speeds, days: clean(biz.pbDays || '5-7', 40), terms: String(s.store?.pbTerms || '').split('\n').map(x => clean(x, 300)).filter(Boolean).slice(0, 20), faq: String(s.store?.pbFaq || '').split('\n').map(l => l.split('|')).filter(x => clean(x[0], 200) && clean(x.slice(1).join('|'), 800)).map(x => ({ q: clean(x[0], 200), a: clean(x.slice(1).join('|'), 800) })).slice(0, 30), shirts: 1, hours: clean(biz.hours, 120), email: clean(biz.email, 120), frames: (s.store?.frames || []).length, note: clean(biz.frameNote, 300), payOn: !!(await psKey()), biz: { name: biz.name, whatsapp: biz.whatsapp, phones: biz.phones, address: biz.address, momo: biz.momo, momoName: biz.momoName } });
      if (!albums.length) return reply(400, { error: 'Photobooks are not on sale yet. Please WhatsApp us.' });
      const who = clean(b.name, 80), proj = clean(b.proj, 40);
      if (who.length < 2) return reply(400, { error: 'Please type your full name.' });
      if (!UUID.test(proj)) return reply(400, { error: 'Please start your book again.' });
      if (b.a === 'pbup') {
        const size = Math.round(+b.size || 0), name = clean(b.name2, 160) || 'photo.jpg', type = clean(b.type, 60);
        if (!/^image\/(jpeg|png|webp)$/.test(type)) return reply(400, { error: 'Please use JPG or PNG photos.' });
        if (!(size > 0) || size > 40 * 1024 ** 2) return reply(400, { error: `${name} is too big (40 MB is the most).` });
        const origin = clean(req.headers.get('origin'), 200);
        if (!/^(https:\/\/joseimediahub\.github\.io|http:\/\/localhost:\d+)$/.test(origin)) return reply(400, { error: 'Bad page.' });
        if (!await allow('pbup:' + ipOf(req), 300, 3600_000)) return reply(429, { error: 'That is a lot of uploads at once. Please try again in an hour or WhatsApp us.' });
        // One folder per book inside "Photobook orders", shared view-only by link so the order screen shows the pages.
        const { data: pr } = await db.from('studio_private').select('value').eq('key', 'pbook').maybeSingle();
        const px = (pr?.value || {}) as Record<string, any>, now = Date.now();
        px.ups = (Array.isArray(px.ups) ? px.ups : []).filter((t: number) => now - t < 3600_000);
        if (px.ups.length >= 1500) return reply(429, { error: 'We are getting a lot of photobooks right now. Please try again in an hour or WhatsApp us.' });
        px.dirs = Object.fromEntries(Object.entries(px.dirs || {}).filter(([, v]: any) => now - v[1] < 30 * 86400_000));
        const tok = await driveToken();
        const mk = async (nm: string, parent?: string) => {
          const f = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ name: nm, mimeType: 'application/vnd.google-apps.folder', ...(parent ? { parents: [parent] } : {}) }) });
          const id = (await f.json()).id; if (!id) throw new Error('Could not make the photobook folder.'); return id as string;
        };
        if (!px.folder) {
          px.folder = await mk('Photobook orders (from clients)', (s.drive || {}).root);
          await fetch(`https://www.googleapis.com/drive/v3/files/${px.folder}/permissions?sendNotificationEmail=false`, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' }) });
        }
        if (!px.dirs[proj]) px.dirs[proj] = [await mk(`${today()} ${who}`, px.folder), now];
        px.ups.push(now);
        await db.from('studio_private').upsert({ key: 'pbook', value: px, updated_at: new Date().toISOString() });
        const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name', {
          method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-length': String(size), 'x-upload-content-type': type, origin },
          body: JSON.stringify({ name, parents: [px.dirs[proj][0]], description: `Photobook photo from ${who}` }),
        });
        if (!r.ok) throw new Error('Google Drive did not accept the photo. Please try again.');
        return reply(200, { url: r.headers.get('location') });
      }
      // porder
      const al = albums.find((x: any) => x.id === clean(b.album, 24));
      const cv = covers.length ? covers.find((x: any) => x.id === clean(b.cover, 24)) : null;
      // a case and a faster turnaround are optional; one that is no longer offered is refused, never priced from the page
      const bc = b.bcase ? cases.find((x: any) => x.id === clean(b.bcase, 24)) : null, sp = b.speed ? speeds.find((x: any) => x.id === clean(b.speed, 24)) : null;
      if ((b.bcase && !bc) || (b.speed && !sp)) return reply(400, { error: 'That case or turnaround is no longer offered. Please choose again.' });
      if (!al || (covers.length && !cv)) return reply(400, { error: 'Please choose your book and cover again.' });
      const phone = clean(b.phone, 30), email = clean(b.email, 120);
      if (String(phone).replace(/\D/g, '').length < 9) return reply(400, { error: 'Please add a phone or WhatsApp number.' });
      const photos = (Array.isArray(b.photos) ? b.photos : []).slice(0, 800).map((p: any) => ({ id: clean(p && p.id, 80), n: clean(p && p.n, 120), w: Math.round(+(p && p.w) || 0), h: Math.round(+(p && p.h) || 0) }));
      if (!photos.length || photos.some((p: any) => !/^[\w-]{20,80}$/.test(p.id))) return reply(400, { error: 'Some photos did not arrive. Please press Send again.' });
      const slot = (x: any) => (x && Number.isInteger(x.i) && x.i >= 0 && x.i < photos.length ? { i: x.i, x: Math.max(0, Math.min(100, +x.x || 50)), y: Math.max(0, Math.min(100, +x.y || 50)), z: Math.max(1, Math.min(3, +x.z || 1)) } : null);
      const pagesIn = Array.isArray(b.pages) ? b.pages : [];
      if (pagesIn.some((p: any) => !p || (p.l === 'u' ? !cleanRects(p.r).length : !PB_LAYOUTS[p.l]))) return reply(400, { error: 'A page of your book is not right. Please open it again.' });
      // backgrounds, a colour band, the page's own spacing and free words, each checked
      const col = (c: any) => (/^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? String(c) : '');
      const lim = (v: any, lo: number, hi: number, d: number) => Math.max(lo, Math.min(hi, Number.isFinite(+v) ? +v : d));
      const extras = (p: any) => {
        const o: any = {};
        if (p.sp && typeof p.sp === 'object') o.sp = pbSpace(p.sp);
        if (p.bg && typeof p.bg === 'object') o.bg = { c: col(p.bg.c), tx: /^[a-z]{1,12}$/.test(String(p.bg.tx || '')) ? p.bg.tx : '', ts: lim(p.bg.ts, 0, 100, 30), bl: lim(p.bg.bl, 0, 40, 20), fd: lim(p.bg.fd, 0, 100, 60), ...(Number.isInteger(p.bg.i) && p.bg.i >= 0 && p.bg.i < photos.length ? { i: p.bg.i } : {}) };
        if (col(p.band)) o.band = col(p.band);
        if (p.w && typeof p.w === 'object' && clean(p.w.t, 200)) o.w = { t: clean(p.w.t, 200), f: clean(p.w.f, 30), z: lim(p.w.z, 10, 96, 28), a: ['left', 'center', 'right'].includes(p.w.a) ? p.w.a : 'center', c: col(p.w.c) || '#1b1b1d', y: lim(p.w.y, 0, 95, 82) };
        return o;
      };
      const pages = pagesIn.slice(0, 200).map((p: any) => {
        const r = p.l === 'u' ? cleanRects(p.r) : null, boxes = r || PB_LAYOUTS[p.l].s;
        return { l: p.l, ...(r ? { r } : {}), ...((PB_FX as any)[p.fx] ? { fx: p.fx } : {}), s: boxes.map((_: unknown, j: number) => slot(Array.isArray(p.s) ? p.s[j] : null)), t: clean(p.t, 200), ...extras(p) };
      });
      const qty = Math.max(1, Math.min(20, Math.round(+b.qty || 1))), pr = albumPrice(al, cv, pages.length, qty, { case: bc, speed: sp });
      if (!pr.ok) return reply(400, { error: pr.msg });
      const vid = /^[a-z0-9-]{8,40}$/i.test(String(b.v || '')) ? String(b.v) : '';
      const { count } = await db.from('studio_rows').select('id', { count: 'exact', head: true }).eq('kind', 'order').gte('updated_at', new Date(Date.now() - 3600_000).toISOString());
      if ((count ?? 0) >= 60) return reply(429, { error: 'We are getting a lot of orders right now. Please WhatsApp us.' });
      const { data: pv } = await db.from('studio_private').select('value').eq('key', 'pbook').maybeSingle();
      const folder = ((pv?.value || {}) as any).dirs?.[proj]?.[0] || '';
      const help = !!b.help, title = clean(b.title, 60), sub = clean(b.sub, 60);
      const code = nextCode(await rows('order'), 'OR-'), ready = readyWindow(sp ? sp.days : biz.pbDays || '5-7', today());
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', track = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => A[x % A.length]).join('');
      const gap = PB_GAPS[b.gap] ? b.gap : 'classic';
      const id = await insert('order', {
        code, track, ready, date: today(), gtitle: 'Photobook maker', vid, name: who, phone, email,
        delivery: b.delivery === 'delivery' ? 'Delivery' : 'Pickup', address: clean(b.address, 300), notes: clean(b.notes, 600),
        pbook: { album: { id: al.id, name: al.name, w: al.w, h: al.h }, cover: cv ? { id: cv.id, name: cv.name, type: cv.type, colour: cv.colour } : null, case: bc ? { id: bc.id, name: bc.name, price: bc.price } : null, speed: sp ? { id: sp.id, name: sp.name, days: sp.days, fast: pr.fast } : null, title, sub, gap, sp: b.sp && typeof b.sp === 'object' ? pbSpace(b.sp) : null, cs: slot(b.cs), cd: /^[a-z]{2,12}$/.test(String(b.cd || '')) ? b.cd : '', cc: col(b.cc), cx: (Array.isArray(b.cx) ? b.cx : []).slice(0, 2).map(slot), pages, photos, folder, help, qty },
        items: [{ id: photos[0].id, n: `${pages.length} pages`, p: al.id, product: `Photobook: ${al.name}${cv ? ' · ' + cv.name : ''} · ${pages.length} pages${bc ? ' · ' + bc.name : ''}${sp ? ' · ' + sp.name : ''}`, price: pr.one, qty }],
        subtotal: pr.total, total: pr.total, paid: 0, status: 'New',
      });
      const to = String(biz.notifyPhone || '').trim();
      if (to) await sendSMS(intl(to), `jOsei Studio: ${who} sent a photobook (${al.name}, ${pages.length} pages${sp ? ', ' + sp.name.toUpperCase() : ''}${bc ? ', ' + bc.name : ''}${help ? ', wants us to design it' : ''}). ${code}, ${pr.total} cedis.`).catch(() => {});
      // The client's SMS: the order code, with links to track it and to share the book (only to a page on our own site).
      const link = /^(https:\/\/joseimediahub\.github\.io\/[\w-]+\/|http:\/\/localhost:\d+\/)$/.test(String(b.link || '')) ? String(b.link) : '';
      const fmtD = (x: string) => new Date(x + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
      if (await smsAllowed(intl(phone), ipOf(req))) await sendSMS(intl(phone), `Hello ${firstName(who)}, we have your photobook. ${help ? 'We will design it and send it to you to approve.' : `It should be ready between ${fmtD(ready.from)} and ${fmtD(ready.to)}.`} Order code: ${track}.${link ? ` See your book: ${link}#photobook/proof/${track} Track it: ${link}#frames/track/${track}` : ''}`).catch(() => {});
      return reply(200, { ok: true, code, track, ready, id, total: pr.total, payOn: !!(await psKey()) });
    }

    /* ----- frames shop: #frames (frame list, a Drive upload session for the client's photo, the order) ----- */
    /* ----- T-shirts: #shirts (the list, an artwork upload, the order) ----- */
    if (b.a === 'shirts' || b.a === 'sup' || b.a === 'sorder') {
      const s = await settings(), biz = s.business || {}, st = s.store || {};
      const own = (st.shirtTypes || []).some((x: any) => x && x.name && +x.price > 0);
      const types = (own ? st.shirtTypes : SHIRT_DEFAULTS.types).filter((x: any) => x && x.name && +x.price > 0).map((x: any) => ({ id: clean(x.id, 24), name: clean(x.name, 60), price: +x.price, desc: clean(x.desc, 200) }));
      const colours = ((st.shirtColours || []).length ? st.shirtColours : SHIRT_DEFAULTS.colours).filter((x: any) => x && x.name).map((x: any) => ({ name: clean(x.name, 30), hex: /^#[0-9a-f]{3,8}$/i.test(String(x.hex || '')) ? String(x.hex) : '#ffffff' }));
      const sizes = (Array.isArray(st.shirtSizes) && st.shirtSizes.length ? st.shirtSizes : ['S', 'M', 'L', 'XL', '2XL', '3XL']).map((x: any) => clean(x, 6)).slice(0, 10);
      const designs = ((st.shirts || []).length ? st.shirts : SHIRT_DEFAULTS.designs).filter((x: any) => x && x.name).map((x: any) => ({ id: clean(x.id, 24), name: clean(x.name, 80), cat: clean(x.cat, 40), extra: Math.max(0, +x.extra || 0), pic: clean(x.pic, 500), desc: clean(x.desc, 600) }));
      const back = Math.max(0, own ? +st.shirtBack || 0 : (st.shirtBack ?? SHIRT_DEFAULTS.back)), locs = parseLocs(biz.frameLocs);
      if (b.a === 'shirts') return reply(200, { types, colours, sizes, designs, back, locs, days: clean(st.shirtDays || SHIRT_DEFAULTS.days, 30), payOn: !!(await psKey()), pbooks: (st.albums || []).length, frames: (st.frames || []).length, biz: { name: biz.name, whatsapp: biz.whatsapp, phones: biz.phones, address: biz.address, email: biz.email, momo: biz.momo, momoName: biz.momoName } });
      if (!types.length) return reply(400, { error: 'T-shirts are not on sale yet. Please WhatsApp us.' });
      if (b.a === 'sup') {
        // the client's logo or artwork, into one Drive folder shared view-only by link (so the order screen can show it)
        const size = Math.round(+b.size || 0), name = clean(b.name2, 160) || 'artwork.png', type = clean(b.type, 60);
        if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(type)) return reply(400, { error: 'Please send your artwork as PNG, JPG or SVG.' });
        if (!(size > 0) || size > 40 * 1024 ** 2) return reply(400, { error: 'That file is too big (40 MB is the most).' });
        const origin = clean(req.headers.get('origin'), 200);
        if (!/^(https:\/\/joseimediahub\.github\.io|http:\/\/localhost:\d+)$/.test(origin)) return reply(400, { error: 'Bad page.' });
        if (!await allow('sup:' + ipOf(req), 30, 3600_000)) return reply(429, { error: 'That is a lot of uploads at once. Please try again in an hour or WhatsApp us.' });
        const { data: pr } = await db.from('studio_private').select('value').eq('key', 'shirts').maybeSingle();
        const sx = (pr?.value || {}) as Record<string, any>, now = Date.now();
        sx.ups = (Array.isArray(sx.ups) ? sx.ups : []).filter((t: number) => now - t < 3600_000);
        if (sx.ups.length >= 120) return reply(429, { error: 'We are getting a lot of shirt orders right now. Please try again in an hour or WhatsApp us.' });
        const tok = await driveToken();
        if (!sx.folder) {
          const f = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'T-shirt orders (artwork from clients)', mimeType: 'application/vnd.google-apps.folder', ...((s.drive || {}).root ? { parents: [(s.drive || {}).root] } : {}) }) });
          sx.folder = (await f.json()).id;
          if (!sx.folder) throw new Error('Could not make the T-shirt artwork folder.');
          await fetch(`https://www.googleapis.com/drive/v3/files/${sx.folder}/permissions?sendNotificationEmail=false`, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' }) });
        }
        sx.ups.push(now);
        await db.from('studio_private').upsert({ key: 'shirts', value: sx, updated_at: new Date().toISOString() });
        const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name', {
          method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-length': String(size), 'x-upload-content-type': type, origin },
          body: JSON.stringify({ name: `${today()} ${name}`, parents: [sx.folder], description: 'T-shirt artwork from the T-shirts page' }),
        });
        if (!r.ok) throw new Error('Google Drive did not accept the artwork. Please try again.');
        return reply(200, { url: r.headers.get('location') });
      }
      // sorder: the whole basket as one order, priced here from the settings (never from the page)
      const who = clean(b.name, 80), phone = clean(b.phone, 30), email = clean(b.email, 120);
      if (who.length < 2) return reply(400, { error: 'Please type your full name.' });
      if (String(phone).replace(/\D/g, '').length < 9) return reply(400, { error: 'Please add a phone number.' });
      const list = (Array.isArray(b.items) ? b.items : []).slice(0, 30);
      if (!list.length) return reply(400, { error: 'Your basket is empty.' });
      const col = (c: any) => (/^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? String(c) : '');
      const box = (p: any) => (p && typeof p === 'object' ? { x: Math.max(0, Math.min(100, +p.x || 50)), y: Math.max(0, Math.min(100, +p.y || 40)), w: Math.max(5, Math.min(100, +p.w || 60)) } : null);
      const side = (x: any) => {
        if (!x || typeof x !== 'object') return null;
        const art = /^[\w-]{20,80}$/.test(String(x.art || '')) ? String(x.art) : '', text = clean(x.text, 120);
        if (!art && !text) return null;
        return { art, an: clean(x.an, 160), ap: box(x.ap), text, tc: col(x.tc) || '#151515', tp: box(x.tp), font: clean(x.font, 30) };
      };
      const sh: any[] = [];
      for (const it of list) {
        const t = types.find((x: any) => x.id === clean(it && it.type, 24)), d = it.design ? designs.find((x: any) => x.id === clean(it.design, 24)) : null;
        if (!t || (it.design && !d)) return reply(400, { error: 'A shirt in your basket is no longer available. Please remove it and add it again.' });
        const sz: Record<string, number> = {};
        for (const k of sizes) { const n = Math.max(0, Math.min(500, Math.round(+(it.sizes || {})[k] || 0))); if (n) sz[k] = n; }
        const front = d ? null : side(it.front), backS = d ? null : side(it.back);
        if (!d && !front && !backS) return reply(400, { error: 'A personalised shirt in your basket has no text or artwork. Please add some, or remove it.' });
        const colour = colours.find((c: any) => c.name === clean(it.colour, 30)) || (d ? null : colours[0]) || null;
        const pr = shirtPrice(t, { sizes: sz, extra: d ? d.extra : 0, back: !!backS, backPrice: back });
        if (!pr.ok) return reply(400, { error: pr.msg });
        sh.push({ type: { id: t.id, name: t.name }, design: d ? { id: d.id, name: d.name, pic: d.pic } : null, colour, sizes: sz, qty: pr.qty, unit: pr.unit, front, back: backS, notes: clean(it.notes, 300) });
      }
      const loc = locs.find((l: any) => l.id === clean(b.loc, 8)) || null;
      if (locs.length && !loc) return reply(400, { error: 'Please choose where to pick up or deliver.' });
      const vid = /^[a-z0-9-]{8,40}$/i.test(String(b.v || '')) ? String(b.v) : '';
      const { count } = await db.from('studio_rows').select('id', { count: 'exact', head: true }).eq('kind', 'order').gte('updated_at', new Date(Date.now() - 3600_000).toISOString());
      if ((count ?? 0) >= 60) return reply(429, { error: 'We are getting a lot of orders right now. Please WhatsApp us.' });
      const sub = Math.round(sh.reduce((n, x) => n + x.unit * x.qty, 0) * 100) / 100, fee = loc ? loc.fee : 0, total = Math.round((sub + fee) * 100) / 100;
      const code = nextCode(await rows('order'), 'OR-'), ready = readyWindow(st.shirtDays || SHIRT_DEFAULTS.days, today());
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', track = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => A[x % A.length]).join('');
      const delivery = loc && loc.kind === 'delivery' ? 'Delivery' : 'Pickup';
      const sizesTxt = (z: Record<string, number>) => Object.entries(z).map(([k, n]) => `${k}×${n}`).join(' ');
      const id = await insert('order', {
        code, track, date: today(), ready, gtitle: 'T-shirts page', vid, name: who, phone, email,
        delivery, loc, address: clean(b.address, 300), notes: clean(b.notes, 600), shirts: sh,
        items: [...sh.map(x => ({ id: x.front?.art || x.back?.art || '', n: sizesTxt(x.sizes), p: x.type.id, product: `T-shirt: ${x.design ? x.design.name : 'Personalised'} · ${x.type.name}${x.colour ? ' · ' + x.colour.name : ''}${x.back ? ' · front and back' : ''} · ${sizesTxt(x.sizes)}`, price: x.unit, qty: x.qty })), ...(fee ? [{ id: '', n: loc!.name, p: 'delivery', product: `Delivery: ${loc!.name}`, price: fee, qty: 1 }] : [])],
        subtotal: sub, fee, total, paid: 0, status: 'New',
      });
      const n = sh.reduce((k, x) => k + x.qty, 0), to = String(biz.notifyPhone || '').trim();
      if (to) await sendSMS(intl(to), `jOsei Studio: ${who} ordered ${n} T-shirt${n === 1 ? '' : 's'} (${code}), ${total} cedis, ${delivery === 'Delivery' ? 'delivery to ' + loc!.name : 'pick up'}.`).catch(() => {});
      const link = /^(https:\/\/joseimediahub\.github\.io\/[\w-]+\/|http:\/\/localhost:\d+\/)$/.test(String(b.link || '')) ? String(b.link) : '';
      const fmtD = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
      if (await smsAllowed(intl(phone), ipOf(req))) await sendSMS(intl(phone), `Hello ${firstName(who)}, we have your T-shirt order. It should be ready between ${fmtD(ready.from)} and ${fmtD(ready.to)}. Order code: ${track}.${link ? ` Track it: ${link}#frames/track/${track}` : ''}`).catch(() => {});
      return reply(200, { ok: true, code, track, id, total, ready, delivery: delivery === 'Delivery', payOn: !!(await psKey()) });
    }

    if (b.a === 'frames' || b.a === 'fup' || b.a === 'forder' || b.a === 'ftrack') {
      const s = await settings(), biz = s.business || {};
      const frames = (s.store?.frames || []).filter((f: any) => f && f.name && Array.isArray(f.sizes) && f.sizes.length).map((f: any) => ({
        id: clean(f.id, 24), name: clean(f.name, 80), style: clean(f.style, 10), colour: clean(f.colour, 12), desc: clean(f.desc, 200),
        sizes: f.sizes.filter((z: any) => z && +z.price > 0).map((z: any) => ({ label: clean(z.label, 30), price: +z.price })).slice(0, 30),
      }));
      const locs = parseLocs(biz.frameLocs);
      if (b.a === 'frames') {
        const albums = (await rows('album')).filter(x => x.data.show !== 'No' && x.data.cover).sort((x, y) => (+x.data.order || 0) - (+y.data.order || 0));
        return reply(200, { frames, locs, note: clean(biz.frameNote, 300), sample: clean(albums[0]?.data.cover, 500), pbooks: (s.store?.albums || []).length, shirts: 1, payOn: !!(await psKey()), biz: { name: biz.name, whatsapp: biz.whatsapp, phones: biz.phones, address: biz.address, email: biz.email, hours: biz.hours, instagram: biz.instagram, facebook: biz.facebook, tiktok: biz.tiktok, momo: biz.momo, momoName: biz.momoName } });
      }
      if (b.a === 'ftrack') {
        // Track your order: the random tracking code from the SMS (never the OR- number, which is easy to guess).
        const tc = clean(b.code, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (tc.length < 6) return reply(400, { error: 'Please type the order code from your SMS.' });
        const { data: o } = await db.from('studio_rows').select('id,data').eq('kind', 'order').eq('deleted', false).eq('data->>track', tc).limit(1).maybeSingle();
        if (!o) return reply(404, { error: 'We could not find that order code. Please check it, or WhatsApp us.' });
        const d = o.data as Record<string, any>, owe = d.status === 'Cancelled' ? 0 : Math.max(0, Math.round(((+d.total || 0) - (+d.paid || 0)) * 100) / 100);
        return reply(200, { id: o.id, code: tc, owe, total: +d.total || 0, payOn: owe > 0 && !!(await psKey()), status: clean(d.status, 20), date: clean(d.date, 10), ready: d.ready || null, first: clean(String(d.name || '').split(' ')[0], 40), loc: clean(d.loc?.name, 80), delivery: d.delivery === 'Delivery', items: d.pbook ? [{ name: `Photobook: ${clean(d.pbook.album?.name, 60)}`, size: `${(d.pbook.pages || []).length} pages`, qty: +d.pbook.qty || 1 }] : d.shirts ? (d.shirts as any[]).map((x: any) => ({ name: `T-shirt: ${clean(x.design?.name || 'Personalised', 60)}`, size: Object.entries(x.sizes || {}).map(([k, n]) => `${k}×${n}`).join(' '), qty: +x.qty || 1 })) : (d.frames || []).map((f: any) => ({ name: clean(f.name, 80), size: clean(f.size, 30), qty: +f.qty || 1 })) });
      }
      if (!frames.length) return reply(400, { error: 'Frames are not on sale yet. Please WhatsApp us.' });
      if (b.a === 'fup') {
        const size = Math.round(+b.size || 0), name = clean(b.name2, 160) || 'photo.jpg', type = clean(b.type, 60);
        if (!/^image\//.test(type) && !/\.(jpe?g|png|webp|tiff?)$/i.test(name)) return reply(400, { error: 'Please send a photo (JPG or PNG).' });
        if (!(size > 0) || size > 80 * 1024 ** 2) return reply(400, { error: 'That photo is too big (80 MB is the most).' });
        const origin = clean(req.headers.get('origin'), 200);
        if (!/^(https:\/\/joseimediahub\.github\.io|http:\/\/localhost:\d+)$/.test(origin)) return reply(400, { error: 'Bad page.' });
        if (!await allow('fup:' + ipOf(req), 40, 3600_000)) return reply(429, { error: 'That is a lot of uploads at once. Please try again in an hour or WhatsApp us.' });
        // One Drive folder for all frame photos (shared view-only by link so the team's order screen shows them).
        const { data: pr } = await db.from('studio_private').select('value').eq('key', 'frames').maybeSingle();
        const fx = (pr?.value || {}) as Record<string, any>, now = Date.now();
        fx.ups = (Array.isArray(fx.ups) ? fx.ups : []).filter((t: number) => now - t < 3600_000);
        if (fx.ups.length >= 80) return reply(429, { error: 'We are getting a lot of frame orders right now. Please try again in an hour or WhatsApp us.' });
        const tok = await driveToken();
        if (!fx.folder) {
          const root = (s.drive || {}).root;
          const f = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Frame orders (photos from clients)', mimeType: 'application/vnd.google-apps.folder', ...(root ? { parents: [root] } : {}) }) });
          fx.folder = (await f.json()).id;
          if (!fx.folder) throw new Error('Could not make the frame photos folder.');
          await fetch(`https://www.googleapis.com/drive/v3/files/${fx.folder}/permissions?sendNotificationEmail=false`, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' }) });
        }
        fx.ups.push(now);
        await db.from('studio_private').upsert({ key: 'frames', value: fx, updated_at: new Date().toISOString() });
        const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name', {
          method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-length': String(size), 'x-upload-content-type': type || 'image/jpeg', origin },
          body: JSON.stringify({ name: `${today()} ${name}`, parents: [fx.folder], description: 'Frame order photo from the Frames page' }),
        });
        if (!r.ok) throw new Error('Google Drive did not accept the photo. Please try again.');
        return reply(200, { url: r.headers.get('location') });
      }
      // forder: everything in the client's cart, one order
      const who = clean(b.name, 80), phone = clean(b.phone, 30), email = clean(b.email, 120);
      if (who.length < 2) return reply(400, { error: 'Please type your full name.' });
      if (String(phone).replace(/\D/g, '').length < 9) return reply(400, { error: 'Please add a phone number.' });
      const list = (Array.isArray(b.items) ? b.items : []).slice(0, 30);
      if (!list.length) return reply(400, { error: 'Your cart is empty.' });
      const fr: any[] = [];
      for (const it of list) {
        const f = frames.find((x: any) => x.id === clean(it && it.frame, 24)), sizeLbl = clean(it && it.size, 30), qty = Math.max(1, Math.min(20, Math.round(+it.qty || 1)));
        const unit = f ? framePrice(f, sizeLbl, 1) : 0, fid = clean(it.fid, 80);
        if (!f || !(unit > 0)) return reply(400, { error: 'A frame or size in your cart is no longer available. Please remove it and add it again.' });
        if (!/^[\w-]{20,80}$/.test(fid)) return reply(400, { error: 'A photo in your cart did not arrive. Please remove it and add it again.' });
        const c = it.crop || {}, orient = it.orient === 'land' ? 'land' : 'port';
        fr.push({ id: f.id, name: f.name, style: f.style, colour: f.colour, size: sizeLbl, orient, qty, unit, photo: fid, n: clean(it.fname, 160) || 'photo.jpg', px: Math.round(+it.px || 0), py: Math.round(+it.py || 0),
          crop: { x: Math.max(0, Math.min(100, +c.x || 50)), y: Math.max(0, Math.min(100, +c.y || 50)), z: Math.max(1, Math.min(20, +c.z || 1)) } });
      }
      const loc = locs.find(l => l.id === clean(b.loc, 8)) || null;
      if (locs.length && !loc) return reply(400, { error: 'Please choose where to pick up or deliver.' });
      const vid = /^[a-z0-9-]{8,40}$/i.test(String(b.v || '')) ? String(b.v) : '';
      const { count } = await db.from('studio_rows').select('id', { count: 'exact', head: true }).eq('kind', 'order').gte('updated_at', new Date(Date.now() - 3600_000).toISOString());
      if ((count ?? 0) >= 60) return reply(429, { error: 'We are getting a lot of orders right now. Please WhatsApp us.' });
      const sub = fr.reduce((n, x) => n + x.unit * x.qty, 0), fee = loc ? loc.fee : 0, total = Math.round((sub + fee) * 100) / 100;
      const code = nextCode(await rows('order'), 'OR-'), ready = readyWindow(biz.frameDays, today());
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', track = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => A[x % A.length]).join('');
      const delivery = loc && loc.kind === 'delivery' ? 'Delivery' : 'Pickup';
      const id = await insert('order', {
        code, track, date: today(), ready, gtitle: 'Frames page', vid, name: who, phone, email,
        delivery, loc, address: clean(b.address, 300), notes: clean(b.notes, 600), frames: fr,
        items: [...fr.map(x => ({ id: x.photo, n: x.n, p: x.id, product: `${x.name} · ${x.size} ${x.orient === 'land' ? 'landscape' : 'portrait'}`, price: x.unit, qty: x.qty })), ...(fee ? [{ id: '', n: loc!.name, p: 'delivery', product: `Delivery: ${loc!.name}`, price: fee, qty: 1 }] : [])],
        subtotal: sub, fee, total, paid: 0, status: 'New',
      });
      const to = String(biz.notifyPhone || '').trim();
      if (to) await sendSMS(intl(to), `jOsei Studio: ${who} ordered ${fr.length} frame${fr.length === 1 ? '' : 's'} (${code}), ${total} cedis, ${delivery === 'Delivery' ? 'delivery to ' + loc!.name : 'pick up'}.`).catch(() => {});
      // The client's SMS: the tracking code and link (only to a page on our own site).
      const link = /^(https:\/\/joseimediahub\.github\.io\/[\w-]+\/|http:\/\/localhost:\d+\/)$/.test(String(b.link || '')) ? String(b.link) : '';
      const fmtD = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
      if (await smsAllowed(intl(phone), ipOf(req))) await sendSMS(intl(phone), `Hello ${firstName(who)}, your order has been placed. It should be ready between ${fmtD(ready.from)} and ${fmtD(ready.to)}. ${delivery === 'Delivery' ? 'Our delivery team will call you.' : 'We will call you when it is ready.'} Order code: ${track}.${link ? ` Track it: ${link}#frames/track/${track}` : ''} - ${biz.name || 'jOsei Media Hub'}`).catch(() => {});
      return reply(200, { ok: true, code, track, id, total, ready, delivery: delivery === 'Delivery', payOn: !!(await psKey()) });
    }

    // Gallery share pages (built by the GitHub deploy so WhatsApp shows the cover): only for the workflow holding SHARE_KEY.
    if (b.a === 'shares') {
      const key = Deno.env.get('SHARE_KEY') || '';
      if (!key || String(b.key || '') !== key) return reply(403, { error: 'Not allowed' });
      const s = await settings(), biz = s.business || {}, t = today();
      const list = (await rows('gallery')).map(r => r.data).filter(g => g.slug && !(g.expire && g.expire < t)).map(g => {
        const first = ((g.sets || [])[0]?.files || [])[0];
        return { slug: clean(g.slug, 80), title: clean(g.title, 120), cover: g.pin ? '' : clean(g.cover || first?.id || '', 80), date: g.showdate === 'No' ? '' : clean(g.date, 10) };
      });
      return reply(200, { biz: { name: biz.name || 'jOsei Media Hub' }, list });
    }
    /* ----- price lists: #prices and #prices/<card>. Only the rate rows that come from the rate cards (they have a key). ----- */
    if (b.a === 'rates') {
      const s = await settings(), biz = s.business || {};
      // only the prices for everyone: a row marked for one kind of client (Corporate, NGO…) never shows on the public pages
      const rates = (await rows('rate')).map(r => r.data).filter(r => r.key && !r.ctype).map(r => ({ key: clean(r.key, 40), name: clean(r.name, 160), price: +r.price || 0, unit: clean(r.unit, 30), incl: String(r.incl ?? '').slice(0, 1200), photo: /^https:\/\//.test(String(r.photo || '')) ? clean(r.photo, 500) : '', active: r.active === 'No' ? 'No' : 'Yes' }));
      return reply(200, { rates, biz: { name: clean(biz.name || 'jOsei Media Hub', 80), whatsapp: clean(biz.whatsapp, 30), phones: clean(biz.phones, 80), email: clean(biz.email, 80), address: clean(biz.address, 200),
        momo: clean(biz.momo, 30), momoName: clean(biz.momoName, 80), bank: clean(biz.bank, 80), acctName: clean(biz.acctName, 80), acctNo: clean(biz.acctNo, 40) } });
    }
    /* ----- link in bio: #links/<source> (like CloudSpot's social site). Counts views and taps per button and per source. ----- */
    if (b.a === 'links' || b.a === 'lhit') {
      const s = await settings(), biz = s.business || {}, L = (s.system || {}).links || {};
      const src = clean(b.src, 12).toLowerCase().replace(/[^a-z0-9]/g, '') || 'direct';
      const { data: sr } = await db.from('studio_rows').select('data').eq('id', 'lstat').maybeSingle();
      const st = (sr?.data || {}) as any, mon = today().slice(0, 7);
      const bump = (o: any, k: string) => { o = o && typeof o === 'object' ? o : {}; o[k] = (+o[k] || 0) + 1; return o; };
      if (b.a === 'lhit') {
        const id = clean(b.id, 40).replace(/[^a-z0-9-]/gi, ''); if (!id) return reply(400, { error: 'Bad request' });
        const nd = { ...st, clicks: bump(st.clicks, id), mclicks: { ...(st.mclicks || {}), [mon]: bump((st.mclicks || {})[mon], id) } };
        await db.from('studio_rows').upsert({ id: 'lstat', kind: 'lstat', data: nd, deleted: false });
        return reply(200, { ok: true });
      }
      if (!b.peek) await db.from('studio_rows').upsert({ id: 'lstat', kind: 'lstat', data: { ...st, views: bump(st.views, mon), src: bump(st.src, src) }, deleted: false });
      const reviews = (await rows('review')).filter(r => r.data.show !== 'No' && +r.data.rating >= 1);
      const avg = reviews.length ? Math.round(reviews.reduce((x, r) => x + Math.min(5, +r.data.rating || 5), 0) / reviews.length * 10) / 10 : 0;
      const covers = (await rows('gallery')).filter(g => g.data.home === 'Yes' && g.data.cover && g.data.pub !== 'No' && !g.data.pin).map(g => clean(g.data.cover, 80)).slice(0, 9);
      const items = (Array.isArray(L.items) ? L.items : []).filter((x: any) => x && x.on !== false).slice(0, 20).map((x: any) => ({ id: clean(x.id, 40), t: clean(x.t, 60), u: clean(x.u, 400), ic: clean(x.ic, 12) }));
      return reply(200, { biz: { name: clean(biz.name, 80) || 'jOsei Media Hub', whatsapp: clean(biz.whatsapp, 30), instagram: clean(biz.instagram, 200), tiktok: clean(biz.tiktok, 200), facebook: clean(biz.facebook, 200), youtube: clean(biz.youtube, 200), email: clean(biz.email, 120), address: clean(biz.address, 200) },
        about: clean(L.about, 400), tag: clean(L.tag, 120), cover: clean(L.cover, 80) || covers[0] || '', photos: covers, items, avg, count: reviews.length });
    }
    /* ----- client portal: #me/<token> (like Fotostudio's client space): everything for one client in one private link ----- */
    if (b.a === 'portal') {
      const GONE = 'This link is not valid any more. Please ask us for a new one.';
      const tok = clean(b.t, 40); if (!/^[a-z0-9]{20,40}$/i.test(tok)) return reply(404, { error: GONE });
      const { data: cr } = await db.from('studio_rows').select('id,data').eq('kind', 'client').eq('deleted', false).eq('data->>ptok', tok).maybeSingle();
      if (!cr) return reply(404, { error: GONE });
      const c = cr.data as any, s = await settings(), biz = s.business || {}, payOn = !!(await psKey());
      const [bks, jobs, cts, qs, gals, rvs, pays, rates] = await Promise.all(['booking', 'job', 'contract', 'quest', 'gallery', 'review', 'payment', 'rate'].map(k => rows(k)));
      const mine = bks.filter(x => x.data.client === cr.id && !['Lost'].includes(x.data.status));
      const bkIds = new Set(mine.map(x => x.id)), myJobs = jobs.filter(j => bkIds.has(j.data.booking)), jobIds = new Set(myJobs.map(j => j.id));
      const reviewed = new Set(rvs.map(r => String(r.data.job || '')));
      const bookings = mine.sort((x, y) => String(y.data.sdate || '').localeCompare(String(x.data.sdate || ''))).slice(0, 30).map(x => {
        const k = x.data, m = bookingMoney({ ...k, id: x.id }, { rates: rates.map(r => r.data), payments: pays.filter(p => p.data.booking === x.id).map(p => p.data), S: s.system || {} });
        const j = myJobs.find(jj => jj.data.booking === x.id);
        return { id: x.id, code: clean(k.code, 20), what: clean(k.etype || k.service, 60), date: clean(k.sdate, 10), time: clean(k.stime, 5), loc: clean(k.loc, 100), status: clean(k.status, 30), total: m.total, paid: m.paid, balance: m.balance,
          quote: k.qsent && !k.qacc && ['New Enquiry', 'Quote Sent'].includes(k.status), job: j ? clean(j.data.status, 30) : '', review: j && ['Delivered', 'Closed'].includes(j.data.status) && !reviewed.has(j.id) ? j.id : '' };
      });
      const docs = [
        ...cts.filter(x => (x.data.client === cr.id || jobIds.has(x.data.job)) && !['Draft', 'Void'].includes(x.data.status)).map(x => ({ kind: 'contract', id: x.id, title: clean(x.data.title, 100), done: !!x.data.signed })),
        ...qs.filter(x => x.data.client === cr.id || jobIds.has(x.data.job)).map(x => ({ kind: 'q', id: x.id, title: clean(x.data.title, 100), done: x.data.status === 'Answered' })),
      ];
      const galleries = gals.filter(g => (g.data.client === cr.id || jobIds.has(g.data.job)) && g.data.pub !== 'No' && g.data.arch !== 'Yes').map(g => ({ slug: clean(g.data.slug, 80), title: clean(g.data.title, 100), cover: clean(g.data.cover, 80), date: clean(g.data.date, 10), expire: clean(g.data.expire, 10) }));
      return reply(200, { name: clean(c.nick || String(c.name || '').split(' ')[0], 40), full: clean(c.name, 80), me: { phone: clean(c.phone, 30), email: clean(c.email, 120) }, biz: { name: clean(biz.name, 80) || 'jOsei Media Hub', whatsapp: clean(biz.whatsapp, 30) }, payOn, bookings, docs, galleries,
        loyalty: (() => { const L = loyalty({ ...c, id: cr.id }, { payments: pays.map(p => p.data), bookings: bks.map(x => ({ ...x.data, id: x.id })), S: s.system || {} }); return { total: L.total, worth: L.worth, friends: L.friends, refPts: L.refPts, per: L.per, val: L.val }; })(),
        ref: clean(c.code, 20) });
    }
    /* ----- payment links: #buy (all open links) and #buy/<id> (one link) ----- */
    if (b.a === 'plink') {
      const s = await settings(), biz = s.business || {}, payOn = !!(await psKey());
      const B = { name: clean(biz.name, 80) || 'jOsei Media Hub', whatsapp: clean(biz.whatsapp, 30) };
      if (b.id) { const L = await plinkOf(clean(b.id, 40)); if (!L) return reply(404, { error: 'This payment link is closed or was not found. Please WhatsApp us.' }); return reply(200, { link: plinkPublic(L.id, L.data), payOn, biz: B }); }
      const all = (await rows('paylink')).filter(L => L.data.active !== 'No' && L.data.list !== 'No' && !(+L.data.limit > 0 && (+L.data.sold || 0) >= +L.data.limit));
      return reply(200, { links: all.sort((x, y) => String(x.data.code).localeCompare(String(y.data.code))).map(L => plinkPublic(L.id, L.data)), payOn, biz: B });
    }
    /* ----- gift vouchers: #gift (buy) and #giftcard/<id> (the card to send) ----- */
    if (b.a === 'giftinfo' || b.a === 'giftnew' || b.a === 'giftcard') {
      const s = await settings(), biz = s.business || {}, G = (s.system || {}).gift || {};
      const amounts = (Array.isArray(G.amounts) && G.amounts.length ? G.amounts : [200, 500, 1000, 2000]).map((x: any) => Math.round(+x)).filter((x: number) => x >= 10 && x <= 100000).slice(0, 8);
      if (b.a === 'giftinfo') return reply(200, { on: G.on !== false, amounts, free: G.free !== false, min: Math.max(10, +G.min || 100), months: Math.max(1, Math.min(36, +G.months || 12)), note: clean(G.note, 300), payOn: !!(await psKey()), biz: { name: clean(biz.name, 80) || 'jOsei Media Hub', whatsapp: clean(biz.whatsapp, 30) } });
      if (b.a === 'giftcard') {
        const id = clean(b.id, 40); if (!UUID.test(id)) return reply(404, { error: 'Not found' });
        const { data: g } = await db.from('studio_rows').select('data').eq('id', id).eq('kind', 'gift').eq('deleted', false).maybeSingle();
        if (!g) return reply(404, { error: 'This gift voucher was not found.' });
        const k = g.data as any;
        if (k.coupon && k.status === 'Paid') { const { data: cp } = await db.from('studio_rows').select('data').eq('id', k.coupon).maybeSingle(); if (cp && (+cp.data.uses || 0) >= (+cp.data.max || 1)) k.status = 'Used'; }
        return reply(200, { status: k.status, code: k.status === 'Unpaid' ? '' : clean(k.gcode, 20), amount: +k.amount, to: clean(k.to, 60), from: clean(k.from, 60), msg: clean(k.msg, 300), expires: clean(k.expires, 10), biz: { name: clean(biz.name, 80) || 'jOsei Media Hub', whatsapp: clean(biz.whatsapp, 30) } });
      }
      if (G.on === false) return reply(400, { error: 'Gift vouchers are not on sale right now.' });
      const amount = Math.round(+b.amount || 0);
      if (!(amounts.includes(amount) || (G.free !== false && amount >= Math.max(10, +G.min || 100) && amount <= 50000))) return reply(400, { error: 'Please choose an amount.' });
      const from = clean(b.from, 60), phone = clean(b.phone, 30), to = clean(b.to, 60);
      if (!from || phone.replace(/\D/g, '').length < 9 || !to) return reply(400, { error: 'Please fill in your name, your phone and who it is for.' });
      if (!await allow('gift:' + ipOf(req), 10, 86400_000)) return reply(429, { error: 'That is a lot of gift vouchers. Please WhatsApp us.' });
      const gifts = await rows('gift'), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rnd = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => A[x % A.length]).join('');
      const exp = new Date(); exp.setMonth(exp.getMonth() + Math.max(1, Math.min(36, +G.months || 12)));
      const id = await insert('gift', { code: nextCode(gifts, 'GV-'), gcode: 'GIFT-' + rnd(4) + '-' + rnd(4), amount, from, phone, email: clean(b.email, 120), to, msg: clean(b.msg, 300), status: 'Unpaid', expires: exp.toISOString().slice(0, 10), made: today(), online: true });
      const to2 = String(biz.notifyPhone || '').trim();
      if (to2 && !(await psKey())) await sendSMS(intl(to2), `jOsei Studio: ${from} (${phone}) wants a GH₵ ${amount} gift voucher for ${to}. Collect payment, then mark it paid in Coupons.`).catch(() => {});
      return reply(200, { id });
    }
    /* ----- group kitty: #kitty/<booking id>: friends and family chip in towards a session ----- */
    if (b.a === 'kitty') {
      const id = clean(b.id, 40), x = UUID.test(id) ? await bookingMoneyOf(id) : null;
      if (!x || x.bk.data.kitty !== 'Yes' || ['Cancelled', 'Lost'].includes(x.bk.data.status)) return reply(404, { error: 'This group kitty was not found or is closed.' });
      const s = await settings(), biz = s.business || {}, k = x.bk.data;
      const { data: pr } = await db.from('studio_rows').select('data').eq('kind', 'payment').eq('deleted', false).eq('data->>booking', id);
      const gifts = (pr || []).map(p => p.data).filter((p: any) => p.kname).sort((a: any, b: any) => String(b.date).localeCompare(String(a.date))).slice(0, 100).map((p: any) => ({ name: clean(p.kname, 60), msg: clean(p.kmsg, 200), date: clean(p.date, 10) }));
      return reply(200, { title: clean(k.kittyTitle, 100) || `A photo session for ${clean(k.kittyFor, 60) || 'someone special'}`, forName: clean(k.kittyFor, 60), note: clean(k.kittyNote, 500), what: clean(k.etype || k.service, 60), date: clean(k.sdate, 10),
        total: x.m.total, paid: x.m.paid, left: x.m.balance, gifts, payOn: !!(await psKey()), biz: { name: clean(biz.name, 80) || 'jOsei Media Hub', whatsapp: clean(biz.whatsapp, 30) } });
    }
    /* ----- contact forms: #form/<id> (Fotostudio-style lead forms) ----- */
    if (b.a === 'lform' || b.a === 'lsend') {
      const id = clean(b.id, 40); if (!UUID.test(id)) return reply(404, { error: 'This form was not found.' });
      const { data: fr } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'lform').eq('deleted', false).maybeSingle();
      if (!fr || fr.data.on === 'No') return reply(404, { error: 'This form is closed. Please WhatsApp us.' });
      const s = await settings(), biz = s.business || {}, F = fr.data as any;
      const qs = (Array.isArray(F.qs) ? F.qs : []).slice(0, 30).map((q: any) => ({ l: clean(q.l, 160), t: ['text', 'area', 'date', 'choice'].includes(q.t) ? q.t : 'text', o: (Array.isArray(q.o) ? q.o : []).slice(0, 20).map((x: any) => clean(x, 80)), r: !!q.r }));
      if (b.a === 'lform') return reply(200, { title: clean(F.title, 120), intro: clean(F.intro, 1500), thanks: clean(F.thanks, 500), qs, biz: { name: clean(biz.name, 80) || 'jOsei Media Hub', whatsapp: clean(biz.whatsapp, 30) } });
      const name = clean(b.name, 80), phone = clean(b.phone, 30), key = phoneKey(phone);
      if (!name || !key) return reply(400, { error: 'Please add your name and a phone number.' });
      const ans = Array.isArray(b.ans) ? b.ans : [];
      const lines: string[] = [];
      for (let i = 0; i < qs.length; i++) { const v = clean(ans[i], 2000); if (qs[i].r && !v) return reply(400, { error: `Please answer: ${qs[i].l}` }); if (v) lines.push(`${qs[i].l}: ${v}`); }
      const since = new Date(Date.now() - 3600e3).toISOString();
      const { count: hour } = await db.from('studio_rows').select('id', { count: 'exact', head: true }).eq('kind', 'followup').eq('data->>reason', 'Contact form').gte('updated_at', since);
      if ((hour ?? 0) >= 40) return reply(429, { error: 'We are getting a lot of messages right now. Please WhatsApp us instead.' });
      const [clients, fus] = await Promise.all([rows('client'), rows('followup')]);
      const client = clients.find(c => phoneKey(c.data.phone) === key || phoneKey(c.data.wa) === key);
      if (client && fus.filter(f => f.data.client === client.id && f.data.reason === 'Contact form' && f.data.created === today()).length >= 3) return reply(429, { error: 'We already have your messages for today. We will be in touch soon!' });
      const clientId = client?.id || await insert('client', { code: nextCode(clients, 'CL-'), name, phone, email: clean(b.email, 120), ctype: 'Individual', source: 'Contact form: ' + clean(F.title, 60), pref: 'WhatsApp', active: 'Active', added: today(), updates: b.optin ? 'Yes' : '' });
      await insert('followup', { code: nextCode(fus, 'FU-'), created: today(), client: clientId, related: clean(F.title, 60), reason: 'Contact form', due: today(), status: 'Open', outcome: [`${clean(F.title, 80)} (form)`, ...lines].join('\n').slice(0, 4000) });
      await db.from('studio_rows').update({ data: { ...F, n: (+F.n || 0) + 1, last: new Date().toISOString() } }).eq('id', id);
      await markLead(clientId, { src: 'Contact form: ' + clean(F.title, 60), interest: clean(F.title, 80), vid: clean(b.vid, 40) });
      const to2 = String(biz.notifyPhone || '').trim();
      if (to2) await sendSMS(intl(to2), `jOsei Studio: new "${clean(F.title, 40)}" form from ${name} (${phone}). See Follow-ups.`).catch(() => {});
      return reply(200, { ok: true });
    }
    if (b.a === 'portfolio') {
      const s = await settings(), biz = s.business || {};
      const [albums, reviews, jobs, bookings, clients, gals, pfs] = await Promise.all([rows('album'), rows('review'), rows('job'), rows('booking'), rows('client'), rows('gallery'), rows('pf')]);
      const coverOf = new Map<string, string>();
      for (const x of gals) if (x.data.cover) { coverOf.set(x.id, x.data.cover); if (x.data.job) coverOf.set(x.data.job, x.data.cover); }
      const shown = reviews.filter(r => r.data.show !== 'No' && +r.data.rating >= 1);
      const bookingClient = new Map(bookings.map(x => [x.id, x.data.client]));
      const projects = (cid: string) => jobs.filter(j => bookingClient.get(j.data.booking) === cid && j.data.status !== 'Cancelled').length;
      const cmap = new Map(clients.map(c => [c.id, c.data]));
      // The website tab of a review: the studio's pick, else the category its booking was made under, else the gallery's words.
      // Only the tab goes out (gallery titles can carry client names).
      const catOfPk = new Map<string, string>(); for (const c of CAT26 as any[]) for (const x of c.pk) if (!catOfPk.has(x[0])) catOfPk.set(x[0], c.key);
      const galOf = new Map(gals.map(x => [x.id, x.data])), jobOf = new Map(jobs.map(x => [x.id, x.data])), bkOf = new Map(bookings.map(x => [x.id, x.data]));
      const tabOfReview = (r: Row) => {
        const g = galOf.get(r.data.gallery || ''), j = jobOf.get(r.data.job || g?.job || ''), bk = j ? bkOf.get(j.booking) : undefined;
        return siteTab([g?.title, bk?.service, bk?.etype, bk?.package].filter(Boolean).join(' · '), { pick: clean(r.data.tab, 20), cat: catOfPk.get(bk?.package || '') || '' });
      };
      // Newest first (reviews copied from Pixo keep Pixo's order in `seq`), one card per client like Pixo,
      // preferring their newest review that has words. The average counts every review, hidden ones too.
      const newest = (x: Row, y: Row) => String(y.data.date || y.updated_at).localeCompare(String(x.data.date || x.updated_at)) || (+y.data.seq || 0) - (+x.data.seq || 0);
      const who = (r: Row) => (r.data.vid ? 'v:' + r.data.vid : r.data.client || String(r.data.name || '').trim().toLowerCase());
      const cards = new Map<string, Row>();
      for (const r of shown.sort(newest)) { const k = who(r), had = cards.get(k); if (!had || (!had.data.text && r.data.text)) cards.set(k, r); }
      const out = [...cards.values()].sort(newest).slice(0, 60).map(r => ({
        photo: clean(r.data.photo || coverOf.get(r.data.gallery) || coverOf.get(r.data.job) || '', 500),
        name: clean(r.data.name, 80), rating: Math.min(5, Math.max(1, +r.data.rating || 5)), text: clean(r.data.text, 600),
        tags: String(r.data.tags || '').split(',').map(t => t.trim()).filter(Boolean).slice(0, 8),
        projects: r.data.client ? projects(r.data.client) : Math.max(0, +r.data.projects || 0),
        since: r.data.client ? monYear(cmap.get(r.data.client)?.added || '') : clean(r.data.since, 20),
        tab: tabOfReview(r),
      }));
      const rated = reviews.filter(r => +r.data.rating >= 1);
      const avg = rated.length ? rated.reduce((s2, r) => s2 + Math.min(5, +r.data.rating), 0) / rated.length : 0;
      const [gcfg, smsc] = await Promise.all([priv('google'), priv('sms')]);
      return reply(200, {
        signin: { google: /^[\w.-]+\.apps\.googleusercontent\.com$/.test(String(gcfg.clientId || '')) ? String(gcfg.clientId) : '', phone: !!(smsc.key && smsc.sender) },
        theme: ['pixo', 'photo', 'light', 'dark'].includes(biz.rvTheme) ? biz.rvTheme : 'pixo',
        biz: { name: biz.name, intro: biz.intro, whatsapp: biz.whatsapp, email: biz.email, phones: biz.phones, address: biz.address, momo: biz.momo, momoName: biz.momoName, instagram: clean(biz.instagram, 200), facebook: clean(biz.facebook, 200), tiktok: clean(biz.tiktok, 200), youtube: clean(biz.youtube, 200), hours: clean(biz.hours, 120), reply: clean(biz.replyTime, 60) },
        frames: (s.store?.frames || []).length, pbooks: (s.store?.albums || []).length, shirts: Math.max(1, (s.store?.shirtTypes || []).filter((x: any) => x && +x.price > 0).length), shirtPics: ((s.store?.shirts || []).length ? s.store.shirts : SHIRT_DEFAULTS.designs).map((x: any) => clean(x?.pic, 500)).filter(Boolean).slice(0, 3),
        albums: albums.filter(a => a.data.show !== 'No').sort((x, y) => (+x.data.order || 0) - (+y.data.order || 0)).map(a => ({ id: a.id, title: clean(a.data.title, 80), cover: clean(a.data.cover, 500), link: clean(a.data.link, 500), desc: keepLines(a.data.desc, 1500), photos: keepLines(a.data.photos, 60000), tab: siteTab(a.data.title, { pick: clean(a.data.tab, 20) }) })),
        sections: pfs.filter(x => x.data.show !== 'No').sort((x, y) => (+x.data.order || 0) - (+y.data.order || 0)).map(x => {
          const o: Record<string, string> = { id: x.id };
          for (const [k, n] of [['type', 20], ['title', 200], ['label', 120], ['sub', 400], ['intro', 4000], ['photos', 8000], ['items', 6000], ['facts', 2000], ['logo', 500], ['link', 500], ['about', 300]] as [string, number][]) if (x.data[k]) o[k] = keepLines(x.data[k], n);
          return o;
        }),
        pdf: clean(biz.pdf, 500),
        reviews: out, avg, count: rated.length, projects: jobs.filter(j => ['Delivered', 'Closed'].includes(j.data.status)).length,
      });
    }

    /* ----- review link: who is this for? ----- */
    if (b.a === 'job' || b.a === 'review') {
      const id = clean(b.j, 40);
      if (!UUID.test(id)) return reply(404, { error: 'This review link is not valid. Please ask us for a new one.' });
      const { data: job } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'job').eq('deleted', false).maybeSingle();
      if (!job) return reply(404, { error: 'This review link is not valid. Please ask us for a new one.' });
      const { data: bk } = await db.from('studio_rows').select('id,data').eq('id', job.data.booking).maybeSingle();
      const cid = bk?.data?.client;
      const { data: cl } = cid ? await db.from('studio_rows').select('id,data').eq('id', cid).maybeSingle() : { data: null };
      // Many people can review the same job (family, guests): one review per person (their browser id), sending again updates it.
      const rvid = /^[a-z0-9-]{8,40}$/i.test(String(b.v || '')) ? String(b.v) : '';
      const pq = db.from('studio_rows').select('id,data').eq('kind', 'review').eq('deleted', false).eq('data->>job', id);
      const { data: prev } = await (rvid ? pq.eq('data->>vid', rvid) : pq.is('data->>vid', null)).limit(1).maybeSingle();
      const { data: gal } = await db.from('studio_rows').select('id,data').eq('kind', 'gallery').eq('deleted', false).eq('data->>job', id).limit(1).maybeSingle();
      const first = String(cl?.data?.nick || cl?.data?.name || '').trim().split(/\s+/)[0] || '';
      if (b.a === 'job') return reply(200, { first, name: cl?.data?.name || '', service: bk?.data?.service || '', done: !!prev });

      const rating = Math.round(+b.rating);
      if (!(rating >= 1 && rating <= 5)) return reply(400, { error: 'Please choose 1 to 5 stars.' });
      const data = {
        client: cid || '', job: id, vid: rvid || undefined, photo: gal?.data?.cover || '', name: clean(b.name, 80) || cl?.data?.name || 'Client', rating: String(rating), date: today(),
        tags: (Array.isArray(b.tags) ? b.tags : []).map((t: unknown) => clean(t, 40)).filter(Boolean).slice(0, 10).join(', '),
        text: clean(b.text, 1000), show: rating >= 4 ? 'Yes' : 'No', source: 'Review link',
      };
      if (prev) {
        await db.from('studio_rows').update({ data: { ...prev.data, ...data, code: prev.data.code } }).eq('id', prev.id);
      } else {
        await insert('review', { ...data, code: nextCode(await rows('review'), 'RV-') });
      }
      return reply(200, { ok: true });
    }

    /* ----- client gallery: #g/<slug> ----- */
    if (['gallery', 'fav', 'gsel', 'grate', 'gdl', 'greg', 'gorder', 'gbook', 'gview', 'gotp', 'gface', 'gask', 'gorig', 'gshare'].includes(b.a)) {
      // Until we know the gallery's downloads are open to everyone, every photo id in a reply becomes a code.
      let photoIds = new Set<string>(), hide = true;
      const reply = async (status: number, body: unknown) => replyRaw(status, hide && photoIds.size ? await toCodes(body, photoIds) : body);
      const GONE = 'This gallery link is not valid. Please ask us for a new one.';
      const slug = clean(b.s, 24);
      if (!/^[a-z0-9]{6,24}$/.test(slug)) return reply(404, { error: GONE });
      const { data: gr } = await db.from('studio_rows').select('id,data').eq('kind', 'gallery').eq('deleted', false).eq('data->>slug', slug).limit(1).maybeSingle();
      if (!gr) return reply(404, { error: GONE });
      const g = { ...(gr.data as Record<string, any>) }, s = await settings(), biz = s.business || {};
      // Selection (proofing) galleries are for choosing only: never downloadable, and the page shows every photo marked PREVIEW.
      const proof = g.sel === 'Yes';
      if (proof) g.dl = 'No';
      photoIds = new Set<string>((g.sets || []).flatMap((x: any) => x.files || []).filter((f: any) => !f.v && f.id).map((f: any) => String(f.id)));
      if (g.cover) photoIds.add(String(g.cover));
      for (const k of Object.keys(b)) if (k !== 'a') b[k] = await fromCodes(b[k], photoIds);
      const look = { theme: ['light', 'dark', 'cream', 'rose', 'olive', 'sea', 'gold', 'plum', 'kente', 'blush', 'sage', 'night', 'mono', 'film', 'warm', 'ivory', 'charcoal'].includes(g.theme) ? g.theme : 'light', cstyle: ['center', 'left', 'split', 'frame', 'stripe', 'divider', 'journal', 'minimal', 'outline', 'bottom', 'stack'].includes(g.cstyle) ? g.cstyle : 'center', font: ['sans', 'serif', 'modern', 'classic', 'script', 'elegant', 'bold', 'syne', 'tenor', 'airy', 'raleway', 'futura'].includes(g.font) ? g.font : 'sans', grid: ['justified', 'square', 'masonry', 'large', 'mosaic', 'story', 'uniform'].includes(g.grid) ? g.grid : 'justified' };
      // A sent selection stays locked unless the studio pressed "Reopen" after it was sent.
      const selSent = (p: any) => p && p.sent && !(g.reopen && g.reopen[vid] && g.reopen[vid] > p.sent) ? p.sent : '';
      const mus = String(g.music || '').trim(), mdrive = mus.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=download&)?id=)([\w-]{20,})/);
      const music = mdrive ? `https://drive.google.com/uc?export=download&id=${mdrive[1]}` : /^https:\/\/\S+\.(mp3|m4a|aac|ogg|wav)(\?\S*)?$/i.test(mus) ? clean(mus, 500) : '';
      const head = { music, title: clean(g.title, 120), date: g.showdate === 'No' ? '' : clean(g.date, 10), focus: ['center', 'top', 'bottom', 'left', 'right'].includes(g.focus) ? g.focus : 'center', ...look, biz: { name: biz.name || 'jOsei Media Hub', whatsapp: biz.whatsapp || '', momo: biz.momo || '', momoName: biz.momoName || '' } };
      if (g.expire && g.expire < today()) return reply(410, { error: 'This gallery has ended. Please WhatsApp us if you need your photos again.', ...head });
      // Draft galleries (not published yet) open only for the team's preview link, which carries the gallery's private id.
      if (g.pub === 'No' && String(b.pv || '') !== gr.id) return reply(200, { ...head, cover: clean(g.cover, 80), need: 'draft' });
      const pv = await pinCheck('gal:' + gr.id, g.pin, clean(b.pin, 40)); if (pv === 'locked') return reply(429, { error: PIN_LOCKED, ...head });
      if (pv === 'bad' || (String(g.pin ?? '').trim() && !b.pin)) return reply(200, { ...head, need: 'pin', wrong: !!b.pin });
      // Locked until the booking is fully paid? 'Yes' hides the photos; 'dl' shows them but keeps downloads shut.
      let dlDue: { balance: number; payid: string } | null = null;
      if ((g.lock === 'Yes' || g.lock === 'dl') && g.job) {
        const { data: job } = await db.from('studio_rows').select('data').eq('id', g.job).maybeSingle();
        const { data: bk } = job ? await db.from('studio_rows').select('id,data').eq('id', job.data.booking).maybeSingle() : { data: null };
        if (bk) {
          const pays = (await rows('payment')).filter(p => p.data.booking === bk.id).map(p => p.data);
          const rates = (await rows('rate')).map(r => r.data);
          const m = bookingMoney({ ...bk.data, id: bk.id }, { rates, payments: pays, S: s.system || {} });
          if (m.balance > 0 && g.lock === 'Yes') return reply(200, { ...head, cover: clean(g.cover, 80), locked: true, balance: m.balance, payid: (await psKey()) ? bk.id : '' });
          if (m.balance > 0) dlDue = { balance: m.balance, payid: (await psKey()) ? bk.id : '' };
        }
      }
      // Downloads open to everyone (nothing owed, downloads on, no download PIN): the page may have the real ids.
      hide = !(g.dl !== 'No' && !dlDue && !String(g.dpin ?? '').trim());
      // Photos and videos share the sets; videos (v: 1) are listed on their own and never count as photos.
      const files = (g.sets || []).flatMap((x: any) => x.files || []).filter((f: any) => !f.v);
      const vids = (g.sets || []).flatMap((x: any) => x.files || []).filter((f: any) => f.v);
      const byId = new Map(files.map((f: any) => [f.id, f]));
      const stId = 'gs-' + gr.id;
      const { data: sr } = await db.from('studio_rows').select('data').eq('id', stId).maybeSingle();
      const st = (sr?.data || { views: 0, fav: {} }) as Record<string, any>;
      st.fav = st.fav || {};
      const vid = /^[a-z0-9-]{8,40}$/i.test(String(b.v || '')) ? String(b.v) : '';
      // Gallery activity (opened, signed in, chose, downloaded…): a line in the gallery's activity log, and for the kinds
      // George picked under Settings → Gallery alerts, a notification in the team's bell (once an hour per person and kind).
      const ADMIN_URL = 'https://joseimediahub.github.io/josei-studio/';
      const pending: { t: string; x: Record<string, unknown> }[] = [];
      const whoIs = () => clean(visitor?.name || st.fav[vid]?.name || st.seen?.[vid]?.name || '', 60) || 'A visitor';
      const track = (t: string, x: Record<string, unknown> = {}) => { if (galAct(st, { t, vid, name: whoIs(), ...x })) pending.push({ t, x }); };
      const officeTo = async () => {
        const { data } = await db.from('studio_staff').select('name,access,active').eq('active', true);
        return ((data || []) as any[]).filter(x => ['admin', 'secretary'].includes(x.access)).map(x => String(x.name));
      };
      const notifyTeam = async (to: string[], title: string, body: string, type = 'gal') => {
        const at = new Date().toISOString(), list = [...new Set(to.filter(Boolean))];
        if (list.length) await db.from('studio_rows').insert(list.map(n => ({ id: crypto.randomUUID(), kind: 'notif', deleted: false, data: { to: n, title, body, ref: gr.id, type, at, by: 'Gallery', read: '', arch: '' } })));
      };
      const sendAlerts = async () => {
        const prefs = (s.system || {}).galAlerts || {};
        const go = pending.splice(0).filter(e => e.t !== 'selsent' && galAlertNow(e.t, prefs));
        if (!go.length) return;
        st.alerted = st.alerted && typeof st.alerted === 'object' ? st.alerted : {};
        const now = Date.now(), quiet = ['open', 'login', 'view', 'fav', 'dl', 'share', 'selstart', 'selchange'];
        const fresh = go.filter(e => { const k = `${vid}:${e.t}`; if (quiet.includes(e.t) && now - (Date.parse(st.alerted[k]) || 0) < 3600_000) return false; st.alerted[k] = new Date(now).toISOString(); return true; });
        if (!fresh.length) return;
        await db.from('studio_rows').upsert({ id: stId, kind: 'gstat', data: st, deleted: false });
        const to = await officeTo();
        for (const e of fresh) await notifyTeam(to, `${whoIs()}: ${galActLabel(e.t).toLowerCase()}`, [clean(g.title, 80), e.x.n ? `${e.x.n}${e.t === 'review' ? ' stars' : ' photos'}` : '', clean(e.x.x, 140)].filter(Boolean).join(' · '));
      };
      const saveSt = async () => { const { error } = await db.from('studio_rows').upsert({ id: stId, kind: 'gstat', data: st, deleted: false }); if (error) throw error; await sendAlerts().catch(() => {}); };
      // Visitors who registered (name, phone, email) are kept as leads, one row per person per gallery.
      const viId = vid ? `vi:${gr.id}:${vid}` : '';
      const { data: vr } = viId ? await db.from('studio_rows').select('data').eq('id', viId).maybeSingle() : { data: null };
      const visitor = (vr?.data || null) as Record<string, any> | null;
      const saveVisitor = async (patch: Record<string, unknown>) => {
        if (!viId || !visitor) return;
        Object.assign(visitor, patch);
        await db.from('studio_rows').upsert({ id: viId, kind: 'visitor', data: visitor, deleted: false });
      };
      // Everyone who opens a client link gives a name and phone first (email too if the gallery asks). Only the team's preview link skips it.
      const reg = String(b.pv || '') === gr.id ? '' : g.reg === 'email' ? 'email' : 'name';
      // Watermark: the gallery's own ('Yes'), none ('No'), or the studio watermark from Settings (anything else).
      const sysW = ((s.system || {}).wm || {}) as Record<string, any>;
      const W = (g.wm === 'Yes' ? g : g.wm === 'No' ? null : sysW.on === 'Yes' ? sysW : null) as Record<string, any> | null;
      const wmLogoOk = !!W && W.wmType === 'image' && /^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(String((s.system || {}).wmImg || '')) && String(s.system.wmImg).length < 150000;
      const myReview = async () => {
        if (!vid) return null;
        const { data } = await db.from('studio_rows').select('id,data').eq('kind', 'review').eq('deleted', false).eq('data->>gallery', gr.id).eq('data->>vid', vid).limit(1).maybeSingle();
        return data as Row | null;
      };
      const products = (s.store?.products || []).filter((p: any) => p && p.name && +p.price > 0).map((p: any) => ({ id: clean(p.id, 20), name: clean(p.name, 80), price: +p.price, desc: clean(p.desc, 160) }));
      const shop = g.shop === 'Yes' && products.length > 0;
      const books = g.book === 'Yes' ? (s.store?.books || []).filter((x: any) => x && x.name && +x.price > 0).map((x: any) => ({ id: clean(x.id, 20), name: clean(x.name, 80), price: +x.price, inc: Math.max(0, Math.round(+x.inc || 0)), extra: Math.max(0, +x.extra || 0), desc: clean(x.desc, 160) })) : [];

      const otpOn = !!reg && g.otp === 'Yes';
      if (b.a === 'gotp') {
        // Text a 6-digit code to the visitor's phone (Kwikpic-style verified numbers).
        if (!otpOn || !vid) return reply(400, { error: 'Phone codes are not needed for this gallery.' });
        const to = intl(clean(b.phone, 30));
        if (!to) return reply(400, { error: 'Please type a full phone number, e.g. 024 123 4567.' });
        const id = `${gr.id}:${vid}`, now = Date.now();
        const { data: old } = await db.from('studio_otp').select('sent').eq('id', id).maybeSingle();
        const recent = ((old?.sent || []) as string[]).filter(t => now - Date.parse(t) < 3600_000);
        if (recent.length >= 3) return reply(429, { error: 'Too many codes for this phone. Please try again in an hour.' });
        const { count } = await db.from('studio_otp').select('id', { count: 'exact', head: true }).gte('expires', new Date(now).toISOString());
        if ((count ?? 0) >= 300) return reply(429, { error: 'Too many people are checking in right now. Please try again shortly.' });
        if (!await smsAllowed(to, ipOf(req))) return reply(429, { error: 'Too many codes have been sent. Please try again later or WhatsApp us.' });
        const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
        await sendSMS(to, `${code} is your code to open "${clean(g.title, 60)}" from ${biz.name || 'jOsei Media Hub'}. It works for 10 minutes.`);
        await db.from('studio_otp').upsert({ id, phone: to, hash: await sha(code + ':' + id), tries: 0, sent: [...recent, new Date(now).toISOString()], expires: new Date(now + 600_000).toISOString() });
        return reply(200, { ok: true });
      }
      if (b.a === 'greg') {
        if (!reg || !vid) return reply(400, { error: 'Registration is not needed for this gallery.' });
        if (otpOn) {
          const id = `${gr.id}:${vid}`;
          const { data: o } = await db.from('studio_otp').select('*').eq('id', id).maybeSingle();
          if (!o || Date.parse(o.expires) < Date.now()) return reply(400, { error: 'Please ask for a code first (or ask again: codes last 10 minutes).', otp: true });
          if (o.phone !== intl(clean(b.phone, 30))) return reply(400, { error: 'That code was sent to a different number. Please ask for a new code.', otp: true });
          if (o.tries >= 5) return reply(429, { error: 'Too many wrong codes. Please ask for a new one.', otp: true });
          if (o.hash !== await sha(String(b.code || '').replace(/\D/g, '') + ':' + id)) {
            await db.from('studio_otp').update({ tries: o.tries + 1 }).eq('id', id);
            return reply(400, { error: 'That code is not right. Please check the SMS.', otp: true });
          }
          await db.from('studio_otp').delete().eq('id', id);
        }
        const name = clean(b.name, 80), phone = clean(b.phone, 30), email = clean(b.email, 120).toLowerCase();
        if (name.length < 2) return reply(400, { error: 'Please add your name.' });
        if (String(phone).replace(/\D/g, '').length < 9) return reply(400, { error: 'Please add a phone or WhatsApp number.' });
        if (reg === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply(400, { error: 'Please add a valid email address.' });
        const { count } = await db.from('studio_rows').select('id', { count: 'exact', head: true }).eq('kind', 'visitor').eq('data->>gallery', gr.id);
        if ((count ?? 0) >= 5000) return reply(429, { error: 'This gallery is very busy. Please WhatsApp us.' });
        const now = new Date().toISOString();
        const data = { ...(visitor || { first: now, visits: 1, dls: 0, favs: 0 }), ...(otpOn ? { verified: 'Yes' } : {}), gallery: gr.id, gtitle: clean(g.title, 120), client: clean(g.client, 40), vid, name, phone, email, answer: clean(b.answer, 300), consent: b.consent ? 'Yes' : 'No', last: now };
        const { error } = await db.from('studio_rows').upsert({ id: viId, kind: 'visitor', data, deleted: false });
        if (error) throw error;
        track('login', { name });
        await saveSt();
        return reply(200, { ok: true });
      }
      if (reg && !visitor) return reply(200, { ...head, cover: clean(g.cover, 80), need: 'reg', reg, otp: otpOn, question: clean(g.regq, 160) });

      if (b.a === 'gallery') {
        if (b.count) {
          // Who opened it and when (Kwikpic-style): every browser is tracked, registered or not.
          const now = new Date().toISOString();
          st.views = (+st.views || 0) + 1; st.last = now;
          st.seen = st.seen || {};
          if (vid && (st.seen[vid] || Object.keys(st.seen).length < 5000)) {
            const p = st.seen[vid] || { first: now, n: 0, log: [] };
            p.n++; p.last = now; p.name = visitor?.name || st.fav[vid]?.name || p.name || clean(b.name, 60) || '';
            p.dev = clean(b.dev, 20) || p.dev || ''; p.log = [...(p.log || []), now].slice(-30);
            st.seen[vid] = p;
          }
          track('open');
          await saveSt();
          await saveVisitor({ visits: (+visitor?.visits || 0) + 1, last: now, log: [...(visitor?.log || []), now].slice(-30) });
        }
        const dl = g.dl !== 'No' && !dlDue;
        const mine = vid && st.fav[vid] ? st.fav[vid] : null;
        const selOn = g.sel === 'Yes' && g.favs !== 'No';
        const selMax = Math.max(0, +g.selMax || 0), selExtra = Math.max(0, +g.selExtra || 0);
        return reply(200, {
          proof,
          ...head, cover: clean(g.cover, 80), folder: dl && !g.dpin ? clean(g.folder, 80) : '',
          sets: (g.sets || []).map((x: any) => ({ name: clean(x.name, 60), desc: clean(x.desc, 500), files: (x.files || []).filter((f: any) => !f.v).map((f: any) => ({ id: clean(f.id, 80), n: clean(f.n, 120), w: +f.w || 0, h: +f.h || 0 })) })).filter((x: any) => x.files.length),
          // While the balance is unpaid only the short watermarked preview is handed out, never the full video.
          videos: vids.map((f: any) => ({ id: dlDue ? '' : clean(f.id, 80), pv: clean(f.pv, 80), po: clean(f.po, 80), n: clean(f.n, 120), w: +f.w || 0, h: +f.h || 0, dur: Math.max(0, Math.round(+f.dur || 0)) })),
          books,
          dlDue, faces: g.faces === 'Yes', dl, dpin: dl && !!g.dpin, favs: g.favs !== 'No', ask: g.ask !== 'No' && !(await myReview()),
          wm: W ? clean(W.wmText || biz.name || 'jOsei Media', 60) : '', wmPos: W ? clean(W.wmPos, 6) : '',
          wmType: wmLogoOk ? 'image' : 'text', wmImg: wmLogoOk ? s.system.wmImg : '',
          wmScale: Math.min(60, Math.max(5, +(W?.wmScale) || 15)), wmOp: Math.min(100, Math.max(10, +(W?.wmOp) || 55)),
          wmFont: W ? clean(W.wmFont, 10) : '', wmColor: W ? clean(W.wmColor, 10) : '', wmDl: !!W && sysW.wmDl === 'Yes',
          shop, products: shop ? products : [], comments: g.fnotes !== 'No', flimit: selOn ? (selExtra ? 0 : selMax) : Math.max(0, +g.flimit || 0),
          dprice: Math.max(0, +g.dprice || 0), dall: Math.max(0, +g.dall || 0), bought: vid && st.bought ? st.bought[vid] || [] : [], payOn: +g.dprice > 0 || shop ? !!(await psKey()) : false,
          sel: selOn ? { for: ({ album: 'your album', edit: 'editing', prints: 'prints', all: 'your album and editing' } as Record<string, string>)[g.selFor] || 'your album', max: selMax, min: Math.max(0, +g.selMin || 0), extra: selExtra, due: clean(g.selDue, 10), sent: selSent(mine) } : null, slideshow: g.slide !== 'No', social: g.social !== 'No', creel: g.creel !== 'No',
          sizes: dl ? (g.sizes === 'web' ? ['2048'] : g.sizes === 'both' ? ['orig', '2048'] : g.sizes === 'all' ? ['orig', '3600', '2048', '1024'] : ['orig']) : [],
          me: visitor ? { name: visitor.name, phone: visitor.phone, email: visitor.email } : null,
          mine: mine ? mine.ids || [] : [], notes: mine ? mine.notes || {} : {}, pins: mine ? mine.pins || {} : {}, name: mine ? mine.name || '' : '',
        });
      }
      // "Ask the studio" from the gallery (like CloudSpot's Alert Photographer): a follow-up for the team, and an SMS to the studio.
      if (b.a === 'gask') {
        const msg = clean(b.msg, 600), who = clean(b.name, 60), phone = clean(b.phone, 30), photo = clean(b.photo, 120);
        if (msg.length < 3) return reply(400, { error: 'Please write your message.' });
        if (!await allow('gask:' + ipOf(req), 10, 3600_000)) return reply(429, { error: 'Message already sent. Please wait a while before sending another.' });
        st.asks = st.asks && typeof st.asks === 'object' ? st.asks : {};
        const k = vid || 'anon', last = Date.parse(st.asks[k] || '') || 0;
        if (Date.now() - last < 60000) return reply(429, { error: 'Message already sent. Please wait a minute before sending another.' });
        st.asks[k] = new Date().toISOString();
        const edits = b.kind === 'edits';
        track(edits ? 'edits' : 'feedback', { x: msg.slice(0, 140), photo });
        await saveSt();
        await insert('followup', { client: clean(g.client, 40), reason: edits ? 'Edit request' : 'Gallery message', due: today(), status: 'Open', related: clean(g.code || g.title, 60),
          outcome: `${who || 'A visitor'}${phone ? ' (' + phone + ')' : ''} wrote in "${clean(g.title, 80)}"${photo ? ' about ' + photo : ''}: ${msg}`, gallery: gr.id });
        const to = String(biz.notifyPhone || '').trim();
        if (to) await sendSMS(intl(to), `jOsei Studio: message from ${who || 'a visitor'} in "${clean(g.title, 50)}": ${msg.slice(0, 200)}`).catch(() => {});
        return reply(200, { ok: true });
      }
      // A finished selection: one editing task per person's selection (changed selections update the same task),
      // and a notification to the office and the job's editor with everything they need.
      const selDone = async (p: any, n: number, rev: number, extra: number) => {
        const jr = g.job ? (await db.from('studio_rows').select('data').eq('id', g.job).maybeSingle()).data : null;
        const job = (jr?.data || {}) as Record<string, any>;
        const bk = job.booking ? ((await db.from('studio_rows').select('data').eq('id', job.booking).maybeSingle()).data?.data || {}) as Record<string, any> : {};
        const editor = clean(job.editor, 60), office = await officeTo();
        const event = [bk.etype || bk.service, bk.sdate].filter(Boolean).join(', ');
        const names = (p.ids || []).filter((id: string) => byId.has(id)).map((id: string) => ({ id, n: clean((byId.get(id) as any).n, 120) }));
        const link = `${ADMIN_URL}#gal/${gr.id}`, now = new Date().toISOString(), who = clean(p.name, 60) || whoIs();
        const desc = selBrief({ who, gallery: clean(g.title, 120), event, n, at: p.sent, notes: p.notes, names, rev, link, extra });
        const { data: old } = await db.from('studio_rows').select('id,data').eq('kind', 'task').eq('deleted', false).eq('data->sel->>gallery', gr.id).eq('data->sel->>vid', vid).limit(1).maybeSingle();
        const r = p.revs[p.revs.length - 1] || {};
        let code = '';
        if (old) {
          const t = old.data as Record<string, any>, done = ['Completed', 'Cancelled', 'Delivered'].includes(t.status);
          code = t.code || '';
          await db.from('studio_rows').update({ data: { ...t, title: `Edit ${n} selected photos: ${clean(g.title, 80)}`, desc, sel: { gallery: gr.id, vid, rev, n }, status: done ? 'Assigned' : t.status,
            log: [...(t.log || []), { at: now, by: 'Gallery', text: `${who} changed the selection (revision ${rev}: ${n} photos, ${(r.add || []).length} added, ${(r.rem || []).length} taken out)${done ? '. Opened again.' : ''}` }] } }).eq('id', old.id);
        } else {
          code = nextCode(await rows('task'), 'TK-');
          await insert('task', { code, title: `Edit ${n} selected photos: ${clean(g.title, 80)}`, task: 'Photo Editing', job: clean(g.job, 40), who: editor || office[0] || '', team: [],
            status: 'Assigned', prio: 'High', due: /^\d{4}-\d\d-\d\d$/.test(String(job.dset || '')) ? job.dset : '', desc, link, by: 'Gallery', given: now, approve: 'No', progress: 0, sel: { gallery: gr.id, vid, rev, n },
            log: [{ at: now, by: 'Gallery', text: `Made from ${who}'s selection (${n} photos)` }] });
        }
        await notifyTeam([...office, editor], `${who} ${rev > 1 ? 'changed their selection' : 'finished choosing'}: ${n} photos`, `${clean(g.title, 80)}${event ? ' · ' + event : ''} · editing task ${code}`, 'gsel');
        // The email: everything the editor needs, with the selection list as a spreadsheet (CSV) file.
        if (RESEND) {
          const ppl = (await staffAll()).filter(x => [...office, editor].includes(x.name) && notifWants(x.prefs || {}, 'email', 'gallery'));
          const q = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
          const csv = ['File name,Client comment', ...names.map((x: any) => `${q(x.n)},${q((p.notes || {})[x.id] || '')}`)].join('\r\n');
          const b64 = btoa(String.fromCharCode(...new TextEncoder().encode('\ufeff' + csv)));
          await sendMail(ppl.map(x => String(x.email || '')), `Selection: ${clean(g.title, 80)} (${n} photos${rev > 1 ? ', version ' + rev : ''})`, desc + `\n\nEditing task: ${code}`, [{ filename: `${clean(g.title, 60).replace(/[^\w -]/g, '')} selection.csv`, content: b64 }]);
        }
      };
      if (b.a === 'fav' || b.a === 'gsel') {
        if (g.favs === 'No' || !vid) return reply(400, { error: 'Favourites are off for this gallery.' });
        if (g.sel === 'Yes' && selSent(st.fav[vid])) return reply(409, { error: 'Your selection is already sent. Please WhatsApp us if you need to change it.' });
        if (b.a === 'gsel') {
          if (g.sel !== 'Yes') return reply(400, { error: 'Photo selection is off for this gallery.' });
          const p = st.fav[vid], n = (p?.ids || []).length;
          if (!n) return reply(400, { error: 'Please choose your photos first.' });
          if (+g.selMin && n < +g.selMin) return reply(400, { error: `Please choose at least ${+g.selMin} photos.` });
          if (+g.selMax && !+g.selExtra && n > +g.selMax) return reply(400, { error: `Please choose at most ${+g.selMax} photos.` });
          const extra = +g.selMax ? Math.max(0, n - +g.selMax) : 0;
          p.sent = new Date().toISOString(); p.extra = extra; p.extraCost = extra * (+g.selExtra || 0);
          if (clean(b.name, 60)) p.name = clean(b.name, 60);
          // Every time it is sent is a revision (what was added and taken out), kept for good.
          const revs = Array.isArray(p.revs) ? p.revs : [];
          p.revs = [...revs, selRevision(revs, p.ids || [], p.sent)].slice(-30);
          const rev = p.revs.length;
          track('selsent', { n, rev });
          await saveSt();
          await selDone(p, n, rev, extra).catch(e => console.error('selection task', e));
          // Tell the studio by SMS (when Arkesel is set up and a number is saved in Settings).
          const to = String(biz.notifyPhone || '').trim();
          if (to) await sendSMS(intl(to), `jOsei Studio: ${p.name || 'A client'} sent ${n} photos from "${clean(g.title, 60)}"${extra ? ` (${extra} extra)` : ''}.`).catch(() => {});
          return reply(200, { ok: true, sent: p.sent, extra, extraCost: p.extraCost });
        }
        if (!st.fav[vid] && Object.keys(st.fav).length >= 2000) return reply(429, { error: 'Too many people have saved favourites here.' });
        const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map((x: unknown) => String(x)).filter((x: string) => byId.has(x)))].slice(0, 3000);
        const notes: Record<string, string> = {};
        for (const [k, v] of Object.entries(b.notes && typeof b.notes === 'object' ? b.notes : {})) { if (byId.has(k) && clean(v, 300)) notes[k] = clean(v, 300); if (Object.keys(notes).length >= 500) break; }
        // Spots the client pointed at on a photo (Pixsilos/Playbook-style pinned comments), in % of the photo.
        const pins: Record<string, { x: number; y: number; t: string }[]> = {};
        for (const [k, v] of Object.entries(b.pins && typeof b.pins === 'object' ? b.pins : {})) {
          if (!byId.has(k) || !Array.isArray(v)) continue;
          const l = v.slice(0, 20).map((p: any) => ({ x: Math.max(0, Math.min(100, +p?.x || 0)), y: Math.max(0, Math.min(100, +p?.y || 0)), t: clean(p?.t, 200) })).filter(p => p.t);
          if (l.length) pins[k] = l;
          if (Object.keys(pins).length >= 300) break;
        }
        const before = st.fav[vid] || {}, had = (before.ids || []).length;
        st.fav[vid] = { ...before, name: clean(b.name, 60) || visitor?.name || before.name || 'Client', phone: visitor?.phone || '', ids, notes, pins, at: new Date().toISOString() };
        if (g.sel === 'Yes') { if (before.sent) track('selchange', { n: ids.length }); else if (!had && ids.length) track('selstart', { n: ids.length }); }
        else if (ids.length > had) track('fav', { n: ids.length });
        await saveSt();
        await saveVisitor({ favs: ids.length });
        return reply(200, { ok: true });
      }
      if (b.a === 'gdl') {
        if (g.dl === 'No') return reply(403, { error: 'Downloads are off for this gallery.' });
        if (dlDue) return reply(403, { error: 'Downloads open as soon as the balance is paid.' });
        const dv = await pinCheck('dl:' + gr.id, g.dpin, clean(b.dpin, 20)); if (dv === 'locked') return reply(429, { error: PIN_LOCKED });
        if (dv === 'bad' || (String(g.dpin ?? '').trim() && !b.dpin)) return reply(403, { error: 'That download PIN is not right.' });
        const n = Math.max(0, Math.min(5000, Math.round(+b.n || 0)));
        if (n) {
          st.dls = (+st.dls || 0) + n;
          st.dlog = [...(st.dlog || []), { who: visitor?.name || st.fav[vid]?.name || 'Visitor', n, at: new Date().toISOString() }].slice(-200);
          if (st.seen && st.seen[vid]) st.seen[vid].dls = (+st.seen[vid].dls || 0) + n;
          track('dl', { n });
          await saveSt();
          await saveVisitor({ dls: (+visitor?.dls || 0) + n });
        }
        return reply(200, { ok: true, folder: clean(g.folder, 80) });
      }
      if (b.a === 'gorig') {
        // The real ids, only for the photos this visitor may download: all of them once downloads are open (and the
        // download PIN is right), otherwise only the ones they bought.
        let all = false;
        if (g.dl !== 'No' && !dlDue) {
          const dv = await pinCheck('dl:' + gr.id, g.dpin, clean(b.dpin, 20));
          if (dv === 'locked') return reply(429, { error: PIN_LOCKED });
          all = dv === 'ok';
        }
        const mine = new Set<string>(vid && st.bought ? (st.bought[vid] || []).map(String) : []);
        const list = files.map((f: any) => String(f.id)).filter((id: string) => all || mine.has(id));
        const map: Record<string, string> = {};
        for (const id of list) map[hide ? await tokOf(id) : id] = id;
        return replyRaw(200, { map });
      }
      if (b.a === 'gshare') {
        if (vid) { track('share', { x: clean(b.how, 20) }); await saveSt(); }
        return reply(200, { ok: true });
      }
      if (b.a === 'gview') {
        // Photo opens ("impressions"), sent in small batches by the page.
        const ids = (Array.isArray(b.ids) ? b.ids : []).map((x: unknown) => String(x)).filter((x: string) => byId.has(x)).slice(0, 200);
        if (ids.length && vid) {
          st.pv = st.pv || {};
          for (const id of ids) st.pv[id] = (+st.pv[id] || 0) + 1;
          st.seen = st.seen || {};
          if (st.seen[vid]) st.seen[vid].imp = (+st.seen[vid].imp || 0) + ids.length;
          track('view', { n: ids.length });
          await saveSt();
          await saveVisitor({ imp: (+visitor?.imp || 0) + ids.length });
        }
        return reply(200, { ok: true });
      }
      if (b.a === 'gface') {
        // "Find my photos": the guest's phone sends only the selfie's face fingerprint (128 numbers).
        if (g.faces !== 'Yes' || !vid) return reply(400, { error: 'Face search is off for this gallery.' });
        const d = Array.isArray(b.d) ? b.d.map(Number) : [];
        if (d.length !== 128 || d.some(x => !Number.isFinite(x) || Math.abs(x) > 2)) return reply(400, { error: 'We could not read a face in that photo. Please try again.' });
        st.seen = st.seen || {};
        const p = st.seen[vid] || { first: new Date().toISOString(), n: 0, log: [] };
        const hour = new Date(Date.now() - 3600_000).toISOString();
        p.fq = [...(p.fq || []).filter((t: string) => t > hour), new Date().toISOString()];
        if (p.fq.length > 15) return reply(429, { error: 'Please wait a little before searching again.' });
        const { data: hits, error } = await db.rpc('studio_face_match', { g: gr.id, q: JSON.stringify(d), maxd: 0.55 });
        if (error) throw error;
        const ids = ((hits || []) as { photo: string }[]).map(h => h.photo).filter(id => byId.has(id));
        p.face = ids.length; st.seen[vid] = p;
        await saveSt();
        await saveVisitor({ faces: ids.length });
        return reply(200, { ids });
      }
      if (b.a === 'gbook') {
        // Photobook request: the client's chosen photos go to the studio as an order (shows under Print orders).
        const book = books.find((x: any) => x.id === clean(b.book, 20));
        if (!books.length) return reply(400, { error: 'Photobooks are not offered in this gallery.' });
        const name = clean(b.name, 80), phone = clean(b.phone, 30), email = clean(b.email, 120);
        if (name.length < 2 || String(phone).replace(/\D/g, '').length < 9) return reply(400, { error: 'Please add your full name and a phone or WhatsApp number.' });
        const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map((x: unknown) => String(x)).filter((x: string) => byId.has(x)))].slice(0, 500);
        const pr = bookPrice(book, ids.length);
        if (!pr.ok) return reply(400, { error: pr.msg });
        const { count } = await db.from('studio_rows').select('id', { count: 'exact', head: true }).eq('kind', 'order').gte('updated_at', new Date(Date.now() - 3600_000).toISOString());
        if ((count ?? 0) >= 60) return reply(429, { error: 'We are getting a lot of orders right now. Please WhatsApp us.' });
        const cover = ids.includes(String(b.cover)) ? String(b.cover) : ids[0];
        const photos = ids.map(id => ({ id, n: clean((byId.get(id) as any).n, 120) }));
        const code = nextCode(await rows('order'), 'OR-');
        await insert('order', {
          code, date: today(), gallery: gr.id, gtitle: clean(g.title, 120), client: clean(g.client, 40), vid,
          name, phone, email, delivery: b.delivery === 'delivery' ? 'Delivery' : 'Pickup', address: clean(b.address, 300), notes: clean(b.notes, 600),
          book: { id: book.id, name: book.name, photos, cover, text: clean(b.text, 120), over: pr.over },
          items: [{ id: cover, n: `${ids.length} photos`, p: book.id, product: `Photobook: ${book.name}`, price: pr.total, qty: 1 }],
          subtotal: pr.total, total: pr.total, paid: 0, status: 'New',
        });
        if (visitor) await saveVisitor({ orders: (+visitor.orders || 0) + 1 });
        const to = String(biz.notifyPhone || '').trim();
        if (to) await sendSMS(intl(to), `jOsei Studio: ${name} asked for a ${book.name} with ${ids.length} photos from "${clean(g.title, 60)}" (${code}).`).catch(() => {});
        track('print', { x: `${code}: ${book.name}, ${ids.length} photos` }); await saveSt();
        await leadFrom({ name, phone, email, src: 'Photobook from a gallery', interest: `Photobook (${book.name})` }).catch(() => {});
        const { data: made } = await db.from('studio_rows').select('id').eq('kind', 'order').eq('data->>code', code).limit(1).maybeSingle();
        return reply(200, { ok: true, code, id: made?.id || '', payOn: !!(await psKey()), total: pr.total, momo: biz.momo || '', momoName: biz.momoName || '', whatsapp: biz.whatsapp || '' });
      }
      if (b.a === 'gorder') {
        if (!shop) return reply(400, { error: 'Prints are not available for this gallery.' });
        const name = clean(b.name, 80), phone = clean(b.phone, 30), email = clean(b.email, 120);
        if (name.length < 2 || String(phone).replace(/\D/g, '').length < 9) return reply(400, { error: 'Please add your full name and a phone or WhatsApp number.' });
        const pmap = new Map(products.map((p: any) => [p.id, p]));
        const items = (Array.isArray(b.items) ? b.items : []).slice(0, 200).map((it: any) => {
          const f: any = byId.get(String(it.id)), p: any = pmap.get(String(it.p)), qty = Math.max(1, Math.min(100, Math.round(+it.qty || 1)));
          return f && p ? { id: f.id, n: f.n, p: p.id, product: p.name, price: p.price, qty } : null;
        }).filter(Boolean) as any[];
        if (!items.length) return reply(400, { error: 'Your basket is empty.' });
        const { count } = await db.from('studio_rows').select('id', { count: 'exact', head: true }).eq('kind', 'order').gte('updated_at', new Date(Date.now() - 3600_000).toISOString());
        if ((count ?? 0) >= 60) return reply(429, { error: 'We are getting a lot of orders right now. Please WhatsApp us.' });
        const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0);
        let discount = 0, coupon = '', cpRow: Row | undefined;
        if (clean(b.coupon, 40)) {
          cpRow = (await rows('coupon')).find(x => findCoupon([x.data], clean(b.coupon, 40)));
          const r = couponCheck(cpRow?.data, { amount: subtotal, where: 'prints', today: today() });
          if (!r.ok) return reply(400, { error: r.msg });
          discount = r.off; coupon = String(cpRow!.data.ccode).toUpperCase();
        }
        const total = Math.round((subtotal - discount) * 100) / 100;
        if (cpRow && !await claimCoupon(cpRow)) return reply(409, { error: 'That discount code was just used. Please try again.' });
        const code = nextCode(await rows('order'), 'OR-');
        await insert('order', {
          code, date: today(), gallery: gr.id, gtitle: clean(g.title, 120), client: clean(g.client, 40), vid,
          name, phone, email, delivery: b.delivery === 'delivery' ? 'Delivery' : 'Pickup', address: clean(b.address, 300), notes: clean(b.notes, 600),
          items, subtotal, discount: discount || '', coupon, total, paid: 0, status: 'New',
        });
        if (visitor) await saveVisitor({ orders: (+visitor.orders || 0) + 1 });
        track('print', { x: `${code}: ${items.length} item${items.length === 1 ? '' : 's'}` }); await saveSt();
        await leadFrom({ name, phone, email, src: 'Print order from a gallery', interest: 'Prints and frames' }).catch(() => {});
        const { data: made } = await db.from('studio_rows').select('id').eq('kind', 'order').eq('data->>code', code).limit(1).maybeSingle();
        return reply(200, { ok: true, code, id: made?.id || '', payOn: !!(await psKey()), total, momo: biz.momo || '', momoName: biz.momoName || '', whatsapp: biz.whatsapp || '' });
      }
      // grate: anyone who opens the gallery may leave their own rating and words (one per person; sending again updates it)
      const rating = Math.round(+b.rating);
      if (!(rating >= 1 && rating <= 5)) return reply(400, { error: 'Please choose 1 to 5 stars.' });
      const prev = await myReview();
      if (!prev && !await allow('grate:' + ipOf(req), 5, 86400_000)) return reply(429, { error: 'Thank you! We already have your review.' });
      const data: Record<string, unknown> = {
        client: clean(g.client, 40), job: clean(g.job, 40), gallery: gr.id, vid, photo: clean(g.cover, 80),
        name: clean(b.name, 80) || visitor?.name || prev?.data?.name || 'Guest', phone: visitor?.phone || '', email: visitor?.email || '',
        rating: String(rating), date: today(), show: rating >= 4 && visitor ? 'Yes' : 'No', source: 'Gallery',
      };
      const text = clean(b.text, 1000); if (text) data.text = text;
      const tags = (Array.isArray(b.tags) ? b.tags : []).map((t: unknown) => clean(t, 40)).filter(Boolean).slice(0, 10).join(', '); if (tags) data.tags = tags;
      if (prev) await db.from('studio_rows').update({ data: { ...prev.data, ...data, code: prev.data.code } }).eq('id', prev.id);
      else await insert('review', { ...data, code: nextCode(await rows('review'), 'RV-') });
      track('review', { n: rating, x: text.slice(0, 140) }); await saveSt();
      return reply(200, { ok: true });
    }

    /* ----- discount code check (booking page and gallery basket) ----- */
    if (b.a === 'coupon') {
      if (!await allow('coupon:' + ipOf(req), 30, 3600_000)) return reply(429, { error: 'Too many tries. Please wait a while.' });
      const where = b.where === 'prints' ? 'prints' : 'booking';
      const r = couponCheck(findCoupon((await rows('coupon')).map(x => x.data), clean(b.code, 40)), { amount: Math.max(0, +b.amount || 0), where, today: today() });
      return reply(200, { ok: r.ok, off: r.off, msg: r.msg });
    }

    /* ----- contract to sign: #sign/<id> ----- */
    if (b.a === 'contract' || b.a === 'sign') {
      const GONE = 'This contract link is not valid. Please ask us for a new one.';
      const id = clean(b.c, 40);
      if (!UUID.test(id)) return reply(404, { error: GONE });
      const { data: ct } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'contract').eq('deleted', false).maybeSingle();
      if (!ct || ct.data.status === 'Draft') return reply(404, { error: GONE });
      const k = ct.data as Record<string, any>, s = await settings(), biz = s.business || {};
      if (k.status === 'Void') return reply(410, { error: 'This contract was cancelled. Please WhatsApp us if you have questions.' });
      const view = () => ({
        code: k.code, title: clean(k.title, 160), body: String(k.body || '').slice(0, 30000), client: clean(k.cname, 120), status: k.status,
        studio: { name: biz.name || 'jOsei Media Hub', signName: biz.signName || '', signTitle: biz.signTitle || '', whatsapp: biz.whatsapp || '' },
        signed: k.signed ? { name: k.signed.name, at: k.signed.at, sig: k.signed.sig } : null,
      });
      if (b.a === 'contract') {
        if (k.status === 'Sent') await db.from('studio_rows').update({ data: { ...k, status: 'Viewed', viewed: new Date().toISOString() } }).eq('id', id);
        return reply(200, view());
      }
      if (k.signed) return reply(409, { error: 'This contract is already signed. Thank you!' });
      const name = clean(b.name, 100), sig = String(b.sig || '');
      if (name.length < 3) return reply(400, { error: 'Please type your full name.' });
      if (!b.agree) return reply(400, { error: 'Please tick that you agree to the terms.' });
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(sig) || sig.length < 1500 || sig.length > 300000) return reply(400, { error: 'Please draw your signature in the box.' });
      // A fingerprint of the exact words signed, so any later change to the text can be spotted.
      const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(k.body || ''))))].map(x => x.toString(16).padStart(2, '0')).join('');
      const signed = { name, sig, at: new Date().toISOString(), hash, ua: clean(req.headers.get('user-agent'), 200), ip: clean((req.headers.get('x-forwarded-for') || '').split(',')[0], 60) };
      const { error } = await db.from('studio_rows').update({ data: { ...k, status: 'Signed', signed } }).eq('id', id);
      if (error) throw error;
      k.signed = signed; k.status = 'Signed';
      return reply(200, { ok: true, ...view() });
    }

    /* ----- quote to accept online: #quote/<booking id> (Lenslyst-style) -----
       The app saves a copy of the quotation on the booking (qsnap) when George sends the link,
       so the client sees exactly what was sent. Opening it marks it viewed; accepting records the
       typed name and moves the booking to Awaiting Deposit. */
    if (b.a === 'quote' || b.a === 'qaccept') {
      const GONE = 'This quote link is not valid. Please ask us for a new one.';
      const id = clean(b.b, 40);
      if (!UUID.test(id)) return reply(404, { error: GONE });
      const { data: br } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'booking').eq('deleted', false).maybeSingle();
      if (!br || !br.data.qsnap) return reply(404, { error: GONE });
      const k = br.data as Record<string, any>, q = k.qsnap || {}, s = await settings(), biz = s.business || {};
      if (['Cancelled', 'Lost'].includes(k.status)) return reply(410, { error: 'This quote is no longer open. Please WhatsApp us.' });
      const expired = !k.qacc && /^\d{4}-\d\d-\d\d$/.test(q.valid || '') && q.valid < today();
      const payOn = !!(await psKey());
      const view = () => ({
        no: clean(q.no, 40), first: clean(q.first, 60), date: clean(q.date, 10), valid: clean(q.valid, 10), title: clean(q.title, 160), when: clean(q.when, 160), expired,
        items: (Array.isArray(q.items) ? q.items : []).slice(0, 30).map((x: any) => ({ t: clean(x.t, 160), d: clean(x.d, 300), a: +x.a || 0 })),
        incl: (Array.isArray(q.incl) ? q.incl : []).slice(0, 40).map((x: unknown) => clean(x, 200)).filter(Boolean),
        sched: (Array.isArray(q.sched) ? q.sched : []).slice(0, 12).map((x: any) => ({ label: clean(x.label, 80), due: clean(x.due, 10), amount: +x.amount || 0 })),
        total: +q.total || 0, dep: +q.dep || 0, terms: keepLines(q.terms, 2000),
        studio: { name: biz.name || 'jOsei Media Hub', whatsapp: biz.whatsapp || '', momo: biz.momo || '', momoName: biz.momoName || '' },
        accepted: k.qacc ? { name: k.qacc.name, at: k.qacc.at } : null, payOn,
      });
      if (b.a === 'quote') {
        if (!k.qseen) await db.from('studio_rows').update({ data: { ...k, qseen: new Date().toISOString() } }).eq('id', id);
        return reply(200, view());
      }
      if (k.qacc) return reply(409, { error: 'This quote is already accepted. Thank you!' });
      if (expired) return reply(410, { error: 'This quote has expired. Please WhatsApp us for an updated one.' });
      const name = clean(b.name, 100);
      if (name.length < 3) return reply(400, { error: 'Please type your full name.' });
      const qacc = { name, at: new Date().toISOString(), ua: clean(req.headers.get('user-agent'), 200) };
      const status = ['New Enquiry', 'Quote Sent'].includes(k.status) ? 'Awaiting Deposit' : k.status;
      const { error } = await db.from('studio_rows').update({ data: { ...k, qacc, status, qseen: k.qseen || qacc.at } }).eq('id', id);
      if (error) throw error;
      k.qacc = qacc;
      return reply(200, { ok: true, ...view() });
    }

    /* ----- film review: #v/<id> (time-stamped notes on each cut, then approval) ----- */
    if (b.a === 'vr' || b.a === 'vnote' || b.a === 'vok') {
      const GONE = 'This review link is not valid. Please ask us for a new one.';
      const id = clean(b.r, 40);
      if (!UUID.test(id)) return reply(404, { error: GONE });
      const { data: vr } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'vr').eq('deleted', false).maybeSingle();
      if (!vr || vr.data.status === 'Draft') return reply(404, { error: GONE });
      const k = vr.data as Record<string, any>, s = await settings(), biz = s.business || {};
      const cuts = String(k.cuts || '').split('\n').map(l => l.trim()).filter(Boolean).slice(0, 20).map((l, i) => {
        const [a, ...r] = l.split('|'); const link = r.length ? r.join('|').trim() : a.trim();
        return { name: r.length ? clean(a, 60) : `Cut ${i + 1}`, link: /^https:\/\//.test(link) ? clean(link, 500) : '' };
      }).filter(c => c.link);
      const notes = (Array.isArray(k.vnotes) ? k.vnotes : []);
      const view = () => ({
        code: clean(k.code, 20), title: clean(k.title, 160), status: k.status || 'In review', cuts, dl: k.dl === 'Yes',
        style: ['cinema', 'clean', 'review'].includes(k.vstyle) ? k.vstyle : 'cinema', msg: clean(k.vmsg, 1000),
        notes: (Array.isArray(k.vnotes) ? k.vnotes : []).slice(-500).map((n: any) => ({ cut: +n.cut || 0, t: n.t === null || n.t === undefined || n.t === '' ? null : +n.t, text: clean(n.text, 1000), name: clean(n.name, 60), at: clean(n.at, 30), done: !!n.done })),
        ok: k.ok ? { name: k.ok.name, at: k.ok.at, cut: +k.ok.cut || 0 } : null,
        studio: { name: biz.name || 'jOsei Media Hub', whatsapp: biz.whatsapp || '' },
      });
      if (b.a === 'vr') {
        if (!k.vseen) await db.from('studio_rows').update({ data: { ...k, vseen: new Date().toISOString() } }).eq('id', id);
        return reply(200, view());
      }
      const name = clean(b.name, 60);
      if (name.length < 2) return reply(400, { error: 'Please type your name.' });
      const cut = Math.max(0, Math.min(cuts.length - 1, Math.floor(+b.cut || 0)));
      if (b.a === 'vnote') {
        const text = clean(b.text, 1000);
        if (text.length < 2) return reply(400, { error: 'Please write your note.' });
        if (notes.length >= 500) return reply(429, { error: 'This film has a lot of notes already. Please WhatsApp us.' });
        const t = b.t === null || b.t === undefined || b.t === '' || !isFinite(+b.t) ? null : Math.max(0, Math.min(36000, Math.round(+b.t)));
        k.vnotes = [...notes, { cut, t, text, name, at: new Date().toISOString() }];
        if (k.status === 'In review') k.status = 'Changes asked';
      } else {
        k.ok = { name, at: new Date().toISOString(), cut };
        k.status = 'Approved';
      }
      const { error } = await db.from('studio_rows').update({ data: k }).eq('id', id);
      if (error) throw error;
      return reply(200, { ok: true, ...view() });
    }

    /* ----- questionnaire: #q/<id> ----- */
    if (b.a === 'quest' || b.a === 'qsave') {
      const GONE = 'This questionnaire link is not valid. Please ask us for a new one.';
      const id = clean(b.q, 40);
      if (!UUID.test(id)) return reply(404, { error: GONE });
      const { data: qr } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'quest').eq('deleted', false).maybeSingle();
      if (!qr) return reply(404, { error: GONE });
      const q = qr.data as Record<string, any>, s = await settings();
      const fields = (Array.isArray(q.fields) ? q.fields : []).slice(0, 80).map((f: any) => ({ q: clean(f.q, 300), type: clean(f.type, 10) || 'text', opts: clean(f.opts, 1000), req: !!f.req }));
      if (b.a === 'quest') return reply(200, { code: q.code, title: clean(q.title, 160), intro: clean(q.intro, 1000), first: clean(q.first, 60), fields, answers: q.answers || {}, done: q.status === 'Answered', studio: { name: s.business?.name || 'jOsei Media Hub', whatsapp: s.business?.whatsapp || '' } });
      const inA = b.answers && typeof b.answers === 'object' ? b.answers : {};
      const answers: Record<string, string> = {};
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i], raw = inA[i];
        const v = Array.isArray(raw) ? raw.map((x: unknown) => clean(x, 120)).filter(Boolean).join(', ') : f.type === 'long' ? keepLines(raw, 3000) : clean(raw, 500);
        if (f.req && !v) return reply(400, { error: `Please answer: ${f.q}` });
        if (v) answers[i] = v;
      }
      const { error } = await db.from('studio_rows').update({ data: { ...q, answers, status: 'Answered', answered: new Date().toISOString() } }).eq('id', id);
      if (error) throw error;
      return reply(200, { ok: true });
    }

    /* ----- online booking ----- */
    /* ----- client accounts on the website (#account). Signing in with Google or a code sent by SMS finds the client's
       record in the studio's client list (or adds them as a new client) and hands back their client page token,
       which is all the account is: it opens their bookings, photos, payments and documents. It never opens the studio's system. ----- */
    if (b.a === 'acode' || b.a === 'ain') {
      const s = await settings(), biz = s.business || {}, now = Date.now(), name = clean(b.name, 80);
      if (b.a === 'acode') {
        const to = intl(clean(b.phone, 30));
        if (!to) return reply(400, { error: 'Please type your full phone number, e.g. 024 123 4567.' });
        if (name.length < 2) return reply(400, { error: 'Please add your name.' });
        const id = 'acct:' + to;
        const { data: old } = await db.from('studio_otp').select('sent').eq('id', id).maybeSingle();
        const recent = ((old?.sent || []) as string[]).filter(t => now - Date.parse(t) < 3600_000);
        if (recent.length >= 3) return reply(429, { error: 'Too many codes for this phone. Please try again in an hour.' });
        const { count } = await db.from('studio_otp').select('id', { count: 'exact', head: true }).gte('expires', new Date(now).toISOString());
        if ((count ?? 0) >= 300) return reply(429, { error: 'Too many people are signing in right now. Please try again shortly.' });
        if (!await smsAllowed(to, ipOf(req))) return reply(429, { error: 'Too many codes have been sent. Please try again later or WhatsApp us.' });
        const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
        try { await sendSMS(to, `${code} is your ${clean(biz.name, 40) || 'jOsei Media Hub'} sign-in code. It works for 10 minutes. Do not share it with anyone.`); }
        catch (e) { console.error('acode sms', (e as Error).message); return reply(502, { error: 'We could not send the SMS. Please check the number or WhatsApp us.' }); }
        await db.from('studio_otp').upsert({ id, phone: to, hash: await sha(code + ':' + id), tries: 0, sent: [...recent, new Date(now).toISOString()], expires: new Date(now + 600_000).toISOString() });
        return reply(200, { ok: true });
      }
      let who: { phone?: string; email?: string; name: string; via: string };
      if (b.via === 'google') {
        const cid = String((await priv('google')).clientId || '');
        if (!cid) return reply(400, { error: 'Google sign-in is not set up yet. Please use your phone number.' });
        const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(clean(b.cred, 4000)));
        const t = await r.json().catch(() => ({})) as Record<string, any>;
        if (!r.ok || t.aud !== cid || !['accounts.google.com', 'https://accounts.google.com'].includes(t.iss) || String(t.email_verified) !== 'true' || !t.email || +t.exp * 1000 < now)
          return reply(401, { error: 'Google could not confirm who you are. Please try again, or use your phone number.' });
        who = { email: clean(t.email, 120).toLowerCase(), name: clean(t.name || t.given_name, 80) || name, via: 'google' };
      } else {
        const to = intl(clean(b.phone, 30)), id = 'acct:' + to;
        if (!to) return reply(400, { error: 'Please type your full phone number.' });
        const { data: o } = await db.from('studio_otp').select('*').eq('id', id).maybeSingle();
        if (!o || Date.parse(o.expires) < now) return reply(400, { error: 'Please ask for a code first (codes work for 10 minutes).' });
        if (o.tries >= 5) return reply(429, { error: 'Too many wrong codes. Please ask for a new one.' });
        if (await sha(clean(b.code, 10).replace(/\D/g, '') + ':' + id) !== o.hash) {
          await db.from('studio_otp').update({ tries: o.tries + 1 }).eq('id', id);
          return reply(400, { error: 'That code is not right. Please check the SMS.' });
        }
        await db.from('studio_otp').delete().eq('id', id);
        who = { phone: clean(b.phone, 30), name, via: 'phone' };
      }
      const [clients, bookings] = await Promise.all([rows('client'), rows('booking')]);
      const hit = acctPick(clients, who, bookings), at = new Date(now).toISOString();
      let data: Record<string, any>;
      if (!hit) {
        data = { code: nextCode(clients, 'CL-'), name: who.name || 'Website client', phone: who.phone || '', email: who.email || '', ctype: 'Individual', source: 'Website',
          pref: who.via === 'google' ? 'Email' : 'WhatsApp', active: 'Active', added: today(), ptok: newTok(), acct: who.via, acctAt: at };
        const id = await insert('client', data);
        const fus = await rows('followup');
        await insert('followup', { code: nextCode(fus, 'FU-'), created: today(), client: id, reason: 'Other', due: today(), status: 'Open',
          outcome: `New client account on the website (signed in with ${who.via === 'google' ? 'Google' : 'their phone number'}). Say hello and ask what they would like to book.` });
      } else {
        data = { ...hit.data, acct: [...new Set([...String(hit.data.acct || '').split(',').filter(Boolean), who.via])].join(','), acctAt: at };
        if (!data.ptok) data.ptok = newTok();
        if (!data.name && who.name) data.name = who.name;
        if (!data.email && who.email) data.email = who.email;
        if (!data.phone && who.phone) data.phone = who.phone;
        await db.from('studio_rows').update({ data }).eq('id', hit.id);
      }
      return reply(200, { tok: data.ptok, name: clean(data.nick || String(data.name || '').split(' ')[0], 40), full: clean(data.name, 80), phone: clean(data.phone, 30), email: clean(data.email, 120) });
    }
    /* ----- website visits (anonymous counts; a visitor id only for people who said OK to the privacy notice) ----- */
    /* ----- phone notifications: what is set up, and signing a device in or out ----- */
    if (b.a === 'pcfg') return reply(200, { vapid: VAPID_PUB, push: pushOn(), email: !!RESEND, from: RESEND ? MAIL_FROM.replace(/<[^>]*>/, '').trim() || MAIL_FROM : '' });
    if (b.a === 'psub' || b.a === 'punsub' || b.a === 'ptest') {
      const { data: u } = await db.auth.getUser(clean(b.tok, 4000));
      const uid = u?.user?.id; if (!uid) return reply(401, { error: 'Please sign in again.' });
      const me = (await staffAll()).find(x => x.user_id === uid); if (!me) return reply(403, { error: 'Not on the team.' });
      if (b.a === 'ptest') {
        if (!pushOn()) return reply(400, { error: 'Phone notifications are not set up on the server yet.' });
        const n = await pushUser(uid, { title: 'jOsei Studio', body: `It works, ${String(me.name).split(' ')[0]}! Notifications will come to this device.`, tag: 'test', url: APP_URL + '#notif' }, 'high');
        return reply(200, { ok: true, n });
      }
      const sub = b.sub || {}, ep = clean(sub.endpoint, 1000);
      if (!/^https:\/\//.test(ep)) return reply(400, { error: 'This browser did not give a notification address.' });
      const key = 'push:' + (await sha(ep)).slice(0, 40);
      if (b.a === 'punsub') { await db.from('studio_private').delete().eq('key', key); return reply(200, { ok: true }); }
      if (!sub.keys || !clean(sub.keys.p256dh, 200) || !clean(sub.keys.auth, 100)) return reply(400, { error: 'This browser did not give notification keys.' });
      const mine = await subsOf(uid);
      if (mine.length >= 10 && !mine.some(x => x.key === key)) await db.from('studio_private').delete().eq('key', mine.sort((x, y) => String(x.value.at).localeCompare(String(y.value.at)))[0].key);
      await db.from('studio_private').upsert({ key, value: { uid, sub: { endpoint: ep, keys: { p256dh: clean(sub.keys.p256dh, 200), auth: clean(sub.keys.auth, 100) } }, dev: clean(b.dev, 60), at: new Date().toISOString() } });
      return reply(200, { ok: true });
    }
    /* ----- a new bell notification (the database calls this): to the person's phone, and email if they chose it ----- */
    if (b.a === 'push') {
      if (!await cronOk(b.secret)) return reply(403, { error: 'no' });
      const { data: nr } = await db.from('studio_rows').select('data').eq('id', clean(b.id, 80)).eq('kind', 'notif').maybeSingle();
      const n = (nr?.data || null) as Record<string, any> | null;
      if (!n || n.read || n.arch) return reply(200, { ok: true });
      const me = (await staffAll()).find(x => x.name === n.to); if (!me) return reply(200, { ok: true });
      const cat = notifCat(n.type), prefs = me.prefs || {}, high = n.prio === 'high';
      let pushed = 0, mailed = false;
      if (pushOn() && me.user_id && notifWants(prefs, 'push', cat) && (high || !inQuiet(prefs, new Date().toISOString().slice(11, 16))))
        pushed = await pushUser(me.user_id, { title: clean(n.title, 120), body: clean(n.body, 400), tag: clean(b.id, 80), url: APP_URL + (n.ref ? '#open/' + clean(n.ref, 80) : '#notif') }, high ? 'high' : 'normal');
      const sw = (((await settings()).system || {}).wa || {}).staff || {};
      if (waOn() && sw.tpl && me.phone && notifWants(prefs, 'wa', cat) && (high || !inQuiet(prefs, new Date().toISOString().slice(11, 16))))
        await waSend(waNumOf(me.phone), { tpl: { name: sw.tpl, lang: sw.lang || 'en', params: waParams(sw.params || ['name', 'message'], `Hello ${String(me.name).split(' ')[0]}, ${n.title}${n.body ? ': ' + n.body : ''}`, 'jOsei Studio') } }, 'Automatic').catch(e => console.error('wa staff', (e as Error).message));
      if (n.type !== 'gsel' && me.email && notifWants(prefs, 'email', cat)) mailed = await sendMail([me.email], clean(n.title, 160), `${n.body || ''}\n\nOpen jOsei Studio: ${APP_URL}${n.ref ? '#open/' + n.ref : '#notif'}`);
      return reply(200, { ok: true, pushed, mailed });
    }
    /* ----- every 15 minutes (pg_cron): morning and Monday summaries and reminders, each sent once ----- */
    if (b.a === 'tick') {
      if (!await cronOk(b.secret)) return reply(403, { error: 'no' });
      const s = await settings(), N = ((s.system || {}).notify || {}) as Record<string, any>, R = (N.remind || {}) as Record<string, any>;
      const now = b.dry && b.dryNow ? new Date(String(b.dryNow)) : new Date();
      const hhmm = now.toISOString().slice(11, 16), day = now.toISOString().slice(0, 10), dow = now.getUTCDay(); // Africa/Accra is UTC
      const plus = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
      const out: string[] = [];
      const once = async (key: string) => { if (b.dry) return true; const { error } = await db.from('studio_rows').insert({ id: 'nl:' + key, kind: 'nlog', data: { at: now.toISOString() }, deleted: false }); return !error; };
      const note = async (to: string, title: string, body: string, type: string, ref = '', prio = '') => {
        out.push(`${type} -> ${to}: ${title}${b.dry ? ' | ' + body.replace(/\n/g, ' / ') : ''}`);
        if (!b.dry) await db.from('studio_rows').insert({ id: crypto.randomUUID(), kind: 'notif', deleted: false, data: { to, title, body, ref, type, prio, at: now.toISOString(), by: 'jOsei Studio', read: '', arch: '' } });
      };
      const [staff, tR, bR, jR, cR, eR, clR, fR] = await Promise.all([staffAll(), rows('task'), rows('booking'), rows('job'), rows('checkout'), rows('equipment'), rows('client'), rows('followup')]);
      const D = (l: Row[]) => l.map(r => ({ ...r.data, id: r.id })) as any[];
      const tasks = tR.map(r => ({ ...r.data, id: r.id, _at: r.updated_at })) as any[], bookings = D(bR), eq = new Map(eR.map(r => [r.id, r.data])), cl = new Map(clR.map(r => [r.id, r.data]));
      const cos = D(cR).map(c => ({ ...c, code: [eq.get(c.equip)?.code, eq.get(c.equip)?.name].filter(Boolean).join(' ') || c.code }));
      const data = { tasks, bookings, jobs: D(jR), checkouts: cos, clientName: (id: string) => String(cl.get(id)?.name || '') };
      const office = staff.filter(x => ['admin', 'secretary'].includes(x.access)).map(x => x.name);
      const dailyAt = N.daily === '' ? '' : N.daily || '07:00', weeklyAt = N.weekly === '' ? '' : N.weekly || '07:30';
      const morning = dailyAt && hhmm >= dailyAt;
      const done = (t: any) => ['Completed', 'Cancelled', 'Delivered'].includes(t.status);
      const ppl = (t: any) => [...new Set([t.who, ...(Array.isArray(t.team) ? t.team : [])].filter(Boolean))] as string[];
      const label = (t: any) => clean(t.title || t.task || 'Task', 120);
      if (morning) for (const p of staff) {
        if (!await once(`daily:${p.name}:${day}`)) continue;
        const w = workFor(p.name, day, day, data);
        if (w.n) await note(p.name, `Your day: ${w.n} thing${w.n === 1 ? '' : 's'} on`, w.lines.join('\n'), 'daily');
      }
      if (dow === 1 && weeklyAt && hhmm >= weeklyAt) for (const p of staff) {
        if (!await once(`weekly:${p.name}:${day}`)) continue;
        const w = workFor(p.name, day, plus(day, 6), data);
        if (w.n) await note(p.name, `Your week: ${w.n} thing${w.n === 1 ? '' : 's'} on`, w.lines.join('\n'), 'weekly');
      }
      if (morning && dow === 5 && R.weekend !== false) for (const p of staff) {
        const w = workFor(p.name, day, plus(day, 2), { ...data, tasks: [], checkouts: [] });
        if (w.n && await once(`weekend:${p.name}:${day}`)) await note(p.name, `This weekend you are on ${w.n} event${w.n === 1 ? '' : 's'}`, w.lines.join('\n'), 'weekend');
      }
      const unackH = R.unack === 0 ? 0 : +R.unack || 4;
      if (unackH && hhmm >= '07:00' && hhmm < '21:00') for (const t of tasks) {
        const lg = Array.isArray(t.log) && t.log.length ? t.log[t.log.length - 1].at : '', given = Date.parse(String(lg || t._at || ''));
        if ((t.status || 'Assigned') !== 'Assigned' || !t.who || !given || now.getTime() - given < unackH * 3600e3 || now.getTime() - given > 7 * 864e5) continue;
        if (await once(`unack:${t.id}`)) await note(t.who, 'Please acknowledge your task', label(t), 'unack', t.id);
      }
      if (morning) {
        const tmr = plus(day, 1);
        for (const t of tasks) {
          if (done(t) || !/^\d{4}-\d\d-\d\d$/.test(t.due || '')) continue;
          if (R.due !== false && t.due === tmr && await once(`due:${t.id}:${t.due}`)) for (const n of ppl(t)) await note(n, `Due tomorrow${t.dtime ? ' at ' + String(t.dtime).slice(0, 5) : ''}`, label(t), 'due', t.id);
          if (R.over !== false && t.due < day && await once(`over:${t.id}:${t.due}`)) for (const n of ppl(t)) await note(n, 'Overdue', `${label(t)} (was due ${t.due})`, 'overdue', t.id, 'high');
        }
        // follow-ups handed to someone and not done by the deadline: tell them, and tell the office once
        for (const f of D(fR)) {
          if (!f.who || !/^\d{4}-\d\d-\d\d$/.test(f.due || '') || f.due >= day || ['Done', 'Cancelled', 'No Response'].includes(f.status)) continue;
          if (!await once(`fumiss:${f.id}:${f.due}`)) continue;
          const who = clean(String(cl.get(f.client)?.name || 'a client'), 80), why = clean(f.reason || 'Follow-up', 160);
          await note(f.who, `Follow-up missed: ${who}`, `${why} (was due ${f.due})`, 'overdue', f.id, 'high');
          for (const n of office.filter(n => n !== f.who && n !== f.by)) await note(n, `${f.who} has not done a follow-up`, `${who}: ${why} (was due ${f.due})`, 'lead', f.id, 'high');
          if (f.by && f.by !== f.who) await note(f.by, `${f.who} has not done a follow-up`, `${who}: ${why} (was due ${f.due})`, 'lead', f.id, 'high');
        }
        if (R.gear !== false) for (const c of cos) {
          if (c.returned === 'Yes' || c.lost === 'Yes' || !c.who || !/^\d{4}-\d\d-\d\d$/.test(c.due || '')) continue;
          if (c.due === day && await once(`gear:${c.id}:${c.due}`)) await note(c.who, 'Bring the gear back today', c.code, 'gearback', c.id);
          if (c.due < day && await once(`gearlate:${c.id}:${c.due}`)) for (const n of [c.who, ...office]) await note(n, `Gear not back: ${c.code}`, `${c.who} had it, due ${c.due}`, 'gearback', c.id, 'high');
        }
      }
      // CRM follow-up sequences; the office hears once a day when messages wait for approval
      out.push(...await campRun(now, !!b.dry).catch(e => { console.error('camp', e); return [] as string[]; }));
      const sysNow = ((await settings()).system || {}) as Record<string, any>, repAt = String((sysNow.seq || {}).reportAt || '08:00');
      const wantRep = (sysNow.seq || {}).report !== false && hhmm >= repAt && await once(`oppr:${day}`);
      const sq = await seqRun(now, { dry: !!b.dry, report: wantRep }).catch(e => { console.error('seq', e); return null; });
      if (sq && sq.report) for (const a of staff.filter(x => x.access === 'admin')) {
        const R = (morningReport as any)(sq.report.list, { items: sq.report.items, S: sq.report.S, bookings: sq.report.bookings, name: String(a.name || '').split(' ')[0] });
        if (!R.lines.length) continue;
        const body = [...R.lines.slice(0, 7), ...R.figures.map(([l, v]: [string, number]) => `${l}: GH₵${Math.round(v).toLocaleString('en-GB')}`)].join('\n');
        out.push('report ' + a.name + ': ' + R.lines.length + ' lines');
        if (!b.dry) await note(a.name, `${R.greeting} Here are today's business opportunities`, body, 'lead', 'fuc');
      }
      if (sq) { out.push(...sq.out.map(x => 'seq ' + x)); if (morning && sq.waiting && sq.mode !== 'auto' && await once(`seqwait:${day}`)) for (const n of office) await note(n, `${sq.waiting} follow-up message${sq.waiting === 1 ? '' : 's'} waiting for you`, sq.mode === 'manual' ? 'Open Scheduled Messages to send them.' : 'Open Scheduled Messages to check and approve them.', 'lead'); }
      return reply(200, { ok: true, sent: out });
    }
    if (b.a === 'seqnow') {
      const { data: u } = await db.auth.getUser(clean(b.tok, 4000));
      const uid = u?.user?.id; if (!uid) return reply(401, { error: 'Please sign in again.' });
      const me = (await staffAll()).find(x => x.user_id === uid); if (!me || !['admin', 'secretary'].includes(me.access)) return reply(403, { error: 'Only the office can run the follow-up sequences.' });
      const r = await seqRun(new Date(), { dry: !!b.dry });
      return reply(200, { ok: true, made: r.made, waiting: r.waiting, lines: r.out.slice(0, 200) });
    }
    /* ----- the program on the studio PC that keeps WhatsApp linked by QR code ----- */
    if (b.a === 'lkpc') {
      const k = await priv('walink');
      if (!k?.hash || await sha(clean(b.tok, 100)) !== k.hash) return reply(403, { error: 'This PC is not linked to the studio.' });
      const state = ['starting', 'qr', 'open', 'reconnecting', 'closed'].includes(b.state) ? b.state : 'starting';
      const beat = async () => { const l = await priv('walinks') || {}; await db.from('studio_private').upsert({ key: 'walinks', value: { state, qr: b.wait ? '' : clean(b.qr, 600), number: waNumOf(clean(b.number, 20)) || (state === 'open' ? l.number || '' : ''), seen: new Date().toISOString() } }); };
      await beat();
      const tell = { old: !!k.old, relink: k.relink || 0 };
      if (b.wait) { // hold the line for 20 seconds, so an answer goes out within two
        for (let i = 0; i < 10; i++) { const send = await linkOutbox(); if (send.length) return reply(200, { send, ...tell }); if (i === 5 && (await priv('walink')).relink !== k.relink) break; await new Promise(r => setTimeout(r, 2000)); }
        return reply(200, { send: [], ...tell, check: await checkNext(await priv('walink')) });
      }
      if (Array.isArray(b.checked)) {
        const l = b.checked.slice(0, 60).map((x: any) => ({ id: clean(x?.id, 80), wa: waNumOf(x?.wa) || 'no' })).filter((x: any) => x.id), no = l.filter((x: any) => x.wa === 'no').map((x: any) => x.id), yes = l.filter((x: any) => x.wa !== 'no');
        if (no.length) await db.from('studio_contacts').update({ wa: 'no' }).in('id', no);
        for (let i = 0; i < yes.length; i += 10) await Promise.all(yes.slice(i, i + 10).map((x: any) => db.from('studio_contacts').update({ wa: x.wa }).eq('id', x.id)));
        if (k.check?.fails) await db.from('studio_private').upsert({ key: 'walink', value: { ...k, check: { ...k.check, fails: 0, err: '' } } });
        return reply(200, { ok: true, ...tell });
      }
      if (b.checkErr) { // three times in a row: stop, and say why
        const c = k.check || {}, fails = (+c.fails || 0) + 1;
        await db.from('studio_private').upsert({ key: 'walink', value: { ...k, check: { ...c, fails, err: clean(b.checkErr, 200), on: !!c.on && fails < 3 } } });
        return reply(200, { ok: true, ...tell });
      }
      for (const x of (Array.isArray(b.sent) ? b.sent : []).slice(0, 50)) await db.from('studio_wa_msgs').update(x.err ? { status: 'failed', err: clean(x.err, 300) } : { status: 'sent', waid: clean(x.id, 200) }).eq('id', +x.row || 0).eq('status', 'sending');
      const inn = (Array.isArray(b.in) ? b.in : []).slice(0, 20).filter((m: any) => waNumOf(m?.num) && m.id && /^[a-z]{1,20}$/.test(m.type || ''));
      const one = (m: any) => ({ id: clean(m.id, 200), timestamp: String(+m.ts || Math.floor(Date.now() / 1000)), type: m.type, [m.type]: { body: String(m.body || '').slice(0, 4096), caption: String(m.body || '').slice(0, 4096) } });
      const value = {
        messages: inn.filter((m: any) => !m.me).map((m: any) => m.type === 'location' ? { ...one({ ...m, type: 'text' }), from: m.num } : { ...one(m), from: m.num }),
        message_echoes: inn.filter((m: any) => m.me).map((m: any) => ({ ...one(m), to: m.num })),
        contacts: inn.filter((m: any) => !m.me).map((m: any) => ({ wa_id: String(m.num), profile: { name: clean(m.name, 80) } })),
        statuses: (Array.isArray(b.ticks) ? b.ticks : []).slice(0, 100).map((t: any) => ({ id: t.id, status: t.status === 'read' ? 'read' : 'delivered' })),
      };
      await waHook({ entry: [{ changes: [{ value }] }] });
      if (k.old && ((b.people || []).length || (b.hist || []).length)) await linkOld((Array.isArray(b.people) ? b.people : []).slice(0, 500), (Array.isArray(b.hist) ? b.hist : []).slice(0, 200));
      return reply(200, { ok: true, ...tell });
    }
    /* ----- WhatsApp Business, for the team: status, send, files, templates, read receipts ----- */
    if (typeof b.a === 'string' && b.a.startsWith('wa') && b.a !== 'wact') {
      const { data: u } = await db.auth.getUser(clean(b.tok, 4000));
      const uid = u?.user?.id; if (!uid) return reply(401, { error: 'Please sign in again.' });
      const me = (await staffAll()).find(x => x.user_id === uid); if (!me) return reply(403, { error: 'Not on the team.' });
      const perm = me.access === 'admin' ? 'edit' : String((me.perms || {}).clients || (me.access ? 'edit' : 'none'));
      if (b.a === 'wacfg') {
        const lk = await linkState(), base = { on: waOn() || !!lk?.open, link: !waOn() && !!lk, linkState: lk?.state || '', hook: !!WA_APP_SECRET, waba: !!WA_WABA_ID };
        if (me.access !== 'admin') return reply(200, base);
        let number = '';
        if (waOn()) try { const j = await graph(`/${WA_PHONE_ID}?fields=display_phone_number,verified_name,quality_rating`); number = `${j.display_phone_number || ''}${j.verified_name ? ' (' + j.verified_name + ')' : ''}`; } catch (e) { number = 'Could not reach WhatsApp: ' + (e as Error).message; }
        return reply(200, { ...base, number, url: Deno.env.get('SUPABASE_URL') + '/functions/v1/studio-public', verify: await waVerify() });
      }
      if (b.a === 'walink') { // the QR link: a code for the PC, its state (with the QR to scan), and unlinking
        if (me.access !== 'admin') return reply(403, { error: 'Only George can link WhatsApp.' });
        if (b.do === 'code') {
          const code = 'pc-' + [...crypto.getRandomValues(new Uint8Array(20))].map(x => x.toString(16).padStart(2, '0')).join('');
          await db.from('studio_private').upsert({ key: 'walink', value: { hash: await sha(code), at: new Date().toISOString(), by: me.name, old: !!b.old } });
          await db.from('studio_private').delete().eq('key', 'walinks');
          return reply(200, { code });
        }
        if (b.do === 'check') { // look up the whole phone book on WhatsApp, or stop doing it
          const k = await priv('walink'); if (!k?.hash) return reply(400, { error: 'Link your phone first.' });
          if (b.again) { const { error } = await db.from('studio_contacts').update({ wa: null }).not('wa', 'is', null); if (error) throw error; }
          await db.from('studio_private').upsert({ key: 'walink', value: { ...k, check: { on: !!b.on, at: new Date().toISOString() } } });
          return reply(200, { ok: true });
        }
        if (b.do === 'stop') { // stop a message to many: what the PC has not taken yet stays unsent
          const id = clean(b.id, 80), { data: r } = await db.from('studio_rows').select('data').eq('id', id).eq('kind', 'campaign').maybeSingle(); if (!r) return reply(404, { error: 'That message is not there any more.' });
          await db.from('studio_rows').update({ data: { ...r.data, status: 'Stopped', stoppedAt: new Date().toISOString() } }).eq('id', id);
          let n = 0; const now = new Date().toISOString();
          const { data: w } = await db.from('studio_wa_msgs').update({ status: 'failed', err: 'Stopped by ' + me.name }).eq('status', 'queued').eq('ref', 'bulk:' + clean(id, 75)).select('id'); n += (w || []).length;
          const left = (await rows('fuq')).filter(q => q.data.camp === id && q.data.state === 'approved');
          for (let i = 0; i < left.length; i += 25) await Promise.all(left.slice(i, i + 25).map(async q => { const { data: g } = await db.from('studio_rows').update({ data: { ...q.data, state: 'skipped', note: 'Stopped by ' + me.name, at: now } }).eq('id', q.id).eq('data->>state', 'approved').select('id'); n += (g || []).length; }));
          return reply(200, { ok: true, n });
        }
        if (b.do === 'old') { // bring the old chats too: WhatsApp gives them only right after a scan, so the PC links again
          const k = await priv('walink'); if (!k.hash) return reply(400, { error: 'Link your phone first.' });
          await db.from('studio_private').upsert({ key: 'walink', value: { ...k, old: true, relink: Date.now() } });
          return reply(200, { ok: true });
        }
        if (b.do === 'off') { await db.from('studio_private').delete().in('key', ['walink', 'walinks']); await db.from('studio_wa_msgs').update({ status: 'failed', err: 'WhatsApp was unlinked' }).eq('status', 'queued'); return reply(200, { ok: true }); }
        const l = await linkState();
        return reply(200, { official: waOn(), paired: !!l, ...(l || {}), old: !!(await priv('walink')).old, check: (await priv('walink')).check || {} });
      }
      if (b.a === 'wapriv') { // family and friends: forget the chat and never store or answer it again
        if (!['admin', 'secretary'].includes(me.access)) return reply(403, { error: 'Only the office can do this.' });
        const id = clean(b.conv, 40); if (!/^wc-\d{8,15}$/.test(id)) return reply(400, { error: 'Unknown chat' });
        const { data: r } = await db.from('studio_rows').select('data').eq('id', id).maybeSingle(); if (!r) return reply(404, { error: 'Unknown chat' });
        await db.from('studio_wa_msgs').delete().eq('conv', id);
        await db.from('studio_rows').update({ data: { phone: r.data.phone, name: 'Private chat', priv: true, at: r.data.at } }).eq('id', id);
        return reply(200, { ok: true });
      }
      if (!waOn() && !['wasend', 'waread', 'waup', 'wamedia'].includes(b.a)) return reply(400, { error: 'WhatsApp Business is not connected yet (Settings → Integrations).' });
      if (perm === 'none') return reply(403, { error: 'Your role does not include client messages.' });
      if (b.a === 'watpl') {
        if (!WA_WABA_ID) return reply(200, { list: [], note: 'Set WA_WABA_ID to see your templates.' });
        const j = await graph(`/${WA_WABA_ID}/message_templates?fields=name,language,status,category,components&limit=200`);
        const list = (j.data || []).filter((t: any) => t.status === 'APPROVED').map((t: any) => ({ name: t.name, lang: t.language, cat: t.category, body: ((t.components || []).find((c: any) => c.type === 'BODY') || {}).text || '' }));
        return reply(200, { list });
      }
      if (b.a === 'wamedia' && String(b.id).startsWith('st:')) {
        const { data: f } = await db.storage.from('wa-media').download(clean(b.id, 100).slice(3));
        if (!f) return reply(404, { error: 'That file is no longer there.' });
        return new Response(f, { status: 200, headers: { ...CORS, 'content-type': f.type || 'application/octet-stream', 'cache-control': 'private, max-age=86400' } });
      }
      if (b.a === 'wamedia') {
        const j = await graph('/' + encodeURIComponent(clean(b.id, 100)));
        const r = await fetch(j.url, { headers: { Authorization: 'Bearer ' + WA_TOKEN } });
        if (!r.ok) return reply(404, { error: 'That file is no longer on WhatsApp (they keep files for 30 days).' });
        return new Response(r.body, { status: 200, headers: { ...CORS, 'content-type': j.mime_type || 'application/octet-stream', 'cache-control': 'private, max-age=86400' } });
      }
      if (perm !== 'edit') return reply(403, { error: 'Your role can look at chats but not send messages.' });
      if (b.a === 'waup') {
        const bin = Uint8Array.from(atob(String(b.b64 || '')), ch => ch.charCodeAt(0));
        if (!bin.length || bin.length > 16 * 1024 * 1024) return reply(400, { error: 'Files up to 16 MB can be sent on WhatsApp.' });
        if (!waOn()) { // the QR link: kept privately here, the studio PC fetches it to send
          const mime = clean(b.mime, 80) || 'application/octet-stream', name = crypto.randomUUID() + '.' + ((/\.(\w{1,5})$/.exec(String(b.name || '')) || [])[1] || 'bin').toLowerCase();
          const { error } = await db.storage.from('wa-media').upload(name, bin, { contentType: mime });
          if (error) throw new Error(error.message);
          return reply(200, { id: 'st:' + name });
        }
        const fd = new FormData();
        fd.append('messaging_product', 'whatsapp'); fd.append('type', clean(b.mime, 80) || 'application/octet-stream');
        fd.append('file', new Blob([bin], { type: clean(b.mime, 80) || 'application/octet-stream' }), clean(b.name, 120) || 'file');
        const j = await graph(`/${WA_PHONE_ID}/media`, { method: 'POST', body: fd });
        return reply(200, { id: j.id });
      }
      if (b.a === 'wasend') {
        const num = waNumOf(b.to); if (!num) return reply(400, { error: 'That phone number does not look right.' });
        if (b.promo) { // offers and promotions: only to clients who agreed
          const { c } = await waConv(num, '', false); const cid = c?.client;
          const cl = cid ? (await db.from('studio_rows').select('data').eq('id', cid).maybeSingle()).data?.data : null;
          if (cl && !['Yes'].includes(String(cl.updates || ''))) return reply(400, { error: 'This client has not said yes to offers and promotions.' });
        }
        try { const waid = await waSend(num, b.tpl ? { tpl: b.tpl } : b.media ? { media: b.media } : { text: b.text }, me.name, clean(b.ref, 80)); await waSave('wc-' + num, await waPersonOn()); return reply(200, { ok: true, waid }); }
        catch (e) { return reply((e as any).needTpl ? 409 : 400, { error: (e as Error).message, needTpl: !!(e as any).needTpl }); }
      }
      if (b.a === 'waread') {
        const id = clean(b.conv, 40);
        const { data: last } = await db.from('studio_wa_msgs').select('waid').eq('conv', id).eq('dir', 'in').order('at', { ascending: false }).limit(1).maybeSingle();
        if (last?.waid && waOn()) await graph(`/${WA_PHONE_ID}/messages`, { method: 'POST', body: JSON.stringify({ messaging_product: 'whatsapp', status: 'read', message_id: last.waid }) }).catch(() => {});
        await waSave(id, { unread: 0 });
        return reply(200, { ok: true });
      }
      return reply(400, { error: 'Unknown request' });
    }
    if (b.a === 'webcfg') {
      const s = await settings(), W = (s.system || {}).web || {};
      return reply(200, { track: W.track !== false, banner: W.banner !== false, keep: Math.max(30, +W.keep || 180), whatsapp: clean((s.business || {}).whatsapp, 30) });
    }
    if (b.a === 'hit') {
      const s = await settings(), W = (s.system || {}).web || {};
      if (W.track === false) return reply(200, { ok: true, off: true });
      const day = today(), now = new Date().toISOString(), id = 'ws-' + day;
      const p = clean(b.p, 60) || 'Home', sv = clean(b.sv, 60), pk = clean(b.pk, 80), ref = clean(b.ref, 60), dev = ['Phone', 'Tablet', 'Computer'].includes(b.dev) ? b.dev : 'Other', br = clean(b.br, 20);
      const geo = clean(req.headers.get('cf-ipcountry') || req.headers.get('x-country') || req.headers.get('x-vercel-ip-country') || '', 4);
      const vid = VID.test(String(b.vid || '')) ? String(b.vid) : '';
      const { data: wr } = await db.from('studio_rows').select('data').eq('id', id).maybeSingle();
      const w = (wr?.data || { day, views: 0 }) as Record<string, any>;
      if ((+w.views || 0) >= 50000) return reply(200, { ok: true });
      const bump = (k: string, v: string) => { if (!v) return; w[k] = w[k] || {}; if (w[k][v] || Object.keys(w[k]).length < 300) w[k][v] = (+w[k][v] || 0) + 1; };
      w.views = (+w.views || 0) + 1; bump('pages', p); bump('svc', sv); bump('pkg', pk);
      const isNew = !!b.first; // the first page of a visit (the page keeps this per tab)
      if (isNew) { w.visits = (+w.visits || 0) + 1; bump('ref', ref || 'Direct'); bump('dev', dev); bump('br', br); bump('geo', geo); }
      if (vid) {
        w.ids = w.ids || {};
        if (!w.ids[vid] && Object.keys(w.ids).length < 5000) w.ids[vid] = 1;
        const { data: vr } = await db.from('studio_rows').select('data').eq('id', 'wv-' + vid).maybeSingle();
        const v = (vr?.data || { first: now, visits: 0, n: 0, ref: ref || 'Direct' }) as Record<string, any>;
        if (isNew) v.visits = (+v.visits || 0) + 1;
        if (isNew && vr) w.back = (+w.back || 0) + 1; // returning visitor
        v.n = (+v.n || 0) + 1; v.last = now; v.dev = dev; v.br = br; if (geo) v.geo = geo;
        v.pages = [...(v.pages || []), { p, sv, pk, at: now }].slice(-40);
        if (sv) { v.svc = v.svc || {}; v.svc[sv] = (+v.svc[sv] || 0) + 1; }
        await db.from('studio_rows').upsert({ id: 'wv-' + vid, kind: 'wvis', data: v, deleted: false });
      }
      await db.from('studio_rows').upsert({ id, kind: 'wstat', data: w, deleted: false });
      return reply(200, { ok: true });
    }
    /* ----- "I'm interested" / "send me the prices" from the website: a lead, a follow-up and an alert ----- */
    if (b.a === 'interest' || b.a === 'bstart') {
      const name = clean(b.name, 80), phone = clean(b.phone, 30);
      if (name.length < 2 || !phoneKey(phone)) return reply(400, { error: 'Please add your name and a phone or WhatsApp number.' });
      if (!await allow(`lead:${phoneKey(phone)}`, 6, 86400_000) || !await allow('leadip:' + ipOf(req), 20, 3600_000)) return reply(429, { error: 'Thank you, we already have your details. We will be in touch soon!' });
      const start = b.a === 'bstart', what = clean(b.what, 120);
      const id = await leadFrom({ name, phone, email: clean(b.email, 120), src: start ? 'Started a booking' : clean(b.src, 40) || 'Website', interest: what, edate: clean(b.date, 10), loc: clean(b.loc, 160), pref: PREFS.includes(b.pref) ? b.pref : '', offers: !!b.offers, vid: clean(b.vid, 40),
        extra: start ? { abandoned: { at: new Date().toISOString(), what, date: clean(b.date, 10) } } : {} });
      if (!start) {
        const fus = await rows('followup');
        await insert('followup', { code: nextCode(fus, 'FU-'), created: today(), client: id, related: what, reason: 'Website interest', due: today(), status: 'Open', outcome: `${name} (${phone}) ${clean(b.src, 40) === 'Prices' ? 'asked for prices' : 'is interested'}${what ? ': ' + what : ''}. Reply on ${PREFS.includes(b.pref) ? b.pref : 'WhatsApp'}.` });
        const s = await settings(), to = String((s.business || {}).notifyPhone || '').trim();
        if (to) await sendSMS(intl(to), `jOsei Studio: ${name} (${phone}) is interested${what ? ' in ' + what : ''}. See Leads.`).catch(() => {});
      }
      return reply(200, { ok: true });
    }
    if (b.a === 'enquiry') {
      // George's saved prices (Settings → Rates) win over the printed ones; a package he switched off can't be booked
      const cat = liveCat((await rows('rate')).map(r => r.data)).find((c: any) => c.key === b.cat);
      const pk = cat && cat.pk[+b.pk];
      const name = clean(b.name, 80), phone = clean(b.phone, 30), key = phoneKey(phone);
      if (!cat || !pk || pk[4]) return reply(400, { error: 'Please choose a package. Prices may have changed: reload the page.' });
      if (!name || !key) return reply(400, { error: 'Please add your name and a phone number.' });
      const date = /^\d{4}-\d\d-\d\d$/.test(b.date) ? b.date : '';
      if (!date) return reply(400, { error: 'Please choose a date.' });

      // Gentle limits against spam: 3 requests per phone per day, 40 per hour overall.
      const since = new Date(Date.now() - 3600e3).toISOString();
      const { count: hour } = await db.from('studio_rows').select('id', { count: 'exact', head: true }).eq('kind', 'booking').eq('data->>source', 'Online booking').gte('updated_at', since);
      if ((hour ?? 0) >= 40) return reply(429, { error: 'We are getting a lot of requests right now. Please WhatsApp us instead.' });

      const [clients, bookings] = await Promise.all([rows('client'), rows('booking')]);
      // signed in on the website: the booking goes on their own record (and fills in a missing phone or e-mail)
      const acct = clean(b.acct, 40), mine = /^[a-z0-9]{20,40}$/i.test(acct) ? clients.find(c => c.data.ptok === acct) : undefined;
      let client = mine || clients.find(c => phoneKey(c.data.phone) === key || phoneKey(c.data.wa) === key);
      if (mine && (!mine.data.phone || (!mine.data.email && clean(b.email, 120)))) {
        mine.data = { ...mine.data, phone: mine.data.phone || phone, email: mine.data.email || clean(b.email, 120) };
        await db.from('studio_rows').update({ data: mine.data }).eq('id', mine.id);
      }
      if (client && bookings.filter(x => x.data.client === client!.id && x.data.source === 'Online booking' && x.data.edate === today()).length >= 3)
        return reply(429, { error: 'We already have your requests for today. We will be in touch soon!' });
      const s = await settings();
      let clientId = client?.id;
      if (!clientId) {
        clientId = await insert('client', { code: nextCode(clients, 'CL-'), name, phone, email: clean(b.email, 120), ctype: 'Individual', source: 'Online booking', pref: 'WhatsApp', active: 'Active', added: today() });
      }
      const adds = (Array.isArray(b.add) ? b.add : []).map((i: number) => cat.add?.[+i]).filter((a: any) => a && !a[2]);
      const extras = adds.reduce((t: number, a: any) => t + (+a[1] || 0), 0);
      const answers = (Array.isArray(b.answers) ? b.answers : []).map((x: any) => `${clean(x?.[0], 120)}: ${clean(x?.[1], 300)}`).filter((x: string) => !/:\s*$/.test(x));
      // A discount code, checked again here against the real price.
      let discount = 0, coupon = '', cpRow: Row | undefined;
      if (clean(b.coupon, 40)) {
        const cps = await rows('coupon');
        cpRow = cps.find(x => findCoupon([x.data], clean(b.coupon, 40)));
        const r = couponCheck(cpRow?.data, { amount: (+pk[1] || 0) + extras, where: 'booking', today: today() });
        if (!r.ok) return reply(400, { error: r.msg });
        discount = r.off; coupon = String(cpRow!.data.ccode).toUpperCase();
      }
      const notes = [b.slot ? 'Time: ' + clean(b.slot, 60) : '', coupon ? `Discount code ${coupon} (−GH₵ ${discount})` : '', b.ref ? `Referral code ${clean(b.ref, 20)}` : '', adds.length ? 'Add-ons: ' + adds.map((a: any) => a[0]).join(', ') : '', ...answers, clean(b.notes, 1000)].filter(Boolean).join('\n');
      // a friend's referral link (#ref/<their client code>)
      const refC = clean(b.ref, 20) ? clients.find(x => String(x.data.code || '').toUpperCase() === clean(b.ref, 20).toUpperCase() && x.id !== clientId) : undefined;
      const refBy = refC ? refC.id : '';
      if (cpRow && !await claimCoupon(cpRow)) return reply(409, { error: 'That discount code was just used. Please try again.' });
      const code = nextCode(bookings, 'BK-');
      const bid = await insert('booking', {
        code, edate: today(), client: clientId, service: cat.service, etype: cat.etype, package: pk[0], qty: 1, sdate: date, stime: /^\d\d:\d\d$/.test(clean(b.time, 5)) ? clean(b.time, 5) : SLOT_START[b.slot] || '',
        loc: clean(b.loc, 200), express: ['48h', '24h'].includes(b.express) ? b.express : '', source: 'Online booking', pprice: pk[1], extras: extras || '', depp: cat.dep,
        discount: discount || '', coupon, refBy,
        status: 'New Enquiry', notes, by: 'Online form',
      });
      await markLead(clientId!, { src: 'Booking request', interest: `${cat.service}: ${pk[0]}`, edate: date, loc: clean(b.loc, 160), pref: PREFS.includes(b.pref) ? b.pref : '', offers: !!b.offers, vid: clean(b.vid, 40), extra: { abandoned: null } });
      const fus = await rows('followup');
      await insert('followup', { code: nextCode(fus, 'FU-'), created: today(), client: clientId, related: code, reason: 'Quote follow-up', due: today(), status: 'Open', outcome: 'New online booking request. Reply on WhatsApp.' });
      return reply(200, { ok: true, code, id: bid, whatsapp: s.business?.whatsapp || '' });
    }
    return reply(400, { error: 'Unknown request' });
  } catch (e) {
    console.error(e);
    return reply(500, { error: 'Something went wrong. Please try again or WhatsApp us.' });
  }
});
