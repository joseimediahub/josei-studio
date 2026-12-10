// Online payment (Paystack: MoMo or card) from the public pages.
// The page asks the studio-public function to start a payment; the function works out the amount,
// and Paystack sends the client back here with ?reference=… so the payment can be checked and recorded.
import { esc, fmt } from './ui.js';

/** Go to Paystack. body: { for: 'booking'|'order'|'photos', … }. */
export async function startPay(api, body, email = '') {
  const back = location.origin + location.pathname + '?p=1&back=' + encodeURIComponent(location.hash || '');
  const r = await api({ a: 'pay', ...body, email, back });
  // Inside a website's frame: Paystack needs the whole window, so ask for one more tap.
  if (window.top !== window.self) {
    const box = document.createElement('div'); box.className = 'paybox';
    box.innerHTML = `<p><b>Almost there</b><br><small>Tap below to pay ${fmt(r.amount)} on Paystack.</small></p><a class="btn pri" target="_blank" rel="noopener" href="${esc(r.url)}">Continue to payment</a>`;
    document.body.appendChild(box); return;
  }
  location.href = r.url;
}

/** A small form asking for an email (for the receipt), then off to Paystack. */
export function payButton(label, amount, needEmail = true) {
  return `<form class="payf" data-pay>${needEmail ? '<input name="email" type="email" autocomplete="email" placeholder="Email for your receipt (optional)">' : ''}
    <button class="btn pri payb">Pay ${fmt(amount)} now · MoMo or card</button><p class="hint payerr" style="color:var(--red,#b10303)"></p></form>`;
}
export function wirePay(root, api, body) {
  root.querySelectorAll('[data-pay]').forEach(f => f.onsubmit = async e => {
    e.preventDefault();
    const b = f.querySelector('button'), err = f.querySelector('.payerr');
    b.disabled = true; b.textContent = 'Opening Paystack…'; err.textContent = '';
    try { await startPay(api, typeof body === 'function' ? body() : body, f.email ? f.email.value.trim() : ''); }
    catch (x) { b.disabled = false; b.textContent = 'Try again'; err.textContent = x.message; }
  });
}

/** When Paystack sends the client back: check the payment, show the result, restore the page. */
export async function payReturn(api) {
  const q = new URLSearchParams(location.search), ref = q.get('reference') || q.get('trxref');
  if (!ref) return;
  const back = q.get('back') || '';
  history.replaceState(null, '', location.pathname + '?p=1' + back);
  const box = document.createElement('div');
  box.className = 'paybox';
  box.innerHTML = '<p>Checking your payment…</p>';
  document.body.appendChild(box);
  try {
    const r = await api({ a: 'payok', ref });
    box.innerHTML = r.ok ? `<p>✓ <b>Payment received: ${fmt(r.amount)}</b>${r.label ? `<br><small>${esc(r.label)}</small>` : ''}<br><small>Thank you! Your receipt is on its way.</small></p><button aria-label="Close">×</button>`
      : `<p><b>The payment did not go through</b>${r.msg ? ` (${esc(r.msg)})` : ''}. You can try again.</p><button aria-label="Close">×</button>`;
    if (r.ok) box.classList.add('ok');
  } catch (e) { box.innerHTML = `<p>${esc(e.message)}</p><button aria-label="Close">×</button>`; }
  box.querySelector('button').onclick = () => box.remove();
  if (box.classList.contains('ok')) setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 300);
}
