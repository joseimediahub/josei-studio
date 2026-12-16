// Small screen helpers shared by every view: escaping, money and dates, the pop-up sheet,
// toasts, and form fields (including a search-as-you-type picker for clients, bookings, jobs, gear).
import { okDate, todayISO, addDays, num } from './logic.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Only web, phone, email and in-page links: a saved link can never be a javascript: address that runs code when clicked.
export const safeUrl = u => (/^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(String(u ?? '').trim()) ? String(u).trim() : '');
export const fmt = n => { const v = Math.round(num(n) * 100) / 100, a = Math.abs(v); return (v < 0 ? '−' : '') + 'GH₵ ' + a.toLocaleString('en-US', { minimumFractionDigits: a % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
export const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function dayLabel(s, long) {
  if (!okDate(s)) return '';
  const t = todayISO();
  if (s === t) return 'Today';
  if (s === addDays(t, 1)) return 'Tomorrow';
  if (s === addDays(t, -1)) return 'Yesterday';
  return new Date(s + 'T12:00').toLocaleDateString('en-GB', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short', ...(s.slice(0, 4) !== t.slice(0, 4) ? { year: 'numeric' } : {}) });
}
export const timeLabel = t => (t ? String(t).slice(0, 5) : '');

/* ---------- sheet & toast ---------- */
let onClose = null;
export function open(html, after) {
  $('sheet').innerHTML = html; $('ov').classList.add('on'); document.body.classList.add('noscroll');
  $('sheet').scrollTop = 0;
  const cx = $('sheet').querySelector('[data-close]'); if (cx) cx.onclick = close;
  onClose = null;
  if (after) onClose = after($('sheet')) || null;
}
export function close() { $('ov').classList.remove('on'); document.body.classList.remove('noscroll'); if (typeof onClose === 'function') onClose(); onClose = null; }
export const isOpen = () => $('ov').classList.contains('on');
let tT = null;
export function toast(t, kind) {
  $('toastT').textContent = t; $('toast').className = 'on' + (kind ? ' ' + kind : '');
  clearTimeout(tT); tT = setTimeout(() => { $('toast').className = ''; }, 4500);
}

/* ---------- form fields ----------
   A field: [key, label, type, opts]
   types: text tel email url date time num money pct area yesno list:<List name> select (opts.options) staff pick (opts.items) */
export function field(f, v, ctx) {
  const [k, label, type = 'text', o = {}] = f;
  if (type === 'sect') return `<div class="sect">${esc(label)}</div>`;
  const val = v ?? (o.def !== undefined ? o.def : '');
  const req = o.req ? ' <b class="req">*</b>' : '', hint = o.hint ? `<small class="hint">${esc(o.hint)}</small>` : '';
  const ro = o.ro || ctx.readOnly ? ' disabled' : '';
  const wrap = inner => `<label class="fld${o.wide ? ' wide' : ''}" data-f="${k}"><span>${esc(label)}${req}</span>${inner}${hint}</label>`;
  const opts = (arr, cur) => `<option value=""></option>` + arr.map(x => { const [val2, lab] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(val2)}"${String(val2) === String(cur) ? ' selected' : ''}>${esc(lab)}</option>`; }).join('')
    + (cur && !arr.some(x => String(Array.isArray(x) ? x[0] : x) === String(cur)) ? `<option selected value="${esc(cur)}">${esc(cur)}</option>` : '');
  if (type.startsWith('list:')) return wrap(`<select name="${k}"${ro}>${opts(ctx.lists[type.slice(5)] || [], val)}</select>`);
  if (type === 'select') return wrap(`<select name="${k}"${ro}>${opts(o.options || [], val)}</select>`);
  if (type === 'yesno') return wrap(`<select name="${k}"${ro}>${opts(['Yes', 'No'], val)}</select>`);
  if (type === 'staff') return wrap(`<select name="${k}"${ro}>${opts(ctx.staffNames, val)}</select>`);
  if (type === 'staffs') { const cur = Array.isArray(val) ? val : String(val || '').split(',').map(x => x.trim()).filter(Boolean);
    return `<div class="fld${o.wide ? ' wide' : ''}" data-f="${k}"><span>${esc(label)}${req}</span><div class="ppl">${[...new Set([...ctx.staffNames, ...cur])].map(n => `<label><input type="checkbox" name="${k}" value="${esc(n)}"${cur.includes(n) ? ' checked' : ''}${ro}>${esc(n)}</label>`).join('') || '<small class="hint">No team members yet</small>'}</div>${hint}</div>`; }
  if (type === 'area') return wrap(`<textarea name="${k}" rows="${o.rows || 3}"${ro}>${esc(val)}</textarea>`);
  if (type === 'pick') {
    const cur = (o.items || []).find(x => x.id === val);
    return wrap(`<div class="pick" data-pick="${k}"><input type="search" autocomplete="off" placeholder="${esc(o.ph || 'Type to search…')}" value="${esc(cur ? cur.label : o.free ? val : '')}"${ro}><input type="hidden" name="${k}" value="${esc(val)}"><div class="pres" hidden></div></div>`);
  }
  const t = { num: 'text', money: 'text', pct: 'text' }[type] || type;
  const im = ['num', 'money', 'pct'].includes(type) ? ' inputmode="decimal"' : type === 'tel' ? ' inputmode="tel"' : '';
  const shown = type === 'pct' && val !== '' && num(val) <= 1 ? Math.round(num(val) * 100) : val;
  return wrap(`<input name="${k}" type="${t}"${im} value="${esc(shown)}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.dl ? ` list="${esc(o.dl)}"` : ''} autocomplete="off"${ro}>`);
}

/** Wire up every search picker inside `root`. items: [{id, label, sub}] */
export function wirePicks(root, itemsFor, onPick) {
  root.querySelectorAll('[data-pick]').forEach(p => {
    const k = p.dataset.pick, inp = p.querySelector('input[type=search]'), hid = p.querySelector('input[type=hidden]'), res = p.querySelector('.pres');
    const items = itemsFor(k) || [];
    const show = () => {
      const q = inp.value.trim().toLowerCase();
      const hits = items.filter(x => !q || (x.label + ' ' + (x.sub || '') + ' ' + (x.find || '')).toLowerCase().includes(q)).slice(0, 8);
      res.innerHTML = hits.map(x => `<button type="button" data-id="${esc(x.id)}"><b>${esc(x.label)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</button>`).join('') || '<p class="empty">No match</p>';
      res.hidden = false;
    };
    inp.addEventListener('focus', show); inp.addEventListener('input', () => { hid.value = ''; show(); });
    res.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; const x = items.find(i => i.id === b.dataset.id); hid.value = x.id; inp.value = x.label; res.hidden = true; onPick && onPick(k, x); });
    inp.addEventListener('blur', () => setTimeout(() => { res.hidden = true; if (!hid.value) inp.value = ''; }, 200));
  });
}

/** Read a form into an object using its field list (numbers and percentages tidied). */
export function readForm(form, fields) {
  const out = {};
  for (const [k, , type = 'text'] of fields) {
    if (type === 'staffs') { out[k] = [...form.querySelectorAll(`input[name="${k}"]:checked`)].map(i => i.value); continue; }
    const el = form.elements[k]; if (!el) continue;
    let v = el.value.trim();
    if (['num', 'money'].includes(type)) v = v === '' ? '' : num(v);
    if (type === 'pct') v = v === '' ? '' : (num(v) > 1 ? num(v) / 100 : num(v));
    out[k] = v;
  }
  return out;
}

export const chip = (cls, text) => `<span class="chip ${cls}">${esc(text)}</span>`;
export const stateChip = st => chip({ overdue: 'c-red', today: 'c-amber', soon: 'c-amber', ok: '', none: '', done: 'c-green' }[st[0]] || '', st[1]);
export const statusCls = s => ({ 'New Enquiry': 'c-blue', 'Quote Sent': 'c-purple', 'Awaiting Deposit': 'c-amber', Confirmed: 'c-green', Rescheduled: 'c-amber', Completed: 'c-green', Cancelled: 'c-grey', Lost: 'c-grey',
  'Paid in Full': 'c-green', 'Deposit Paid': 'c-blue', 'Part Paid': 'c-amber', Unpaid: 'c-red', 'No Quote': 'c-grey',
  Delivered: 'c-green', Closed: 'c-grey', 'Ready for Delivery': 'c-blue', Editing: 'c-purple', 'In Production': 'c-purple', 'Shoot Scheduled': 'c-blue' }[s] || '');

/** Google Drive (or any) photo link → an image address the browser can show.
    Drive share links (…/file/d/<id>/view, open?id=<id>, uc?id=<id>) become Drive thumbnails. */
export function imgSrc(u) {
  const s = String(u || '').trim();
  if (/^[\w-]{25,}$/.test(s)) return `https://lh3.googleusercontent.com/d/${s}=w600`; // a bare Drive file id (gallery photos)
  const m = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{20,})/) || s.match(/docs\.google\.com\/uc\?id=([\w-]{20,})/);
  if (m) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1200`;
  const lh = s.match(/^https:\/\/lh\d\.googleusercontent\.com\//);
  return lh || /^https:\/\//.test(s) || /^\.\/shirts\/[\w-]+\.(jpe?g|png|webp)$/.test(s) ? s : ''; // and our own starter T-shirt pictures
}
export const coverBg = (u, fallback) => { const s = imgSrc(u); return s ? `center/cover no-repeat url('${s.replace(/'/g, '%27')}'), ${fallback}` : fallback; };
