/* Glass look: colour themes, entrance animation, count-up numbers, tilt, pointer light, ripples, coloured avatars. */
import './glass.css';

export const SKINS = [
  ['jewel', 'Jewel', 'linear-gradient(135deg,#4a0154,#9b1f7d 55%,#e0574f)'],
  ['ocean', 'Ocean', 'linear-gradient(135deg,#0a3d74,#1385c9 55%,#14b8a6)'],
  ['sunset', 'Sunset', 'linear-gradient(135deg,#c2185b,#f4511e 55%,#ffb300)'],
  ['forest', 'Forest', 'linear-gradient(135deg,#0f5132,#198754 55%,#84cc16)'],
  ['kente', 'Kente', 'linear-gradient(135deg,#b10303,#e65100 35%,#c9a227 70%,#1a8f4c)'],
  ['midnight', 'Midnight', 'linear-gradient(135deg,#1e1b4b,#7c3aed 55%,#06b6d4)'],
  ['classic', 'Classic', 'linear-gradient(135deg,#f5f4f8 50%,#4a0154 50%)'],
];
const KEY = 'jos-skin';
export const skin = () => localStorage.getItem(KEY) || 'jewel';
export function applySkin(v) {
  if (v) localStorage.setItem(KEY, v);
  const s = skin();
  document.body.classList.toggle('glass', s !== 'classic');
  document.body.dataset.skin = s === 'classic' ? '' : s;
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = { jewel: '#4a0154', ocean: '#0a3d74', sunset: '#7a1b2a', forest: '#12452f', kente: '#5c3a06', midnight: '#1e1b4b' }[s] || '#4a0154';
}
export const skinButtons = () => `<div class="skins" role="group" aria-label="Colour theme">${SKINS.map(([v, l, g]) => `<button type="button" data-skin-set="${v}" aria-pressed="${skin() === v}"><i style="background:${g}"></i>${l}</button>`).join('')}</div>`;
export function wireSkins(root, after) {
  root.querySelectorAll('[data-skin-set]').forEach(b => b.onclick = e => {
    e.stopPropagation(); applySkin(b.dataset.skinSet);
    root.querySelectorAll('[data-skin-set]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    if (after) after();
  });
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Coloured avatar from the name, so people are easy to tell apart. */
const PAL = [['#8e2de2', '#c86dd7'], ['#11998e', '#38ef7d'], ['#f7971e', '#ffd200'], ['#ff416c', '#ff8a5c'], ['#4f8cff', '#7b5cff'], ['#00b4db', '#0083b0'], ['#e65c00', '#f9d423'], ['#c2185b', '#ff6f91']];
function paintAvatars(root) {
  root.querySelectorAll('.av').forEach(a => {
    if (a.style.background || a.dataset.pal) return;
    const t = a.textContent.trim(); let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) | 0;
    const [x, y] = PAL[Math.abs(h) % PAL.length]; a.style.setProperty('--a1', x); a.style.setProperty('--a2', y); a.dataset.pal = 1;
  });
}

/* Numbers count up when they change (not on every background sync). */
const shown = new Map();
function countUp(root, fresh) {
  root.querySelectorAll('.stat .v, [data-count]').forEach((el, i) => {
    const txt = el.textContent, m = txt.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s); if (!m) return;
    const key = (el.closest('[data-go]')?.dataset.go || '') + ':' + i, target = parseFloat(m[2].replace(/,/g, ''));
    const from = fresh ? 0 : shown.get(key); shown.set(key, target);
    if (from === undefined || from === target || calm()) return;
    const dec = (m[2].split('.')[1] || '').length, comma = m[2].includes(',') || target >= 1000 && /,/.test(txt), t0 = performance.now(), dur = 900;
    const fmt = v => { const s = v.toFixed(dec); return comma ? Number(s).toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s; };
    const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = m[1] + fmt(from + (target - from) * e) + m[3]; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/** Call after each render. `fresh` = the person moved to another page (plays the entrance). */
export function motion(root, fresh) {
  if (!document.body.classList.contains('glass')) return;
  paintAvatars(document);
  if (fresh && !calm()) root.querySelectorAll(':scope > *, .stats > *, .grid > *, .quick > *').forEach((el, i) => { if (i < 24) { el.classList.add('gin'); el.style.setProperty('--d', i); } });
  countUp(root, fresh);
}

/* Pointer light on cards, tilt on tiles, ripple on buttons: one set of listeners for the whole app. */
let wired = false;
export function wireMotion() {
  if (wired) return; wired = true;
  const TILT = '.stat,.gcard,.quick button';
  document.addEventListener('pointermove', e => {
    if (!document.body.classList.contains('glass') || e.pointerType !== 'mouse') return;
    const c = e.target.closest && e.target.closest('.card,.stat,.quick button'); if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); }
    const t = !calm() && e.target.closest && e.target.closest(TILT); if (t) { const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; t.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg'); t.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg'); }
  }, { passive: true });
  document.addEventListener('pointerout', e => { const t = e.target.closest && e.target.closest(TILT); if (t && !t.contains(e.relatedTarget)) { t.style.removeProperty('--rx'); t.style.removeProperty('--ry'); } }, { passive: true });
  document.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('glass') || calm()) return;
    const b = e.target.closest && e.target.closest('.btn,.stat,.quick button,.tabs button'); if (!b) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement('span');
    s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.style.overflow = 'hidden';
    b.appendChild(s); setTimeout(() => s.remove(), 650);
  }, { passive: true });
}

/* Dashboard photo hero: slow cross-fade between pictures. */
let heroTimer = null, heroAt = 0;
export function hero(root) {
  clearInterval(heroTimer);
  const box = root.querySelector('.ghero'); if (!box) return;
  const imgs = [...box.querySelectorAll('.ghp img')], dots = [...box.querySelectorAll('.ghd button')], cap = box.querySelector('.ghcap');
  if (!imgs.length) return;
  const show = i => { heroAt = (i + imgs.length) % imgs.length; imgs.forEach((im, k) => im.classList.toggle('on', k === heroAt)); dots.forEach((d, k) => d.classList.toggle('on', k === heroAt)); if (cap) { cap.textContent = imgs[heroAt].dataset.cap || ''; cap.hidden = !cap.textContent; } };
  imgs.forEach(im => im.addEventListener('error', () => { im.remove(); }, { once: true }));
  show(heroAt);
  dots.forEach((d, k) => d.onclick = e => { e.stopPropagation(); show(k); restart(); });
  const restart = () => { clearInterval(heroTimer); if (imgs.length > 1 && !calm()) heroTimer = setInterval(() => { if (!document.body.contains(box)) return clearInterval(heroTimer); show(heroAt + 1); }, 6500); };
  restart();
}
