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
