// Quotation, Invoice and Receipt in the jOsei Media invoice template (letterhead, gold rule,
// red title, navy table header, purple total bar, cream payment box, signature, gold footer).
// Business details (TIN, MoMo, bank, address) come from Settings in the database, never from this file.
import { esc, fmt } from './ui.js';
import { num, todayISO, okDate, bookingMoney } from './logic.js';

const longDate = s => (okDate(s) ? new Date(s + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const amt = n => num(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lines = t => String(t || '').split(/\n|;|•/).map(s => s.trim()).filter(Boolean);

/** Document numbers in the JMH style: JMH-2026-BK0008 (invoice), JMH-QT-2026-BK0008, JMH-RC-2026-0005 */
export function docNo(type, b, p) {
  const yr = String((b && (b.sdate || b.edate)) || todayISO()).slice(0, 4);
  if (type === 'receipt') return `JMH-RC-${String((p && p.date) || todayISO()).slice(0, 4)}-${String(p.code || '').replace(/\D/g, '')}`;
  const c = String(b.code || '').replace(/-/g, '');
  return type === 'quotation' ? `JMH-QT-${yr}-${c}` : `JMH-${yr}-${c}`;
}

/** Everything a document needs, worked out from the booking. */
export function docData(M, type, bookingId, paymentId) {
  return docFor(M, type, M.booking(bookingId), paymentId ? M.get(paymentId) : null);
}
/** The same from a booking object, saved or not yet saved (the assistant's "Export PDF"); client: for a client not saved yet. */
export function docFor(M, type, b, p = null, client = null) {
  const saved = !!(b.id && M.booking(b.id));
  const c = client || M.clientOf(b), biz = M.biz, S = M.S;
  const m = saved ? M.money(b) : bookingMoney(b, { rates: M.L('rate'), payments: [], S });
  const rate = M.L('rate').find(r => r.name === b.package);
  const items = [];
  const qty = num(b.qty) || 1;
  const about = [b.service, b.etype, b.sdate ? 'on ' + longDate(b.sdate) : '', b.loc ? 'at ' + b.loc : ''].filter(Boolean).join(' · ');
  // a price worked out line by line (the assistant): show each line, as long as they still add up to the package price
  const ls = Array.isArray(b.lines) ? b.lines.filter(l => l && l.t) : [];
  if (ls.length && Math.abs(ls.reduce((s2, l) => s2 + num(l.a), 0) - m.pprice) < 0.5) ls.forEach((l, i) => items.push({ t: l.t, d: [l.d, i === 0 ? about : ''].filter(Boolean).join(' · '), a: num(l.a) }));
  else items.push({ t: b.package || b.service || 'Service', d: [about, qty > 1 ? `× ${qty}` : ''].filter(Boolean).join(' · '), a: m.pprice });
  if (num(b.extras)) items.push({ t: 'Extras / custom work', d: '', a: num(b.extras) });
  if (num(b.transport)) items.push({ t: 'Transport', d: b.loc || '', a: num(b.transport) });
  if (m.express) items.push({ t: `Express editing (${b.express})`, d: 'Priority delivery', a: m.express });
  if (num(b.discount)) items.push({ t: 'Discount', d: '', a: -num(b.discount) });
  const pays = saved ? (M.payByBooking.get(b.id) || []).slice().sort((x, y) => String(x.date).localeCompare(String(y.date))) : [];
  const incl = lines(b.incl || (rate && rate.incl));
  const sched = saved && M.schedule ? M.schedule(b) : [];
  return { type, b, c, m, biz, S, items, pays, p, incl, sched, no: docNo(type, b, p) };
}

export function docHTML(d) {
  const { type, b, c, m, biz, items, pays, p, incl } = d;
  const title = { quotation: 'QUOTATION', invoice: 'INVOICE', receipt: 'RECEIPT' }[type];
  const subject = [b.service, b.etype].filter(Boolean).join(' · ') + (c ? `: ${c.org && c.ctype !== 'Individual' ? c.org : c.name}` : '');
  const to = c ? (c.org && c.ctype && c.ctype !== 'Individual' ? c.org : c.name) : '';
  const toSub = c ? [c.org && to !== c.name ? 'Attn: ' + c.name : '', c.loc, c.phone].filter(Boolean).join(' · ') : '';
  const meta = [[type === 'quotation' ? 'Quote No' : type === 'receipt' ? 'Receipt No' : 'Invoice No', d.no], ['Date', longDate(type === 'receipt' ? p.date : todayISO())],
    type === 'quotation' ? ['Valid for', '14 days'] : null, type === 'receipt' ? ['For invoice', docNo('invoice', b)] : null, biz.tin ? ['TIN', biz.tin] : null].filter(Boolean);

  let body = '';
  if (type === 'receipt') {
    const before = num(m.paid) - num(p.amount);
    body = `<table><thead><tr><th>Description</th><th class="n">Amount (GH₵)</th></tr></thead><tbody>
      <tr><td><b>Payment received: ${esc(b.package || b.service || 'booking')}</b><small>${esc([p.method, p.ref ? 'Ref ' + p.ref : '', p.recv ? 'Received by ' + p.recv : ''].filter(Boolean).join(' · '))}</small></td><td class="n">${amt(p.amount)}</td></tr></tbody>
      <tbody class="tot"><tr><td>AMOUNT RECEIVED</td><td class="n">GH₵ ${amt(p.amount)}</td></tr></tbody></table>
      <table><thead><tr><th>Account summary</th><th class="n">GH₵</th></tr></thead><tbody>
      <tr><td>Total for this booking</td><td class="n">${amt(m.total)}</td></tr>
      <tr><td>Paid before this receipt</td><td class="n">${amt(before)}</td></tr>
      <tr><td>This payment</td><td class="n">${amt(p.amount)}</td></tr>
      <tr><td><b>Balance remaining</b></td><td class="n"><b>${amt(Math.max(0, m.balance))}</b></td></tr></tbody></table>
      ${m.balance <= 0 ? '<div class="stamp">PAID IN FULL</div>' : ''}`;
  } else {
    body = `<table><thead><tr><th>Description</th><th class="n">Amount (GH₵)</th></tr></thead><tbody>
      ${items.map(i => `<tr><td><b>${esc(i.t)}</b>${i.d ? `<small>${esc(i.d)}</small>` : ''}</td><td class="n">${i.a < 0 ? '−' : ''}${amt(Math.abs(i.a))}</td></tr>`).join('')}</tbody>
      <tbody class="tot"><tr><td>${type === 'quotation' ? 'TOTAL' : 'TOTAL DUE'}</td><td class="n">GH₵ ${amt(m.total)}</td></tr></tbody></table>`;
    const dep = Math.round(m.depp * 100);
    if (type === 'invoice' && pays.length) {
      body += `<div class="lab">Payments received</div><table><thead><tr><th>Date</th><th>Method</th><th class="n">Amount (GH₵)</th></tr></thead><tbody>
        ${pays.map(x => `<tr><td>${esc(longDate(x.date))}</td><td>${esc(x.method || '')}${x.ref ? ' · ' + esc(x.ref) : ''}</td><td class="n">${amt(x.amount)}</td></tr>`).join('')}
        <tr><td colspan="2"><b>Balance due</b></td><td class="n"><b>GH₵ ${amt(Math.max(0, m.balance))}</b></td></tr></tbody></table>${scheduleHTML(d.sched)}`;
    } else if (d.sched && d.sched.length) {
      body += scheduleHTML(d.sched);
    } else {
      body += `<div class="lab">Payment terms</div><table><thead><tr><th>Stage</th><th class="n">%</th><th class="n">Amount (GH₵)</th></tr></thead><tbody>
        ${dep >= 100 || dep <= 0 ? `<tr><td><b>Full payment${b.sdate ? ' before the shoot' : ''}</b></td><td class="n"><b>100%</b></td><td class="n"><b>GH₵ ${amt(m.total)}</b></td></tr>`
          : `<tr><td><b>Deposit to confirm the booking</b></td><td class="n"><b>${dep}%</b></td><td class="n"><b>GH₵ ${amt(m.depReq)}</b></td></tr>
             <tr><td><b>Balance on delivery</b></td><td class="n"><b>${100 - dep}%</b></td><td class="n"><b>GH₵ ${amt(m.total - m.depReq)}</b></td></tr>`}</tbody></table>`;
    }
    if (incl.length) body += `<div class="lab">${type === 'quotation' ? 'Package includes' : 'Coverage includes'}</div><ul>${incl.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
  }
  const pay = type === 'receipt' ? '' : `<div class="pay"><h4>jOsei Payments Details</h4>
    <div><h5>Mobile Money</h5>${biz.momo ? `<p><b>Number:</b> ${esc(biz.momo)}</p>` : ''}${biz.momoName ? `<p><b>Name:</b> ${esc(biz.momoName)}</p>` : ''}${biz.momoReg ? `<p><b>Registered Name:</b> ${esc(biz.momoReg)}</p>` : ''}</div>
    <div><h5>Bank Transfer</h5>${biz.bank ? `<p><b>Bank:</b> ${esc(biz.bank)}</p>` : ''}${biz.acctName ? `<p><b>Account Name:</b> ${esc(biz.acctName)}</p>` : ''}${biz.acctNo ? `<p><b>Account No.:</b> ${esc(biz.acctNo)}</p>` : ''}${biz.branch ? `<p><b>Branch:</b> ${esc(biz.branch)}</p>` : ''}</div></div>`;
  return `<div class="doc">
    <img class="lh" src="./letterhead.png" alt="jOsei Media">
    <div class="rule"></div>
    <div class="hd"><div><div class="ttl">${title}</div><div class="subj">${esc(subject)}</div></div>
      <div class="meta">${meta.map(([k, v]) => `<div><b>${esc(k)}:</b> ${esc(v)}</div>`).join('')}</div></div>
    <div class="lab">${type === 'receipt' ? 'Received from' : type === 'quotation' ? 'Prepared for' : 'Billed to'}</div>
    <div class="to">${esc(to)}</div><div class="tos">${esc(toSub)}</div>
    ${body}${pay}
    <div class="sig"><b>${esc(biz.signName || 'George K. N. Osei')}</b><small>${esc(biz.signTitle || 'Creative Director / Authorized Signature')}</small></div>
    <div class="thanks">Thank you for choosing ${esc(biz.name || 'jOsei Media Hub')}.</div>
    <div class="foot"><b>${esc(biz.services || 'Photography | Videography | Live Streaming | Drone Coverage | Media Production')}</b>${esc([biz.address, biz.email, biz.phones].filter(Boolean).join('  |  '))}</div>
  </div>`;
}

/** A short WhatsApp version of the same document. */
export function docText(d, sign) {
  const { type, b, c, m, biz, p } = d, name = c ? (c.nick || c.name || '').split(' ')[0] : '';
  const head = `*${{ quotation: 'QUOTATION', invoice: 'INVOICE', receipt: 'RECEIPT' }[type]} ${d.no}*\n${biz.name || 'jOsei Media Hub'}\n`;
  let t = `Hello ${name},\n\n${head}\n${b.service || ''}${b.package ? ' · ' + b.package : ''}${b.sdate ? '\nDate: ' + longDate(b.sdate) : ''}\n`;
  if (type !== 'receipt' && Array.isArray(b.lines) && b.lines.length && d.items.length > 1) t += '\n' + d.items.map(i => `▫️ ${i.t} – GH₵ ${i.a < 0 ? '−' : ''}${amt(Math.abs(i.a))}`).join('\n') + '\n';
  if (type === 'receipt') t += `\nReceived: GH₵ ${amt(p.amount)} (${p.method || ''})\nTotal: GH₵ ${amt(m.total)}\nBalance: GH₵ ${amt(Math.max(0, m.balance))}\n`;
  else {
    t += `\nTotal: GH₵ ${amt(m.total)}`;
    if (type === 'invoice' && m.paid) t += `\nPaid: GH₵ ${amt(m.paid)}\nBalance due: GH₵ ${amt(Math.max(0, m.balance))}`;
    else if (m.depp > 0 && m.depp < 1 && !(d.sched && d.sched.length)) t += `\nDeposit to confirm (${Math.round(m.depp * 100)}%): GH₵ ${amt(m.depReq)}`;
    if (d.sched && d.sched.length) t += '\n\n*Payment schedule*\n' + d.sched.map(r => `${r.label}: GH₵ ${amt(r.amount)} by ${longDate(r.due)}${r.state === 'paid' ? ' (paid)' : r.paid ? ` (GH₵ ${amt(r.owe)} left)` : ''}`).join('\n');
    t += '\n';
    if (biz.momo) t += `\nMoMo: ${biz.momo}${biz.momoName ? ' (' + biz.momoName + ')' : ''}`;
    if (biz.acctNo) t += `\nBank: ${biz.bank || ''} ${biz.acctNo}${biz.acctName ? ' (' + biz.acctName + ')' : ''}`;
  }
  return sign(t.trim() + '\n\nThank you!');
}

/** Print (or "Save as PDF") just the document. */
export function printDoc(html, title) {
  let host = document.getElementById('print');
  if (!host) { host = document.createElement('div'); host.id = 'print'; document.body.appendChild(host); }
  host.innerHTML = html;
  const t = document.title; document.title = title || t;
  const img = host.querySelector('img');
  const go = () => { window.print(); setTimeout(() => { document.title = t; }, 500); };
  if (img && !img.complete) { img.onload = go; img.onerror = go; } else go();
}
export const fmtMoney = fmt;

/** A contract on the letterhead, with the client's signature once signed (the stored signed copy). */
export function contractHTML(k, biz = {}) {
  const paras = String(k.body || '').split(/\n{2,}/).map(p => `<p class="cp">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const s = k.signed;
  const at = s ? new Date(s.at).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="doc">
    <img class="lh" src="./letterhead.png" alt="jOsei Media"><div class="rule"></div>
    <div class="hd"><div><div class="ttl">AGREEMENT</div><div class="subj">${esc(k.title || '')}</div></div>
      <div class="meta"><div><b>Contract No:</b> ${esc(k.code || '')}</div>${k.cname ? `<div><b>Client:</b> ${esc(k.cname)}</div>` : ''}<div><b>Status:</b> ${esc(k.status || '')}</div></div></div>
    ${paras}
    <div class="csig"><div><small>For ${esc(biz.name || 'jOsei Media Hub')}</small><b>${esc(biz.signName || 'George K. N. Osei')}</b><small>${esc(biz.signTitle || 'Creative Director / Authorized Signature')}</small></div>
      <div><small>Client</small>${s ? `<img src="${esc(s.sig)}" alt="Signature"><b>${esc(s.name)}</b><small>Signed electronically ${esc(at)}</small>` : '<span class="cline"></span><small>Not signed yet</small>'}</div></div>
    ${s && s.hash ? `<p class="cfp">Signed online. Fingerprint of the signed text: ${esc(s.hash.slice(0, 16))}…</p>` : ''}
    <div class="foot"><b>${esc(biz.services || 'Photography | Videography | Live Streaming | Drone Coverage | Media Production')}</b>${esc([biz.address, biz.email, biz.phones].filter(Boolean).join('  |  '))}</div>
  </div>`;
}

/** The invoice's payment schedule: each instalment, when it is due, and where it stands. */
export function scheduleHTML(rows) {
  if (!rows || !rows.length) return '';
  const lab = { paid: 'Paid', part: 'Part paid', overdue: 'Overdue', today: 'Due today', soon: 'Due soon', upcoming: 'Upcoming' };
  return `<div class="lab">Payment schedule</div><table><thead><tr><th>Instalment</th><th>Due</th><th class="n">Amount (GH₵)</th><th class="n">Still to pay</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td><b>${esc(r.label)}</b><small>${lab[r.state] || ''}</small></td><td>${esc(longDate(r.due))}</td><td class="n">${amt(r.amount)}</td><td class="n">${r.owe > 0 ? amt(r.owe) : '—'}</td></tr>`).join('')}</tbody></table>`;
}
