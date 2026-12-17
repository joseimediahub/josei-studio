// Reading contact files for All Contacts → Import: CSV, Excel (.xlsx), phone contact cards (.vcf) and chats exported
// from WhatsApp on the phone (WhatsApp → chat → More → Export chat, as .txt or the .zip it makes).
// Nothing here reads a phone or WhatsApp directly: only files the team chooses to open.
import { unzipSync, strFromU8 } from 'fflate';

/** CSV text → rows of cells (quotes, commas or semicolons, new lines inside quotes). */
export function parseCsv(text) {
  const s = String(text || '').replace(/^﻿/, '');
  const first = s.split('\n')[0] || '';
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : first.includes('\t') && !first.includes(',') ? '\t' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(Boolean));
}

/** The first sheet of an .xlsx file → rows of cells. */
export function parseXlsx(bytes) {
  const f = unzipSync(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  const xml = n => (f[n] ? strFromU8(f[n]) : '');
  const doc = t => new DOMParser().parseFromString(t, 'application/xml');
  const shared = [...doc(xml('xl/sharedStrings.xml')).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join(''));
  // the first sheet in the workbook's order
  let path = 'xl/worksheets/sheet1.xml';
  const wb = doc(xml('xl/workbook.xml')), rels = doc(xml('xl/_rels/workbook.xml.rels'));
  const sh = wb.getElementsByTagName('sheet')[0];
  if (sh) {
    const rid = sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const rel = [...rels.getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === rid);
    if (rel) { const t = rel.getAttribute('Target').replace(/^\//, ''); path = t.startsWith('xl/') ? t : 'xl/' + t; }
  }
  const col = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const rows = [];
  for (const r of doc(xml(path)).getElementsByTagName('row')) {
    const row = [];
    for (const c of r.getElementsByTagName('c')) {
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
      let val = t === 's' ? shared[+(v && v.textContent)] : t === 'inlineStr' ? (is ? [...is.getElementsByTagName('t')].map(x => x.textContent).join('') : '') : v ? v.textContent : '';
      row[col(c.getAttribute('r') || '')] = String(val ?? '').trim();
    }
    rows.push([...row].map(x => x || ''));
  }
  return rows.filter(r => r.some(Boolean));
}

/** Phone contact cards (.vcf) → [{ name, phone, phone2, email, org, bday, notes }]. */
export function parseVcf(text) {
  const s = String(text || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, ''); // unfold long lines
  const out = [];
  for (const card of s.split(/BEGIN:VCARD/i).slice(1)) {
    const c = { phones: [] };
    for (const line of card.split(/\r?\n/)) {
      const i = line.indexOf(':'); if (i < 0) continue;
      const key = line.slice(0, i).split(';')[0].toUpperCase().replace(/^ITEM\d+\./, ''), val = line.slice(i + 1).trim();
      const dec = /ENCODING=QUOTED-PRINTABLE/i.test(line) ? decodeQP(val) : val.replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\n/gi, ' ');
      if (key === 'FN') c.name = dec;
      else if (key === 'N' && !c.name) c.name = dec.split(';').slice(0, 2).reverse().filter(Boolean).join(' ');
      else if (key === 'TEL') c.phones.push(dec);
      else if (key === 'EMAIL' && !c.email) c.email = dec;
      else if (key === 'ORG' && !c.org) c.org = dec.split(';').filter(Boolean).join(', ');
      else if (key === 'BDAY') { const m = /(\d{4})-?(\d{2})-?(\d{2})/.exec(dec) || /--(\d{2})-?(\d{2})/.exec(dec); if (m) c.bday = m.length === 4 ? `${m[1]}-${m[2]}-${m[3]}` : `2000-${m[1]}-${m[2]}`; }
      else if (key === 'NOTE') c.notes = dec;
    }
    if (c.name || c.phones.length) out.push({ name: c.name || '', phone: c.phones[0] || '', phone2: c.phones[1] || '', email: c.email || '', org: c.org || '', bday: c.bday || '', notes: c.notes || '' });
  }
  return out;
}
const decodeQP = s => { try { return decodeURIComponent(s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, '%$1')); } catch { return s; } };

/** Table rows → contacts, guessing which column is which from the headings. */
export const COLS = [['name', 'Name'], ['phone', 'Phone'], ['phone2', 'Other phone'], ['email', 'Email'], ['org', 'Company'], ['bday', 'Birthday'], ['loc', 'Location'], ['source', 'Source'], ['notes', 'Notes'], ['', '(skip)']];
const GUESS = [['name', /^(full ?name|name|client|contact|customer|display name)$/], ['first', /^(first ?name|given ?name)$/], ['last', /^(last ?name|surname|family ?name)$/], ['phone', /(phone|mobile|tel|whatsapp|number|contact no)/], ['email', /e-?mail/], ['org', /(company|organi[sz]ation|business|church|school)/], ['bday', /(birth|bday|dob)/], ['loc', /(location|address|town|city|area)/], ['source', /(source|found us|channel)/], ['notes', /(note|comment|remark)/]];
export function guessCols(head = []) {
  const used = new Set();
  return head.map(h => {
    const t = String(h || '').trim().toLowerCase();
    const g = GUESS.find(([k, re]) => re.test(t) && (k === 'phone' ? !used.has('phone') || !used.has('phone2') : !used.has(k)));
    if (!g) return '';
    const k = g[0] === 'phone' && used.has('phone') ? 'phone2' : g[0];
    used.add(k); return k;
  });
}
/** Does the first row look like headings (no phone numbers or emails in it)? */
export const hasHead = rows => !!rows[0] && !rows[0].some(c => /\d{7,}|@/.test(String(c).replace(/[\s+()-]/g, '')));
export function rowsToContacts(rows, map) {
  return rows.map(r => {
    const c = {};
    map.forEach((k, i) => { const v = String(r[i] ?? '').trim(); if (!k || !v) return; if (k === 'first' || k === 'last') c[k] = v; else c[k] = c[k] ? c[k] + ' ' + v : v; });
    if (!c.name && (c.first || c.last)) c.name = [c.first, c.last].filter(Boolean).join(' ');
    delete c.first; delete c.last;
    if (c.bday) c.bday = toIsoDate(c.bday);
    return c;
  }).filter(c => c.name || c.phone || c.email);
}
/** 17/12/2026, 2026-12-17, 12/17/26 or an Excel day number → 2026-12-17 ('' when unsure). */
export function toIsoDate(v) {
  const s = String(v || '').trim();
  if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5); return d.toISOString().slice(0, 10); }
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(s);
  if (m) { let [, a, b, y] = m; if (y.length === 2) y = '20' + y; if (+b > 12 && +a <= 12) [a, b] = [b, a]; return +b <= 12 ? `${y}-${b.padStart(2, '0')}-${a.padStart(2, '0')}` : ''; }
  const t = Date.parse(s); return isNaN(t) ? '' : new Date(t).toISOString().slice(0, 10);
}

