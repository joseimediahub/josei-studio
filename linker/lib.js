// Turns WhatsApp messages into the same shape the studio server already understands (Meta's webhook), so both ways of
// connecting share one inbox, one assistant and one set of safety rules. No history, groups, statuses or channels.
const KINDS = { conversation: 'text', extendedTextMessage: 'text', imageMessage: 'image', videoMessage: 'video', audioMessage: 'audio', documentMessage: 'document', stickerMessage: 'sticker', locationMessage: 'location', contactMessage: 'contacts', buttonsResponseMessage: 'text', listResponseMessage: 'text', templateButtonReplyMessage: 'text' };
/** The phone number behind a WhatsApp address: '' for groups, statuses, channels and hidden numbers. */
export const numberOf = jid => { const m = /^(\d{8,15})(?::\d+)?@(?:s\.whatsapp\.net|c\.us)$/.exec(String(jid || '')); return m ? m[1] : ''; };
export const isPrivateChat = jid => /@(s\.whatsapp\.net|c\.us|lid)$/.test(String(jid || ''));
/** { type, body } of a message's content (already unwrapped), or null when there is nothing to show. */
export function contentOf(content) {
  const k = Object.keys(content || {}).find(x => KINDS[x]); if (!k) return null;
  const v = content[k], type = KINDS[k];
  const body = k === 'conversation' ? v : k === 'extendedTextMessage' ? v.text : k === 'buttonsResponseMessage' ? v.selectedDisplayText : k === 'listResponseMessage' ? v.title : k === 'templateButtonReplyMessage' ? v.selectedDisplayText
    : k === 'locationMessage' ? `📍 https://maps.google.com/?q=${v.degreesLatitude},${v.degreesLongitude}` : k === 'contactMessage' ? `Contact: ${v.displayName || ''}` : v.caption || v.fileName || '';
  return { type, body: String(body || '').slice(0, 4096) };
}
/** One message for the server, or null. num: the other person's number. */
export function forServer(m, content, num, now = Date.now(), days = 3) {
  const c = contentOf(content), at = Number(m.messageTimestamp) || 0;
  if (!c || !num || !m.key?.id || !at || now / 1000 - at > days * 86400) return null;
  return { id: m.key.id, num, me: !!m.key.fromMe, name: m.key.fromMe ? '' : String(m.pushName || '').slice(0, 80), type: c.type, body: c.body, ts: at };
}
/** People from WhatsApp's own lists → [{ num, name }]: only those saved with a name. lids: hidden address → phone address. */
export function peopleFrom(contacts = [], lids = new Map()) {
  const out = new Map();
  for (const c of contacts) {
    const num = numberOf(c.id) || numberOf(c.phoneNumber) || numberOf(lids.get(c.id)), name = String(c.name || '').trim().slice(0, 80);
    if (num && name && /[^\d\s+()~-]/.test(name)) out.set(num, name);
  }
  return [...out].map(([num, name]) => ({ num, name }));
}
/** Which of these people are on WhatsApp. list: [{ id, nums }], found: the numbers WhatsApp knows → [{ id, wa }] ('no' = none of their numbers). */
export function checkedFrom(list = [], found = []) {
  const s = new Set(found);
  return list.map(p => ({ id: p.id, wa: (p.nums || []).find(n => s.has(n)) || 'no' }));
}
/** Baileys' delivery numbers → the ticks the app shows. */
export const tickOf = s => (s === 3 ? 'delivered' : s >= 4 ? 'read' : '');
