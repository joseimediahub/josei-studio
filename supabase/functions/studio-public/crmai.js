// The CRM side of the jOsei assistant (CRM phase 4): reading one client's conversation and record, and writing follow-up
// messages in George's styles. Shared by the app (which builds the text it sends) and the studio-ai function (which checks
// what comes back): supabase/functions/studio-ai/crmai.js is a copy of this file (a test checks they are the same).
//
// What the assistant says is split in two, and the app shows them apart:
//  - confirmed: facts the chat or the app's records actually contain, each with the words it comes from. Anything whose
//    words are not found in the text that was sent is dropped (checkRead), so a guess can never show as confirmed.
//  - suggested: the assistant's own ideas (why they may not have booked, the next step, when to follow up, a message).

/** Phone numbers and e-mail addresses stay in the app: they are taken out before the text goes to the assistant. */
export const scrub = t => String(t || '')
  .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]')
  .replace(/(?:\+?233[\s-]?|\b0)[235]\d(?:[\s-]?\d){7}\b/g, '[phone]')
  .replace(/\+\d[\d\s-]{8,}\d/g, '[phone]');

/** What clients say that matters for a follow-up (spec: "How much do you charge?", "I will get back to you"…). */
export const STATEMENTS = [
  ['price', 'Asked the price'], ['packages', 'Asked for the packages'], ['get_back', 'Said they will get back to us'],
  ['partner', 'Wants to discuss it with someone first'], ['too_high', 'Said the price is too high'], ['will_call', 'Said they will call'],
  ['wants_book', 'Wants to book'], ['availability', 'Asked if we are free on a date'], ['complaint', 'Complained'], ['happy', 'Was pleased'], ['other', 'Said'],
];
export const statementLabel = k => (STATEMENTS.find(s => s[0] === k) || STATEMENTS[STATEMENTS.length - 1])[1];

/** The seven message styles (spec section 8), with the note the assistant gets for each. */
export const AI_STYLES = [
  ['friendly', 'Friendly', 'warm and personal, one emoji at most'],
  ['professional', 'Professional', 'polite and clear, no emoji'],
  ['casual', 'Casual', 'relaxed, like a friend who runs a studio, one emoji at most'],
  ['persuasive', 'Persuasive', 'gives one honest reason to decide now (for example dates fill up), never pushy, no invented deadlines'],
  ['appreciative', 'Appreciative', 'thanks them first and means it'],
  ['short', 'Short and direct', 'one or two short sentences'],
  ['formal', 'Formal (corporate)', 'formal business English for a company, NGO, church or school, addressed to the person, no emoji'],
];

const cut = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const day = v => String(v || '').slice(0, 10);

/**
 * The text the assistant reads for one client: the record, bookings, follow-ups and the conversation (oldest first),
 * with phone numbers and e-mail addresses taken out. Money only when the person asking may see money.
 * msgs: [{ at, from: 'them' | 'us', t }] (imported chat and WhatsApp Business messages together).
 */
export function aiContext({ c = {}, cat = '', bks = [], money = null, fus = [], msgs = [], today = '', me = '', biz = '', maxMsgs = 80 } = {}) {
  const L = [`Today: ${today}`, `Sender of any message: ${me || 'George'} of ${biz || 'jOsei Media Hub'}`, '', '<record>', `Client: ${cut(c.name, 80) || 'No name'}`];
  const add = (label, v) => { if (v !== undefined && v !== null && String(v).trim() !== '') L.push(`${label}: ${cut(v, 300)}`); };
  add('Calls them', c.nick); add('Kind of client', c.ctype); add('Organisation', c.org); add('Category in the app', cat);
  add('Lead stage', c.stage); add('Interested in', c.interest); add('Event date on record', c.edate); add('Enquired on', day(c.leadAt)); add('Came from', c.source);
  add('Last contacted by the studio', c.lastc); add('Last heard from them', day(c.lastHeard || c.lastIn)); add('Budget they gave', c.budget);
  add('Messages they agreed to', c.updates || 'not asked yet'); if (c.dnc === 'Yes') L.push('Do not contact: yes'); add('Notes', c.notes); add('Why they did not book (noted)', c.lostWhy);
  for (const b of bks.slice(0, 12)) {
    const m = money ? money(b) : null;
    L.push(`Booking ${b.code || ''}: ${cut(b.service || b.etype || 'booking', 80)}, status ${b.status || '?'}${b.sdate ? ', date ' + b.sdate : ''}${b.qsent ? ', quotation sent ' + day(b.qsent) : ''}${m && m.total ? `, total GH₵${Math.round(m.total)}, paid GH₵${Math.round(m.paid)}, balance GH₵${Math.round(m.balance)}` : ''}`);
  }
  for (const f of fus.slice(-8)) L.push(`Follow-up ${f.due || ''}: ${cut(f.reason, 100)} (${f.status || 'Open'})${f.outcome ? ' – ' + cut(f.outcome, 160) : ''}${f.response ? ' – their reply: ' + cut(f.response, 160) : ''}`);
  L.push('</record>', '');
  const conv = msgs.filter(m => m && String(m.t || '').trim()).sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-maxMsgs);
  if (conv.length) {
    L.push('<conversation>');
    for (const m of conv) L.push(`[${String(m.at || '').slice(0, 16).replace('T', ' ')}] ${m.from === 'us' ? 'Studio' : 'Client'}: ${cut(m.t, 500)}`);
    L.push('</conversation>');
  } else L.push('There is no conversation on record with this client.');
  return scrub(L.join('\n'));
}