/**
 * A chat exported from WhatsApp → { senders: [[name, count]], msgs: [{ at, who, t }] }.
 * Android: "17/12/2026, 10:15 - Ama: Hello"   iPhone: "[17/12/2026, 10:15:22] Ama: Hello"   (also 12-hour times and 2-digit years)
 */
export function parseWaChat(text) {
  const lines = String(text || '').replace(/‎| /g, ' ').replace(/\r/g, '').split('\n');
  const re = /^\[?(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4}),? (\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s?m\.?)?\]?\s*(?:-\s*)?([^:]{1,60}?): (.*)$/i;
  const raw = [];
  for (const line of lines) {
    const m = re.exec(line.trim());
    if (m) raw.push({ d: [m[1], m[2], m[3]], h: +m[4], mi: m[5], se: m[6] || '00', ap: (m[7] || '').toLowerCase().replace(/\W/g, ''), who: m[8].trim(), t: m[9] });
    else if (raw.length && line.trim()) raw[raw.length - 1].t += '\n' + line;
  }
  // day/month order: if any first number is above 12 it is the day; if any second number is above 12 the order is month/day
  const dmy = !raw.some(r => +r.d[1] > 12) || raw.some(r => +r.d[0] > 12);
  const msgs = raw.map(r => {
    let [a, b, y] = r.d; if (a.length === 4) [y, a, b] = [a, r.d[2], r.d[1]];
    if (y.length === 2) y = '20' + y;
    const [dd, mm] = a.length === 4 ? [b, a] : dmy ? [a, b] : [b, a];
    let h = r.h; if (r.ap === 'pm' && h < 12) h += 12; if (r.ap === 'am' && h === 12) h = 0;
    const at = `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}T${String(h).padStart(2, '0')}:${r.mi}:${r.se}+00:00`;
    return { at: isNaN(Date.parse(at)) ? '' : new Date(at).toISOString(), who: r.who, t: r.t.trim() };
  }).filter(m => m.at && !/end-to-end encrypted/i.test(m.t));
  const count = {}; msgs.forEach(m => { count[m.who] = (count[m.who] || 0) + 1; });
  return { senders: Object.entries(count).sort((a, b) => b[1] - a[1]), msgs };
}
/** A WhatsApp export .zip holds the chat as _chat.txt or "WhatsApp Chat with ….txt". */
export function chatFromZip(bytes) {
  const f = unzipSync(new Uint8Array(bytes), { filter: x => /\.txt$/i.test(x.name) });
  const name = Object.keys(f).find(n => /chat/i.test(n)) || Object.keys(f)[0];
  return name ? { text: strFromU8(f[name]), name } : null;
}
