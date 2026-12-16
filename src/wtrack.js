// Website visit counting for the public site. Anonymous by default: a page name, the site that sent the visitor,
// phone or computer, and the browser. A visitor id (to see returning visits and, once they get in touch, which pages
// they looked at) is kept only after they press OK on the privacy notice. "No thanks", Do Not Track or Global Privacy
// Control switch all of it off. Nothing is read from the browser to work out who someone is.

const OK_KEY = 'jsg-web-ok', VID_KEY = 'jsg-web-v';
// pages that carry a private link: only the kind of page is counted, never the link itself
const PRIVATE = { g: 'Gallery', pay: 'Payment', sign: 'Contract', q: 'Questionnaire', quote: 'Quotation', v: 'Film review', up: 'Upload', kit: 'Brand kit', me: 'Client portal', review: 'Review', giftcard: 'Gift card', buy: 'Payment link', kitty: 'Contribution', form: 'Contact form', mini: 'Mini session' };
const NAMES = { '': 'Home', book: 'Book', prices: 'Prices', portfolio: 'Portfolio', services: 'Our work', testimonials: 'Reviews', shop: 'Shop', account: 'Account', frames: 'Frames', photobook: 'Photobooks', shirts: 'T-shirts', links: 'Link in bio', gift: 'Gift vouchers', privacy: 'Privacy' };

