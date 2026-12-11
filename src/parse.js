// Read a client's WhatsApp enquiry and pull out what a quote needs (Lenslyst's "quote from a message").
// Plain rules, no AI: package words from the 2026 price list, dates, times, places, a phone and a name.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const TIERS = ['essential', 'signature', 'executive', 'prestige', 'luxe'];
const PLACES = ['Bolgatanga', 'Bolga', 'Navrongo', 'Bongo', 'Zebilla', 'Paga', 'Sandema', 'Bawku', 'Tamale', 'Wa', 'Accra', 'Kumasi', 'Tema', 'Sumbrungu', 'Zuarungu', 'Sirigu', 'Tongo', 'Garu', 'Pusiga', 'Chiana', 'Fumbisi'];
// Extra words clients use for each kind of shoot (added to the words in the price list itself).
const HINTS = { kids: ['kid', 'kids', 'child', 'children', 'son', 'daughter', 'baby', 'toddler', 'turning'], adult: ['birthday', 'bday', 'b-day'], portrait: ['portrait', 'headshot', 'headshots', 'professional', 'corporate', 'linkedin', 'cv', 'profile'], maternity: ['maternity', 'pregnant', 'pregnancy', 'bump', 'expecting'], wedding: ['wedding', 'marriage', 'bride', 'groom', 'engagement', 'traditional', 'knocking'], graduation: ['graduation', 'graduate', 'graduating', 'convocation', 'matriculation'], funeral: ['funeral', 'burial', 'memorial', 'one-week', 'thanksgiving'], family: ['family', 'parents', 'siblings'], nikah: ['nikah', 'walima', 'islamic', 'muslim', 'amarya', 'henna'], party: ['party', 'shower', 'anniversary', 'celebration'], baptism: ['baptism', 'christening', 'naming', 'outdooring', 'suuna', 'aqiqah', 'dedication'], event: ['event', 'conference', 'workshop', 'launch', 'durbar', 'festival', 'church'], video: ['video', 'documentary', 'film', 'reel', 'drone'] };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function findDate(text, today = new Date()) {
  const t = text.toLowerCase(), base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const ahead = (d, m) => { let y = base.getFullYear(), x = new Date(y, m, d); if (x < base) x = new Date(y + 1, m, d); return x.getMonth() === m ? iso(x) : ''; };
  let m = t.match(/\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/);
  if (m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) {
    if (m[3]) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return iso(new Date(y, +m[2] - 1, +m[1])); }
    return ahead(+m[1], +m[2] - 1);
  }
  const mon = `(${MONTHS.join('|')})[a-z]*`;
  m = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+${mon}`)) || null;
  if (m) return ahead(+m[1], MONTHS.indexOf(m[2]));
  m = t.match(new RegExp(`\\b${mon}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`));
  if (m) return ahead(+m[2], MONTHS.indexOf(m[1]));
  if (/\btomorrow\b/.test(t)) { const x = new Date(base); x.setDate(x.getDate() + 1); return iso(x); }
  m = t.match(new RegExp(`\\b(this|next|coming)?\\s*(${DAYS.join('|')})\\b`));
  if (m) { const want = DAYS.indexOf(m[2]); let add = (want - base.getDay() + 7) % 7 || 7; if (m[1] === 'next' && add < 7) add += 7; const x = new Date(base); x.setDate(x.getDate() + add); return iso(x); }
  return '';
}
export function findTime(text) {
  const m = text.toLowerCase().match(/\b(?:at\s+|by\s+|from\s+)?(\d{1,2})(?::|\.)?(\d{2})?\s*(am|pm|a\.m\.|p\.m\.)/) || text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (!m) return '';
  let h = +m[1]; const min = m[2] ? +m[2] : 0, ap = (m[3] || '').replace(/\./g, '');
  if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
  return h <= 23 && min <= 59 ? `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}` : '';
}
export function findPhone(text) {
  const m = text.replace(/[\s-]/g, '').match(/(?:\+?233|0)([235]\d{8})/);
  return m ? '0' + m[1] : '';
}
export function findName(text) {
  const m = text.match(/\b(?:my name is|i am|i'm|this is|name:)\s+([A-Z][a-zA-Z'-]+(?:\s+[A-Z][a-zA-Z'-]+){0,2})/i);
  return m ? m[1].replace(/\b\w/g, c => c.toUpperCase()) : '';
}
export function findPlace(text) {
  for (const p of PLACES) if (new RegExp(`\\b${p}\\b`, 'i').test(text)) return p === 'Bolga' ? 'Bolgatanga' : p;
  const m = text.match(/\b(?:in|at)\s+((?:[A-Z][\w'-]+\s?){1,3})/);
  return m && !/^(The|My|Our|Your|A|An)\b/.test(m[1]) ? m[1].trim() : '';
}

/** Everything in one go. cat = CAT26 (price list). */
export function readEnquiry(text, cat, today = new Date()) {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  let best = null, score = 0;
  for (const c of cat) {
    const words = new Set([...String(c.short + ' ' + c.label + ' ' + (c.rcat || '')).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3 && !['photos', 'photo', 'session'].includes(w)), ...(HINTS[c.key] || [])]);
    let s = 0; for (const w of words) if (new RegExp(`\\b${w}`).test(t)) s += w.length > 5 ? 2 : 1;
    if (c.key === 'kids' && /\b(kid|child|son|daughter|baby)/.test(t) && /birthday|turning/.test(t)) s += 3;
    if (s > score) { score = s; best = c; }
  }
  const tier = TIERS.find(x => t.includes(x));
  const pk = best ? (tier ? best.pk.find(p => p[0].toLowerCase().includes(tier)) : best.pk.find(p => p[3]) || null) : null;
  const extras = best ? (best.add || []).filter(([n]) => { const k = n.toLowerCase(); return (/outdoor/.test(k) && /outdoor|outside|park/.test(t)) || (/home/.test(k) && /\b(home|house)\b/.test(t)) || (/video reel/.test(k) && /\breel\b/.test(t)); }) : [];
  const express = /\b(24 ?h|24 hours|tomorrow morning|urgent|asap)\b/.test(t) ? '24h' : /\b(48 ?h|48 hours|2 days|two days)\b/.test(t) ? '48h' : '';
  return { cat: best, pkg: pk ? pk[0] : '', price: pk ? pk[1] : 0, guessedTier: !tier && !!pk, extras, express, date: findDate(text, today), time: findTime(text), place: findPlace(text), phone: findPhone(text), name: findName(text) };
}
