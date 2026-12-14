// In-app replacements for the browser's confirm(), prompt() and alert(). Some phones and installed apps block
// those popups without showing them (the button then seems to do nothing), so we draw our own small window
// on top of everything, including an open sheet, and wait for the answer.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function style() {
  if (document.getElementById('askcss')) return;
  const s = document.createElement('style'); s.id = 'askcss';
  s.textContent = `.askov{position:fixed;inset:0;z-index:1000;background:#1b0f22a6;display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}
.askbx{background:#fff;color:#1d1720;border-radius:16px;box-shadow:0 18px 50px #0006;max-width:420px;width:100%;padding:20px 20px 16px;font-size:15px;line-height:1.45}
.askbx p{margin:0 0 14px;white-space:pre-line;overflow-wrap:anywhere}.askbx input{width:100%;box-sizing:border-box;font:inherit;padding:10px 12px;border:1px solid #d7cfe0;border-radius:10px;margin:0 0 14px}
.askbt{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.askbt button{font:inherit;font-weight:600;border-radius:10px;padding:10px 16px;cursor:pointer;border:1px solid #d7cfe0;background:#fff;color:#36013d}
.askbt .askok{background:#36013d;border-color:#36013d;color:#fff}.askbt .askok.dng{background:#b3261e;border-color:#b3261e}`;
  document.head.appendChild(s);
}

function box({ msg, input, def = '', ok = 'OK', cancel = 'Cancel', danger }) {
  style();
  return new Promise(res => {
    const ov = document.createElement('div'); ov.className = 'askov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `<div class="askbx"><p>${esc(msg)}</p>${input ? `<input type="text" value="${esc(def)}">` : ''}<div class="askbt">${cancel ? `<button type="button" class="askno">${esc(cancel)}</button>` : ''}<button type="button" class="askok${danger ? ' dng' : ''}">${esc(ok)}</button></div></div>`;
    const inp = ov.querySelector('input'), prev = document.activeElement;
    const done = v => { document.removeEventListener('keydown', key, true); ov.remove(); try { prev && prev.focus && prev.focus(); } catch {} res(v); };
    const yes = () => done(input ? inp.value : true), no = () => done(input ? null : false);
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); no(); } else if (e.key === 'Enter' && (input || e.target === ov.querySelector('.askok'))) { e.preventDefault(); e.stopPropagation(); yes(); } };
    ov.querySelector('.askok').onclick = yes; const n = ov.querySelector('.askno'); if (n) n.onclick = no;
    ov.onclick = e => { if (e.target === ov) no(); };
    document.addEventListener('keydown', key, true);
    document.body.appendChild(ov);
    if (inp) { inp.focus(); inp.select(); } else ov.querySelector('.askok').focus();
  });
}

/** Yes or no. Resolves true or false. A message starting with Delete/Remove/Disconnect/Cancel/Turn off gets a red button. */
export const ask = (msg, ok) => box({ msg, ok: ok || 'OK', danger: /^(delete|remove|move .* (trash|bin)|disconnect|cancel this|turn off|stop|clear|sign out)/i.test(String(msg)) });
/** Type an answer. Resolves the text, or null if cancelled. */
export const askText = (msg, def = '') => box({ msg, input: true, def });
/** Just a message. */
export const tell = msg => box({ msg, cancel: '' });

/** Pick one of a few choices, each a big button with a line of help (like "Replace or skip files" on a computer).
 *  rows: optional [{ name, a, b }] shown as a short list (a, b = picture links for "in gallery" and "new").
 *  options: [{ v, label, desc, rec }]. Resolves the chosen v, or null if cancelled. */
export function choose({ title, msg, rows = [], more = 0, options, cancel = 'Cancel' }) {
  style();
  if (!document.getElementById('askcss2')) {
    const s = document.createElement('style'); s.id = 'askcss2';
    s.textContent = `.askch{max-width:480px;padding:22px 22px 16px;max-height:calc(100vh - 32px);overflow:auto}.askch h3{margin:0 0 6px;font-size:18px;color:#36013d}.askch>p{margin:0 0 12px;color:#4b4250}
.askls{list-style:none;margin:0 0 14px;padding:6px;border:1px solid #eee8f2;border-radius:12px;max-height:190px;overflow:auto;background:#faf8fb}
.askls li{display:flex;align-items:center;gap:8px;padding:4px;font-size:13px}.askls li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.askls img,.askls i{width:38px;height:38px;border-radius:6px;object-fit:cover;background:#e9e2ee;flex:none}.askls em{font-style:normal;color:#8a7f90;font-size:12px}.askls .askmore{color:#8a7f90;justify-content:center}
.askop{display:grid;gap:8px;margin:0 0 12px}.askop button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;font:inherit;padding:11px 14px;border-radius:12px;border:1px solid #d7cfe0;background:#fff;color:#1d1720;cursor:pointer}
.askop button:hover,.askop button:focus-visible{border-color:#36013d;background:#f7f1f9;outline:none}.askop b{color:#36013d;font-size:15px}.askop small{color:#665c6c;font-size:13px;line-height:1.35}
.askop .rec{border:2px solid #36013d;background:#f7f1f9}.askop .rec b::after{content:'Recommended';margin-left:8px;font-size:11px;font-weight:600;background:#36013d;color:#fff;border-radius:99px;padding:2px 8px;vertical-align:2px}`;
    document.head.appendChild(s);
  }
  return new Promise(res => {
    const ov = document.createElement('div'); ov.className = 'askov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title || 'Choose');
    const pic = u => u ? `<img src="${esc(u)}" alt="" loading="lazy">` : '<i></i>';
    ov.innerHTML = `<div class="askbx askch">${title ? `<h3>${esc(title)}</h3>` : ''}${msg ? `<p>${esc(msg)}</p>` : ''}
      ${rows.length ? `<ul class="askls">${rows.map(r => `<li>${r.a !== undefined ? pic(r.a) + '<em>→</em>' : ''}${pic(r.b)}<span title="${esc(r.name)}">${esc(r.name)}</span></li>`).join('')}${more ? `<li class="askmore">…and ${more} more</li>` : ''}</ul>` : ''}
      <div class="askop">${options.map((o, i) => `<button type="button" data-i="${i}" class="${o.rec ? 'rec' : ''}"><b>${esc(o.label)}</b>${o.desc ? `<small>${esc(o.desc)}</small>` : ''}</button>`).join('')}</div>
      <div class="askbt"><button type="button" class="askno">${esc(cancel)}</button></div></div>`;
    const prev = document.activeElement;
    const done = v => { document.removeEventListener('keydown', key, true); ov.remove(); try { prev && prev.focus && prev.focus(); } catch {} res(v); };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); } };
    ov.querySelectorAll('.askop button').forEach(b => b.onclick = () => done(options[+b.dataset.i].v));
    ov.querySelector('.askno').onclick = () => done(null);
    ov.onclick = e => { if (e.target === ov) done(null); };
    document.addEventListener('keydown', key, true);
    document.body.appendChild(ov);
    (ov.querySelector('.askop .rec') || ov.querySelector('.askop button')).focus();
  });
}