/** What to count for a page address: { p: page name, sv: service or category viewed }. */
export function pageKey(hash) {
  const [p = '', id = ''] = String(hash || '').replace(/^#/, '').split('/');
  if (PRIVATE[p]) return { p: PRIVATE[p], sv: '' };
  const name = NAMES[p] || (p ? 'Other' : 'Home');
  const sv = ['services', 'prices', 'book'].includes(p) && /^[\w-]{1,40}$/.test(id) ? id : '';
  return { p: name, sv };
}
/** Where they came from: a campaign tag, or the other site's name (never the full address). */
export function refOf(search = '', referrer = '', host = '') {
  const m = /[?&]utm_source=([^&#]{1,40})/.exec(search);
  if (m) return decodeURIComponent(m[1]).replace(/[^\w .-]/g, '').slice(0, 40);
  try { const h = new URL(referrer).hostname.replace(/^www\./, ''); return !h || h === host ? '' : /google\./.test(h) ? 'Google' : /facebook|fb\./.test(h) ? 'Facebook' : /instagram/.test(h) ? 'Instagram' : /tiktok/.test(h) ? 'TikTok' : /whatsapp|wa\.me/.test(h) ? 'WhatsApp' : /t\.co$|twitter|x\.com/.test(h) ? 'X / Twitter' : /youtube/.test(h) ? 'YouTube' : h.slice(0, 40); } catch { return ''; }
}
export const deviceOf = (ua = '') => /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Phone' : 'Computer';
export const browserOf = (ua = '') => /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Other';

const noTrack = () => navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true || localStorage.getItem(OK_KEY) === 'no';
export const consent = () => noTrack() ? 'no' : localStorage.getItem(OK_KEY) || '';
/** The visitor id, only with their OK. Sent with enquiries so the team sees which pages a new lead looked at. */
export const webVid = () => consent() === 'yes' ? (localStorage.getItem(VID_KEY) || (() => { const v = crypto.randomUUID(); localStorage.setItem(VID_KEY, v); return v; })()) : '';
export function setConsent(v) { localStorage.setItem(OK_KEY, v); if (v === 'no') localStorage.removeItem(VID_KEY); }

let lastKey = '';
/** Count one page view (or a package looked at). */
export function webHit(api, hash, extra = {}) {
  if (noTrack()) return;
  const k = pageKey(hash), key = k.p + k.sv + (extra.pk || '');
  if (key === lastKey && !extra.pk) return; lastKey = key;
  let first = false; try { first = !sessionStorage.getItem('jsg-web-s'); sessionStorage.setItem('jsg-web-s', '1'); } catch { /* private mode */ }
  const ua = navigator.userAgent;
  api({ a: 'hit', ...k, ...extra, first, vid: webVid(), dev: deviceOf(ua), br: browserOf(ua), ref: first ? refOf(location.search, document.referrer, location.hostname) : '' }).catch(() => {});
}
/** The privacy notice at the bottom of the website, until they choose. */
export function webBanner(on = true) {
  if (!on || consent() || document.getElementById('wbn')) return;
  const d = document.createElement('div'); d.id = 'wbn'; d.className = 'wbn'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Privacy');
  d.innerHTML = `<p>We count visits to improve this website. If you say OK, we also remember your visits on this device, so we can help you better when you contact us. <a href="#privacy">Privacy</a></p><div><button data-wb="no">No thanks</button><button data-wb="yes" class="on">OK</button></div>`;
  document.body.appendChild(d);
  d.querySelectorAll('[data-wb]').forEach(b => b.onclick = () => { setConsent(b.dataset.wb); d.remove(); });
}
/** #privacy: what is kept, for how long, and a switch to stop it. */
export function privacyPage(el, biz = {}) {
  document.title = 'Privacy'; window.scrollTo(0, 0);
  const c = consent(), wa = String(biz.whatsapp || '').replace(/\D/g, '');
  el.innerHTML = `<div class="card" style="max-width:720px;margin:0 auto"><h1 class="ptitle" style="font-size:26px">Privacy</h1>
    <h2>Visits to this website</h2><p>We count which pages are opened, which site or app sent you (for example Google or Instagram), whether you use a phone or a computer, and your browser. We use this only to improve the website.</p>
    <p>If you press OK on the notice, we also keep a random number on this device so we can see repeat visits. It is not linked to you unless you send us your details (a booking request, an enquiry or a form). We never try to find out who you are from your browser.</p>
    <h2>When you contact us</h2><p>Your name, phone, email and what you asked for are kept so we can reply and follow up. We only send offers if you agreed to them. Visit information is deleted after ${+biz.keep || 180} days.</p>
    <h2>Your choice</h2><p>Counting your visits on this device is <b id="pvs">${c === 'no' ? 'off' : c === 'yes' ? 'on' : 'anonymous only'}</b>.</p>
    <div class="row"><button class="btn" id="pvno">Stop counting my visits</button><button class="btn" id="pvyes">Allow</button></div>
    <p class="hint" style="margin-top:12px">To see, correct or remove the details we hold about you, or to stop our messages, ${wa ? `<a href="https://wa.me/${wa}" target="_blank" rel="noopener">message us on WhatsApp</a>` : 'contact us'} and we will do it.</p></div>`;
  const set = v => { setConsent(v); el.querySelector('#pvs').textContent = v === 'no' ? 'off' : 'on'; document.getElementById('wbn')?.remove(); };
  el.querySelector('#pvno').onclick = () => set('no');
  el.querySelector('#pvyes').onclick = () => set('yes');
}

/** "I'm interested" / "Send me the prices": a short form that makes a lead (any [data-interest="what|source"] button). */
export function interestSheet(api, what = '', src = 'Website') {
  const d = document.createElement('dialog'); d.className = 'wint';
  d.innerHTML = `<form method="dialog" id="wif"><h2>${src === 'Prices' ? 'Get the prices on WhatsApp' : "Tell us you're interested"}</h2>${what ? `<p class="hint">${what.replace(/[<>&"]/g, '')}</p>` : ''}
    <label>Your name<input name="name" required autocomplete="name" maxlength="80"></label>
    <label>Phone / WhatsApp<input name="phone" type="tel" required autocomplete="tel"></label>
    <label>Email (optional)<input name="email" type="email" autocomplete="email"></label>
    <label>Event date, if you know it<input name="date" type="date"></label>
    <label>How should we reach you?<select name="pref"><option>WhatsApp</option><option>Call</option><option>SMS</option><option>Email</option></select></label>
    <label class="wck"><input type="checkbox" name="offers"> Send me offers now and then (you can stop them any time)</label>
    <p class="hint">We use your details only to reply to you. <a href="#privacy">Privacy</a></p>
    <p class="wierr" role="alert"></p><div class="wib"><button value="cancel" formnovalidate>Cancel</button><button value="ok" class="on" id="wigo">Send</button></div></form>`;
  document.body.appendChild(d); d.showModal();
  const f = d.querySelector('form');
  f.onsubmit = async e => {
    if (e.submitter && e.submitter.value === 'cancel') { d.close(); d.remove(); return; }
    e.preventDefault();
    const go = d.querySelector('#wigo'); go.disabled = true;
    try {
      await api({ a: 'interest', what, src, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), date: f.date.value, pref: f.pref.value, offers: f.offers.checked, vid: webVid() });
      f.innerHTML = `<h2>Thank you!</h2><p>We'll get back to you on ${f.pref.value} soon.</p><div class="wib"><button value="cancel" class="on">Close</button></div>`;
      f.onsubmit = () => { d.close(); d.remove(); };
    } catch (er) { go.disabled = false; d.querySelector('.wierr').textContent = er.message; }
  };
  d.addEventListener('close', () => d.remove());
}