const norm = s => String(s || '').toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
/** True when the words are really in the text (case, quotes and spacing ignored); a long quote needs its first 60 characters. */
export function quoted(words, text) {
  const w = norm(words).replace(/^["']|["']$/g, '').replace(/\.\.\.$/, '').trim();
  if (w.length < 3) return false;
  const T = norm(text);
  return T.includes(w) || (w.length > 60 && T.includes(w.slice(0, 60)));
}
const ISO = /^\d{4}-\d\d-\d\d$/;
const FACTS = ['service', 'last_contact', 'price_discussed', 'event_date', 'quotation', 'booking'];

/**
 * Checks the assistant's reading against the text it was given: confirmed facts and client statements whose words are not in
 * the text are dropped; dates must be real dates; package keys must be in the saved price list (known: Set of keys).
 */
export function checkRead(read = {}, text = '', known = new Set()) {
  const r = { ...read }, dropped = [];
  for (const k of FACTS) {
    const f = r[k] && typeof r[k] === 'object' ? r[k] : { value: '', evidence: '' };
    const value = String(f.value || '').trim(), ev = String(f.evidence || '').trim();
    const ok = value && ev && quoted(ev, text) && (!['last_contact', 'event_date'].includes(k) || ISO.test(value));
    if (value && !ok) dropped.push(k);
    r[k] = ok ? { value, evidence: ev } : { value: '', evidence: '' };
  }
  r.statements = (Array.isArray(r.statements) ? r.statements : []).filter(s => s && quoted(s.quote, text)).slice(0, 8)
    .map(s => ({ kind: STATEMENTS.some(x => x[0] === s.kind) ? s.kind : 'other', quote: String(s.quote).trim() }));
  r.reasons = (Array.isArray(r.reasons) ? r.reasons : []).map(String).filter(Boolean).slice(0, 4);
  if (!ISO.test(String(r.follow_up_date || ''))) r.follow_up_date = '';
  r.packages = (Array.isArray(r.packages) ? r.packages : []).filter(p => p && known.has(p.key)).slice(0, 3);
  r.we_did_not_reply = !!r.we_did_not_reply;
  for (const k of ['summary', 'next_action', 'follow_up_why', 'message']) r[k] = String(r[k] || '').trim();
  return { read: r, dropped };
}

/** A message from the assistant, made ready to send: no signature it was told not to add, no stray quotes or markdown. */
export const cleanMessage = t => String(t || '').trim().replace(/^["“]|["”]$/g, '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\n{3,}/g, '\n\n').trim();

/* ---------- the assistant that answers clients on WhatsApp by itself ---------- */
const AMOUNT = /(?:gh\s?[₵¢]|₵|ghs|ghc|cedis?)\s*(\d[\d,]*(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d[\d,]*(?:\.\d+)?))?|(\d[\d,]*(?:\.\d+)?)(\s*k\b)?\s*(?:gh\s?[₵¢]|₵|ghs|ghc|(?:ghana\s+)?cedis?)/gi;
/** Every amount of money written in a text, as numbers ("GH₵1,500", "1500 cedis", "GHS 500 - 700"). */
export function amountsIn(text) {
  const out = [], add = v => { const n = +String(v || '').replace(/,/g, ''); if (n) out.push(n); };
  for (const m of String(text || '').matchAll(AMOUNT)) { add(m[1]); if (m[2] && +m[2].replace(/,/g, '') > +m[1].replace(/,/g, '')) add(m[2]); if (m[3]) add(m[4] ? +m[3].replace(/,/g, '') * 1000 : m[3]); }
  return out;
}
/**
 * Checks an answer before it goes to a client. '' = it may go; otherwise the reason a person must look at it first.
 * allowed: the saved price list and the studio's own notes: an amount or a percentage must be written there.
 */
export function replyProblem(reply, allowed = '') {
  const t = String(reply || '').trim();
  if (!t) return 'The assistant had no answer';
  const ok = new Set(amountsIn(allowed));
  const bad = amountsIn(t).filter(n => !ok.has(n));
  if (bad.length) return `It mentioned GH₵${bad[0].toLocaleString('en-GB')}, which is not in your price list`;
  const pcts = s => [...String(s).matchAll(/(\d+(?:\.\d+)?)\s*(?:%|per ?cent)/gi)].map(m => +m[1]), okP = new Set(pcts(allowed));
  if (pcts(t).some(n => !okP.has(n))) return 'It mentioned a percentage that is not in your notes';
  if (/\b(?:your|the) (?:date|booking|slot|session|appointment)[^.!?\n]{0,30}\b(?:is|has been|are)(?: now)? (?:confirmed|booked|reserved|secured|free|available|open)\b/i.test(t)
    || /\b(?:we are|we're|we’re|i am|i'm|i’m) (?:free|available) (?:on|that|then|for)\b/i.test(t)
    || /\b(?:i|we)(?:'ve|’ve| have)? (?:confirmed|booked|reserved|secured) (?:you|your|the|it|that)\b/i.test(t)) return 'It sounded like it was confirming a date or a booking';
  return '';
}
/** What a client gets when a person must answer. */
export const holdReply = name => `Thank you${name ? ' ' + name : ''}. Let me pass this to the team, and someone will reply to you here as soon as possible.`;
/** The chat as the assistant reads it: oldest first, phone numbers and e-mails taken out. msgs: [{ at, dir: 'in'|'out', body, type }] */
export const replyChat = (msgs = [], max = 30) => msgs.filter(m => m && (String(m.body || '').trim() || m.type)).slice(-max)
  .map(m => `[${String(m.at || '').slice(0, 16).replace('T', ' ')}] ${m.dir === 'out' ? 'Studio' : 'Client'}: ${scrub(cut(String(m.body || '').trim() || `(sent a ${m.type})`, 600))}`).join('\n');
