// jOsei Studio: bookings, clients, payments & invoices, jobs, tasks, calendar, equipment,
// reports and reminders for the team, live on every phone, tablet and laptop.
import './styles.css';
import { Store, getConfig } from './store.js';
import { Model, FORMS, KINDS, REVIEW_TAGS, publicLink, galleryFiles, photoFiles, canRead, canWrite, seesMoney, fillContract } from './model.js';
import { thumb, folderUrl, videoPlayer, videoDownload, driveStatus, socialFn, driveConfig, driveConnect, driveDisconnect, smsSave, smsOff, paySave, payOff, calSync, driveBlob, loadGIS, makeFolder, renameFolder, trashFile, uploadMany } from './drive.js';
import { parseBooks, booksText, parseFrames, framesText, FRAME_STYLES, parseAlbums, albumsText, parseCovers, coversText, parseCases, casesText, parseSpeeds, speedsText, parseShirtTypes, shirtTypesText, parseShirtColours, shirtColoursText, parseShirts, shirtsText, parseSizes } from './logic.js';
import { pageHTML, coverSpread, bookGap, pbFonts } from './pbkit.js';
import { framed, printSize } from './framekit.js';
import { $, esc, safeUrl, fmt, imgSrc, coverBg, MN, dayLabel, timeLabel, open, close, isOpen, toast, field, wirePicks, readForm, chip, stateChip, statusCls } from './ui.js';
import { loyalty, bookingMoney, todayISO, addDays, okDate, num, sum, daysBetween, dueState, nextStep, specialDays, checkoutState, equipStatus, rentalCharge, clashes, totals, monthByMonth, findByPhone, phoneKey, LIVE, EARLY, JOB_DONE, weekStart, makeSchedule, couponCheck, findCoupon, couponKey, firstName } from './logic.js';
import { docData, docHTML, docText, printDoc, contractHTML } from './docs.js';
import { glance, periodReport, periodOf } from './overview.js';
import { downloadXlsx } from './xlsx.js';
import { parseCsv, parseXlsx, parseVcf, parseWaChat, chatFromZip, guessCols, hasHead, rowsToContacts, COLS } from './importers.js';
import { publicPage, PUBLIC_RE, starsHTML, reviewCard, RV_THEMES, api as publicApi } from './book.js';
import QRCode from 'qrcode';
import { GTHEMES, STARTER_PRESETS, GCOVERS, GFONTS, GCOLORS, GGRIDS, FONT_FACE } from './gthemes.js';
import { themeMock, randomPhotos, loadThemeFonts, TCOL } from './gmock.js';
import { wmHTML, WM_POS, WM_FONTS, WM_COLORS } from './gwm.js';
import { LINK_DEFAULTS, LINK_SOURCES } from './links.js';
import { motion, wireMotion, hero, applySkin, skinButtons, wireSkins } from './motion.js';
import { GREET } from './defaults.js';
import { promoSend, driveQuota, ytPostConnect, folderDates } from './drive.js';
import { SORTS, sortName, needsDates, sortFiles, addSorted } from './gsort.js';
import { sendSheet, priceSheet, importCards, missing } from './ratesui.js';
import { PRICE_LINKS } from './pricespage.js';
import { ask, askText, choose, tell } from './ask.js';
import { askSheet, aiCost } from './jobai.js';
import { aiContext, statementLabel, replyChat } from './crmai.js';
import { greetName, WAAI_DEF, nextWishes, broadcastLists, contactCards, smsParts } from './logic.js';
import { allItems } from './ratecards.js';
import { gearState, GEAR_CLS, gearConflicts, moveRows, moveState, MOVE_CLS, checkinPatch, CARD_FLOW, CARD_CLS, cStatus, cardFree, holdsUnsafeFiles, formatBlockers, cardNext, cardAct, cardSearch } from './gear.js';
import { signPad, canScan, startScan, scannedId } from './sign.js';
import { GAL_ACTS, galActLabel, selBrief, galDigest, LEAD_STAGES, LEAD_OPEN, LEAD_FU, leadStage, NOTIF_CATS, notifWants, notifCat, PERM_AREAS, STAFF_ROLES, roleOf, roleNames, permLevel, waWindow, waTplCount, waParams, WA_AUTO, WA_VARS, fill, CRM_CATS, CRM_DEF, CHAT_SIGNALS, SCORE_RULES, crmOf, crmCat, crmDupes, crmMerge, chatSignals, waNumOf, FU_KINDS, fuToday, fuStats, occasionsOf, SEQS, SEQ_DEF, seqDays, RECOVERY, morningReport, campMessage, campCheck, offerDates, campStats, recoveryReport } from './logic.js';
import { ROLES, roleName, weekendOf, crewOf, planClashes, rosterText, dutiesByPerson } from './planner.js';
import { tStatus, taskDone, taskLabel, people, isMine, isOverdue, shownStatus, localNow, worked, hm, taskActions, taskAct, addComment, ACT_LABEL, TASK_CLS, TASK_FLOW } from './tasks.js';

/* ---------- icons (24px line icons) ---------- */
const P = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', book: 'M4 5h16v15H4zM8 3v4M16 3v4M4 10h16', users: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 19v-1a4 4 0 0 0-3-3.9M16 3.1a3.5 3.5 0 0 1 0 6.8',
  cal: 'M4 5h16v15H4zM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 17h2', work: 'M4 7h16v12H4zM9 7V5h6v2M4 12h16', team: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0',
  cam: 'M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8', gallery: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2', inv: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  set: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1',
  money: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6 9v.01M18 15v.01', out: 'M12 3v12M7 10l5 5 5-5M5 21h14', chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M21 21l-4.3-4.3', plus: 'M12 5v14M5 12h14',
  more: 'M5 12h.01M12 12h.01M19 12h.01', logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  wa: 'M3 21l1.7-5A8.5 8.5 0 1 1 8 19.4z', check: 'M5 12l5 5L20 7', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 3', task: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11',
  gift: 'M4 11h16v9H4zM2 7h20v4H2zM12 7v13M12 7H8a2 2 0 1 1 0-4c3 0 4 4 4 4M12 7h4a2 2 0 1 0 0-4c-3 0-4 4-4 4', edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z', print: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z', eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', up: 'M12 21V9M7 14l5-5 5 5M5 3h14', trash: 'M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7', star: 'M12 2l3 6.5 7 .7-5.3 4.7 1.6 7-6.3-3.8L5.7 21l1.6-7L2 9.2l7-.7z', follow: 'M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5z',
  mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 7l9 6 9-6', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4', swap: 'M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7', share: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  sd: 'M7 3h7l4 4v14H7zM10 6v3M13 6v3M10 14h5', pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', tag: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01',
};
const ic = k =>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;

/* ---------- state ---------- */
const store = new Store({ onChange: () => render(), onStatus: (t, k) => setSync(t, k) });
const M = new Model(store);
const galSel = new Set(); // galleries ticked with the circle on the Gallery page
const phSel = { g: '', ids: new Set() }; // photos ticked inside one gallery
// Google Calendar: keep each booking's event up to date (only when Calendar is connected).
const calInfo = b => { const c = M.client(b.client); return { id: b.id, code: b.code, client: c ? c.name : '', phone: c ? c.phone || '' : '', service: [b.service, b.etype].filter(Boolean).join(' · '), package: b.package || '', sdate: b.sdate || '', stime: b.stime || '', etime: b.etime || '', loc: b.loc || '', status: b.status || '', staff: b.staff || '', link: location.origin + location.pathname + '#booking/' + b.id }; };
M.onBooking = b => { if (!((store.settings.drive || {}).calendar)) return; setTimeout(() => calSync(store, calInfo(M.get(b.id) || b)).catch(e => toast(e.message, 'error')), 800); };
let view = 'home', arg = '', tabs = {}, query = '';
const today = () => todayISO();
const A = () => store.access;
const PM = () => (store.me && store.me.perms) || {};
const money = () => seesMoney(A(), PM());
const can = (k, isNew) => canWrite(A(), k, isNew, PM());
// which permission area each page belongs to (pages not listed are open to everyone on the team)
const VIEW_AREA = { recov: 'clients', seqq: 'clients', seqset: 'clients', fuc: 'clients', crm: 'clients', whatsapp: 'clients', bookings: 'bookings', booking: 'bookings', calendar: 'bookings', venues: 'bookings', clients: 'clients', client: 'clients', leads: 'clients', followups: 'clients', forms: 'clients', reviews: 'clients',
  work: 'jobs', job: 'jobs', equipment: 'gear', cards: 'cards', gallery: 'gallery', gal: 'gallery', orders: 'gallery', visitors: 'gallery', psearch: 'gallery',
  invoices: 'money', payments: 'money', expenses: 'money', reminders: 'money', reports: 'money', coupons: 'money', rates: 'rates',
  social: 'marketing', campaigns: 'marketing', content: 'marketing', web: 'web', audit: 'audit' };
/** May the signed-in person open this page? (null level = no system role: the old access rules apply) */
const areaOK = v => { const a = VIEW_AREA[v]; if (!a) return true; const lv = permLevel(store.me, a); if (lv) return lv !== 'none'; return a === 'audit' ? A() === 'admin' : true; };
const ctx = () => ({ lists: M.lists, staffNames: M.staffNames(), readOnly: false });
const initials = n => esc(String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase());
const ago = iso => { if (!iso) return 'not saved yet'; const s = (Date.now() - Date.parse(iso)) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : Math.floor(s / 86400) + ' days ago'; };
const cname = id => { const c = M.client(id); return c ? c.name : ''; };
const dbadge = s => okDate(s) ? `<div class="dbadge"><b>${+s.slice(8)}</b><small>${MN[+s.slice(5, 7) - 1].slice(0, 3)}</small></div>` : '<div class="dbadge"><b>–</b><small>date</small></div>';

/* ---------- theme ---------- */
const THEME = 'josei-studio-theme';
const applyTheme = () => { const t = localStorage.getItem(THEME) || 'light'; document.documentElement.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t; };
applyTheme();

/* ---------- navigation ---------- */
const NAV = [
  ['home', 'Dashboard', 'home'], ['bookings', 'Bookings', 'book'], ['clients', 'Clients', 'users'],
  ['#crm', 'CRM & Follow-Ups'], ['fuc', 'Follow-Up Centre', 'phone'], ['crm', 'All Contacts', 'users'], ['leads', 'Leads', 'follow'], ['whatsapp', 'WhatsApp', 'wa'], ['followups', 'Follow-ups', 'follow', null], ['seqq', 'Scheduled Messages', 'clock', 'office'], ['campaigns', 'Campaign Manager', 'bell', 'money'], ['recov', 'Revenue Recovery', 'chart', 'money'], ['web', 'Website visitors', 'chart', 'money'], ['seqset', 'Automation Settings', 'set', 'admin'],
  ['#studio', 'Studio'], ['contacts', 'Phone book', 'phone', 'admin'], ['calendar', 'Calendar', 'cal'], ['planner', 'Weekend planner', 'team'], ['work', 'Jobs & tasks', 'work'], ['mytasks', 'My tasks', 'task'],
  ['invoices', 'Invoices', 'inv', 'money'], ['reminders', 'Payment reminders', 'bell', 'money'], ['payments', 'Payments', 'money', 'money'], ['expenses', 'Expenses', 'out', 'money'],
  ['equipment', 'Equipment', 'cam'], ['cards', 'Memory cards', 'sd'], ['gallery', 'Gallery', 'gallery'], ['psearch', 'Photo search', 'eye'], ['visitors', 'Participants', 'users'], ['orders', 'Print orders', 'print'], ['reviews', 'Reviews', 'star'], ['coupons', 'Coupons', 'gift', 'money'], ['venues', 'Venues', 'pin'], ['content', 'Content studio', 'cam'], ['social', 'Social media', 'heart', 'money'], ['forms', 'Contact forms', 'task'], ['share', 'Links & QR', 'link'], ['reports', 'Reports', 'chart', 'money'], ['breport', 'Business report', 'chart', 'office'], ['team', 'Team', 'team'], ['audit', 'Audit log', 'eye'], ['trash', 'Recycle bin', 'out', 'admin'], ['settings', 'Settings', 'set'],
];
const navOK = n => n[0][0] === '#' ? true : (n[3] === 'office' ? A() !== 'staff' || Object.keys(PM()).length > 0 : n[3] === 'admin' ? A() === 'admin' : (n[3] !== 'money' || (VIEW_AREA[n[0]] === 'web' && permLevel(store.me, 'web') ? true : money()))) && areaOK(n[0]);
function go(v, a = '') { location.hash = a ? `${v}/${a}` : v; }
function fromHash() {
  const h = location.hash.replace(/^#/, '');
  const [v, a] = h.split('/');
  if (v === 'eq' && a) { view = 'equipment'; arg = ''; if (isOpen()) close(); render(); setTimeout(() => eqSheet(a), 60); return; }
  if (v === 'notif') { view = 'home'; arg = ''; history.replaceState(null, '', '#home'); render(); setTimeout(() => notifSheet('mine'), 300); return; }
  if (v === 'open' && a) { view = 'home'; arg = ''; history.replaceState(null, '', '#home'); render(); setTimeout(() => { if (kindOf(a)) openRecord(a); else notifSheet('mine'); }, 300); return; }
  if (v === 'card' && a) { view = 'cards'; arg = ''; if (isOpen()) close(); render(); setTimeout(() => cardSheet(a), 60); return; }
  view = v || 'home'; arg = a || '';
  if (isOpen()) close();
  render(); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', fromHash);

/* ---------- sync label ---------- */
function setSync(t, k) {
  const el = $('sync'); if (!el) return;
  el.querySelector('span').textContent = t;
  el.style.setProperty('--dot', { ok: '#1a8f4c', busy: '#c9a227', warn: '#b7791f', error: '#b10303' }[k] || '#9aa');
  el.title = t;
  if (k === 'error' && /role/.test(t)) toast("That change isn't allowed for your role, so it was undone.", 'error');
}

/* ==========================================================
   Boot
   ========================================================== */
async function boot() {
  if (!getConfig()) { $('app').innerHTML = `<div class="gate"><div class="card"><h1>Not connected</h1><p class="sub">This copy of the app was built without its database settings.</p></div></div>`; return; }
  const ok = await store.connect();
  store.onDenied = () => toast("That change isn't allowed for your role, so it was undone.", 'error');
  store.sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') setTimeout(passwordSheet, 300); });
  if (!ok) return signedOut();
  markTeam(); dropDoor(); document.title = 'jOsei Studio';
  waIntercept(); waCfg();
  shell(); fromHash();
  store.sync();
  window.addEventListener('online', () => store.sync());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) store.sync(); });
}

/* Signed out. Visitors only ever see the studio's website; the management system is not shown or linked anywhere public.
   The team signs in at …/#staff (…/#signin still works), and a device the team has signed in on before opens the sign-in. */
const TEAM_DOOR = /^#(staff|signin)\b/;
const teamDevice = () => { try { return localStorage.getItem('jos-team') === '1'; } catch { return false; } };
const markTeam = () => { try { localStorage.setItem('jos-team', '1'); } catch { /* private mode */ } };
// leave the sign-in link behind once signed in, so the app opens on the dashboard
const dropDoor = () => { if (TEAM_DOOR.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); };
function signedOut() {
  const h = location.hash, err = /error_description=([^&]+)/.exec(h);
  if (TEAM_DOOR.test(h) || err || teamDevice()) return signInScreen(err ? decodeURIComponent(err[1].replace(/\+/g, ' ')) : '');
  if (h) history.replaceState(null, '', location.pathname + location.search); // an address inside the system opens the website's home
  publicPage($('app'));
}
function signInScreen(msg) {
  $('app').innerHTML = `<div class="gate"><div class="card">
    <img src="./letterhead.png" alt="jOsei Media">
    <h1>Sign in to jOsei Studio</h1><p class="sub">Bookings, clients, jobs and payments for the team</p>
    <form id="si"><label class="fld"><span>Email</span><input name="email" type="email" autocomplete="username" required></label>
    <label class="fld"><span>Password</span><input name="pw" type="password" autocomplete="current-password" required></label>
    <button class="btn pri">Sign in</button>${msg ? `<p class="sub" style="color:var(--red)">${esc(msg)}</p>` : ''}</form>
    <button class="lk" id="fp">Forgot password?</button></div></div>`;
  document.title = 'jOsei Studio · Team sign in';
  $('si').onsubmit = async e => {
    e.preventDefault(); const f = e.target; f.querySelector('button').disabled = true;
    try { await store.signIn(f.email.value.trim(), f.pw.value); markTeam(); dropDoor(); document.title = 'jOsei Studio'; shell(); fromHash(); store.sync(); }
    catch (er) { signInScreen(/invalid/i.test(er.message) ? 'Wrong email or password.' : er.message); }
  };
  $('fp').onclick = async () => {
    const em = document.querySelector('#si [name=email]').value.trim();
    if (!em) return toast('Type your email first, then tap Forgot password.');
    try { await store.resetPassword(em); toast('Check your email for a reset link.', 'ok'); } catch (er) { toast(er.message, 'error'); }
  };
}

function shell() {
  $('app').innerHTML = `<div class="app">
    <aside class="side"><div class="logo"><img src="./logo-192.png" alt=""><div>jOsei Studio<small>Studio manager</small></div></div>
      <nav id="snav"></nav><div class="me" id="me"></div></aside>
    <div><div class="top"><img class="mlogo" src="./logo-192.png" alt="">
      <div class="search">${ic('search')}<input id="q" type="search" placeholder="Search clients, bookings, jobs, gear…" autocomplete="off" aria-label="Search"><div class="sres" id="sres" hidden></div></div>
      <div class="sync" id="sync"><span>…</span></div>
      <div style="position:relative"><button class="ib" id="skinb" aria-label="Colour theme" title="Colour theme"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.9 1.7-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/></svg></button><div class="skinpop" id="skinpop" hidden></div></div>
      <button class="ib" id="bell" aria-label="Notifications" title="Notifications">${ic('bell')}<b class="badge" id="bcount" hidden></b></button></div>
      <main id="main"></main></div></div>
    <nav class="bnav" id="bnav"></nav>`;
  $('bell').onclick = () => notifSheet();
  applySkin(); wireMotion();
  const sp = $('skinpop');
  $('skinb').onclick = e => { e.stopPropagation(); sp.hidden = !sp.hidden; if (!sp.hidden) { sp.innerHTML = `<b style="display:block;margin:0 0 8px 4px;font-size:13px">Colour theme</b>${skinButtons()}`; wireSkins(sp, () => setTimeout(() => { sp.hidden = true; render(); }, 250)); } };
  document.addEventListener('click', e => { if (!sp.hidden && !sp.contains(e.target)) sp.hidden = true; });
  const q = $('q');
  q.oninput = () => { query = q.value; searchResults(); };
  q.onfocus = () => { if (q.value) searchResults(); };
  q.onblur = () => setTimeout(() => { $('sres').hidden = true; }, 200);
}

function chrome() {
  if (!$('snav')) return;
  const cur = { booking: 'bookings', client: 'clients', job: 'work', tasks: 'work', appts: 'calendar', dates: 'followups', rates: 'settings', more: 'more' }[view] || view;
  const att = attention();
  const shownNav = NAV.filter(navOK).filter((n, i, a) => n[0][0] !== '#' || (a[i + 1] && a[i + 1][0][0] !== '#'));
  $('snav').innerHTML = shownNav.map(([v, l, i]) => v[0] === '#' ? `<div class="navh">${esc(l)}</div>` : `<button data-go="${v}"${cur === v ? ' aria-current="page"' : ''}>${ic(i)}${l}${v === 'mytasks' && att.mytasks ? `<span class="cnt">${att.mytasks}</span>` : ''}${v === 'followups' && att.fu ? `<span class="cnt">${att.fu}</span>` : ''}${v === 'orders' && att.ord ? `<span class="cnt">${att.ord}</span>` : ''}${v === 'reminders' && att.inst.length ? `<span class="cnt">${att.inst.length}</span>` : ''}</button>`).join('');
  const me = store.me;
  $('me').innerHTML = me ? `<div class="av">${initials(me.name)}</div><div><b>${esc(me.name)}</b><small>${esc(me.role || me.access)}</small></div><button id="so" aria-label="Sign out" title="Sign out">${ic('logout')}</button>` : '';
  $('bnav').innerHTML = [['home', 'Home', 'home'], ['bookings', 'Bookings', 'book'], ['+', '', 'plus'], ['work', 'Work', 'work'], ['more', 'More', 'more']]
    .map(([v, l, i]) => v === '+' ? `<button class="plus" data-add aria-label="Add">+</button>` : `<button data-go="${v}"${cur === v || (v === 'more' && !['home', 'bookings', 'work'].includes(cur)) ? ' aria-current="page"' : ''}>${ic(i)}${l}</button>`).join('');
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  const add = document.querySelector('[data-add]'); if (add) add.onclick = addMenu;
  const so = $('so'); if (so) so.onclick = signOut;
  galSummary();
  const unread = myUnread(); newNotifAlerts(unread);
  const n = att.total + unread.length; $('bcount').hidden = !n; $('bcount').textContent = n > 99 ? '99+' : n;
}
async function signOut() { if (!await ask('Sign out of jOsei Studio on this device?')) return; await store.signOut(); signInScreen(); }

/* ==========================================================
   Render
   ========================================================== */
let lastHere = '';
function render() {
  if (!store.signedIn) return;
  if (!$('main')) shell();
  M.refresh();
  chrome();
  venueList();
  if (store.me && !ttChecked && /[?&]state=tt/.test(location.search)) { ttChecked = true; ttReturn(); }
  if (!store.me) {
    $('main').innerHTML = store.staff.length || store.ver > 2 ? `<div class="card"><h1>You're signed in, but not on the team yet</h1><p class="sub">Signed in as ${esc(store.email)}. Ask George to add you under Team, then pull to refresh.</p><div class="row" style="margin-top:12px"><button class="btn" id="rs">Try again</button><button class="btn" id="so2">Sign out</button></div></div>` : '<p class="empty">Loading…</p>';
    const rs = $('rs'); if (rs) rs.onclick = () => store.resync();
    const so = $('so2'); if (so) so.onclick = signOut;
    return;
  }
  const V = { recov: recovView, seqq: seqQueue, seqset: seqSettings, fuc: fuCentre, crm: crmView, breport: bReport, whatsapp: waView, audit: auditView, home, bookings, booking: bookingView, clients, client: clientView, calendar, planner: plannerView, leads: leadsView, web: webView, work, mytasks: myTasksView, cards: cardsView, job: jobView, gal: galView, visitors: visitorsView, contacts: contactsView, orders, followups, invoices, payments, expenses, equipment, gallery, reviews, reports, reminders, coupons, campaigns, minis, venues, forms, share, content, social, team, settings, rates, more, dates: datesView, appts: apptsView, vr: vrView, psearch, trash: trashView }[view] || home;
  const keepY = window.scrollY, here = view + '|' + arg, fresh = here !== lastHere; lastHere = here;
  const act = document.activeElement;
  $('main').innerHTML = areaOK(view) ? V() : noRole();
  wire($('main'));
  if (V.after) V.after();
  if (act && act !== document.body && act.isConnected && act !== document.activeElement && $('main').contains(act)) act.focus({ preventScroll: true }); // a box kept across the redraw keeps the cursor
  motion($('main'), fresh); hero($('main'));
  window.scrollTo(0, keepY);
}

/** Generic click wiring: data-go, data-open (record id), data-edit, data-add-kind, data-tab, data-wa etc. */
function wire(root) {
  root.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { e.stopPropagation(); go(b.dataset.go, b.dataset.arg || ''); });
  root.querySelectorAll('[data-open]').forEach(b => b.onclick = e => { e.stopPropagation(); openRecord(b.dataset.open); });
  root.querySelectorAll('[data-edit]').forEach(b => b.onclick = e => { e.stopPropagation(); const r = M.get(b.dataset.edit); if (r) edit(kindOf(b.dataset.edit), r.id); });
  root.querySelectorAll('[data-new]').forEach(b => b.onclick = e => { e.stopPropagation(); edit(b.dataset.new, null, b.dataset.preset ? JSON.parse(b.dataset.preset) : {}); });
  root.querySelectorAll('[data-plan]').forEach(b => b.onclick = e => { e.stopPropagation(); planSheet(b.dataset.plan); });
  root.querySelectorAll('[data-askjob]').forEach(b => b.onclick = e => { e.stopPropagation(); askJob(); });
  root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { const [g, v] = b.dataset.tab.split(':'); tabs[g] = v; render(); });
  root.querySelectorAll('[data-filter]').forEach(i => { i.oninput = () => { tabs['f_' + i.dataset.filter] = i.value; filterRows(root, i.dataset.filter, i.value); }; if (i.value) filterRows(root, i.dataset.filter, i.value); });
  root.querySelectorAll('[data-doc]').forEach(b => b.onclick = e => { e.stopPropagation(); const [t, bid, pid] = b.dataset.doc.split(':'); docSheet(t, bid, pid); });
  root.querySelectorAll('[data-set]').forEach(b => b.onclick = e => { e.stopPropagation(); const [id, k, v] = b.dataset.set.split('|'); quickSet(id, k, v); });
  root.querySelectorAll('[data-pay]').forEach(b => b.onclick = e => { e.stopPropagation(); payFor(b.dataset.pay); });
  root.querySelectorAll('a[href^="https://wa.me"],a[href^="tel:"]').forEach(a => a.addEventListener('click', e => e.stopPropagation()));
}
function filterRows(root, g, q) {
  const s = q.trim().toLowerCase();
  root.querySelectorAll(`[data-row="${g}"]`).forEach(r => { r.hidden = s && !r.textContent.toLowerCase().includes(s) && !(r.dataset.find || '').toLowerCase().includes(s); });
}
const kindOf = id => { const r = store.rows.get(id); return r ? r.kind : ''; };
function openRecord(id) {
  if (id === 'fuc') return go('fuc');
  const k = kindOf(id);
  if (k === 'booking') return go('booking', id);
  if (k === 'client') return go('client', id);
  if (k === 'job') return go('job', id);
  if (k === 'gallery') return go('gal', id);
  if (k === 'order') return orderSheet(id);
  if (k === 'contract') return contractSheet(id);
  if (k === 'quest') return questSheet(id);
  if (k === 'vr') return go('vr', id);
  if (k === 'equipment') return eqSheet(id);
  if (k === 'task') return taskSheet(id);
  if (k === 'move') return moveSheet(id);
  if (k === 'card') return cardSheet(id);
  if (k === 'checkout') { const co = M.get(id); if (co && co.move && M.get(co.move)) return moveSheet(co.move); }
  if (k === 'notif') { const n = M.get(id); return n && n.ref ? openRecord(n.ref) : notifSheet(); }
  edit(k, id);
}
function quickSet(id, k, v) {
  const kind = kindOf(id); if (!can(kind)) return toast("Your role can't change that.", 'error');
  M.save(kind, id, { [k]: v });
  toast(`${KINDS[kind][2]} updated: ${v || 'cleared'}`, 'ok');
}

/* ---------- attention (bell) ---------- */
function attention() {
  const t = today(), S = M.S, mine = store.me ? store.me.name : '';
  const jobs = M.L('job').filter(j => !JOB_DONE.includes(j.status)).map(j => ({ j, due: M.jobDue(j) })).filter(x => okDate(x.due) && daysBetween(t, x.due) <= S.dueSoon);
  const tasks = M.L('task').filter(x => !taskDone(x) && okDate(x.due) && x.due <= addDays(t, 1) && (!mine || !people(x).length || isMine(x, mine) || A() !== 'staff'));
  const mytasks = M.L('task').filter(x => isMine(x, mine) && !taskDone(x) && (isOverdue(x) || x.due === t || tStatus(x) === 'Needs Correction')).length;
  const fus = M.L('followup').filter(f => ['Open', 'Rescheduled', 'No Response'].includes(f.status) && okDate(f.due) && f.due <= t);
  const cos = M.L('checkout').filter(c => checkoutState(c, t) === 'Overdue');
  const appts = M.L('appt').filter(a => a.status === 'Scheduled' && (a.date === t || a.date === addDays(t, 1)));
  const ord = M.L('order').filter(o => o.status === 'New').length;
  const cardsWait = M.L('card').filter(c => holdsUnsafeFiles(c) && c.status !== 'In Use' && Date.now() - Date.parse((c.use || {}).backAt || (c.use || {}).start || 0) > 864e5);
  const inst = money() ? M.dueInstalments(t).filter(x => ['overdue', 'today'].includes(x.r.state)) : [];
  return { jobs, tasks, fus, cos, appts, inst, mytasks, cardsWait, fu: fus.length, ord, total: ord + cardsWait.length + jobs.length + tasks.length + fus.length + cos.length + appts.length + inst.length };
}
/* ---------- search ---------- */
function searchResults() {
  const q = query.trim().toLowerCase(), box = $('sres');
  if (q.length < 2) { box.hidden = true; return; }
  const hit = (s) => String(s || '').toLowerCase().includes(q);
  const ph = phoneKey(q);
  const res = [];
  for (const c of M.L('client')) if (hit(c.name) || hit(c.nick) || hit(c.code) || hit(c.org) || (ph && (phoneKey(c.phone) === ph || phoneKey(c.wa) === ph)) || (q.replace(/\D/g, '').length >= 4 && String(c.phone).replace(/\D/g, '').includes(q.replace(/\D/g, '')))) res.push([c.id, c.name, `Client · ${c.code} · ${c.phone || ''}`]);
  for (const b of M.L('booking')) if (hit(b.code) || hit(cname(b.client)) || hit(b.package) || hit(b.loc)) res.push([b.id, `${b.code} · ${cname(b.client)}`, `Booking · ${[b.service, b.sdate && dayLabel(b.sdate), b.status].filter(Boolean).join(' · ')}`]);
  for (const j of M.L('job')) { const b = M.booking(j.booking); if (hit(j.code) || (b && hit(cname(b.client)))) res.push([j.id, `${j.code} · ${b ? cname(b.client) : ''}`, `Job · ${j.status}`]); }
  for (const e of M.L('equipment')) if (hit(e.name) || hit(e.code) || hit(e.serial)) res.push([e.id, `${e.code} · ${e.name}`, 'Equipment']);
  box.innerHTML = res.slice(0, 12).map(([id, l, s]) => `<button data-open="${id}"><b>${esc(l)}</b><small>${esc(s)}</small></button>`).join('') || '<p class="empty" style="padding:10px 14px">Nothing found</p>';
  box.hidden = false; wire(box);
  box.querySelectorAll('[data-open]').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
}

/* ---------- add menu (+) ---------- */
function addMenu() {
  const opts = [['booking', 'New booking', 'book', 'i-purple'], ['client', 'New client', 'users', 'i-blue'], money() && ['payment', 'Record payment', 'money', 'i-green'], ['task', 'Add task', 'task', 'i-navy'],
    ['followup', 'Follow-up', 'follow', 'i-gold'], ['appt', 'Appointment', 'clock', 'i-blue'], ['checkout', 'Check out gear', 'cam', 'i-navy'], money() && ['expense', 'Expense', 'out', 'i-red'], ['date', 'Important date', 'gift', 'i-gold']].filter(Boolean).filter(o => can(o[0], true));
  open(`<div class="sh"><h2>Add</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="quick">${opts.map(([k, l, i, c]) => `<button data-new="${k}"><span class="ico ${c}">${ic(i)}</span>${l}</button>`).join('')}</div>`, s => wire(s));
}

/* ==========================================================
   Lists (shared row templates)
   ========================================================== */
function bookingLi(b, extra = '') {
  const m = M.money(b);
  return `<button class="li" data-open="${b.id}" data-row="bk">${dbadge(b.sdate)}<div class="m"><b>${esc(cname(b.client) || 'No client')}</b><small>${esc([b.code, b.service, b.package, b.stime && timeLabel(b.stime), b.loc].filter(Boolean).join(' · '))}</small></div>
    <div class="r">${chip(statusCls(b.status), b.status || 'No status')}${money() && m.total ? `<small>${m.balance > 0 ? fmt(m.balance) + ' due' : 'Paid'}</small>` : ''}${extra}</div></button>`;
}
function jobLi(j) {
  const b = M.booking(j.booking), due = M.jobDue(j), st = dueState(due, JOB_DONE.includes(j.status), today(), M.S.dueSoon);
  return `<button class="li" data-open="${j.id}" data-row="job"><span class="actv">${ic('work')}</span><div class="m"><b>${esc((b && cname(b.client)) || j.code)}</b><small>${esc([j.code, b && b.service, j.editor || j.photog].filter(Boolean).join(' · '))}</small></div>
    <div class="r">${chip(statusCls(j.status), j.status)}${JOB_DONE.includes(j.status) ? '' : stateChip(st)}</div></button>`;
}
function taskLi(x) {
  const j = M.job(x.job), b = j && M.booking(j.booking), done = taskDone(x), s2 = shownStatus(x);
  const st = dueState(x.due, done, today(), M.S.dueSoon), pp = people(x), prog = done ? 0 : num(x.progress);
  return `<div class="li" data-row="task" data-find="${esc(pp.join(' ') + ' ' + (x.task || ''))}"><span class="actv"${done ? ' style="background:var(--greenL);color:var(--green)"' : ''}>${ic(done ? 'check' : 'task')}</span>
    <div class="m" data-open="${x.id}" style="cursor:pointer"><b>${esc(taskLabel(x))}${b ? ' · ' + esc(cname(b.client)) : ''}</b><small>${esc([x.title ? x.task : '', pp.join(', '), x.due && 'due ' + dayLabel(x.due) + (x.dtime ? ' ' + timeLabel(x.dtime) : ''), x.prio && x.prio !== 'Normal' ? x.prio : ''].filter(Boolean).join(' · '))}</small>${prog ? `<span class="tbar" title="${prog}% done"><i style="width:${Math.min(100, prog)}%"></i></span>` : ''}</div>
    <div class="r">${s2 === 'Overdue' ? chip('c-red', st[0] === 'overdue' ? st[1] : 'Overdue') : chip(TASK_CLS[s2] || '', s2) + (!done && ['today', 'soon'].includes(st[0]) ? stateChip(st) : '')}</div></div>`;
}
function fuLi(f) {
  const c = M.client(f.client), st = dueState(f.due, f.status === 'Done', today(), M.S.dueSoon);
  const wa = c ? M.wa(c, M.msgFor(f.reason, c)) : '';
  return `<div class="li" data-row="fu"><span class="actv">${ic('follow')}</span><div class="m" data-open="${f.id}" style="cursor:pointer"><b>${esc(c ? c.name : '')}</b><small>${esc([f.reason, f.related, f.who].filter(Boolean).join(' · '))}</small></div>
    <div class="r">${stateChip(st)}<span class="row">${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${f.status !== 'Done' && can('followup') ? `<button class="btn sm" data-set="${f.id}|status|Done">Done</button>` : ''}</span></div></div>`;
}
function apptLi(a) {
  return `<button class="li" data-open="${a.id}" data-row="ap">${dbadge(a.date)}<div class="m"><b>${esc(a.title || a.type)}</b><small>${esc([timeLabel(a.time), a.type, cname(a.client), a.staff, a.loc].filter(Boolean).join(' · '))}</small></div><div class="r">${chip(statusCls(a.status) || (a.status === 'Scheduled' ? 'c-blue' : ''), a.status)}</div></button>`;
}
function coLi(co) {
  const e = M.get(co.equip), st = checkoutState(co, today());
  return `<button class="li" data-open="${co.id}" data-row="co"><span class="actv">${ic('cam')}</span><div class="m"><b>${esc(e ? e.name : 'Equipment')}</b><small>${esc([co.who, co.use, co.ref, 'back ' + (dayLabel(co.due) || '?')].filter(Boolean).join(' · '))}</small></div>
    <div class="r">${chip(st === 'Overdue' || st === 'Missing' ? 'c-red' : st === 'Out' ? 'c-amber' : st === 'Returned' ? 'c-green' : 'c-blue', st)}</div></button>`;
}
const card = (title, inner, extra = '') => `<section class="card"><h2>${title}${extra}</h2>${inner}</section>`;
const listOr = (arr, f, empty, max) => arr.length ? `<div class="list">${arr.slice(0, max || arr.length).map(f).join('')}</div>` : `<p class="empty">${empty}</p>`;
const tabBar = (g, opts, def) => { const cur = tabs[g] || def; return `<div class="tabs" role="group">${opts.map(([v, l]) => `<button data-tab="${g}:${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`; };
const filt = (g, ph) => `<div class="filters"><input type="search" data-filter="${g}" placeholder="${ph}" value="${esc(tabs['f_' + g] || '')}" aria-label="${ph}"></div>`;

/* ==========================================================
   Dashboard
   ========================================================== */
/* Setup checklist (Pixsilos-style onboarding): disappears once everything is ticked or hidden. */
function setupCard() {
  if (A() !== 'admin' || localStorage.getItem('jsg-setup-hide')) return '';
  const S = store.settings, biz = M.biz || {}, auto = (S.system || {}).auto || {};
  const items = [
    [!!(biz.name && biz.whatsapp && biz.momo), 'Business name, WhatsApp and MoMo details', 'settings'],
    [driveOn(), 'Connect Google Drive (for galleries and uploads)', 'settings'],
    [!!(S.drive && S.drive.calendar), 'Turn on Google Calendar sync (Connect Drive again)', 'settings'],
    [!!(S.pay && S.pay.on), 'Turn on online payments (Paystack)', 'settings'],
    [Object.values(auto).some(Boolean), 'Switch on automatic reminders', 'settings'],
    [!!biz.notifyPhone, 'Phone number that gets client alerts (selections, payments)', 'settings'],
    [M.L('client').length > 0, 'Add your first client', 'clients'],
    [M.L('booking').length > 0, 'Add your first booking', 'bookings'],
    [M.L('gallery').some(g => galleryFiles(g).length), 'Create a gallery with photos', 'gallery'],
    [((S.system || {}).gpresets || []).length > 0, 'Save a gallery preset (open a gallery → Save as a preset)', 'gallery'],
    [M.L('kit').length > 0 || M.L('drop').length > 0, 'Try a brand kit or a client upload link', 'gallery'],
  ];
  const done = items.filter(x => x[0]).length;
  if (done === items.length) return '';
  return `<div class="mb">${card(`Set up your studio <small>${done} of ${items.length} done</small>`, `<div class="setbar"><i style="width:${Math.round(done / items.length * 100)}%"></i></div><div class="list">${items.map(([ok, label, go]) => `<button class="li setli${ok ? ' ok' : ''}" data-go="${go}"><span class="setck">${ok ? '✓' : ''}</span><div class="m"><b style="font-weight:${ok ? 400 : 600}">${esc(label)}</b></div></button>`).join('')}</div>`, `<button class="more" id="sethide">Hide</button>`)}</div>`;
}
/* This year vs last year, month by month (money in), plus bookings won. */
function yearCard() {
  const y = +today().slice(0, 4), mNow = +today().slice(5, 7), dNow = today().slice(5);
  const src = { payments: M.L('payment'), expenses: M.L('expense'), bookings: M.L('booking'), clients: M.L('client') };
  const a = monthByMonth(y, src), b = monthByMonth(y - 1, src);
  const ytd = totals(`${y}-01-01`, today(), src.payments, src.expenses), ly = totals(`${y - 1}-01-01`, `${y - 1}-${dNow}`, src.payments, src.expenses);
  const won = r => r.slice(0, mNow).reduce((n, x) => n + x.won, 0), wa = won(a), wb = won(b);
  if (!ytd.rev && !ly.rev && !wa && !wb) return '';
  const pct = (x, z) => (z ? `${x >= z ? '▲' : '▼'} ${Math.abs(Math.round((x - z) / z * 100))}%` : x ? 'new' : '–');
  const max = Math.max(1, ...a.map(x => x.rev), ...b.map(x => x.rev));
  const M3 = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  return `<div class="mb">${card(`${y} vs ${y - 1}`, `<div class="yrsum">
      <div><small>Money in, so far this year</small><b>${fmt(ytd.rev)}</b><em class="${ytd.rev >= ly.rev ? 'good' : 'bad'}">${pct(ytd.rev, ly.rev)} on the same time last year (${fmt(ly.rev)})</em></div>
      <div><small>Profit so far</small><b>${fmt(ytd.profit)}</b><em class="${ytd.profit >= ly.profit ? 'good' : 'bad'}">${pct(ytd.profit, ly.profit)} (${fmt(ly.profit)} last year)</em></div>
      <div><small>Bookings won so far</small><b>${wa}</b><em class="${wa >= wb ? 'good' : 'bad'}">${pct(wa, wb)} (${wb} last year)</em></div></div>
    <div class="yrch" role="img" aria-label="Money in each month, this year against last year">${a.map((x, i) => `<div class="yrm" title="${M3[i]}: ${fmt(x.rev)} this year, ${fmt(b[i].rev)} last year"><span class="yrb ly" style="height:${b[i].rev / max * 100}%"></span><span class="yrb ty${i + 1 > mNow ? ' fut' : ''}" style="height:${x.rev / max * 100}%"></span><small>${M3[i]}</small></div>`).join('')}</div>
    <p class="hint"><span class="yrk ty"></span> ${y} &nbsp; <span class="yrk ly"></span> ${y - 1} · money in each month</p>`)}</div>`;
}
home.after = () => { const h = $('sethide'); if (h) h.onclick = e => { e.stopPropagation(); localStorage.setItem('jsg-setup-hide', '1'); render(); }; };
/* Pictures for the dashboard banner: the studio's own (Settings → Dashboard pictures), or simple camera/studio photos (free Unsplash licence). */
const UNS = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=70`;
const CAMERA_PICS = [['1471341971476-ae15ff5dd4ea', 'Studio set-up'], ['1612548403247-aa2873e9422d', 'Camera and microphone'], ['1607276159787-9ef4db5c0d0b', 'Camera on a tripod'], ['1527011046414-4781f1f94f8c', 'Softbox light'],
  ['1518930259200-3e5b29f42096', 'Video camera'], ['1545242640-7c9e9cc07d23', 'Photo shoot set'], ['1485846234645-a62644f84728', 'Clapperboard'], ['1554941829-202a0b2403b8', 'Studio backdrop']].map(([id, cap]) => ({ src: UNS(id), cap: cap + ' · Unsplash' }));
const myPics = () => ((store.settings.system || {}).heroPics || []).filter(p => p && p.url);
function heroPics() { const mine = myPics(); return mine.length ? mine.map(p => ({ src: p.url, cap: p.cap || '' })) : CAMERA_PICS; }
function heroPicsCard() {
  const mine = myPics(), ed = A() === 'admin';
  return card('Dashboard pictures', `<p class="sub" style="margin:0 0 10px">These fade one after another in the banner at the top of the Dashboard. Add your own (studio, gear, team, behind the scenes). With none added, the app shows simple camera and studio pictures.</p>
    ${mine.length ? `<div class="hpics">${mine.map((p, i) => `<figure><img src="${esc(p.url)}" alt="" loading="lazy">${ed ? `<div><button data-hpl="${i}" aria-label="Move left"${i ? '' : ' disabled'}>←</button><button data-hpr="${i}" aria-label="Move right"${i < mine.length - 1 ? '' : ' disabled'}>→</button><button data-hpx="${i}" aria-label="Remove">×</button></div>` : ''}</figure>`).join('')}</div>`
      : `<p class="hint" style="margin:0 0 6px">Showing the camera pictures now:</p><div class="hpics dim">${CAMERA_PICS.map(p => `<figure><img src="${esc(p.src.replace('w=1600', 'w=300'))}" alt="" loading="lazy"></figure>`).join('')}</div>`}
    ${ed ? `<div class="row" style="margin-top:12px"><label class="btn pri">${ic('up')}Add pictures<input type="file" id="hpup" multiple accept="image/*" hidden></label>${mine.length ? '<button class="btn" id="hpreset">Go back to the camera pictures</button>' : ''}<span class="hint" id="hpmsg">Wide (landscape) pictures look best.</span></div>` : '<p class="hint">Only George can change these.</p>'}`);
}
async function saveHeroPics(list) { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), heroPics: list } }); render(); }
function wireHeroPics() {
  const up = $('hpup'); if (!up) return;
  const bucket = () => store.sb.storage.from('portfolio');
  up.onchange = async () => {
    const files = [...up.files]; if (!files.length) return;
    const msg = $('hpmsg'), added = [];
    for (const [i, f] of files.entries()) {
      msg.textContent = `Uploading ${i + 1} of ${files.length}…`;
      try {
        const bmp = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
        c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.84));
        const path = `app/hero/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error } = await bucket().upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (error) throw error;
        added.push({ url: bucket().getPublicUrl(path).data.publicUrl, path });
      } catch (e) { toast(`${f.name}: ${e.message}`, 'error'); }
    }
    if (added.length) { await saveHeroPics([...myPics(), ...added]); toast(`${added.length} picture${added.length === 1 ? '' : 's'} added to the Dashboard`, 'ok'); }
    else msg.textContent = '';
  };
  const move = (i, d) => { const l = myPics(); [l[i], l[i + d]] = [l[i + d], l[i]]; saveHeroPics(l); };
  document.querySelectorAll('[data-hpl]').forEach(b => b.onclick = () => move(+b.dataset.hpl, -1));
  document.querySelectorAll('[data-hpr]').forEach(b => b.onclick = () => move(+b.dataset.hpr, 1));
  document.querySelectorAll('[data-hpx]').forEach(b => b.onclick = async () => {
    const l = myPics(), p = l[+b.dataset.hpx]; if (!await ask('Remove this picture from the Dashboard?')) return;
    await saveHeroPics(l.filter(x => x !== p)); if (p.path) bucket().remove([p.path]).catch(() => {});
  });
  const rs = $('hpreset'); if (rs) rs.onclick = async () => {
    if (!await ask('Remove all your Dashboard pictures and show the camera pictures again?')) return;
    const l = myPics(); await saveHeroPics([]); const paths = l.map(p => p.path).filter(Boolean); if (paths.length) bucket().remove(paths).catch(() => {});
  };
}
/* Today's priorities (like Fotostudio's assistant): the few things that matter most today, most urgent first. */
function prioCard() {
  if (A() === 'staff') return '';
  const t = today(), P = [], nm = b => { const c = M.clientOf(b); return c ? c.nick || c.name : b.code; };
  const days = d => okDate(d) ? daysBetween(t, d) : 999;
  const live = M.L('booking').filter(b => !['Cancelled', 'Lost', 'Completed'].includes(b.status));
  let stale = 0;
  for (const b of live) {
    const d = days(b.sdate);
    if (b.status === 'New Enquiry' && !b.qsent) { if (days(b.edate) >= -14 && !(okDate(b.sdate) && d < 0)) P.push([90 + Math.max(-20, days(b.edate)), '📩', `Reply to ${nm(b)}'s enquiry${b.sdate ? ` (${dayLabel(b.sdate)})` : ''}`, b.id]); else stale++; }
    else if (b.qsent && !b.qacc && ['New Enquiry', 'Quote Sent'].includes(b.status) && daysBetween(String(b.qsent).slice(0, 10), t) >= 3) P.push([60, '📝', `Follow up the quote for ${nm(b)} (sent ${ago(b.qsent)})`, b.id]);
    if (d >= 0 && d <= 1 && ['Confirmed', 'Awaiting Deposit', 'Rescheduled'].includes(b.status)) P.push([100 - d, '📸', `${d ? 'Tomorrow' : 'Today'}: ${b.etype || b.service || 'shoot'} for ${nm(b)}${b.stime ? ' at ' + b.stime : ''}. Check gear and the place.`, b.id]);
    if (money() && b.status === 'Awaiting Deposit' && d >= 0 && d <= 7) P.push([85 - d, '💰', `Deposit still not paid for ${nm(b)}: shoot ${dayLabel(b.sdate)}`, b.id]);
  }
  for (const k of M.L('contract')) if (!k.signed && !['Draft', 'Void'].includes(k.status)) { const b = M.booking(k.booking) || M.booking((M.job(k.job) || {}).booking); if (b && days(b.sdate) >= 0 && days(b.sdate) <= 14) P.push([75, '✍️', `${nm(b)} has not signed "${k.title}" yet`, k.id]); }
  for (const j of M.L('job')) { if (['Delivered', 'Closed', 'Cancelled'].includes(j.status)) continue; const d = days(M.jobDue(j)); if (d <= 2) { const b = M.booking(j.booking); P.push([d < 0 ? 95 : 80 - d, d < 0 ? '⏰' : '🎞️', d < 0 ? `Delivery is ${-d} day${d === -1 ? '' : 's'} late: ${b ? nm(b) : j.code}` : `Deliver ${b ? nm(b) : j.code}'s photos ${d ? `in ${d} day${d === 1 ? '' : 's'}` : 'today'}`, j.id]); } }
  for (const g of M.L('gallery')) { const d = days(g.expire); if (g.pub !== 'No' && d >= 0 && d <= 3) P.push([50, '⌛', `Gallery "${g.title}" closes ${d ? `in ${d} day${d === 1 ? '' : 's'}` : 'today'}: remind the client`, g.id]); }
  if (money()) for (const g of M.L('gift')) if (g.status === 'Unpaid' && daysBetween(g.made || t, t) >= 1) P.push([55, '🎁', `Collect payment for ${g.from}'s gift voucher (${fmt(g.amount)})`, null, 'coupons']);
  if (stale) P.push([30, '🧹', `${stale} old enquir${stale === 1 ? 'y is' : 'ies are'} still open: mark ${stale === 1 ? 'it' : 'them'} Lost or follow up`, null, 'bookings']);
  if (!P.length) return '';
  P.sort((a, b) => b[0] - a[0]);
  { let n = 0; for (let i = 0; i < P.length; i++) if (P[i][1] === '📩' && ++n > 3) P.splice(i--, 1); } // at most 3 replies, so other jobs show
  return `<section class="card mb prio"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Today's priorities</h2><small class="sub">${P.length} thing${P.length === 1 ? '' : 's'} to do</small></div>
    <div class="list">${P.slice(0, 7).map(([, i, l, id, pg]) => `<button class="li" ${id ? `data-open="${id}"` : `data-go="${pg}"`}><span class="prico">${i}</span><div class="m"><b>${esc(l)}</b></div></button>`).join('')}</div>${P.length > 7 ? `<p class="hint">and ${P.length - 7} more.</p>` : ''}</section>`;
}
function home() {
  const t = today(), S = M.S, me = store.me, mon = t.slice(0, 7);
  const bks = M.L('booking'), live = bks.filter(b => LIVE.includes(b.status) || b.status === 'Awaiting Deposit');
  const upcoming = live.filter(b => okDate(b.sdate) && b.sdate >= t && b.sdate <= addDays(t, 14)).sort((a, b) => (a.sdate + (a.stime || '')).localeCompare(b.sdate + (b.stime || '')));
  const week = upcoming.filter(b => b.sdate <= addDays(t, 7));
  const enq = bks.filter(b => EARLY.includes(b.status));
  const thisMonth = bks.filter(b => String(b.edate).slice(0, 7) === mon);
  const tm = totals(mon + '-01', mon + '-31', M.L('payment'), M.L('expense'));
  const owing = live.filter(b => b.status !== 'Awaiting Deposit').map(b => ({ b, m: M.money(b) })).filter(x => x.m.balance > 0).sort((a, b) => b.m.balance - a.m.balance);
  const owed = sum(owing, x => x.m.balance);
  const openJobs = M.L('job').filter(j => !JOB_DONE.includes(j.status));
  const eq = M.L('equipment'), cos = M.L('checkout'), free = eq.filter(e => eqStat(e, cos, t).free).length;
  const att = attention();
  const myTasks = M.L('task').filter(x => !taskDone(x) && (A() !== 'staff' || isMine(x, me.name))).sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')));
  const special = specialDays(M.L('client'), M.L('date'), t, S.specialDays);
  const cold = M.L('client').filter(c => c.active !== 'Inactive').map(c => ({ c, s: M.stats(c, t) })).filter(x => x.s.since !== null && x.s.since >= S.notContacted).sort((a, b) => b.s.since - a.s.since);
  const activity = [...store.rows.values()].filter(r => r.updated_at && !r.deleted && r.kind !== 'notif' && canRead(A(), r.kind, PM())).sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 8);
  const hr = new Date().getHours(), hi = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const staffLoad = M.staffNames().map(n => ({ n, jobs: openJobs.filter(j => [j.photog, j.videog, j.editor].includes(n)).length, tasks: M.L('task').filter(x => isMine(x, n) && !taskDone(x)).length })).filter(x => x.jobs || x.tasks);

  const stat = (go2, icon, cls, label, value, foot, em) => `<button class="stat" data-go="${go2}"><div class="t"><span class="ico ${cls}">${ic(icon)}</span><div><div class="l">${label}</div><div class="v">${value}</div></div></div><div class="f">${foot}${em || ''}</div></button>`;
  const actLabel = r => { const d = r.data || {}, k = r.kind; const who = store.who(r.updated_by) || 'Someone'; const name = k === 'booking' ? `${d.code} · ${cname(d.client)}` : k === 'client' ? d.name : k === 'payment' ? `${d.code} · ${fmt(d.amount)}` : k === 'task' ? d.task : k === 'equipment' ? d.name : d.code || d.name || d.title || ''; return [`${KINDS[k] ? KINDS[k][2] : k}: ${name}`, `${who} · ${ago(r.updated_at)}`]; };
  const actIcon = { vr: 'gallery', booking: 'book', client: 'users', payment: 'money', job: 'work', task: 'task', followup: 'follow', checkout: 'cam', equipment: 'cam', expense: 'out', appt: 'clock', date: 'gift', rate: 'inv' };

  const pics = heroPics();
  return `<section class="ghero"><div class="ghp">${pics.map(p => `<img src="${esc(p.src)}" alt="" data-cap="${esc(p.cap)}" loading="lazy" decoding="async">`).join('')}</div>
      <div class="ghi"><p class="ghs">${esc(dayLabel(t, true))}</p><h1>${hi}, ${esc((me.name || '').split(' ')[0])} 👋</h1>
      <div class="ghc"><span><b>${week.length}</b> shoot${week.length === 1 ? '' : 's'} this week</span><span><b>${enq.length}</b> enquir${enq.length === 1 ? 'y' : 'ies'} open</span><span><b>${openJobs.length}</b> job${openJobs.length === 1 ? '' : 's'} in progress</span>${money() && owed ? `<span><b>${fmt(owed)}</b> to collect</span>` : ''}</div>
      <div class="row">${can('booking', true) ? `<button class="btn pri" data-new="booking">${ic('plus')}New booking</button>` : ''}<button class="btn" data-go="calendar">${ic('cal')}Calendar</button><button class="btn" data-go="gallery">${ic('gallery')}Galleries</button></div></div>
      ${pics.length > 1 ? `<div class="ghd">${pics.map((_, i) => `<button aria-label="Photo ${i + 1}"></button>`).join('')}</div>` : ''}<span class="ghcap" hidden></span></section>
    <div class="stats">
      ${stat('bookings', 'book', 'i-purple', 'Bookings this month', thisMonth.length, 'View all bookings', `<em>${enq.length} enquir${enq.length === 1 ? 'y' : 'ies'} open</em>`)}
      ${stat('calendar', 'cal', 'i-blue', 'Shoots in the next 7 days', week.length, 'View calendar', `<em>${week[0] ? 'Next: ' + dayLabel(week[0].sdate) : 'None booked'}</em>`)}
      ${money() ? stat('payments', 'money', 'i-green', 'Money in this month', fmt(tm.rev), 'Payments', `<em class="${tm.profit < 0 ? 'bad' : 'good'}">Profit ${fmt(tm.profit)}</em>`) : stat('work', 'work', 'i-green', 'Jobs in progress', openJobs.length, 'Jobs & tasks', `<em>${myTasks.length} task${myTasks.length === 1 ? '' : 's'} for you</em>`)}
      ${money() ? stat('invoices', 'inv', 'i-red', 'Owed to us', fmt(owed), 'Invoices', `<em class="${owing.length ? 'bad' : ''}">${owing.length} client${owing.length === 1 ? '' : 's'}</em>`) : ''}
      ${stat('equipment', 'cam', 'i-gold', 'Equipment', `${free} of ${eq.length} free`, 'Manage equipment', `<em class="${att.cos.length ? 'bad' : ''}">${att.cos.length ? att.cos.length + ' overdue' : (eq.length - free) + ' out'}</em>`)}
    </div>
    ${fuHomeCard()}${glanceCard()}${prioCard()}${setupCard()}${money() ? yearCard() : ''}
    <div class="grid g2 mb">
      ${card('Upcoming bookings', listOr(upcoming, b => bookingLi(b), 'No shoots in the next 2 weeks.', 6), `<small>next 14 days</small>`)}
      ${card('Recent activity', activity.length ? `<div class="list">${activity.map(r => { const [a, b] = actLabel(r); return `<button class="li" data-open="${r.id}"><span class="actv">${ic(actIcon[r.kind] || 'edit')}</span><div class="m"><b>${esc(a)}</b><small>${esc(b)}</small></div></button>`; }).join('')}</div>` : '<p class="empty">Nothing yet.</p>')}
    </div>
    <div class="grid g2 mb">
      ${card('Deliveries due', listOr(openJobs.map(j => ({ j, d: M.jobDue(j) })).filter(x => okDate(x.d)).sort((a, b) => a.d.localeCompare(b.d)).map(x => x.j), jobLi, 'No open jobs.', 6), `<button class="more" data-go="work">All jobs</button>`)}
      ${card(A() === 'staff' ? 'My tasks' : 'Tasks', listOr(myTasks, taskLi, 'No open tasks.', 6), `<button class="more" data-go="mytasks">${A() === 'staff' ? 'My tasks' : 'All tasks'}</button>`)}
    </div>
    ${money() && owing.length ? `<div class="mb">${card('Who owes us', `<div class="list">${owing.slice(0, 6).map(({ b, m }) => { const c = M.clientOf(b); const wa = c ? M.wa(c, M.reminderText(b)) : ''; return `<div class="li"><div class="av">${initials(c && c.name)}</div><div class="m" data-open="${b.id}" style="cursor:pointer"><b>${esc(c ? c.name : '')}</b><small>${esc([b.code, b.service, b.sdate && dayLabel(b.sdate)].filter(Boolean).join(' · '))}</small></div><div class="r"><b>${fmt(m.balance)}</b>${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">Remind</a>` : ''}</div></div>`; }).join('')}</div>`, `<small>${fmt(owed)} in total</small>`)}</div>` : ''}
    <div class="grid g2 mb">
      ${card('Follow-ups due', listOr(att.fus, fuLi, 'No follow-ups due.', 6), `<button class="more" data-go="followups">All</button>`)}
      ${card('Special days', special.length ? `<div class="list">${special.slice(0, 6).map(s => { const wa = M.wa(s.client, M.msgFor(s.occasion, s.client, s.who)); return `<div class="li"><span class="actv">${ic('gift')}</span><div class="m" data-open="${s.client.id}" style="cursor:pointer"><b>${esc(s.who)} · ${esc(s.occasion)}${s.age ? ' (' + s.age + ')' : ''}</b><small>${esc(s.client.name)} · ${s.days === 0 ? 'today' : s.days === 1 ? 'tomorrow' : 'in ' + s.days + ' days'}</small></div><div class="r">${wa && s.client.postday !== 'No' ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">Send wish</a>` : ''}</div></div>`; }).join('')}</div>` : `<p class="empty">No birthdays or anniversaries in the next ${S.specialDays} days.</p>`, `<small>next ${S.specialDays} days</small>`)}
    </div>
    <div class="grid g2 mb">
      ${card('Appointments', listOr(M.L('appt').filter(a => a.status === 'Scheduled' && a.date >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), apptLi, 'No appointments coming up.', 5), can('appt', true) ? `<button class="more" data-new="appt">Add</button>` : '')}
      ${card('Not contacted lately', listOr(cold, ({ c, s }) => `<div class="li"><div class="av">${initials(c.name)}</div><div class="m" data-open="${c.id}" style="cursor:pointer"><b>${esc(c.name)}</b><small>${s.since} days since last contact · ${esc(s.tier)}</small></div><div class="r">${M.wa(c, M.msgFor('Repeat booking', c)) ? `<a class="btn sm wa" href="${M.wa(c, M.msgFor('Repeat booking', c))}" target="_blank" rel="noopener">Say hello</a>` : ''}</div></div>`, `Everyone has heard from you in the last ${S.notContacted} days.`, 5))}
    </div>
    ${staffLoad.length ? `<div class="mb">${card('Team workload', `<div class="list">${staffLoad.map(x => `<div class="li"><div class="av">${initials(x.n)}</div><div class="m"><b>${esc(x.n)}</b><small>${x.jobs} open job${x.jobs === 1 ? '' : 's'} · ${x.tasks} open task${x.tasks === 1 ? '' : 's'}</small></div></div>`).join('')}</div>`)}</div>` : ''}
    <div class="quick">
      ${can('booking', true) ? `<button data-new="booking"><span class="ico i-purple">${ic('book')}</span>Add booking</button>` : ''}
      ${can('client', true) ? `<button data-new="client"><span class="ico i-blue">${ic('users')}</span>New client</button>` : ''}
      <button data-go="gallery"><span class="ico i-gold">${ic('gallery')}</span>View gallery</button>
      ${money() ? `<button data-go="invoices"><span class="ico i-red">${ic('inv')}</span>Create invoice</button>` : `<button data-new="task"><span class="ico i-navy">${ic('task')}</span>Add task</button>`}
      ${money() && can('booking', true) ? `<button data-askjob><span class="ico i-gold">✨</span>Ask about a job</button>` : ''}
    </div>`;
}

/* ==========================================================
   Bookings
   ========================================================== */
function bookings() {
  const t = today(), g = tabs.bk || 'active';
  const all = M.L('booking').slice();
  const groups = { active: b => [...EARLY, 'Confirmed', 'Rescheduled'].includes(b.status), enq: b => EARLY.includes(b.status), conf: b => ['Confirmed', 'Rescheduled'].includes(b.status), done: b => b.status === 'Completed', lost: b => ['Cancelled', 'Lost'].includes(b.status), all: () => true, board: () => true };
  const rows = all.filter(groups[g]).sort((a, b) => g === 'done' || g === 'all' || g === 'lost' ? String(b.sdate || b.edate).localeCompare(String(a.sdate || a.edate)) : String(a.sdate || '9999').localeCompare(String(b.sdate || '9999')));
  const cnt = k => all.filter(groups[k]).length;
  return `<div class="ph"><div><h1>Bookings</h1><p class="sub">${cnt('active')} active · ${cnt('enq')} waiting on a quote or deposit</p></div>${can('booking', true) ? `<div class="row">${money() ? `<button class="btn" data-askjob title="Paste a client's message: the assistant reads it and prices it from your rates">✨ Ask about a job</button>` : ''}<button class="btn" id="frommsg" title="Paste a client's WhatsApp message and the app fills in the booking">${ic('wa')}From a message</button><button class="btn pri" data-new="booking">${ic('plus')}New booking</button></div>` : ''}</div>
    ${tabBar('bk', [['board', 'Board'], ['active', `Active (${cnt('active')})`], ['enq', `Enquiries (${cnt('enq')})`], ['conf', `Confirmed (${cnt('conf')})`], ['done', `Completed (${cnt('done')})`], ['lost', 'Cancelled / lost'], ['all', 'All']], 'active')}
    ${g === 'board' ? boardHTML(all) : `<section class="card">${filt('bk', 'Search by client, code, service, place…')}
    ${rows.length ? `<div class="tw"><table><thead><tr><th>Client</th><th>Service</th><th>Shoot date</th><th>Status</th>${money() ? '<th class="n">Total</th><th>Payment</th>' : ''}<th>Staff</th></tr></thead><tbody>
      ${rows.map(b => { const m = M.money(b); return `<tr data-open="${b.id}" data-row="bk"><td><b>${esc(cname(b.client) || '—')}</b><small>${esc(b.code)}</small></td><td>${esc(b.service || '')}<small>${esc(b.package || '')}</small></td>
        <td>${esc(dayLabel(b.sdate) || '—')}<small>${esc([timeLabel(b.stime), b.loc].filter(Boolean).join(' · '))}</small></td><td>${chip(statusCls(b.status), b.status || '—')}</td>
        ${money() ? `<td class="n">${m.total ? fmt(m.total) : '—'}</td><td>${chip(statusCls(m.pstat), m.pstat)}${m.balance > 0 && m.paid ? `<small>${fmt(m.balance)} left</small>` : ''}</td>` : ''}<td>${esc(b.staff || '')}</td></tr>`; }).join('')}
    </tbody></table></div>` : '<p class="empty">No bookings here.</p>'}</section>`}`;
}
/** Pixsilos-style pipeline: one column per booking status, drag a card to move it. */
function boardHTML(all) {
  const t = today(), old = addDays(t, -60);
  const cols = M.lists['Booking Status'].filter(s => !['Cancelled', 'Lost'].includes(s));
  // Finished work drops off the board after 60 days so it stays readable.
  const live = all.filter(b => cols.includes(b.status || 'New Enquiry') && !(b.status === 'Completed' && String(b.sdate || b.edate) < old));
  const card2 = b => { const m = M.money(b); return `<button class="bcard" draggable="${can('booking')}" data-bid="${b.id}"><b>${esc(cname(b.client) || '—')}</b><small>${esc([b.service, b.sdate && dayLabel(b.sdate)].filter(Boolean).join(' · '))}</small>${money() && m.total ? `<small>${fmt(m.total)}${m.balance > 0 && m.paid ? ` · ${fmt(m.balance)} left` : m.paid >= m.total ? ' · paid' : ''}</small>` : ''}${b.qacc ? '<span class="bq">Quote accepted</span>' : b.qseen && !b.qacc ? '<span class="bq" style="background:#fdf1e6;color:#8a4b0f">Quote opened</span>' : ''}</button>`; };
  return `<p class="hint mb">${can('booking') ? 'Drag a card to another column to move it (moving to Confirmed makes the job). On a phone, open the booking and use “Move to”.' : 'Tap a card to open it.'}</p>
    <div class="board">${cols.map(s => { const l = live.filter(b => (b.status || 'New Enquiry') === s).sort((a, b) => String(a.sdate || '9').localeCompare(String(b.sdate || '9'))); return `<section class="bcol" data-st="${esc(s)}"><h3>${esc(s)} <small>${l.length}</small></h3>${l.map(card2).join('')}</section>`; }).join('')}</div>`;
}
/* ---------- paste a WhatsApp enquiry → a booking ready to quote (Lenslyst-style) ---------- */
async function fromMessage() {
  const { readEnquiry } = await import('./parse.js');
  const { liveCat } = await import('./catalog.js');
  // the booking-page packages at your saved prices (Settings → Rates); switched-off ones left out
  const CATS = liveCat(M.L('rate')).map(c => ({ ...c, pk: c.pk.filter(x => !x[4]), add: c.add.filter(x => !x[2]) }));
  open(`<div class="sh"><h2>Booking from a message</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">Paste the client's WhatsApp message. The app picks out the shoot, package, date, time, place, name and phone. You check it, then send the quote.</p>
    <label class="fld wide"><textarea id="fmt" rows="7" placeholder="e.g. Hi, I'm Ama. I want photos for my son's 5th birthday on 19th December at 2pm in Bolga, the signature package. 0241234567"></textarea></label>
    <div id="fmr" class="mb"></div><div class="fa"><button class="btn pri" id="fmgo" disabled>Make the booking</button></div>`, s => {
    let r = null;
    const read = () => {
      const txt = $('fmt').value.trim(); r = txt ? readEnquiry(txt, CATS) : null;
      const hit = r && r.phone ? findByPhone(M.L('client'), r.phone) : null;
      if (r) r.client = hit;
      const row = (l, v, warn) => `<div><span>${l}</span>${v ? esc(v) : `<em style="color:var(--mute)">${warn || 'not found'}</em>`}</div>`;
      $('fmr').innerHTML = r ? `<div class="det">${row('Shoot', r.cat ? r.cat.short : '')}${row('Package', r.pkg ? `${r.pkg} · ${fmt(r.price)}${r.guessedTier ? ' (most booked, no level named)' : ''}` : '')}${row('Extras', r.extras.map(x => x[0]).join(', '), 'none')}${row('Date', r.date && dayLabel(r.date, true))}${row('Time', r.time && timeLabel(r.time))}${row('Place', r.place)}${row('Express', r.express && `Within ${r.express.replace('h', ' hours')}`, 'standard')}${row('Client', hit ? `${hit.name} (already a client)` : [r.name, r.phone].filter(Boolean).join(' · '), 'new: you will pick or add them')}</div>` : '';
      $('fmgo').disabled = !r;
    };
    $('fmt').oninput = read;
    $('fmgo').onclick = async () => {
      let cid = r.client ? r.client.id : '';
      if (!cid && r.phone && r.name && await ask(`Add ${r.name} (${r.phone}) as a new client?`)) cid = M.add('client', { name: r.name, phone: r.phone, ctype: 'Individual', source: 'WhatsApp', pref: 'WhatsApp', active: 'Active', added: today() });
      const preset = { client: cid, service: r.cat ? r.cat.service : '', etype: r.cat ? r.cat.etype : '', package: r.pkg, pprice: r.price || '', sdate: r.date, stime: r.time, loc: r.place, express: r.express,
        extras: r.extras.reduce((n, x) => n + num(x[1]), 0) || '', depp: r.cat ? r.cat.dep : '', source: 'WhatsApp', status: 'New Enquiry', notes: (r.extras.length ? 'Extras: ' + r.extras.map(x => x[0]).join(', ') + '\n' : '') + 'Message: ' + $('fmt').value.trim().slice(0, 1500) };
      close();
      setTimeout(() => edit('booking', null, preset, async id => { if (id && await ask('Booking saved. Open the quotation to send it?')) docSheet('quotation', id); }), 150);
    };
  });
}
bookings.after = () => {
  const fm = $('frommsg'); if (fm) fm.onclick = fromMessage;
  document.querySelectorAll('.bcard').forEach(c => {
    c.onclick = () => go('booking', c.dataset.bid);
    c.ondragstart = e => { e.dataTransfer.setData('text/plain', c.dataset.bid); c.classList.add('drag'); };
    c.ondragend = () => c.classList.remove('drag');
  });
  document.querySelectorAll('.bcol').forEach(col => {
    col.ondragover = e => { e.preventDefault(); col.classList.add('over'); };
    col.ondragleave = () => col.classList.remove('over');
    col.ondrop = e => { e.preventDefault(); col.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'), b = M.booking(id); if (b && b.status !== col.dataset.st) quickSet(id, 'status', col.dataset.st); };
  });
};

/* The session's automatic messages, sent and coming (like Fotostudio's workflow timeline). */
function autoTimeline(b, j) {
  const a = (store.settings.system || {}).auto || {}, sd = b.sdate, t = today(), log = new Map(M.L('remlog').map(r => [r.key, r]));
  const add = (n, iso) => { if (!okDate(iso)) return ''; const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const qs = j ? M.L('quest').filter(q => q.job === j.id) : [], rd = Math.min(60, Math.max(3, +((store.settings.system || {}).reviewDays) || 7));
  const steps = [
    ...qs.flatMap(q => [7, 3].map(n => ['questA', `Questionnaire reminder (${n} days before)`, add(-n, sd), `quest:${q.id}:${n}`, q.status === 'Answered' ? 'Answered already' : ''])),
    ['shoot', 'Shoot reminder (day before)', add(-1, sd), `shoot:${b.id}:${sd}`],
    ['thanks', 'Thank-you (day after)', add(1, sd), `thanks:${b.id}:${sd}`],
    j && ['review', `Review request (${rd} days after delivery)`, j.delivered ? add(rd, j.delivered) : '', `review:${j.id}`, j.delivered ? '' : 'After the job is marked Delivered'],
  ].filter(Boolean);
  if (!sd) return '<p class="empty">Add the shoot date to schedule the reminders.</p>';
  return `<div class="list">${steps.map(([k, l, when, key, note]) => {
    const r = log.get(key), on = !!a[k];
    const st = r ? (r.error ? ['c-red', 'Failed'] : ['c-green', 'Sent ' + dayLabel(String(r.at).slice(0, 10))]) : note ? ['c-grey', note] : !on ? ['c-grey', 'Off'] : when && when < t ? ['c-grey', 'Missed'] : ['c-blue', when ? 'Scheduled ' + dayLabel(when) : 'Waiting'];
    return `<div class="li"><span class="actv">${ic(r ? 'check' : 'clock')}</span><div class="m"><b>${esc(l)}</b><small>${when ? esc(dayLabel(when, true)) : ''}</small></div>${chip(st[0], st[1])}</div>`;
  }).join('')}</div><p class="hint" style="margin-top:8px">Sent by SMS at 8am. Switch each one on in Settings → Automatic reminders.</p>`;
}
function bookingView() {
  const b = M.booking(arg);
  if (!b) return `<p class="empty">This booking was not found. <button class="more" data-go="bookings">Back to bookings</button></p>`;
  const c = M.clientOf(b), m = M.money(b), t = today();
  const j = M.jobByBooking.get(b.id);
  const pays = (M.payByBooking.get(b.id) || []).slice().sort((x, y) => String(y.date).localeCompare(String(x.date)));
  const fus = M.L('followup').filter(f => f.client === b.client && f.status !== 'Done' && f.status !== 'Cancelled');
  const step = nextStep(b, m, t);
  const statuses = M.lists['Booking Status'];
  const wa = c ? M.wa(c, `Hello ${(c.nick || c.name || '').split(' ')[0]}, `) : '';
  const D = (l, v) => v ? `<div><span>${l}</span>${esc(v)}</div>` : '';
  return `<div class="ph"><div><button class="more" data-go="bookings">← Bookings</button><h1>${esc(c ? c.name : 'Booking')} <small style="font-weight:500;color:var(--mute);font-size:15px">${esc(b.code)}</small></h1>
      <p class="sub">${esc([b.service, b.etype, b.package].filter(Boolean).join(' · '))}</p></div>
      <div class="row">${chip(statusCls(b.status), b.status || 'No status')}${can('booking') && b.sdate && !['Cancelled', 'Lost'].includes(b.status) ? `<button class="btn" data-plan="${b.id}">${ic('team')}${crewOf(b.plan).length ? 'Crew & gear plan' : 'Plan crew & gear'}</button>` : ''}${can('booking') ? `<button class="btn" data-edit="${b.id}">${ic('edit')}Edit</button>` : ''}</div></div>
    ${step ? `<div class="next">Next step: <b>${esc(step)}</b></div>` : ''}
    ${b.qsnap && quoteState(b) ? `<div class="next">${quoteState(b)} <button class="more" data-doc="quotation:${b.id}">Open quotation</button></div>` : ''}
    ${can('booking') ? `<div class="row mb"><label class="fld" style="flex-direction:row;align-items:center;gap:8px">Move to <select id="bst" style="width:auto">${statuses.map(s => `<option${s === b.status ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
      ${wa ? `<a class="btn wa sm" href="${wa}" target="_blank" rel="noopener">${ic('wa')}WhatsApp</a>` : ''}${c && m.balance > 0 && (store.settings.pay || {}).on ? `<a class="btn sm" href="${M.wa(c, M.sign(`Hello ${(c.nick || c.name || '').split(' ')[0]}, you can pay for ${b.code} here by MoMo or card:\n\n${publicLink('pay', b.id)}`))}" target="_blank" rel="noopener">${ic('money')}Payment link</a>` : ''}${c && c.phone ? `<a class="btn sm" href="tel:${esc(c.phone)}">${ic('phone')}Call</a>` : ''}</div>` : ''}
    <div class="grid g2 mb">
      ${card('Details', `<div class="det">${D('Client', c ? `${c.name} (${c.code})` : '')}${D('Phone', c && c.phone)}${D('Shoot date', b.sdate && dayLabel(b.sdate, true))}${D('Time', [timeLabel(b.stime), timeLabel(b.etime)].filter(Boolean).join(' – '))}${D('Location', b.loc)}${(v => v ? `<div class="venbox"><a href="${esc(mapLink(v))}" target="_blank" rel="noopener">${ic('pin')}Directions</a>${v.fee ? ` · Venue fee ${fmt(v.fee)}` : ''}${v.contact ? ` · ${esc(v.contact)}` : ''}${v.notes ? `<small>${esc(v.notes)}</small>` : ''}</div>` : '')(venueOf(b.loc))}
        ${customShow('booking', b, D)}${D('Client needs it by', b.ddate && dayLabel(b.ddate))}${D('Express editing', b.express && `Within ${b.express.replace('h', ' hours')}`)}${D('Quantity', num(b.qty) > 1 ? b.qty : '')}${D('Assigned staff', b.staff)}${D('Enquiry date', b.edate && dayLabel(b.edate))}${D('Source', b.source)}</div>
        ${b.notes ? `<p class="note" style="margin-top:10px">${esc(b.notes)}</p>` : ''}${c ? `<button class="more" data-go="client" data-arg="${c.id}">Open client →</button>` : ''}`)}
      ${money() ? card('Money', `<dl class="kv"><dt>Package</dt><dd>${fmt(m.pprice)}</dd>${num(b.extras) ? `<dt>Extras</dt><dd>${fmt(b.extras)}</dd>` : ''}${num(b.transport) ? `<dt>Transport</dt><dd>${fmt(b.transport)}</dd>` : ''}${m.express ? `<dt>Express</dt><dd>${fmt(m.express)}</dd>` : ''}${num(b.discount) ? `<dt>Discount${b.coupon ? ' (' + esc(b.coupon) + ')' : ''}</dt><dd>−${fmt(b.discount)}</dd>` : ''}
          <dt><b>Total</b></dt><dd class="big">${fmt(m.total)}</dd><dt>Deposit (${Math.round(m.depp * 100)}%)</dt><dd>${fmt(m.depReq)}</dd><dt>Paid</dt><dd>${fmt(m.paid)}</dd><dt><b>Balance</b></dt><dd class="big" style="color:${m.balance > 0 ? 'var(--red)' : 'var(--green)'}">${fmt(m.balance)}</dd></dl>
          <div class="bar"><i style="width:${m.total ? Math.min(100, m.paid / m.total * 100) : 0}%"></i></div>${chip(statusCls(m.pstat), m.pstat)}
          ${schedRows(b)}
          <div class="row" style="margin-top:12px">${can('payment', true) ? `<button class="btn pri sm" data-pay="${b.id}">${ic('money')}Record payment</button>` : ''}${can('booking', true) && m.balance > 0 ? `<button class="btn sm" id="kitb">${ic('gift')}Group kitty${b.kitty === 'Yes' ? ' ✓' : ''}</button>` : ''}${c && can('payment', true) && M.creditOf(c.id) > 0 && m.balance > 0 ? `<button class="btn sm" id="usecr">Use client credit (${fmt(Math.min(M.creditOf(c.id), m.balance))})</button>` : ''}${can('refund', true) && m.paid > 0 ? `<button class="btn sm" data-new="refund" data-preset='${esc(JSON.stringify({ booking: b.id }))}'>Refund / credit</button>` : ''}${can('booking', true) ? `<button class="btn sm" id="bestp">🧮 Best price</button>` : ''}<button class="btn sm" data-doc="quotation:${b.id}">${ic('inv')}Quotation</button><button class="btn sm" data-doc="invoice:${b.id}">${ic('inv')}Invoice</button>${can('booking') ? `<button class="btn sm" id="schb">${ic('cal')}Payment schedule</button>` : ''}
          ${m.balance > 0 && c ? `<a class="btn sm wa" href="${M.wa(c, M.reminderText(b))}" target="_blank" rel="noopener">Remind to pay</a>` : ''}</div>`) : ''}
    </div>
    <div class="grid g2 mb">
      ${money() ? card('Payments', pays.length ? `<div class="list">${pays.map(p => `<div class="li"><span class="actv">${ic('money')}</span><div class="m" data-open="${p.id}" style="cursor:pointer"><b>${fmt(p.amount)}</b><small>${esc([p.code, dayLabel(p.date), p.method, p.ref, p.recv].filter(Boolean).join(' · '))}</small></div><div class="r"><button class="btn sm" data-doc="receipt:${b.id}:${p.id}">Receipt</button></div></div>`).join('')}</div>` : '<p class="empty">No payments yet.</p>') : ''}
      ${card('Job', j ? `<div class="list">${jobLi(j)}</div>` : `<p class="empty">No job yet. A job is created when the booking is Confirmed.</p>${can('job', true) ? `<button class="btn sm" id="mkjob">Create job now</button>` : ''}`)}
      ${fus.length ? card('Open follow-ups', `<div class="list">${fus.map(fuLi).join('')}</div>`) : ''}
      ${card('Automatic messages', autoTimeline(b, j))}
    </div>
    <p class="sub">Last changed ${ago(b._at)}${b._by ? ' by ' + esc(store.who(b._by)) : ''}.</p>`;
}
/* Group kitty (Fotostudio's "kitty"): a link where friends and family pay part of this booking. */
function kittySheet(bid) {
  const b = M.get(bid), c = M.get(b.client), link = location.origin + location.pathname + '#kitty/' + bid;
  const kp = M.L('payment').filter(p => p.booking === bid && p.kname);
  open(`<div class="sh"><h2>Group kitty</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Share one link: friends and family each pay part of this booking online (MoMo or card), leave a message, and see the total grow. Good for surprise birthdays, weddings and baby showers.</p>
    <form class="form" id="ktf"><label class="fld"><span>Open the kitty</span><select name="kitty"><option${b.kitty === 'Yes' ? ' selected' : ''}>Yes</option><option${b.kitty !== 'Yes' ? ' selected' : ''}>No</option></select></label>
      <label class="fld"><span>Who is it for?</span><input name="kittyFor" value="${esc(b.kittyFor || (c ? c.nick || String(c.name || '').split(' ')[0] : ''))}" maxlength="60"></label>
      <label class="fld wide"><span>Title</span><input name="kittyTitle" value="${esc(b.kittyTitle || '')}" maxlength="100" placeholder="e.g. Ama's 30th birthday shoot"></label>
      <label class="fld wide"><span>Note for the givers (optional)</span><textarea name="kittyNote" rows="2" maxlength="500">${esc(b.kittyNote || '')}</textarea></label>
      ${kp.length ? `<p class="wide hint">${kp.length} gift${kp.length === 1 ? '' : 's'} so far: ${kp.map(p => esc(p.kname) + ' ' + fmt(p.amount)).join(', ')}</p>` : ''}
      <div class="wide shrlk"><input readonly value="${esc(link)}" aria-label="Kitty link"><button type="button" class="btn" id="ktcp">Copy</button></div>
      <div class="fa"><button type="button" class="btn" data-close>Close</button><button class="btn pri">Save</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
    $('ktcp').onclick = () => navigator.clipboard.writeText(link).then(() => toast('Kitty link copied', 'ok'), () => askText('Copy this link', link));
    $('ktf').onsubmit = e => { e.preventDefault(); const f = e.target; M.save('booking', bid, Object.fromEntries(['kitty', 'kittyFor', 'kittyTitle', 'kittyNote'].map(k => [k, f[k].value.trim()]))); toast(f.kitty.value === 'Yes' ? 'Kitty open: share the link' : 'Kitty closed', 'ok'); close(); render(); };
  });
}
bookingView.after = () => {
  const kb = $('kitb'); if (kb) kb.onclick = () => kittySheet(arg);
  const bp = $('bestp'); if (bp) bp.onclick = () => { const b = M.booking(arg); priceSheet({ M, open, close, toast, booking: b, client: M.clientOf(b), onUse: f => { M.save('booking', b.id, { ...f, depp: f.depp ? Math.round(f.depp * 100) : b.depp }); close(); toast('Price saved on the booking', 'ok'); render(); } }); };
  const s = $('bst'); if (s) s.onchange = () => quickSet(arg, 'status', s.value);
  const sb = $('schb'); if (sb) sb.onclick = () => schedSheet(arg);
  const uc = $('usecr'); if (uc) uc.onclick = async () => {
    const b = M.booking(arg), cr = M.creditOf(b.client), v = Math.min(cr, M.money(b).balance); if (!(v > 0)) return;
    if (!await ask(`Use ${fmt(v)} of ${cname(b.client)}'s credit (${fmt(cr)}) to pay this booking?`)) return;
    M.add('payment', { booking: b.id, date: today(), amount: Math.round(v * 100) / 100, method: 'Client credit', notes: 'Paid from client credit' });
    toast(`${fmt(v)} credit applied`, 'ok');
  };
  const mk = $('mkjob'); if (mk) mk.onclick = () => { const b = M.booking(arg); const id = M.ensureJob(b); if (id) toast('Job created', 'ok'); };
};

/* ==========================================================
   Clients
   ========================================================== */
function clients() {
  const t = today(), g = tabs.cl || 'all';
  let rows = M.L('client').map(c => ({ c, s: M.stats(c, t) }));
  if (g === 'vip') rows = rows.filter(x => x.s.tier.includes('VIP') || x.s.tier === 'Repeat Client');
  if (g === 'owing' && money()) rows = rows.filter(x => x.s.owed > 0);
  if (g === 'leads') rows = rows.filter(x => x.s.tier === 'Lead');
  if (g === 'inactive') rows = rows.filter(x => x.c.active === 'Inactive');
  if (g === 'yes') rows = rows.filter(x => x.c.updates === 'Yes');
  if (g === 'bmon') rows = rows.filter(x => String(x.c.bday || '').slice(5, 7) === t.slice(5, 7)).sort((a, b) => String(a.c.bday).slice(8).localeCompare(String(b.c.bday).slice(8)));
  if (g === 'best' && money()) return bestClients(rows, t);
  if (g !== 'bmon') rows.sort((a, b) => String(a.c.name).localeCompare(String(b.c.name)));
  return `<div class="ph"><div><h1>Clients</h1><p class="sub">${M.L('client').length} clients · ${M.L('client').filter(c => c.updates === 'Yes').length} said yes to offers</p></div><div class="row">${A() === 'admin' ? `<button class="btn" id="promob">${ic('bell')}Send a promo</button>` : ''}${can('client', true) ? `<button class="btn pri" data-new="client">${ic('plus')}New client</button>` : ''}</div></div>
    ${tabBar('cl', [['all', 'All'], money() && ['best', 'Best clients'], ['vip', 'VIP & repeat'], money() && ['owing', 'Owing'], ['leads', 'Leads'], ['yes', 'Said yes to offers'], ['bmon', 'Birthdays this month'], ['inactive', 'Inactive']].filter(Boolean), 'all')}
    <section class="card">${filt('cl', 'Search by name, phone, code, company…')}
    ${rows.length ? `<div class="list">${rows.map(({ c, s }) => `<button class="li" data-open="${c.id}" data-row="cl" data-find="${esc(c.phone + ' ' + c.wa + ' ' + c.email)}"><div class="av">${initials(c.name)}</div><div class="m"><b>${esc(c.name)}</b><small>${esc([c.code, c.phone, c.org, c.loc].filter(Boolean).join(' · '))}</small></div>
      <div class="r">${chip(s.tier.includes('VIP') ? 'c-purple' : s.tier === 'Repeat Client' ? 'c-blue' : s.tier === 'Lead' ? 'c-grey' : 'c-green', s.tier)}${money() && s.owed > 0 ? `<small style="color:var(--red)">${fmt(s.owed)} owed</small>` : ''}</div></button>`).join('')}</div>` : '<p class="empty">No clients here.</p>'}</section>`;
}

/* Best clients (Fotostudio-style): who spends most, who comes back, who has gone quiet. */
const clientSeg = (s, t) => !s.jobs ? '' : s.lastJob && daysBetween(s.lastJob, t) > 365 ? 'Sleeping' : s.jobs >= 2 ? 'Loyal' : 'One-off';
function bestClients(rows, t) {
  // a "shoot" is a booking that was paid for (or has a job), whether or not a job record exists
  const pays = M.L('payment'), paidB = new Set(pays.filter(p => p.booking && num(p.amount) > 0 && !p.refund).map(p => p.booking));
  const shootsOf = c => M.L('booking').filter(b => b.client === c.id && b.status !== 'Cancelled' && (paidB.has(b.id) || M.L('job').some(j => j.booking === b.id)));
  const seg = tabs.seg || 'all', all = rows.filter(x => x.s.spent > 0).map(x => { const sh = shootsOf(x.c), last = sh.map(b => b.sdate).filter(d => okDate(d) && d <= t).sort().pop() || x.s.lastJob || ''; const s = { ...x.s, jobs: Math.max(sh.length, x.s.jobs || 0, 1), lastJob: last }; return { ...x, s, g: clientSeg(s, t), avg: s.spent / s.jobs }; });
  const n = k => all.filter(x => x.g === k).length, tot = sum(all, x => x.s.spent);
  const list = all.filter(x => seg === 'all' || x.g === seg).sort((a, b) => b.s.spent - a.s.spent);
  const top10 = sum(all.slice().sort((a, b) => b.s.spent - a.s.spent).slice(0, Math.max(1, Math.ceil(all.length / 10))), x => x.s.spent);
  const hint = { Loyal: 'Two or more shoots, the last one within a year. Thank them: a loyalty code or first pick of mini-session times.', 'One-off': 'One shoot so far. A good time to offer the next session (family, anniversary, graduation).', Sleeping: 'No shoot for over a year. Send a "we miss you" campaign or a special offer.' }[seg] || `Your top 10% of clients brought in ${tot ? Math.round(top10 / tot * 100) : 0}% of client money.`;
  return `<div class="ph"><div><h1>Best clients</h1><p class="sub">${all.length} paying clients · ${fmt(tot)} in all · ${fmt(all.length ? Math.round(tot / sum(all, x => x.s.jobs || 1)) : 0)} average sale</p></div><div class="row"><button class="btn" data-tab="cl:all">← All clients</button></div></div>
    <div class="tabs" role="group" aria-label="Groups">${[['all', `All (${all.length})`], ['Loyal', `💜 Loyal (${n('Loyal')})`], ['One-off', `One-off (${n('One-off')})`], ['Sleeping', `😴 Sleeping (${n('Sleeping')})`]].map(([k, l]) => `<button data-tab="seg:${k}" aria-pressed="${seg === k}">${l}</button>`).join('')}</div>
    <p class="hint" style="margin:8px 0 12px">${esc(hint)}</p>
    <section class="card">${list.length ? `<div class="tw"><table><thead><tr><th>#</th><th>Client</th><th>Group</th><th class="n">Shoots</th><th class="n">Spent</th><th class="n">Average</th><th>Last shoot</th></tr></thead><tbody>
      ${list.map((x, i) => `<tr data-open="${x.c.id}"><td>${i + 1}</td><td><b>${esc(x.c.name)}</b></td><td>${chip(x.g === 'Loyal' ? 'c-purple' : x.g === 'Sleeping' ? 'c-grey' : 'c-blue', x.g)}</td><td class="n">${x.s.jobs}</td><td class="n">${fmt(x.s.spent)}</td><td class="n">${fmt(Math.round(x.avg))}</td><td>${x.s.lastJob ? esc(dayLabel(x.s.lastJob)) : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No clients in this group.</p>'}</section>`;
}
function clientView() {
  const c = M.client(arg); if (!c) return `<p class="empty">Client not found. <button class="more" data-go="clients">Back</button></p>`;
  const t = today(), s = M.stats(c, t);
  const bks = M.L('booking').filter(b => b.client === c.id).sort((a, b) => String(b.sdate || b.edate).localeCompare(String(a.sdate || a.edate)));
  const dates = M.L('date').filter(d => d.client === c.id);
  const fus = M.L('followup').filter(f => f.client === c.id).sort((a, b) => String(b.due).localeCompare(String(a.due)));
  const sp = specialDays([c], dates, t, 366);
  const D = (l, v) => v ? `<div><span>${l}</span>${esc(v)}</div>` : '';
  const wa = M.wa(c, `Hello ${(c.nick || c.name || '').split(' ')[0]}, `);
  const gl = M.L('gallery').filter(g => g.client === c.id).sort((x, y) => String(y.date || y._at).localeCompare(String(x.date || x._at)));
  const g0 = gl.find(g => g.cover), pic = c.photo ? imgSrc(c.photo) : g0 ? thumb(g0.cover, 1400) : '';
  const ed = can('client'), pen = ed ? `<button class="cpen" data-edit="${c.id}" aria-label="Edit">${ic('edit')}</button>` : '';
  const R = (icon, l, v) => v ? `<div class="cprow"><span class="cpi">${ic(icon)}</span><div><small>${l}</small><b>${esc(v)}</b></div>${pen}</div>` : '';
  const tags = [c.ctype, c.org, s.tier, c.source, ...String(c.wants || '').split(/[,;]/)].map(x => String(x || '').trim()).filter(Boolean).filter((x, i, l) => l.indexOf(x) === i).slice(0, 8);
  const mail = c.email ? `mailto:${encodeURIComponent(c.email)}` : '';
  const wchat = M.L('waconv').find(x => x.client === c.id);
  const act = [c.phone && `<a class="cpb" href="tel:${esc(c.phone)}" title="Call">${ic('phone')}</a>`, wchat && `<button class="cpb" data-go="whatsapp" data-arg="${wchat.id}" title="WhatsApp chat">${ic('wa')}</button>`, wa && `<a class="cpb wa" href="${wa}" target="_blank" rel="noopener" title="WhatsApp">${ic('wa')}</a>`, mail && `<a class="cpb" href="${mail}" title="Email">${ic('mail')}</a>`,
    can('booking', true) && `<button class="cpb" data-new="booking" data-preset='${esc(JSON.stringify({ client: c.id }))}' title="New booking">${ic('book')}</button>`, can('followup', true) && `<button class="cpb" data-new="followup" data-preset='${esc(JSON.stringify({ client: c.id }))}' title="Follow-up">${ic('follow')}</button>`,
    can('date', true) && `<button class="cpb" data-new="date" data-preset='${esc(JSON.stringify({ client: c.id }))}' title="Important date">${ic('gift')}</button>`].filter(Boolean).join('');
  const ST = (icon, cls, l, v, small) => `<div class="cpst"><span class="ico ${cls}">${ic(icon)}</span><div><small>${l}</small><b${small ? ' style="font-size:16px"' : ''}>${v}</b></div></div>`;
  const yes = v => v ? `<b class="${/^yes/i.test(v) ? 'ok' : /^no/i.test(v) ? 'no' : ''}">${esc(v)}</b>` : '<b>Not asked</b>';
  return `<div class="ph"><div><button class="more" data-go="clients">← Clients</button></div><div class="row">${chip(s.tier.includes('VIP') ? 'c-purple' : 'c-blue', s.tier)}${c.acct ? chip('c-green', `🌐 Website account (${esc(String(c.acct).split(',').map(x => x === 'google' ? 'Google' : 'phone').join(' + '))})`) : ''}${can('client') || c.ptok ? `<button class="btn" id="cportal" data-cid="${c.id}">${ic('link')}Client portal</button>` : ''}${ed ? `<button class="btn" data-edit="${c.id}">${ic('edit')}Edit</button>` : ''}</div></div>
    ${leadBox(c)}
    ${(() => { const r = crmList().find(x => x.c.id === c.id); return r ? `<button class="crmline mb" data-crmone="${c.id}"><span class="crme">${crmCat(r.x.cat, crmCustom())[1]}</span><span><b>${esc(crmCat(r.x.cat, crmCustom())[2])}</b> · score ${r.x.score}/100, ${esc(r.x.band.toLowerCase())}<small>${esc(r.x.why[0] || agoTxt(r.x.days))}</small></span></button>` : ''; })()}
    <div class="cpro mb">
      <section class="card cpcard">
        <div class="cphd"><h2>Profile details</h2><small class="sub">${esc(c.code)}</small></div>
        <div class="cpav"${pic ? ` style="background-image:url('${esc(pic)}')"` : ''}>${pic ? '' : esc(initials(c.name))}</div>
        <h1 class="cpname">${esc(c.nick && c.nick !== c.name ? c.nick : c.name)}</h1><p class="sub cpsub">${esc([c.ctype, c.org].filter(Boolean).join(' · ') || 'Client')}</p>
        <div class="cpact">${act}</div>
        ${tags.length ? `<div class="cptags">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
        <h3 class="cph3">Detailed information</h3>
        ${R('users', 'Full name', c.name)}${R('phone', 'Phone number', c.phone)}${R('wa', 'WhatsApp', c.wa)}${R('mail', 'Email', c.email)}${R('pin', 'Town', c.loc)}${R('follow', 'Preferred contact', c.pref)}${R('tag', 'Found us through', c.source)}${R('clock', 'Client since', c.added && dayLabel(c.added))}${R('users', 'Knows us as', c.knows)}${R('clock', 'Known us for', c.since)}
        ${customShow('client', c, (l, v) => R('task', l, v))}${loyaltyBox(c)}
      </section>
      <section class="cphero"${pic ? ` style="background-image:url('${esc(pic)}')"` : ''}>${pic ? '' : `<span class="cpbig">${esc(initials(c.name))}</span>`}
        <div class="cphov"><small>${g0 && !c.photo ? 'Latest gallery' : 'Client'}</small><b>${esc(g0 && !c.photo ? g0.title || '' : c.name)}</b>${g0 && !c.photo ? `<button class="btn sm" data-go="gal" data-arg="${g0.id}">Open gallery</button>` : ''}${!pic && ed ? `<button class="btn sm" data-edit="${c.id}">Add a profile photo</button>` : ''}</div>
      </section>
      <section class="cpside">
        <div class="card"><h2>At a glance</h2>${ST('book', 'i-purple', 'Bookings', s.bookings)}${ST('work', 'i-blue', 'Jobs done', s.jobs)}${ST('gallery', 'i-purple', 'Galleries', gl.length)}${money() ? ST('money', 'i-green', 'Total spent', fmt(s.spent)) + ST('inv', 'i-red', 'Owes', fmt(s.owed)) : ''}${ST('clock', 'i-gold', 'Last contact', s.lastContact ? esc(dayLabel(s.lastContact)) : '—', 1)}</div>
        <div class="card"><h2>Permissions</h2><div class="cpperm"><div><small>May share their photos</small>${yes(c.postwork)}</div><div><small>Special-day posts</small>${yes(c.postday)}</div><div><small>Messages agreed</small>${yes(c.updates)}</div><div><small>Status</small><b>${esc(c.active || 'Active')}</b></div></div></div>
      </section>
    </div>
    ${c.notes || c.stfnote ? `<section class="card mb"><h2>Notes</h2>${c.notes ? `<p class="note">${esc(c.notes)}</p>` : ''}${c.stfnote ? `<p class="hint" style="margin-top:8px">From the Stay in Touch form: ${esc(c.stfnote)}</p>` : ''}</section>` : ''}
    ${gl.length ? `<h2 class="sect2">Galleries <small class="sub">${gl.length}</small></h2><div class="grid g3 gg mb">${gl.map(galCard).join('')}</div>` : ''}
    <div class="grid g2 mb">
      ${card('Special days', sp.length ? `<div class="list">${sp.map(x => `<div class="li"><span class="actv">${ic('gift')}</span><div class="m"><b>${esc(x.occasion)}${x.age ? ' (' + x.age + ')' : ''}</b><small>${esc(x.who)} · ${esc(dayLabel(x.date))} · in ${x.days} days</small></div><div class="r">${x.id ? `<button class="btn sm" data-edit="${x.id}">Edit</button>` : ''}</div></div>`).join('')}</div>` : '<p class="empty">No birthdays or anniversaries saved.</p>')}
      ${card('Bookings', listOr(bks, b => bookingLi(b), 'No bookings yet.'))}
    </div>
    <div class="grid g2 mb">
      ${card('Follow-ups', listOr(fus, fuLi, 'No follow-ups.'))}
    </div>`;
}
/* The client's private portal link (#me/<token>), made the first time it is needed. */
function portalSheet(cid) {
  let c = M.get(cid); if (!c) return;
  if (!c.ptok) { const a = new Uint8Array(16); crypto.getRandomValues(a); M.save('client', cid, { ptok: [...a].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 28) }); c = M.get(cid); }
  const link = location.origin + location.pathname + '#me/' + c.ptok, msg = M.sign(`Hello ${c.nick || String(c.name || '').split(' ')[0]}, here is your personal page with ${M.biz.name || 'us'}: your bookings, payments, documents and photos in one place.

${link}

Please keep it private.`);
  open(`<div class="sh"><h2>Client portal · ${esc(c.name)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">One private link where ${esc(c.nick || c.name)} sees their bookings, what is paid and owed (with the pay button), quotes, contracts and questionnaires to finish, their galleries and loyalty points.</p>
    <div class="shrlk"><input readonly value="${esc(link)}" aria-label="Portal link"><button class="btn" id="cpcopy">Copy</button></div>
    <div class="fa"><button class="btn l del" id="cpnew">New link (old one stops working)</button><a class="btn" href="${link}" target="_blank" rel="noopener">${ic('eye')}Open</a>${M.wa(c, msg) ? `<a class="btn wa" href="${M.wa(c, msg)}" target="_blank" rel="noopener">${ic('wa')}Send on WhatsApp</a>` : ''}</div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('cpcopy').onclick = () => navigator.clipboard.writeText(link).then(() => toast('Copied', 'ok'), () => askText('Copy this link', link));
    $('cpnew').onclick = async () => { if (!await ask('Make a new link? The old link will stop working.')) return; M.save('client', cid, { ptok: '' }); close(); setTimeout(() => portalSheet(cid), 150); };
  });
}
/* Loyalty points and referrals (like Fotostudio's loyalty programme). */
function loyaltyBox(c) {
  const L = loyalty(c, { payments: M.L('payment'), bookings: M.L('booking'), S: M.S }), link = location.origin + location.pathname + '#ref/' + c.code;
  return `<h3 class="cph3">Loyalty</h3><div class="lybox"><b>${L.total}</b> points${L.worth ? ` · worth ${fmt(L.worth)}` : ''}<small>${L.earned} from payments · ${L.ref} from ${L.friends} friend${L.friends === 1 ? '' : 's'} referred${L.used ? ` · ${L.used} used` : ''}</small>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" id="lyref" data-link="${esc(link)}">${ic('link')}Referral link</button>${L.total >= 100 && can('coupon', true) ? `<button class="btn sm" id="lyuse" data-cid="${c.id}">${ic('gift')}Use ${Math.floor(L.total / 100) * 100} points</button>` : ''}</div></div>`;
}
function loyaltyWire() {
  const r = $('lyref'); if (r) r.onclick = () => navigator.clipboard.writeText(r.dataset.link).then(() => toast('Referral link copied: friends who book with it earn this client points', 'ok'), () => askText('Copy this link', r.dataset.link));
  const u = $('lyuse'); if (u) u.onclick = async () => {
    const c = M.get(u.dataset.cid), L = loyalty(c, { payments: M.L('payment'), bookings: M.L('booking'), S: M.S }), pts = Math.floor(L.total / 100) * 100, val = pts / 100 * L.val;
    if (!pts || !await ask(`Turn ${pts} points into a ${fmt(val)} discount code for ${c.name}?`)) return;
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = 'PTS-' + [...crypto.getRandomValues(new Uint8Array(5))].map(x => A[x % A.length]).join('');
    M.add('coupon', { ccode: code, type: 'amt', value: val, where: 'all', max: 1, uses: 0, active: 'Yes', notes: `${pts} loyalty points of ${c.name}` });
    M.save('client', c.id, { ptsUsed: num(c.ptsUsed) + pts });
    navigator.clipboard.writeText(code).catch(() => {}); toast(`Code ${code} made (${fmt(val)} off) and copied`, 'ok'); render();
  };
}
clientView.after = () => {
  document.querySelectorAll("[data-crmone]").forEach(b => b.onclick = () => crmSheet(b.dataset.crmone));
  loyaltyWire();
  { const lc = M.client(arg); if (lc) leadBoxWire(lc); }
  const cp = $('cportal'); if (cp) cp.onclick = () => portalSheet(cp.dataset.cid);
  document.querySelectorAll('[data-gpick]').forEach(b => b.hidden = true);
  document.querySelectorAll('[data-gmenu]').forEach(d => d.onclick = e => { e.stopPropagation(); galMenu(d, d.dataset.gmenu); });
  document.querySelectorAll('.gcard [data-copy]').forEach(b => b.onclick = e => { e.stopPropagation(); navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Gallery link copied', 'ok'), () => askText('Gallery link', b.dataset.copy)); });
};

/* ==========================================================
   Jobs & tasks ("Work")
   ========================================================== */
function work() {
  const g = tabs.wk || 'jobs', me = store.me.name, t = today();
  const head = `<div class="ph"><div><h1>Jobs & tasks</h1><p class="sub">From shoot to delivery</p></div><div class="row">${can('task', true) ? `<button class="btn" data-new="task">${ic('plus')}Task</button>` : ''}${can('job', true) ? `<button class="btn pri" data-new="job">${ic('plus')}Job</button>` : ''}</div></div>
    ${tabBar('wk', [['jobs', 'Open jobs'], ['mine', 'My tasks'], ['tasks', 'All tasks'], ['done', 'Delivered']], 'jobs')}`;
  if (g === 'jobs' || g === 'done') {
    const js = M.L('job').filter(j => g === 'done' ? JOB_DONE.includes(j.status) : !JOB_DONE.includes(j.status)).map(j => ({ j, d: M.jobDue(j) })).sort((a, b) => g === 'done' ? String(b.d).localeCompare(String(a.d)) : String(a.d || '9').localeCompare(String(b.d || '9'))).map(x => x.j);
    return head + `<section class="card">${filt('job', 'Search jobs…')}${listOr(js, jobLi, 'No jobs here.')}</section>`;
  }
  if (g === 'mine') { tabs.wk = 'jobs'; setTimeout(() => go('mytasks')); return head; }
  const ts = M.L('task').sort((a, b) => (taskDone(a) - taskDone(b)) || String(a.due || '9').localeCompare(String(b.due || '9')));
  return head + `<section class="card">${filt('task', 'Search tasks…')}${listOr(ts, taskLi, g === 'mine' ? 'Nothing assigned to you.' : 'No tasks yet.')}</section>`;
}

function jobView() {
  const j = M.job(arg); if (!j) return `<p class="empty">Job not found. <button class="more" data-go="work">Back</button></p>`;
  const b = M.booking(j.booking), c = M.clientOf(b), due = M.jobDue(j), st = dueState(due, JOB_DONE.includes(j.status), today(), M.S.dueSoon);
  const ts = M.L('task').filter(x => x.job === j.id).sort((a, b2) => String(a.due || '9').localeCompare(String(b2.due || '9')));
  const flow = M.lists['Job Status'];
  const D = (l, v) => v ? `<div><span>${l}</span>${esc(v)}</div>` : '';
  const cts = M.contractsFor(j.id), qns = M.questsFor(j.id), ct = cts.find(x => x.status !== 'Void');
  const share = c && j.link ? M.wa(c, M.sign(`Hello ${(c.nick || c.name || '').split(' ')[0]}, your ${b.service || 'photos'} ${b.service && /video/i.test(b.service) ? 'is' : 'are'} ready! 🎉\n\n${j.link}\n\nThank you for choosing ${M.biz.name || 'jOsei Media Hub'}.`)) : '';
  return `<div class="ph"><div><button class="more" data-go="work">← Jobs</button><h1>${esc(c ? c.name : j.code)} <small style="font-weight:500;color:var(--mute);font-size:15px">${esc(j.code)}</small></h1><p class="sub">${esc([b && b.service, b && b.package].filter(Boolean).join(' · '))}</p></div>
    <div class="row">${chip(statusCls(j.status), j.status)}${stateChip(st)}${ct ? chip(ctCls(ct.status), 'Contract ' + ct.status.toLowerCase()) : ''}${can('job') ? `<button class="btn" data-edit="${j.id}">${ic('edit')}Edit</button>` : ''}</div></div>
    ${can('job') ? `<div class="tabs" role="group" aria-label="Move job">${flow.map(s => `<button data-set="${j.id}|status|${esc(s)}" aria-pressed="${s === j.status}">${esc(s)}</button>`).join('')}</div>` : ''}
    <div class="grid g2 mb">
      ${card('Details', `<div class="det">${D('Booking', b && b.code)}${D('Shoot date', b && b.sdate && dayLabel(b.sdate, true))}${D('Delivery due', due && dayLabel(due, true))}${D('Priority', j.prio)}${D('Photographer', j.photog)}${D('Videographer', j.videog)}${D('Editor', j.editor)}${D('Contract', ct ? `${ct.code} · ${ct.status}` : 'None yet')}${D('Questionnaire', qns.length ? qns.map(q => `${q.title}: ${q.status}`).join(', ') : '')}</div>
        ${j.link ? `<p style="margin-top:10px"><a href="${esc(safeUrl(j.link))}" target="_blank" rel="noopener">${ic('link')} Delivery link</a></p>` : ''}${j.notes ? `<p class="note">${esc(j.notes)}</p>` : ''}
        <div class="row" style="margin-top:10px">${b ? `<button class="btn sm" data-go="booking" data-arg="${b.id}">Open booking</button>` : ''}${share ? `<a class="btn sm wa" href="${share}" target="_blank" rel="noopener">Send link to client</a>` : ''}${c && ['Delivered', 'Closed'].includes(j.status) && !M.L('review').some(r => r.job === j.id) ? `<a class="btn sm" href="${M.wa(c, M.reviewAsk(j))}" target="_blank" rel="noopener">${ic('star')}Ask for a review</a>` : ''}</div>`)}
      ${card('Tasks', listOr(ts, taskLi, 'No tasks for this job yet.'), can('task', true) ? `<button class="more" data-new="task" data-preset='${esc(JSON.stringify({ job: j.id }))}'>+ Add task</button>` : '')}
    </div>
    <div class="grid g2 mb">
      ${card('Contract', listOr(cts, ctLi, 'No contract yet. Make one from your template and send it to sign online.'), can('contract', true) ? `<button class="more" id="newct">+ New contract</button>` : '')}
      ${card('Questionnaires', qns.length ? `<div class="list">${qns.map(qnLi).join('')}</div>${qns.filter(q => q.status === 'Answered').map(q => `<h3 style="margin:14px 0 4px;font-size:14px">${esc(q.title)} <small class="hint">answered ${esc(q.answered ? dayLabel(q.answered.slice(0, 10)) : '')}</small></h3>${qaList(q)}`).join('')}` : '<p class="empty">No questionnaire sent yet.</p>', can('quest', true) ? `<button class="more" id="newqn">+ Send questionnaire</button>` : '')}
    </div>`;
}

jobView.after = () => {
  const n1 = $('newct'); if (n1) n1.onclick = () => newContract(arg);
  const n2 = $('newqn'); if (n2) n2.onclick = () => newQuest(arg);
};

/* ==========================================================
   Tasks: one task (steps, timer, comments, history) and My tasks
   ========================================================== */
const office = () => ['admin', 'secretary'].includes(A());
const whenAt = iso => iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
function taskStep(id, act, note = '') {
  const x = M.get(id); if (!x) return;
  if (!can('task')) return toast("Your role can't change tasks.", 'error');
  M.save('task', id, taskAct(x, act, { by: store.me.name, note }));
  toast({ ack: 'Marked as seen', start: 'Started. The timer is running.', resume: 'Timer running again', pause: 'Paused', submit: 'Sent for approval', complete: 'Task complete', approve: 'Approved', correct: 'Sent back for corrections', cancel: 'Task cancelled', reopen: 'Task reopened' }[act] || 'Saved', 'ok');
}
function taskSheet(id) {
  const x = M.get(id); if (!x) return toast('That task was deleted.', 'error');
  const me = store.me.name, s2 = shownStatus(x), acts = can('task') ? taskActions(x, me, office()) : [];
  const j = M.job(x.job), b = j && M.booking(j.booking), secs = worked(x), running = !!(x.timer && x.timer.from);
  const D = (l, v) => v ? `<div><span>${l}</span>${esc(v)}</div>` : '';
  const others = people(x).filter(n => n !== x.who);
  const canProg = can('task') && !taskDone(x) && (isMine(x, me) || office());
  open(`<div class="sh"><h2>${esc(taskLabel(x))}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="row mb">${chip(TASK_CLS[s2] || '', s2)}${x.prio && x.prio !== 'Normal' ? chip(x.prio === 'Urgent' ? 'c-red' : 'c-amber', x.prio) : ''}${running ? chip('c-purple', '⏱ timer running') : ''}<small class="hint">${esc(x.code || '')}</small></div>
    ${x.fix && tStatus(x) === 'Needs Correction' ? `<p class="note"><b>Corrections asked:</b> ${esc(x.fix)}</p>` : ''}
    ${acts.length ? `<div class="row mb">${acts.map(a => `<button class="btn${['start', 'resume', 'complete', 'approve', 'submit', 'ack'].includes(a) ? ' pri' : a === 'cancel' ? ' del' : ''}" data-tact="${a}">${ACT_LABEL[a]}</button>`).join('')}</div>` : ''}
    ${canProg ? `<label class="fld mb"><span>Progress: <b id="tpv">${num(x.progress)}%</b></span><input type="range" id="tprog" min="0" max="100" step="10" value="${num(x.progress)}"></label>` : num(x.progress) ? `<span class="tbar mb"><i style="width:${num(x.progress)}%"></i></span>` : ''}
    <div class="det">${D('Type', x.task)}${D('Lead', x.who)}${D('Also on it', others.join(', '))}${D('Given by', x.by)}${D('Given on', x.given && dayLabel(x.given))}${D('Start', x.start && dayLabel(x.start))}${D('Due', x.due && dayLabel(x.due, true) + (x.dtime ? ' by ' + timeLabel(x.dtime) : ''))}${D('Estimated', x.est ? x.est + ' h' : '')}${D('Time worked', secs ? hm(secs) + (running ? ' so far' : '') : '')}${D('Job', j && `${j.code}${b ? ' · ' + cname(b.client) : ''}`)}${D('Location', x.loc)}${D('Equipment needed', x.gear)}${D('Needs approval', x.approve === 'Yes' ? 'Yes' : '')}${D('Approved by', x.okby)}${D('Seen by', Object.keys(x.ack || {}).join(', '))}</div>
    ${x.desc ? `<p class="note" style="white-space:pre-wrap"><b>Instructions</b><br>${esc(x.desc)}</p>` : ''}
    ${x.refs ? `<p class="note" style="white-space:pre-wrap"><b>References</b><br>${esc(x.refs)}</p>` : ''}
    ${x.link ? `<p style="margin:10px 0"><a href="${esc(safeUrl(x.link))}" target="_blank" rel="noopener">${ic('link')} Files</a>${x.storage ? ` <small class="hint">· ${esc(x.storage)}</small>` : ''}</p>` : ''}
    <h3 class="tsub">Comments</h3>
    <div class="tcom">${(x.comments || []).map(c => `<div><b>${esc(c.by)}</b> <small>${esc(whenAt(c.at))}</small><p>${esc(c.text)}</p></div>`).join('') || '<p class="hint">No comments yet.</p>'}</div>
    ${can('task') ? `<div class="row" style="margin-top:8px"><input id="tcin" placeholder="Write a comment or question…" style="flex:1;min-width:0" aria-label="Comment"><button class="btn" id="tcgo">Send</button></div>` : ''}
    ${(x.log || []).length ? `<details style="margin-top:14px"><summary>History (${x.log.length})</summary><div class="tlog">${[...x.log].reverse().map(h => `<div><small>${esc(whenAt(h.at))}</small> <b>${esc(h.by || '')}</b> ${esc(h.text)}</div>`).join('')}</div></details>` : ''}
    <div class="fa">${j ? `<button class="btn l" data-go="job" data-arg="${j.id}">Open job</button>` : ''}${can('task') ? `<button class="btn" id="tedit">${ic('edit')}Edit</button>` : ''}<button class="btn" data-close>Close</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b2 => b2.onclick = close);
    wire(sh);
    sh.querySelectorAll('[data-tact]').forEach(btn => btn.onclick = async () => {
      const a = btn.dataset.tact; let note = '';
      if (a === 'correct') { note = await askText('What needs correcting?'); if (note === null || note === undefined) return; }
      if (a === 'cancel' && !await ask('Cancel this task? Everyone on it is told.')) return;
      taskStep(id, a, note); taskSheet(id);
    });
    const r = $('tprog'); if (r) { r.oninput = () => { $('tpv').textContent = r.value + '%'; }; r.onchange = () => { M.save('task', id, { progress: +r.value }); toast(`Progress ${r.value}%`, 'ok'); }; }
    const send = () => { const t = $('tcin').value.trim(); if (!t) return; M.save('task', id, addComment(M.get(id), { by: store.me.name, text: t })); taskSheet(id); };
    const go2 = $('tcgo'); if (go2) { go2.onclick = send; $('tcin').onkeydown = e => { if (e.key === 'Enter') send(); }; }
    const te = $('tedit'); if (te) te.onclick = () => edit('task', id, {}, () => taskSheet(id));
  });
}

function myTasksView() {
  const me = store.me.name, t = today(), now = localNow();
  const who = office() ? (tabs.mtwho || me) : me, g = tabs.mt || 'today', vw = tabs.mtv || 'list';
  const mine = M.L('task').filter(x => who === '*' || isMine(x, who));
  const live = mine.filter(x => !taskDone(x)), byDue = (a, b) => String((a.due || '9') + (a.dtime || '')).localeCompare(String((b.due || '9') + (b.dtime || '')));
  const late = live.filter(x => isOverdue(x, now)).sort(byDue);
  const appr = live.filter(x => tStatus(x) === 'Awaiting Approval').sort(byDue);
  const rest = live.filter(x => !isOverdue(x, now) && tStatus(x) !== 'Awaiting Approval');
  const todayL = rest.filter(x => !x.due || x.due <= t || ['In Progress', 'Paused', 'Needs Correction'].includes(tStatus(x))).sort(byDue);
  const soon = rest.filter(x => !todayL.includes(x)).sort(byDue);
  const done = mine.filter(taskDone).sort((a, b) => String(b.done || '').localeCompare(String(a.done || ''))).slice(0, 60);
  const G = { today: [...late, ...todayL], upcoming: soon, overdue: late, approval: appr, done };
  const n = l => l.length ? ` <small>${l.length}</small>` : '';
  const ppl = [['', me + ' (me)'], ['*', 'Everyone'], ...M.staffNames().filter(x => x !== me).map(x => [x, x])];
  const head = `<div class="ph"><div><h1>${who === me ? 'My tasks' : who === '*' ? 'Everyone’s tasks' : esc(who) + '’s tasks'}</h1><p class="sub">${live.length} open · ${late.length} overdue · ${todayL.length} more for today</p></div>
    <div class="row">${office() ? `<select id="mtwho" aria-label="Whose tasks">${ppl.map(([v, l]) => `<option value="${esc(v)}"${(v || me) === who ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}${can('task', true) ? `<button class="btn pri" data-new="task"${who !== '*' && who !== me ? ` data-preset='${esc(JSON.stringify({ who }))}'` : ''}>${ic('plus')}Task</button>` : ''}</div></div>
    <div class="seg mb" role="group" aria-label="View" style="max-width:340px">${[['list', 'List'], ['board', 'Board'], ['cal', 'Week']].map(([v, l]) => `<button data-tab="mtv:${v}" aria-pressed="${vw === v}">${l}</button>`).join('')}</div>`;
  if (vw === 'board') {
    const cols = TASK_FLOW.filter(s => s !== 'Cancelled'), old = addDays(t, -14);
    const card2 = x => { const s2 = shownStatus(x, now); return `<button class="bcard" data-open="${x.id}" style="cursor:pointer"><b>${esc(taskLabel(x))}</b><small>${esc([people(x).join(', '), x.due && 'due ' + dayLabel(x.due)].filter(Boolean).join(' · '))}</small>${s2 === 'Overdue' ? '<span class="bq" style="background:#fdecea;color:#9b1c1c">Overdue</span>' : ''}${num(x.progress) && !taskDone(x) ? `<span class="tbar"><i style="width:${num(x.progress)}%"></i></span>` : ''}</button>`; };
    return head + `<div class="board">${cols.map(s => { const l = mine.filter(x => tStatus(x) === s && !(s === 'Completed' && String(x.done || '') < old)).sort(byDue); return `<section class="bcol"><h3>${esc(s)} <small>${l.length}</small></h3>${l.map(card2).join('')}</section>`; }).join('')}</div>`;
  }
  if (vw === 'cal') {
    const off = +(tabs.mtwk || 0), w0 = addDays(weekStart(t), off * 7), days = [...Array(7)].map((_, i) => addDays(w0, i));
    const on = d => mine.filter(x => x.due === d || (!x.due && x.start === d)).sort(byDue);
    return head + `<div class="row mb"><button class="btn sm" data-tab="mtwk:${off - 1}">← Week before</button><button class="btn sm" data-tab="mtwk:0">This week</button><button class="btn sm" data-tab="mtwk:${off + 1}">Next week →</button></div>
      <div class="tweek">${days.map(d => `<section class="${d === t ? 'now' : ''}"><h3>${esc(dayLabel(d))}</h3>${on(d).map(x => { const s2 = shownStatus(x, now); return `<button class="bcard" data-open="${x.id}" style="cursor:pointer"><b>${esc(taskLabel(x))}</b><small>${esc([x.dtime && timeLabel(x.dtime), people(x).join(', ')].filter(Boolean).join(' · '))}</small><span class="chip ${TASK_CLS[s2] || ''}" style="margin-top:4px">${esc(s2)}</span></button>`; }).join('') || '<p class="hint">Nothing due</p>'}</section>`).join('')}</div>`;
  }
  return head + tabBar('mt', [['today', 'Today' + n(G.today)], ['upcoming', 'Upcoming' + n(soon)], ['overdue', 'Overdue' + n(late)], ['approval', 'Awaiting approval' + n(appr)], ['done', 'Completed']], 'today')
    + `<section class="card">${filt('task', 'Search tasks…')}${listOr(G[g] || G.today, taskLi, { today: 'Nothing for today. 🎉', upcoming: 'Nothing coming up.', overdue: 'Nothing overdue.', approval: 'Nothing waiting for approval.', done: 'Nothing completed yet.' }[g] || 'No tasks.')}</section>`;
}
myTasksView.after = () => { const s = $('mtwho'); if (s) s.onchange = () => { tabs.mtwho = s.value; render(); }; };

/* ==========================================================
   Notification centre (the bell): messages for me, and what is due now
   ========================================================== */
const myUnread = () => (store.me ? M.myNotifs(store.me.name).filter(n => !n.read) : []);
let seenNotifs = null;
/** A new notification while the app is open: a toast, and a desktop/phone alert when the app is in the background and alerts are on. */
/** Hourly or daily gallery summaries (Settings → Gallery alerts): made in the bell of each office person when the app is open. */
function galSummary() {
  const pr = (store.settings.system || {}).galAlerts || {}, mode = pr.mode || 'instant', me = store.me && store.me.name;
  if (!me || !['hourly', 'daily'].includes(mode) || !M.officeNames().includes(me)) return;
  const last = M.myNotifs(me, true).find(n => n.type === 'galsum'), now = new Date();
  const since = last ? last.at : new Date(now - (mode === 'hourly' ? 3600e3 : 86400e3)).toISOString();
  if (mode === 'hourly' && now - Date.parse(since) < 3600e3) return;
  if (mode === 'daily' && (last && String(last.at).slice(0, 10) === todayISO() || now.getHours() < 7)) return;
  const lines = galDigest(M.L('gallery').map(g => ({ title: g.title || 'Gallery', act: gstat(g).act })), since, pr);
  M.notify([{ to: me, title: lines.length ? `Gallery activity ${mode === 'hourly' ? 'in the last hour' : 'since yesterday'}` : 'No gallery activity', body: lines.slice(0, 12).join('\n') || 'Quiet: nobody did anything in your galleries.' }], '', 'galsum');
  if (!lines.length) { const n = M.myNotifs(me).find(x => x.type === 'galsum'); if (n) M.save('notif', n.id, { read: now.toISOString(), arch: now.toISOString() }); }
}
function newNotifAlerts(unread) {
  const ids = new Set(unread.map(n => n.id));
  if (seenNotifs) {
    const fresh = unread.filter(n => !seenNotifs.has(n.id) && Date.now() - Date.parse(n.at) < 10 * 60e3);
    if (fresh.length) {
      toast(fresh.length === 1 ? `🔔 ${fresh[0].title}` : `🔔 ${fresh.length} new notifications`);
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted') fresh.slice(0, 3).forEach(n => { try { new Notification(n.title, { body: n.body || '', icon: './logo-192.png', tag: n.id }); } catch { /* not allowed here */ } });
    }
  }
  seenNotifs = ids;
}
function notifSheet(tab) {
  const me = store.me.name, all = M.myNotifs(me, true), live = all.filter(n => !n.arch), unread = live.filter(n => !n.read);
  const a = attention(), g = tab || (unread.length || !a.total ? 'mine' : 'due');
  const f = tabs.nf || 'all', nc = tabs.nc || '', byCat = n => !nc || (nc === 'high' ? n.prio === 'high' : notifCat(n.type) === nc);
  const shown = (g === 'arch' ? all.filter(n => n.arch) : (f === 'unread' ? unread : live)).filter(byCat).slice(0, g === 'arch' ? 100 : 150);
  const cats = [['', 'All kinds'], ['high', 'Urgent'], ...NOTIF_CATS.map(([k, l]) => [k, l.split(' ')[0] === 'Morning' ? 'Summaries' : l.split(/ and | /)[0]])].filter(([k]) => !k || (k === 'high' ? all.some(n => n.prio === 'high') : all.some(n => notifCat(n.type) === k)));
  const li = n => `<div class="li nli${n.read ? '' : ' unread'}"><span class="actv">${ic(n.type === 'task' ? 'task' : 'bell')}</span><div class="m" data-nopen="${n.id}" style="cursor:pointer"><b>${n.prio === 'high' ? '<span class="chip c-red" style="margin-right:4px">Urgent</span>' : ''}${esc(n.title)}</b><small style="white-space:pre-line">${esc([n.body, n.by && n.by !== 'jOsei Studio' && !String(n.body).includes(n.by) ? 'from ' + n.by : '', ago(n.at)].filter(Boolean).join(' · '))}</small></div>
    <div class="r row"><button class="btn sm" data-nread="${n.id}" title="${n.read ? 'Mark as unread' : 'Mark as read'}">${n.read ? 'Unread' : 'Read'}</button>${g === 'arch' ? '' : `<button class="btn sm" data-narch="${n.id}" title="Archive" aria-label="Archive">${ic('archive')}</button>`}</div></div>`;
  const tb = [['mine', `For you${unread.length ? ' <small>' + unread.length + '</small>' : ''}`], ['due', `Due now${a.total ? ' <small>' + a.total + '</small>' : ''}`], ['arch', 'Archived']];
  const canAlert = 'Notification' in window && Notification.permission === 'default';
  open(`<div class="sh"><h2>Notifications</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="tabs" role="group">${tb.map(([v, l]) => `<button data-ntab="${v}" aria-pressed="${g === v}">${l}</button>`).join('')}</div>
    ${g === 'due' ? `${a.total ? '' : '<p class="empty">All clear. Nothing due right now.</p>'}
      ${a.appts.length ? `<h2 class="mb">Appointments</h2><div class="list mb">${a.appts.map(apptLi).join('')}</div>` : ''}
      ${a.jobs.length ? `<h2 class="mb">Deliveries due</h2><div class="list mb">${a.jobs.map(x => jobLi(x.j)).join('')}</div>` : ''}
      ${a.tasks.length ? `<h2 class="mb">Tasks due</h2><div class="list mb">${a.tasks.map(taskLi).join('')}</div>` : ''}
      ${a.inst.length ? `<h2 class="mb">Payments due</h2><div class="list mb">${a.inst.map(instLi).join('')}</div>` : ''}
      ${a.fus.length ? `<h2 class="mb">Follow-ups due</h2><div class="list mb">${a.fus.map(fuLi).join('')}</div>` : ''}
      ${a.cos.length ? `<h2 class="mb">Gear overdue</h2><div class="list mb">${a.cos.map(coLi).join('')}</div>` : ''}
      ${a.cardsWait.length ? `<h2 class="mb">Memory cards waiting for backup</h2><div class="list">${a.cardsWait.map(c => cardLi(c)).join('')}</div>` : ''}`
    : `${g === 'mine' ? `<div class="row mb" style="justify-content:space-between"><div class="seg" role="group" style="min-width:180px">${[['all', 'All'], ['unread', 'Unread']].map(([v, l]) => `<button data-nf="${v}" aria-pressed="${f === v}">${l}</button>`).join('')}</div><div class="row" style="gap:6px">${unread.length ? '<button class="btn sm" id="nall">Mark all read</button>' : ''}<button class="btn sm" id="nprefs">${ic('set')}My notifications</button></div></div>` : ''}
      ${g !== 'due' && cats.length > 2 ? `<div class="row mb" style="gap:4px;flex-wrap:wrap">${cats.map(([k, l]) => `<button class="chip${nc === k ? ' on' : ''}" data-nc="${k}">${esc(l)}</button>`).join('')}</div>` : ''}
      ${canAlert && g === 'mine' ? `<p class="note mb">Get an alert on this device when something new comes in while the app is in the background. <button class="btn sm" id="nperm">Turn on alerts</button></p>` : ''}
      ${shown.length ? `<div class="list">${shown.map(li).join('')}</div>` : `<p class="empty">${g === 'arch' ? 'Nothing archived.' : f === 'unread' ? 'No unread notifications.' : 'No notifications yet. When someone gives you a task, comments, or asks for corrections, it shows here.'}</p>`}`}`, sh => {
    wire(sh);
    sh.querySelectorAll('[data-ntab]').forEach(b => b.onclick = () => notifSheet(b.dataset.ntab));
    sh.querySelectorAll('[data-nf]').forEach(b => b.onclick = () => { tabs.nf = b.dataset.nf; notifSheet('mine'); });
    sh.querySelectorAll('[data-nread]').forEach(b => b.onclick = e => { e.stopPropagation(); const n = M.get(b.dataset.nread); M.save('notif', n.id, { read: n.read ? '' : new Date().toISOString() }); notifSheet(g); });
    sh.querySelectorAll('[data-narch]').forEach(b => b.onclick = e => { e.stopPropagation(); const n = M.get(b.dataset.narch); M.save('notif', n.id, { arch: new Date().toISOString(), read: n.read || new Date().toISOString() }); notifSheet(g); });
    sh.querySelectorAll('[data-nopen]').forEach(b => b.onclick = () => { const n = M.get(b.dataset.nopen); if (!n.read) M.save('notif', n.id, { read: new Date().toISOString() }); if (n.ref && (kindOf(n.ref) || n.ref === 'fuc')) { close(); openRecord(n.ref); } else notifSheet(g); });
    const na = $('nall'); if (na) na.onclick = () => { const at = new Date().toISOString(); unread.forEach(n => M.save('notif', n.id, { read: at })); notifSheet('mine'); };
    const npr = $('nprefs'); if (npr) npr.onclick = () => notifPrefsSheet();
    sh.querySelectorAll('[data-nc]').forEach(b => b.onclick = () => { tabs.nc = b.dataset.nc; notifSheet(g); });
    const np = $('nperm'); if (np) np.onclick = async () => { try { await Notification.requestPermission(); } catch { /* old browser */ } notifSheet('mine'); };
  });
}

/* ==========================================================
   Contracts (e-sign) and questionnaires
   ========================================================== */
const ctCls = s => ({ Draft: 'c-grey', Sent: 'c-blue', Viewed: 'c-amber', Signed: 'c-green', Void: 'c-grey' }[s] || 'c-grey');
const ctLi = k => `<button class="li" data-open="${k.id}"><span class="actv">${ic('edit')}</span><div class="m"><b>${esc(k.title || 'Contract')}</b><small>${esc([k.code, k.signed ? 'signed by ' + k.signed.name + ' ' + dayLabel(k.signed.at.slice(0, 10)) : k.viewed ? 'opened ' + dayLabel(k.viewed.slice(0, 10)) : ''].filter(Boolean).join(' · '))}</small></div><div class="r">${chip(ctCls(k.status), k.status)}</div></button>`;
const qnLi = q => `<button class="li" data-open="${q.id}"><span class="actv">${ic('task')}</span><div class="m"><b>${esc(q.title || 'Questionnaire')}</b><small>${esc(q.code)} · ${(q.fields || []).length} questions</small></div><div class="r">${chip(q.status === 'Answered' ? 'c-green' : 'c-blue', q.status || 'Sent')}</div></button>`;
const qaList = q => `<dl class="qa">${(q.fields || []).map((f, i) => `<dt>${esc(f.q)}</dt><dd>${esc((q.answers || {})[i] || '—')}</dd>`).join('')}</dl>`;
const jobClient = jobId => { const j = M.job(jobId), b = j && M.booking(j.booking); return { j, b, c: M.clientOf(b) }; };
function copyLink(u, what) { navigator.clipboard.writeText(u).then(() => toast(what + ' link copied', 'ok'), () => askText(what + ' link', u)); }

function newContract(jobId) {
  const { j, b, c } = jobClient(jobId), T = M.contractTemplates, vars = M.contractVars(j);
  open(`<div class="sh"><h2>New contract</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">The template is filled in from booking ${esc(b ? b.code : '')}. Change anything you need before sending; once the client signs, the words are locked.</p>
    <form class="form" id="ncf"><label class="fld wide"><span>Template</span><select name="tpl">${T.map((t, i) => `<option value="${i}">${esc(t.name)}</option>`).join('')}</select></label>
      <label class="fld wide"><span>Title</span><input name="title" value="${esc(T[0].name)}"></label>
      <label class="fld wide"><span>Contract text</span><textarea name="body" rows="16">${esc(fillContract(T[0].body, vars))}</textarea></label></form>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="ncs">Save contract</button></div>`, sh => {
    sh.closest('#sheet').classList.add('wide');
    sh.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
    const f = $('ncf');
    f.tpl.onchange = () => { const t = T[+f.tpl.value]; f.title.value = t.name; f.body.value = fillContract(t.body, vars); };
    $('ncs').onclick = () => {
      if (!f.body.value.trim()) return toast('The contract has no text.', 'error');
      const id = M.add('contract', { job: j.id, booking: b ? b.id : '', client: c ? c.id : '', cname: vars.client, title: f.title.value.trim() || 'Agreement', body: f.body.value.replace(/\r/g, '').trim(), status: 'Draft', made: today() });
      close(); setTimeout(() => contractSheet(id), 150);
    };
    return () => sh.closest('#sheet').classList.remove('wide');
  });
}
function contractSheet(id) {
  const k = M.get(id); if (!k) return;
  const { b, c } = jobClient(k.job), link = publicLink('sign', id), w = can('contract');
  const msg = M.sign(`Hello ${firstName(c) || ''}, here is your agreement with ${M.biz.name || 'jOsei Media Hub'}${b ? ' for your ' + (b.service || 'booking') + ' (' + b.code + ')' : ''}. Please read it and sign online, it takes a minute:\n\n${link}`);
  const wa = c ? M.wa(c, msg) : '';
  const html = contractHTML(k, M.biz);
  open(`<div class="sh"><h2>${esc(k.code)} · ${esc(k.title || 'Contract')}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="row mb">${chip(ctCls(k.status), k.status)}${k.viewed ? `<small class="hint">Opened ${esc(dayLabel(k.viewed.slice(0, 10)))}</small>` : ''}${k.signed ? `<small class="hint">Signed by ${esc(k.signed.name)} ${esc(dayLabel(k.signed.at.slice(0, 10)))}</small>` : ''}</div>
    <div class="row mb">${k.status !== 'Void' && !k.signed && wa ? `<a class="btn wa" id="ctwa" href="${wa}" target="_blank" rel="noopener">${ic('wa')}Send to sign</a>` : ''}${k.status !== 'Void' ? `<button class="btn" id="ctcp">${ic('link')}Copy link</button>` : ''}${c && c.email && !k.signed && k.status !== 'Void' ? `<a class="btn" id="ctem" href="mailto:${esc(c.email)}?subject=${encodeURIComponent('Your agreement with ' + (M.biz.name || 'jOsei Media Hub'))}&body=${encodeURIComponent(msg)}">Email</a>` : ''}
      <button class="btn pri" id="ctpr">${ic('print')}Print / save PDF</button>${w && !k.signed ? `<button class="btn" id="cted">${ic('edit')}Edit text</button>` : ''}${w && !k.signed && k.status !== 'Void' ? `<button class="btn del" id="ctvo">Cancel contract</button>` : ''}${A() === 'admin' && !k.signed ? `<button class="btn del" id="ctdl">Delete</button>` : ''}</div>
    <div class="docwrap">${html}</div>`, sh => {
    sh.closest('#sheet').classList.add('wide');
    const sent = () => { if (k.status === 'Draft' && w) M.save('contract', id, { status: 'Sent', sent: today() }); };
    const on = (i, f) => { const el = $(i); if (el) el.onclick = f; };
    on('ctwa', sent); on('ctem', sent);
    on('ctcp', () => { sent(); copyLink(link, 'Contract'); });
    on('ctpr', () => printDoc(html, `${k.code} ${k.cname || ''}`.trim()));
    on('ctvo', async () => { if (await ask('Cancel this contract? The link stops working.')) { M.save('contract', id, { status: 'Void' }); close(); } });
    on('ctdl', async () => { if (await ask('Delete this contract?')) { M.remove(id); close(); toast('Deleted'); } });
    on('cted', () => {
      open(`<div class="sh"><h2>Edit ${esc(k.code)}</h2><button class="x" data-close aria-label="Close">×</button></div>
        <form class="form" id="cef"><label class="fld wide"><span>Title</span><input name="title" value="${esc(k.title || '')}"></label><label class="fld wide"><span>Contract text</span><textarea name="body" rows="18">${esc(k.body || '')}</textarea></label></form>
        <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="ces">Save</button></div>`, s2 => {
        s2.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
        $('ces').onclick = () => { const f = $('cef'); M.save('contract', id, { title: f.title.value.trim(), body: f.body.value.replace(/\r/g, '').trim() }); close(); setTimeout(() => contractSheet(id), 150); };
      });
    });
    return () => sh.closest('#sheet').classList.remove('wide');
  });
}
function newQuest(jobId) {
  const { j, c } = jobClient(jobId), Q = M.questionnaires;
  open(`<div class="sh"><h2>Send a questionnaire</h2><button class="x" data-close aria-label="Close">×</button></div>
    <form class="form" id="nqf"><label class="fld wide"><span>Which one?</span><select name="q">${Q.map((q, i) => `<option value="${i}">${esc(q.name)} (${q.fields.length} questions)</option>`).join('')}</select></label></form>
    <p class="hint">Change the questions under Settings → Questionnaires.</p>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="nqs">Make the link</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
    $('nqs').onclick = () => {
      const q = Q[+$('nqf').q.value];
      const id = M.add('quest', { job: j.id, client: c ? c.id : '', first: firstName(c), form: q.id || '', title: q.name, intro: q.intro || '', fields: q.fields.map(f => ({ q: f.q, type: f.type || 'text', opts: f.opts || '', req: !!f.req })), answers: {}, status: 'Sent', sent: today() });
      close(); setTimeout(() => questSheet(id), 150);
    };
  });
}
function questSheet(id) {
  const q = M.get(id); if (!q) return;
  const { c } = jobClient(q.job), link = publicLink('q', id);
  const msg = M.sign(`Hello ${firstName(c) || ''}, to help us plan, please fill in this short questionnaire:\n\n${link}\n\nThank you!`);
  const wa = c ? M.wa(c, msg) : '';
  open(`<div class="sh"><h2>${esc(q.code)} · ${esc(q.title)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="row mb">${chip(q.status === 'Answered' ? 'c-green' : 'c-blue', q.status || 'Sent')}${wa ? `<a class="btn wa" href="${wa}" target="_blank" rel="noopener">${ic('wa')}Send on WhatsApp</a>` : ''}<button class="btn" id="qcp">${ic('link')}Copy link</button>${c && c.email ? `<a class="btn" href="mailto:${esc(c.email)}?subject=${encodeURIComponent(q.title)}&body=${encodeURIComponent(msg)}">Email</a>` : ''}${['admin', 'secretary'].includes(A()) ? `<button class="btn del" id="qdl">Delete</button>` : ''}</div>
    ${q.status === 'Answered' ? qaList(q) : `<p class="empty">No answers yet. Questions: ${esc((q.fields || []).map(f => f.q).join(' · '))}</p>`}
    <div class="fa"><button class="btn pri" data-close>Done</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
    $('qcp').onclick = () => copyLink(link, 'Questionnaire');
    const d = $('qdl'); if (d) d.onclick = async () => { if (await ask('Delete this questionnaire and its answers?')) { M.remove(id); close(); toast('Deleted'); } };
  });
}

/* ==========================================================
   Calendar
   ========================================================== */
function calEvents(from, to) {
  const ev = [], inR = d => okDate(d) && d >= from && d <= to;
  for (const b of M.L('booking')) if (inR(b.sdate) && !['Cancelled', 'Lost'].includes(b.status)) ev.push({ d: b.sdate, k: 'book', t: `${timeLabel(b.stime) ? timeLabel(b.stime) + ' ' : ''}${cname(b.client)} · ${b.service || ''}`, id: b.id });
  for (const j of M.L('job')) { const d = M.jobDue(j); if (inR(d) && !JOB_DONE.includes(j.status)) { const b = M.booking(j.booking); ev.push({ d, k: 'job', t: `Delivery: ${b ? cname(b.client) : j.code}`, id: j.id }); } }
  for (const a of M.L('appt')) if (inR(a.date) && a.status !== 'Cancelled') ev.push({ d: a.date, k: 'appt', t: `${timeLabel(a.time) ? timeLabel(a.time) + ' ' : ''}${a.title || a.type}`, id: a.id });
  for (const x of M.L('task')) if (inR(x.due) && !taskDone(x)) ev.push({ d: x.due, k: 'task', t: `${taskLabel(x)}${people(x).length ? ' · ' + people(x).join(', ') : ''}`, id: x.id });
  for (const co of M.L('checkout')) if (inR(co.due) && co.returned !== 'Yes') { const e = M.get(co.equip); ev.push({ d: co.due, k: 'co', t: `Gear back: ${e ? e.name : ''}`, id: co.id }); }
  return ev.sort((a, b) => a.t.localeCompare(b.t));
}
function calendar() {
  const t = today(), ym = tabs.cal || t.slice(0, 7);
  const [y, m] = ym.split('-').map(Number);
  const first = `${ym}-01`, start = weekStart(first);
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const ev = calEvents(days[0], days[41]);
  const by = {}; ev.forEach(e => (by[e.d] = by[e.d] || []).push(e));
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`, next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  const agenda = calEvents(t, addDays(t, 13));
  return `<div class="ph"><div><h1>Calendar</h1><p class="sub">Shoots, deliveries, appointments, tasks and gear</p></div>
      <div class="row">${A() === 'admin' ? `<button class="btn sm" id="dayoff">${ic('cal')}Days off</button>` : ''}<button class="btn sm" data-go="minis">${ic('cam')}Mini sessions</button><button class="btn sm" id="icsx" title="Download a calendar file for Google, Apple or Outlook calendar">${ic('cal')}Export (.ics)</button><button class="btn sm" data-tab="cal:${prev}" aria-label="Previous month">‹</button><b style="min-width:140px;text-align:center">${MN[m - 1]} ${y}</b><button class="btn sm" data-tab="cal:${next}" aria-label="Next month">›</button><button class="btn sm" data-tab="cal:${t.slice(0, 7)}">Today</button>${can('appt', true) ? `<button class="btn pri sm" data-new="appt">${ic('plus')}Appointment</button>` : ''}</div></div>
    <section class="card mb"><div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dh">${d}</div>`).join('')}
      ${days.map(d => `<button class="d${d.slice(0, 7) !== ym ? ' o' : ''}${d === t ? ' t' : ''}" data-day="${d}" aria-label="${esc(dayLabel(d, true))}, ${(by[d] || []).length} items"><b>${+d.slice(8)}</b>${(by[d] || []).slice(0, 4).map(e => `<span class="ev k-${e.k}">${esc(e.t)}</span>`).join('')}${(by[d] || []).length > 4 ? `<span class="ev">+${by[d].length - 4} more</span>` : ''}</button>`).join('')}</div>
      <div class="leg"><span><i style="background:var(--brandL)"></i>Shoot</span><span><i style="background:var(--blueL)"></i>Delivery</span><span><i style="background:var(--amberL)"></i>Appointment</span><span><i style="background:var(--greenL)"></i>Task</span><span><i style="background:var(--greyL)"></i>Gear back</span></div></section>
    ${card('Next 2 weeks', agenda.length ? `<div class="list">${agenda.map(e => `<button class="li" data-open="${e.id}">${dbadge(e.d)}<div class="m"><b>${esc(e.t)}</b><small>${{ book: 'Shoot', job: 'Delivery due', appt: 'Appointment', task: 'Task due', co: 'Gear due back' }[e.k]}</small></div></button>`).join('')}</div>` : '<p class="empty">Nothing in the next two weeks.</p>')}`;
}
/* Upcoming shoots and appointments as an .ics file: open it on a phone or import it into Google Calendar. */
function icsExport() {
  const t = today(), pad = n => String(n).padStart(2, '0'), stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const esc2 = s => String(s || '').replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const when = (d, tm) => /^\d\d:\d\d/.test(tm || '') ? `${d.replace(/-/g, '')}T${tm.slice(0, 2)}${tm.slice(3, 5)}00` : '';
  const ev = [];
  M.L('booking').filter(b => okDate(b.sdate) && b.sdate >= t && !['Cancelled', 'Lost'].includes(b.status)).forEach(b => {
    const s = when(b.sdate, b.stime), e = when(b.sdate, b.etime) || (s ? when(b.sdate, `${pad(Math.min(23, +b.stime.slice(0, 2) + 2))}:${b.stime.slice(3, 5)}`) : '');
    ev.push({ uid: b.id, s, e, d: b.sdate, title: `📷 ${b.service || 'Shoot'} · ${cname(b.client)}`, loc: b.loc, note: [b.code, b.package, b.status, b.staff && 'Team: ' + b.staff].filter(Boolean).join(' · ') });
  });
  M.L('appt').filter(a => okDate(a.date) && a.date >= t && a.status !== 'Cancelled').forEach(a => ev.push({ uid: a.id, s: when(a.date, a.time), e: when(a.date, /^\d\d:\d\d/.test(a.time || '') ? `${pad(Math.min(23, +a.time.slice(0, 2) + 1))}:${a.time.slice(3, 5)}` : ''), d: a.date, title: `🗓 ${a.title || a.type || 'Appointment'}`, loc: a.loc || a.where, note: a.notes }));
  if (!ev.length) return toast('No upcoming shoots or appointments to export.', 'error');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//jOsei Studio//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc2((M.biz.name || 'jOsei') + ' shoots')}`];
  ev.forEach(x => {
    const allDay = !x.s, d1 = x.d.replace(/-/g, ''), d2 = addDays(x.d, 1).replace(/-/g, '');
    lines.push('BEGIN:VEVENT', `UID:${x.uid}@josei-studio`, `DTSTAMP:${stamp}`, allDay ? `DTSTART;VALUE=DATE:${d1}` : `DTSTART:${x.s}`, allDay ? `DTEND;VALUE=DATE:${d2}` : `DTEND:${x.e || x.s}`, `SUMMARY:${esc2(x.title)}`);
    if (x.loc) lines.push(`LOCATION:${esc2(x.loc)}`);
    if (x.note) lines.push(`DESCRIPTION:${esc2(x.note)}`);
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  const u = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' })), a = document.createElement('a');
  a.href = u; a.download = `${M.biz.name || 'jOsei'} shoots ${t}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  toast(`${ev.length} shoots and appointments exported`, 'ok');
}
calendar.after = () => {
  const ix = $('icsx'); if (ix) ix.onclick = icsExport; calDays();
  const S = M.S, off = S.off || [], dow = S.closedDow || [];
  document.querySelectorAll('[data-day]').forEach(d => { const day = d.dataset.day, o = off.find(x => day >= x.from && day <= (x.to || x.from)); if (o || dow.includes(new Date(day + 'T12:00').getDay())) { d.classList.add('caloff'); d.title = 'Closed' + (o && o.note ? ': ' + o.note : ''); } });
  const b = $('dayoff'); if (b) b.onclick = daysOffSheet;
};
/* Days off (Fotostudio's "booking closures"): online booking will not offer these days. */
function daysOffSheet() {
  const S = M.S, t = today(); let off = (S.off || []).filter(o => (o.to || o.from) >= t);
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const paint = () => `<div class="sh"><h2>Days off</h2><button class="x" data-close aria-label="Close">×</button></div><p class="sub">Clients cannot pick these days on the online booking page.</p>
    <form class="form" id="dof"><div class="wide"><b>Always closed on</b><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${DOW.map((d, i) => `<label class="chk"><input type="checkbox" name="dow" value="${i}"${(S.closedDow || []).includes(i) ? ' checked' : ''}> ${d}</label>`).join('')}</div></div>
      <div class="wide"><b>Closed dates</b>${off.length ? `<div class="list" style="margin-top:6px">${off.map((o, i) => `<div class="li" style="cursor:auto"><div class="m"><b>${esc(dayLabel(o.from, true))}${o.to && o.to !== o.from ? ' – ' + esc(dayLabel(o.to, true)) : ''}</b><small>${esc(o.note || '')}</small></div><button type="button" class="btn sm" data-rm="${i}">Remove</button></div>`).join('')}</div>` : '<p class="hint">None yet.</p>'}</div>
      <label class="fld"><span>From</span><input name="from" type="date" min="${t}"></label><label class="fld"><span>To (optional)</span><input name="to" type="date" min="${t}"></label>
      <label class="fld wide"><span>Reason (shown to clients, optional)</span><input name="note" maxlength="80" placeholder="e.g. Christmas break, travelling"></label>
      <div class="fa"><button type="button" class="btn" id="doadd">Add these dates</button><button class="btn pri">Save</button></div></form>`;
  open(paint(), function wire(sh) {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('dof');
    const again = () => { sh.innerHTML = paint(); wire(sh); };
    sh.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { off.splice(+b.dataset.rm, 1); again(); });
    $('doadd').onclick = () => { const from = f.from.value; if (!from) return toast('Pick the first day', 'error'); const to = f.to.value && f.to.value >= from ? f.to.value : from; off.push({ from, to, note: f.note.value.trim() }); off.sort((a, b) => a.from.localeCompare(b.from)); again(); };
    f.onsubmit = async e => { e.preventDefault(); if (f.from.value) $('doadd').click();
      const closedDow = [...$('dof').querySelectorAll('[name=dow]:checked')].map(x => +x.value);
      try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), off, closedDow } }); toast('Saved', 'ok'); close(); render(); } catch (er) { toast(er.message, 'error'); } };
  });
}
/* ---------- Mini sessions: short back-to-back slots on one day, booked online at #mini/<id> ---------- */
/* ---------- Venues: places you shoot often, with directions and what to know ---------- */
const venueOf = loc => { const k = String(loc || '').trim().toLowerCase(); return k ? M.L('venue').find(v => String(v.name).trim().toLowerCase() === k) : null; };
const mapLink = v => v.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([v.name, v.area].filter(Boolean).join(', '))}`;
function venueList() { let d = document.getElementById('jsvenues'); if (!d) { d = document.createElement('datalist'); d.id = 'jsvenues'; document.body.appendChild(d); } d.innerHTML = M.L('venue').map(v => `<option value="${esc(v.name)}">${esc(v.area || '')}</option>`).join(''); }
function venues() {
  const all = M.L('venue').sort((a, b) => String(a.name).localeCompare(String(b.name))), bks = M.L('booking');
  const used = v => bks.filter(b => venueOf(b.loc) === v).length;
  return `<div class="ph"><div><h1>Venues</h1><p class="sub">Places you shoot often: directions, fees and what to know before you go. Pick them as a booking's location.</p></div>${can('booking', true) ? `<button class="btn pri" id="vnnew">${ic('plus')}New venue</button>` : ''}</div>
    <section class="card">${all.length ? `<div class="list">${all.map(v => `<div class="li" style="cursor:auto"><span class="actv">${ic('pin')}</span><div class="m"><b>${esc(v.name)}</b><small>${esc([v.area, v.fee ? 'Fee ' + fmt(v.fee) : '', `${used(v)} shoot${used(v) === 1 ? '' : 's'}`].filter(Boolean).join(' · '))}</small>${v.notes ? `<small style="white-space:pre-line">${esc(v.notes)}</small>` : ''}</div>
      <div class="row" style="gap:4px"><a class="btn sm" href="${esc(mapLink(v))}" target="_blank" rel="noopener">Map</a>${can('booking', true) ? `<button class="btn sm" data-vned="${v.id}">${ic('edit')}</button>` : ''}</div></div>`).join('')}</div>` : '<p class="empty">No venues yet. Add the churches, hotels, parks and halls you shoot at.</p>'}</section>`;
}
venues.after = () => { const n = $('vnnew'); if (n) n.onclick = () => venueSheet(); document.querySelectorAll('[data-vned]').forEach(b => b.onclick = () => venueSheet(b.dataset.vned)); };
function venueSheet(id) {
  const v = id ? M.get(id) : {};
  open(`<div class="sh"><h2>${id ? 'Edit' : 'New'} venue</h2><button class="x" data-close aria-label="Close">×</button></div><form class="form" id="vnf">
    <label class="fld"><span>Name <b class="req">*</b></span><input name="name" required value="${esc(v.name || '')}" placeholder="e.g. Bolga Catholic Cathedral"></label><label class="fld"><span>Town / area</span><input name="area" value="${esc(v.area || '')}"></label>
    <label class="fld wide"><span>Google Maps link (optional)</span><input name="map" type="url" value="${esc(v.map || '')}" placeholder="Paste a link from Google Maps"></label>
    <label class="fld"><span>Venue fee or permit (GH₵)</span><input name="fee" inputmode="decimal" value="${esc(v.fee || '')}"></label><label class="fld"><span>Contact person / phone</span><input name="contact" value="${esc(v.contact || '')}"></label>
    <label class="fld wide"><span>What to know</span><textarea name="notes" rows="4" placeholder="Parking, power sockets, best light, rules, where to change…">${esc(v.notes || '')}</textarea></label>
    <div class="fa">${id ? '<button type="button" class="btn l del" id="vndel">Delete</button>' : ''}<button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('vnf').onsubmit = e => { e.preventDefault(); const f = e.target, d = { name: f.name.value.trim(), area: f.area.value.trim(), map: f.map.value.trim(), fee: num(f.fee.value) || '', contact: f.contact.value.trim(), notes: f.notes.value.trim() }; if (id) M.save('venue', id, d); else M.add('venue', d); close(); toast('Saved', 'ok'); render(); };
    const del = $('vndel'); if (del) del.onclick = async () => { if (await ask('Delete this venue? Bookings keep their location text.')) { M.remove(id); close(); render(); } };
  });
}
/* ---------- Contact forms: public #form/<id>; each answer becomes a client + follow-up ---------- */
const FORM_TPL = {
  'Wedding enquiry': { intro: 'Tell us about your big day and we will send you our packages.', qs: '* Wedding date (date)\n* Venue / town\nHow many guests?\nWhat do you need? [Photos, Video, Photos and video]\nAnything else? (long)' },
  'School / group photo day': { intro: 'Sign up for the photo day.', qs: "* Child's name and class\n* Package [Single portrait, Portrait + class photo, Family add-on]\nNotes (long)" },
  'General enquiry': { intro: 'Ask us anything. We reply on WhatsApp, usually the same day.', qs: 'What is it for? [Portrait, Family, Event, Corporate, Product, Other]\nWhen? (date)\n* Your message (long)' },
};
const formQs = txt => String(txt || '').split('\n').map(l => l.trim()).filter(Boolean).slice(0, 30).map(l => {
  const r = l.startsWith('*'), s = l.replace(/^\*\s*/, ''), ch = /\[([^\]]+)\]\s*$/.exec(s), ty = /\((long|date)\)\s*$/i.exec(s);
  const lab = s.replace(/\[[^\]]+\]\s*$/, '').replace(/\((long|date)\)\s*$/i, '').trim();
  return { l: lab, r, t: ch ? 'choice' : ty ? (ty[1].toLowerCase() === 'long' ? 'area' : 'date') : 'text', o: ch ? ch[1].split(/\s*,\s*/).filter(Boolean) : [] };
});
const formTxt = qs => (qs || []).map(q => `${q.r ? '* ' : ''}${q.l}${q.t === 'choice' ? ` [${q.o.join(', ')}]` : q.t === 'area' ? ' (long)' : q.t === 'date' ? ' (date)' : ''}`).join('\n');
function forms() {
  const all = M.L('lform').sort((a, b) => String(a.title).localeCompare(String(b.title))), here = location.origin + location.pathname;
  const got = f => M.L('followup').filter(x => x.reason === 'Contact form' && x.related === String(f.title).slice(0, 60));
  return `<div class="ph"><div><h1>Contact forms</h1><p class="sub">Share a form link (Instagram bio, WhatsApp, your website). Each answer arrives as a client and a follow-up, and you get an SMS.</p></div>${can('client', true) ? `<button class="btn pri" id="lfnew">${ic('plus')}New form</button>` : ''}</div>
    <section class="card">${all.length ? `<div class="list">${all.map(f => `<div class="li" style="cursor:auto"><span class="actv">${ic('task')}</span><div class="m"><b>${esc(f.title)}</b><small>${(f.qs || []).length} question${(f.qs || []).length === 1 ? '' : 's'} · ${got(f).length} answer${got(f).length === 1 ? '' : 's'}${f.on === 'No' ? ' · closed' : ''}</small></div>
      <div class="row" style="gap:4px"><button class="btn sm" data-lfcopy="${esc(here + '#form/' + f.id)}">${ic('link')}Copy</button><button class="btn sm" data-lfqr="${esc(here + '#form/' + f.id)}" data-t="${esc(f.title)}">QR</button>${got(f).length ? `<button class="btn sm" data-go="followups">Answers</button>` : ''}${can('client', true) ? `<button class="btn sm" data-lfed="${f.id}">${ic('edit')}</button>` : ''}</div></div>`).join('')}</div>` : '<p class="empty">No forms yet. Start from a ready-made one: wedding enquiry, school photo day or a general enquiry.</p>'}</section>`;
}
forms.after = () => {
  const n = $('lfnew'); if (n) n.onclick = () => formSheet();
  document.querySelectorAll('[data-lfed]').forEach(b => b.onclick = () => formSheet(b.dataset.lfed));
  document.querySelectorAll('[data-lfcopy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.lfcopy).then(() => toast('Form link copied', 'ok'), () => askText('Copy this link', b.dataset.lfcopy)));
  document.querySelectorAll('[data-lfqr]').forEach(b => b.onclick = () => linkQR(b.dataset.lfqr, b.dataset.t, 'Scan to fill in the form'));
};
function formSheet(id) {
  const f0 = id ? M.get(id) : { title: '', intro: '', qs: [], thanks: '', on: 'Yes' };
  open(`<div class="sh"><h2>${id ? 'Edit' : 'New'} contact form</h2><button class="x" data-close aria-label="Close">×</button></div>
    ${id ? '' : `<div class="tabs" role="group" aria-label="Start from">${Object.keys(FORM_TPL).map(k => `<button type="button" data-tpl="${esc(k)}">${esc(k)}</button>`).join('')}</div>`}
    <form class="form" id="lfm"><label class="fld wide"><span>Title <b class="req">*</b></span><input name="title" required maxlength="100" value="${esc(f0.title)}"></label>
      <label class="fld wide"><span>Words at the top</span><textarea name="intro" rows="2">${esc(f0.intro || '')}</textarea></label>
      <label class="fld wide"><span>Questions (one per line; name, phone and email are always asked)</span><textarea name="qs" rows="7" placeholder="* Wedding date (date)&#10;Venue&#10;Package [Gold, Silver, Bronze]&#10;Anything else? (long)">${esc(formTxt(f0.qs))}</textarea>
        <small class="hint">Start a line with * if it must be answered. End it with (date), (long) for a big box, or [A, B, C] for choices.</small></label>
      <label class="fld wide"><span>Thank-you message</span><input name="thanks" maxlength="400" value="${esc(f0.thanks || '')}" placeholder="We have your message and will get back to you soon."></label>
      <label class="fld"><span>Open</span><select name="on"><option${f0.on !== 'No' ? ' selected' : ''}>Yes</option><option${f0.on === 'No' ? ' selected' : ''}>No</option></select></label>
      <div class="fa">${id ? '<button type="button" class="btn l del" id="lfdel">Delete</button>' : ''}<button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('lfm');
    sh.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => { const T = FORM_TPL[b.dataset.tpl]; f.title.value = b.dataset.tpl; f.intro.value = T.intro; f.qs.value = T.qs; });
    f.onsubmit = e => { e.preventDefault(); const d = { title: f.title.value.trim(), intro: f.intro.value.trim(), qs: formQs(f.qs.value), thanks: f.thanks.value.trim(), on: f.on.value }; if (id) M.save('lform', id, d); else M.add('lform', d); close(); toast('Saved', 'ok'); render(); };
    const del = $('lfdel'); if (del) del.onclick = async () => { if (await ask('Delete this form? Answers already received stay in Follow-ups.')) { M.remove(id); close(); render(); } };
  });
}
/* ---------- Links & QR: every public page in one place, with QR posters and website embed codes ---------- */
function share() {
  const here = location.origin + location.pathname, L = [
    ['Book a session', '#book', 'Clients choose a package, date and time.'], ['Link in bio', '#links/ig', 'For Instagram, TikTok and WhatsApp bios.'], ['Portfolio', '#portfolio', 'Your best work.'],
    ['Gift vouchers', '#gift', 'People buy a session as a gift.'], ['Mini sessions', '#mini', 'All open mini sessions.'], ['Photobooks', '#photobook', 'Design and order a photobook.'], ['Frames & prints', '#frames', 'Order frames and prints.'],
    ...M.L('mini').filter(m => m.on !== 'No' && m.date >= today()).map(m => [m.title, '#mini/' + m.id, 'Mini session booking page.']),
    ...M.L('lform').filter(f => f.on !== 'No').map(f => [f.title, '#form/' + f.id, 'Contact form.']),
  ], P = PRICE_LINKS;
  const row = ([t, h, s], price) => `<div class="li" style="cursor:auto"><span class="actv">${price ? '🏷️' : ic('link')}</span><div class="m"><b>${esc(t)}</b><small>${esc(s)}</small></div>
      <div class="row" style="gap:4px;flex-wrap:wrap"><button class="btn sm wa" data-shw="${esc(here + h)}" data-t="${esc(t)}" data-p="${price ? 1 : ''}">WhatsApp</button><button class="btn sm" data-shc="${esc(here + h)}">Copy</button><a class="btn sm" href="${esc(here + h)}" target="_blank" rel="noopener">Open</a><button class="btn sm" data-shq="${esc(here + h)}" data-t="${esc(t)}">QR poster</button><button class="btn sm" data-she="${esc(here + h)}" data-t="${esc(t)}">Website code</button></div></div>`;
  return `<div class="ph"><div><h1>Links & QR</h1><p class="sub">Every page clients can open, with a QR poster to print and a code to put it inside your own website</p></div></div>
    <section class="card mb"><h2 style="margin-top:0">🏷️ Price lists</h2><p class="sub" style="margin-top:-4px">Send a client the prices for one service, or every service. Prices follow Settings → Rates.</p><div class="list">${P.map(x => row(x, 1)).join('')}</div></section>
    <section class="card"><h2 style="margin-top:0">Pages</h2><div class="list">${L.map(x => row(x)).join('')}</div></section>`;
}
share.after = () => {
  document.querySelectorAll('[data-shw]').forEach(b => b.onclick = () => {
    const t = b.dataset.t.replace(/^\S+\s/, '').replace(/ prices$/, ''), msg = b.dataset.p ? (b.dataset.shw.endsWith('#prices') ? `Hello 👋🏾 Here are all our services and prices at ${M.biz.name || 'jOsei Media Hub'}:` : `Hello 👋🏾 Here are our ${t.toLowerCase()} packages and prices:`) : `Hello 👋🏾 ${b.dataset.t}:`;
    // every link sent also points to our portfolio, so the client can see our work (unless it is the portfolio)
    const pf = /#portfolio$/.test(b.dataset.shw) ? '' : `\n\n📸 See our portfolio and recent work:\n${location.origin + location.pathname}#portfolio`;
    window.open(`https://wa.me/?text=${encodeURIComponent(`${msg}\n${b.dataset.shw}${pf}\n\nTap the link to see everything, then reply here to book.`)}`, '_blank', 'noopener');
  });
  document.querySelectorAll('[data-shc]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.shc).then(() => toast('Link copied', 'ok'), () => askText('Copy this link', b.dataset.shc)));
  document.querySelectorAll('[data-shq]').forEach(b => b.onclick = () => linkQR(b.dataset.shq, b.dataset.t, 'Scan with your phone camera'));
  document.querySelectorAll('[data-she]').forEach(b => b.onclick = () => {
    const code = `<iframe src="${b.dataset.she}" title="${esc(b.dataset.t)}" style="width:100%;min-height:900px;border:0;border-radius:12px" loading="lazy" allow="payment"></iframe>`;
    open(`<div class="sh"><h2>Website code: ${esc(b.dataset.t)}</h2><button class="x" data-close aria-label="Close">×</button></div>
      <p class="sub">Paste this where the page should appear on your website. WordPress: a “Custom HTML” block. Wix: Embed › “Embed a code”. Squarespace: a “Code” block.</p>
      <textarea readonly rows="5" style="width:100%;font-family:monospace;font-size:13px" id="shcode">${esc(code)}</textarea>
      <div class="fa"><button class="btn" data-close>Close</button><button class="btn pri" id="shcp">Copy the code</button></div>`, sh => {
      sh.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
      $('shcp').onclick = () => navigator.clipboard.writeText(code).then(() => toast('Code copied', 'ok'), () => { $('shcode').select(); });
    });
  });
};
/* ---------- Content studio: reels and video edits, posts and stories, captions (made on this device) ---------- */
const CT = { fmt: '9:16', mood: 'cinematic', look: 'lens', grade: 'film', trans: 'fade', secs: 3, clips: [], logo: true, music: null, musicVol: 0.8, origVol: 1,
  intro: { on: true, title: '', sub: 'Your Precious Memories: Our Priority' }, outro: { on: true, title: '', sub: '' }, gal: '', tag: '', post: { fmt: '4:5', look: 'lens', style: 'band', kind: 'open', bm: null, grade: 'none' } };
let ctMod = null; const ctLib = async () => ctMod || (ctMod = await import('./content.js'));
function content() {
  const tab = tabs.ct || 'reel', biz = M.biz || {};
  if (!CT.intro.title) CT.intro.title = biz.name || 'jOsei Media Hub';
  if (!CT.outro.title) CT.outro.title = 'Book your session';
  if (!CT.outro.sub) CT.outro.sub = biz.whatsapp ? `WhatsApp ${biz.whatsapp}` : 'Your Precious Memories: Our Priority';
  return `<div class="ph"><div><h1>Content studio</h1><p class="sub">Reels, video edits, posts and captions for Instagram, TikTok, Facebook and WhatsApp, made on this device from your own photos and videos</p></div></div>
    ${tabBar('ct', [['reel', '🎬 Reels & video'], ['post', '🖼️ Posts & stories'], ['cap', '✍️ Captions & plan']], 'reel')}
    <div id="ctbody" class="ctbody"><p class="hint">Loading…</p></div>`;
}
content.after = async () => {
  const L = await ctLib(), tab = tabs.ct || 'reel', box = $('ctbody'); if (!box) return;
  if (tab === 'reel') return reelUI(box, L);
  if (tab === 'post') return postUI(box, L);
  return capUI(box, L);
};
const galOpts = sel => M.L('gallery').filter(g => (g.sets || []).some(s => (s.files || []).length)).sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).map(g => `<option value="${g.id}"${g.id === sel ? ' selected' : ''}>${esc(g.title)}</option>`).join('');
const galPhotos = gid => { const g = M.get(gid); return g ? (g.sets || []).flatMap(s => (s.files || []).filter(f => !f.v || f.po).map(f => f.v ? f.po : f.id)).slice(0, 400) : []; };
const fmtSec = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function reelUI(box, L) {
  const dur = () => CT.clips.reduce((s, c) => s + (c.kind === 'video' ? Math.max(0, (c.out ?? c.len) - (c.in || 0)) : +c.dur || CT.secs), 0) + (CT.intro.on ? 2.2 : 0) + (CT.outro.on ? 2.6 : 0);
  const clipRow = (c, i) => `<div class="ctclip" data-i="${i}">
      <div class="ctthumb">${c.kind === 'video' ? `<video src="${c.src}" muted preload="metadata"></video><b>🎥</b>` : c.kind === 'card' ? '<span class="ctcardth">Aa</span>' : `<img src="${c.thumb}" alt="">${c.kind === 'ba' ? '<b>↔</b>' : ''}`}</div>
      <div class="ctcm"><div class="row" style="gap:6px;flex-wrap:wrap"><b>${i + 1}. ${c.kind === 'video' ? `Video · ${fmtSec(c.len || 0)}` : c.kind === 'card' ? 'Text card' : c.kind === 'ba' ? 'Before / after' : 'Photo'}</b>
        ${c.kind === 'video' ? `<label>From <input type="number" step="0.1" min="0" data-k="in" value="${(+c.in || 0).toFixed(1)}"></label><label>to <input type="number" step="0.1" min="0" data-k="out" value="${(+(c.out ?? c.len) || 0).toFixed(1)}"></label><label class="chk"><input type="checkbox" data-k="mute"${c.mute ? ' checked' : ''}> mute</label>`
          : `<label>Seconds <input type="number" step="0.1" min="0.5" data-k="dur" value="${+c.dur || CT.secs}"></label>${c.kind !== 'photo' ? '' : `<label>Motion <select data-k="motion">${[['in', 'Zoom in'], ['out', 'Zoom out'], ['left', 'Pan left'], ['right', 'Pan right'], ['still', 'Still']].map(([k, l]) => `<option value="${k}"${(c.motion || 'in') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`}`}</div>
        ${c.kind === 'video' ? `<input type="range" class="ctrange" data-k="scrub" min="0" max="${c.len || 0}" step="0.1" value="${+c.in || 0}" aria-label="Find a moment">` : ''}
        ${c.kind === 'card' ? `<input data-k="text" placeholder="Big words, e.g. 12 days to go" value="${esc(c.text || '')}"><input data-k="sub" placeholder="Small words under them" value="${esc(c.sub || '')}">` : `<div class="row" style="gap:6px"><input data-k="text" placeholder="Words on this clip (optional)" value="${esc(c.text || '')}" style="flex:1"><select data-k="pos">${['bottom', 'center', 'top'].map(p => `<option${(c.pos || 'bottom') === p ? ' selected' : ''}>${p}</option>`).join('')}</select></div>`}${c.kind === 'ba' ? `<div class="row" style="gap:6px"><input data-k="l1" value="${esc(c.l1 || 'Before')}" aria-label="First label"><input data-k="l2" value="${esc(c.l2 || 'After')}" aria-label="Second label"></div>` : ''}</div>
      <div class="ctbtns"><button class="btn sm" data-act="up" aria-label="Move up">↑</button><button class="btn sm" data-act="down" aria-label="Move down">↓</button>${c.kind === 'video' ? '<button class="btn sm" data-act="split" title="Cut here: split the clip at the current moment">✂</button>' : ''}<button class="btn sm" data-act="del" aria-label="Remove">×</button></div></div>`;
  const pool = CT.gal ? galPhotos(CT.gal) : [];
  box.innerHTML = `<div class="ctgrid"><div>
    <section class="card mb"><h2>1. Pick your photos and videos</h2>
      <div class="row" style="gap:8px;flex-wrap:wrap"><select id="ctgal" style="flex:1;min-width:200px"><option value="">From a gallery…</option>${galOpts(CT.gal)}</select>
        <label class="btn">${ic('up')}Add from this device<input type="file" id="ctfiles" accept="video/*,image/*" multiple hidden></label></div>
      ${pool.length ? `<p class="hint">Tap photos to add them (in the order you tap).</p><div class="ctpool">${pool.slice(0, 200).map(id => `<img data-pid="${id}" loading="lazy" alt="" src="${thumb(id, 240)}" class="${CT.clips.some(c => c.pid === id) ? 'on' : ''}">`).join('')}</div>` : ''}
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" id="ctaddcard">＋ Text card</button><button class="btn sm" id="ctaddcount">＋ Countdown</button><label class="btn sm">＋ Before / after<input type="file" id="ctba" accept="image/*" multiple hidden></label></div>
      <p class="hint">Before / after: choose 2 photos (e.g. the raw shot, then the edit; or the empty venue, then decorated). Countdown: "12 days to go" for a wedding or event.</p>
      <p class="hint">Your own videos (phone clips, drone, camera exports) work from this device. Drive videos must be downloaded first.</p></section>
    <section class="card mb"><h2>2. Set the mood</h2><div class="ctmoods">${Object.entries(L.MOODS).map(([k, m]) => `<button data-mood="${k}" aria-pressed="${CT.mood === k}">${m.n}</button>`).join('')}</div>
      <div class="form" style="margin-top:10px"><label class="fld"><span>Format</span><select id="ctfmt">${Object.entries(L.FORMATS).map(([k, f]) => `<option value="${k}"${CT.fmt === k ? ' selected' : ''}>${k} · ${f[2]}</option>`).join('')}</select></label>
        <label class="fld"><span>Look</span><select id="ctlook">${Object.entries(L.LOOKS).map(([k, l]) => `<option value="${k}"${CT.look === k ? ' selected' : ''}>${l.n}</option>`).join('')}</select></label>
        <label class="fld"><span>Colour</span><select id="ctgrade">${Object.entries(L.GRADES).map(([k, l]) => `<option value="${k}"${CT.grade === k ? ' selected' : ''}>${l[0]}</option>`).join('')}</select></label>
        <label class="fld"><span>Between clips</span><select id="cttrans"><option value="fade"${CT.trans === 'fade' ? ' selected' : ''}>Soft fade</option><option value="cut"${CT.trans === 'cut' ? ' selected' : ''}>Hard cut</option></select></label>
        <label class="fld wide"><span>Music (an MP3 or M4A on this device) ${CT.music ? `· <b>${esc(CT.music.name)}</b>` : ''}</span><input type="file" id="ctmusic" accept="audio/*"></label>
        <label class="fld"><span>Music volume</span><input type="range" id="ctmv" min="0" max="1" step="0.05" value="${CT.musicVol}"></label><label class="fld"><span>Video sound</span><input type="range" id="ctov" min="0" max="1" step="0.05" value="${CT.origVol}"></label></div>
      <p class="hint">Use music you have the rights to (your own, licensed, or free-to-use). Instagram and TikTok can also add trending sounds after you upload.</p></section>
    <section class="card mb"><h2>3. Edit <small class="sub">${CT.clips.length} clip${CT.clips.length === 1 ? '' : 's'} · about ${fmtSec(dur())}</small></h2>
      <div class="ctcards"><label class="chk"><input type="checkbox" id="ctin"${CT.intro.on ? ' checked' : ''}> Title card</label><input id="ctit" value="${esc(CT.intro.title)}" placeholder="Title"><input id="ctis" value="${esc(CT.intro.sub)}" placeholder="Under the title"></div>
      <div id="ctclips">${CT.clips.length ? CT.clips.map(clipRow).join('') : '<p class="empty">Add photos or videos above.</p>'}</div>
      <div class="ctcards"><label class="chk"><input type="checkbox" id="ctout"${CT.outro.on ? ' checked' : ''}> End card</label><input id="ctot" value="${esc(CT.outro.title)}" placeholder="End title"><input id="ctos" value="${esc(CT.outro.sub)}" placeholder="Phone, @handle or website"></div>
      <label class="chk"><input type="checkbox" id="ctlogo"${CT.logo ? ' checked' : ''}> jOsei logo in the corner</label></section>
  </div><div class="ctside"><section class="card"><h2>Preview</h2><div class="ctstage ct${CT.fmt.replace(':', 'x')}"><canvas id="ctcv"></canvas></div><div class="rlbar" style="margin-top:8px"><i id="ctprog"></i></div>
    <div class="row" style="gap:6px;justify-content:center;margin-top:8px;flex-wrap:wrap"><button class="btn" id="ctplay">▶ Play</button><button class="btn" id="ctstop">■ Stop</button><button class="btn pri" id="ctexp">${ic('cam')}Export video</button></div>
    <div id="ctout2"></div></section></div></div>`;
  wireReel(box, L);
}
function wireReel(box, L) {
  const again = () => reelUI(box, L);
  $('ctgal').onchange = e => { CT.gal = e.target.value; again(); };
  box.querySelectorAll('[data-pid]').forEach(im => im.onclick = async () => {
    const id = im.dataset.pid, at = CT.clips.findIndex(c => c.pid === id);
    if (at >= 0) { CT.clips.splice(at, 1); return again(); }
    im.classList.add('on'); const bm = await L.loadPhoto(id);
    if (!bm) { im.classList.remove('on'); return toast('That photo could not be loaded.', 'error'); }
    CT.clips.push({ kind: 'photo', pid: id, bm, thumb: thumb(id, 240), dur: CT.secs, motion: L.MOODS[CT.mood].motion }); again();
  });
  $('ctaddcard').onclick = () => { CT.clips.push({ kind: 'card', text: 'Your Precious Memories', sub: 'Our Priority', dur: 2.5 }); again(); };
  $('ctaddcount').onclick = async () => {
    const d = await askText('Date of the wedding or event (YYYY-MM-DD)', ''); if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
    const n = Math.round((new Date(d + 'T12:00') - new Date(today() + 'T12:00')) / 864e5), who = await askText('Whose day? (e.g. Ama & Kofi)', '') || '';
    CT.clips.push({ kind: 'card', text: n > 1 ? `${n} days to go` : n === 1 ? 'Tomorrow!' : n === 0 ? 'Today is the day!' : 'Save the date', sub: [who, new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(' · '), dur: 3 }); again();
  };
  $('ctba').onchange = async e => {
    const fs = [...e.target.files].slice(0, 2); if (fs.length < 2) return toast('Choose 2 photos: before, then after.', 'error');
    try { const [a, b] = await Promise.all(fs.map(f => createImageBitmap(f))); CT.clips.push({ kind: 'ba', bm: a, bm2: b, thumb: URL.createObjectURL(fs[1]), dur: 4 }); again(); } catch { toast('Those photos could not be read.', 'error'); }
  };
  $('ctfiles').onchange = async e => {
    for (const f of [...e.target.files].slice(0, 40)) {
      const src = URL.createObjectURL(f);
      if (f.type.startsWith('video')) {
        const el = document.createElement('video'); el.src = src; el.playsInline = true; el.preload = 'auto';
        await new Promise(r => { el.onloadedmetadata = r; el.onerror = r; setTimeout(r, 8000); });
        if (!el.duration || !isFinite(el.duration)) { toast(`${f.name} could not be opened in this browser.`, 'error'); continue; }
        CT.clips.push({ kind: 'video', src, el, len: el.duration, in: 0, out: Math.min(el.duration, 15), name: f.name });
      } else { try { const bm = await createImageBitmap(f); CT.clips.push({ kind: 'photo', bm, thumb: src, dur: CT.secs, motion: L.MOODS[CT.mood].motion }); } catch { toast(`${f.name} is not a photo this browser can read.`, 'error'); } }
    }
    again();
  };
  box.querySelectorAll('[data-mood]').forEach(b => b.onclick = () => { const m = L.MOODS[b.dataset.mood]; Object.assign(CT, { mood: b.dataset.mood, look: m.look, grade: m.grade, trans: m.trans, secs: m.secs }); CT.clips.forEach(c => { if (c.kind === 'photo') { c.dur = m.secs; c.motion = m.motion; } }); again(); });
  const set = (id, k, num) => { const el = $(id); if (el) el.onchange = () => { CT[k] = num ? +el.value : el.value; if (id === 'ctfmt') again(); }; };
  set('ctfmt', 'fmt'); set('ctlook', 'look'); set('ctgrade', 'grade'); set('cttrans', 'trans'); set('ctmv', 'musicVol', 1); set('ctov', 'origVol', 1);
  $('ctmusic').onchange = e => { CT.music = e.target.files[0] || null; again(); };
  $('ctin').onchange = e => CT.intro.on = e.target.checked; $('ctout').onchange = e => CT.outro.on = e.target.checked; $('ctlogo').onchange = e => CT.logo = e.target.checked;
  ['ctit', 'ctis', 'ctot', 'ctos'].forEach(id => $(id).oninput = e => { const [o, k] = { ctit: [CT.intro, 'title'], ctis: [CT.intro, 'sub'], ctot: [CT.outro, 'title'], ctos: [CT.outro, 'sub'] }[id]; o[k] = e.target.value; });
  box.querySelectorAll('.ctclip').forEach(row => {
    const i = +row.dataset.i, c = CT.clips[i], vid = row.querySelector('video');
    if (vid) vid.addEventListener('loadedmetadata', () => { vid.currentTime = +c.in || 0; });
    row.querySelectorAll('[data-k]').forEach(inp => inp[inp.type === 'range' || inp.type === 'text' || inp.tagName === 'INPUT' && inp.type !== 'checkbox' ? 'oninput' : 'onchange'] = () => {
      const k = inp.dataset.k;
      if (k === 'scrub') { if (vid) vid.currentTime = +inp.value; c._at = +inp.value; return; }
      if (k === 'mute') c.mute = inp.checked; else if (['in', 'out', 'dur'].includes(k)) { c[k] = Math.max(0, +inp.value || 0); if (c.kind === 'video') { c.in = Math.min(c.in || 0, c.len); c.out = Math.min(Math.max(c.out ?? c.len, (c.in || 0) + 0.3), c.len); if (vid && k !== 'dur') vid.currentTime = c[k]; } } else c[k] = inp.value;
    });
    row.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'del') CT.clips.splice(i, 1);
      if (a === 'up' && i > 0) [CT.clips[i - 1], CT.clips[i]] = [CT.clips[i], CT.clips[i - 1]];
      if (a === 'down' && i < CT.clips.length - 1) [CT.clips[i + 1], CT.clips[i]] = [CT.clips[i], CT.clips[i + 1]];
      if (a === 'split') { const at = c._at ?? ((+c.in || 0) + ((c.out ?? c.len) - (c.in || 0)) / 2); if (at <= (c.in || 0) + 0.2 || at >= (c.out ?? c.len) - 0.2) return toast('Move the slider inside the clip first, then cut.', 'error'); const el2 = document.createElement('video'); el2.src = c.src; el2.playsInline = true; el2.preload = 'auto'; CT.clips.splice(i + 1, 0, { ...c, el: el2, in: at, text: '' }); c.out = at; }
      again();
    });
  });
  const stop = { now: false };
  const run = async rec => {
    if (!CT.clips.length) return toast('Add photos or videos first.', 'error');
    stop.now = false; const cv = $('ctcv'), pr = $('ctprog'), btn = $('ctexp'), out = $('ctout2'); btn.disabled = true; $('ctplay').disabled = true;
    if (rec) out.innerHTML = '<p class="hint">Recording in real time… keep this page open and in front.</p>';
    try {
      const r = await L.playProject(cv, { ...CT }, { record: rec, stop, onTime: (t, T) => { if (pr) pr.style.width = Math.min(100, t / T * 100) + '%'; } });
      if (r && !stop.now) {
        const ext = r.type.includes('mp4') ? 'mp4' : 'webm', name = `jOsei-${CT.fmt.replace(':', 'x')}-${today()}.${ext}`, url = URL.createObjectURL(r.blob), file = new File([r.blob], name, { type: r.type });
        out.innerHTML = `<video class="rlvid" src="${url}" controls playsinline></video><p class="hint">${(r.blob.size / 1048576).toFixed(1)} MB · ${ext.toUpperCase()}</p><div class="row" style="gap:6px;justify-content:center"><a class="btn pri" href="${url}" download="${name}">Download</a>${navigator.canShare && navigator.canShare({ files: [file] }) ? '<button class="btn wa" id="ctshare">Post / share</button>' : ''}<button class="btn" data-tab="ct:cap">✍️ Write the caption</button></div>${ext === 'webm' ? '<p class="hint">This browser saves WebM. For Instagram, export in Chrome on a phone (MP4) or convert it.</p>' : ''}`;
        const s = $('ctshare'); if (s) s.onclick = () => navigator.share({ files: [file] }).catch(() => {});
        out.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tabs.ct = 'cap'; render(); });
      }
    } catch (er) { out.innerHTML = `<p class="hint" style="color:var(--red)">${esc(er.message)}</p>`; }
    btn.disabled = false; $('ctplay').disabled = false;
  };
  $('ctplay').onclick = () => run(false); $('ctstop').onclick = () => { stop.now = true; }; $('ctexp').onclick = () => { if (!L.canRecord()) return toast('This browser cannot export video. Use Chrome.', 'error'); run(true); };
  // first frame
  L.stillFrame($('ctcv'), CT).catch(() => {});
}

function postUI(box, L) {
  const P = CT.post, kind = L.POSTS.find(x => x[0] === P.kind) || L.POSTS[0], biz = M.biz || {};
  if (P.head === undefined) { P.head = kind[2]; P.sub = kind[3]; }
  if (P.foot === undefined) P.foot = [biz.name || 'jOsei Media Hub', biz.whatsapp].filter(Boolean).join(' · ');
  const pool = CT.gal ? galPhotos(CT.gal) : [];
  box.innerHTML = `<div class="ctgrid"><div><section class="card mb"><h2>What is the post about?</h2><div class="ctmoods">${L.POSTS.map(([k, n]) => `<button data-pk="${k}" aria-pressed="${P.kind === k}">${n}</button>`).join('')}</div>
      <div class="form" style="margin-top:10px"><label class="fld wide"><span>Headline</span><input id="pth" value="${esc(P.head)}"></label><label class="fld wide"><span>Words under it</span><input id="pts" value="${esc(P.sub)}"></label><label class="fld wide"><span>Bottom line</span><input id="ptf" value="${esc(P.foot)}"></label>
        <label class="fld"><span>Size</span><select id="ptfmt">${Object.entries(L.FORMATS).filter(([k]) => k !== '16:9').map(([k, f]) => `<option value="${k}"${P.fmt === k ? ' selected' : ''}>${k} · ${k === '9:16' ? 'Story / Status' : f[2]}</option>`).join('')}</select></label>
        <label class="fld"><span>Look</span><select id="ptlook">${Object.entries(L.LOOKS).map(([k, l]) => `<option value="${k}"${P.look === k ? ' selected' : ''}>${l.n}</option>`).join('')}</select></label>
        <label class="fld"><span>Layout</span><select id="ptsty">${L.POST_STYLES.map(([k, n]) => `<option value="${k}"${P.style === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="fld"><span>Colour</span><select id="ptgr">${Object.entries(L.GRADES).map(([k, l]) => `<option value="${k}"${P.grade === k ? ' selected' : ''}>${l[0]}</option>`).join('')}</select></label></div></section>
    <section class="card mb"><h2>Photo</h2><div class="row" style="gap:8px;flex-wrap:wrap"><select id="ptgal" style="flex:1;min-width:200px"><option value="">From a gallery…</option>${galOpts(CT.gal)}</select><label class="btn">${ic('up')}From this device<input type="file" id="ptfile" accept="image/*" hidden></label></div>
      ${pool.length ? `<div class="ctpool">${pool.slice(0, 120).map(id => `<img data-ppid="${id}" loading="lazy" alt="" src="${thumb(id, 240)}">`).join('')}</div>` : ''}
      <h3 style="margin:14px 0 6px">Carousel</h3><p class="hint">Pick up to 10 photos from the gallery above, then make a swipeable set of framed slides (4:5) with your look and slide numbers.</p><button class="btn" id="ptcar">Make a carousel from ${CT.carousel ? CT.carousel.length : 0} chosen</button> <button class="btn sm" id="ptcarclr">Clear</button></section></div>
    <div class="ctside"><section class="card"><h2>Preview</h2><div class="ctstage ct${P.fmt.replace(':', 'x')}"><canvas id="ptcv"></canvas></div><div class="row" style="gap:6px;justify-content:center;margin-top:8px"><button class="btn pri" id="ptdl">Download PNG</button><button class="btn" id="ptsh">Share</button></div><div id="ptcarout"></div></section></div></div>`;
  const draw = () => L.drawPost($('ptcv'), P);
  draw();
  box.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { const k = L.POSTS.find(x => x[0] === b.dataset.pk); Object.assign(P, { kind: k[0], head: k[2], sub: k[3] }); postUI(box, L); });
  const bind = (id, k, re) => $(id)[/^(pth|pts|ptf)$/.test(id) ? 'oninput' : 'onchange'] = e => { P[k] = e.target.value; re ? postUI(box, L) : draw(); };
  bind('pth', 'head'); bind('pts', 'sub'); bind('ptf', 'foot'); bind('ptfmt', 'fmt', 1); bind('ptlook', 'look'); bind('ptsty', 'style'); bind('ptgr', 'grade');
  $('ptgal').onchange = e => { CT.gal = e.target.value; postUI(box, L); };
  $('ptfile').onchange = async e => { const f = e.target.files[0]; if (f) { P.bm = await createImageBitmap(f).catch(() => null); draw(); } };
  CT.carousel = CT.carousel || [];
  box.querySelectorAll('[data-ppid]').forEach(im => { if (CT.carousel.includes(im.dataset.ppid)) im.classList.add('on'); im.onclick = async () => {
    const id = im.dataset.ppid; P.bm = await L.loadPhoto(id); draw();
    const at = CT.carousel.indexOf(id); if (at >= 0) CT.carousel.splice(at, 1); else if (CT.carousel.length < 10) CT.carousel.push(id); im.classList.toggle('on', CT.carousel.includes(id)); $('ptcar').textContent = `Make a carousel from ${CT.carousel.length} chosen`; }; });
  $('ptcarclr').onclick = () => { CT.carousel = []; postUI(box, L); };
  const name = () => `jOsei-${P.kind}-${P.fmt.replace(':', 'x')}.png`;
  $('ptdl').onclick = () => { const a = document.createElement('a'); a.href = $('ptcv').toDataURL('image/png'); a.download = name(); a.click(); };
  $('ptsh').onclick = () => $('ptcv').toBlob(b => { const f = new File([b], name(), { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else toast('Sharing files is not available here: use Download.', 'error'); });
  $('ptcar').onclick = async () => {
    if (CT.carousel.length < 2) return toast('Tap at least 2 photos for a carousel.', 'error');
    const out = $('ptcarout'); out.innerHTML = '<p class="hint">Making slides…</p>'; const urls = [];
    for (let i = 0; i < CT.carousel.length; i++) {
      const bm = await L.loadPhoto(CT.carousel[i]), c = document.createElement('canvas');
      await L.drawPost(c, { ...P, fmt: '4:5', style: i === 0 ? P.style : 'frame', bm, head: i === 0 ? P.head : '', sub: i === 0 ? P.sub : '', foot: `${i + 1} / ${CT.carousel.length}  ·  ${P.foot}` });
      urls.push(c.toDataURL('image/jpeg', 0.92));
    }
    out.innerHTML = `<div class="ctpool" style="margin-top:10px">${urls.map((u, i) => `<a href="${u}" download="jOsei-carousel-${i + 1}.jpg"><img src="${u}" alt="Slide ${i + 1}"></a>`).join('')}</div><button class="btn pri" id="ptcarall" style="margin-top:8px">Download all ${urls.length} slides</button>`;
    $('ptcarall').onclick = () => urls.forEach((u, i) => setTimeout(() => { const a = document.createElement('a'); a.href = u; a.download = `jOsei-carousel-${i + 1}.jpg`; a.click(); }, i * 350));
  };
}

function capUI(box, L) {
  const v = CT.capv || (CT.capv = { kind: 'wedding', name: '', place: 'Bolgatanga', quote: '', extra: '', cta: '', handle: '' });
  const caps = L.captionsFor(v.kind, v);
  box.innerHTML = `<div class="ctgrid"><div><section class="card mb"><h2>Caption for your post</h2><div class="ctmoods">${Object.entries(L.CAPTION_KINDS).map(([k, x]) => `<button data-ck="${k}" aria-pressed="${v.kind === k}">${x.n}</button>`).join('')}</div>
      <div class="form" style="margin-top:10px"><label class="fld"><span>Client name(s)</span><input data-cv="name" value="${esc(v.name)}" placeholder="e.g. Ama & Kofi"></label><label class="fld"><span>Place</span><input data-cv="place" value="${esc(v.place)}"></label>
        <label class="fld"><span>Tag the client (@handle)</span><input data-cv="handle" value="${esc(v.handle)}" placeholder="@their_instagram"></label><label class="fld"><span>Their words (for reviews)</span><input data-cv="quote" value="${esc(v.quote)}"></label>
        <label class="fld wide"><span>Extra line (optional)</span><input data-cv="extra" value="${esc(v.extra)}" placeholder="e.g. Venue: … · Makeup: @…"></label><label class="fld wide"><span>Call to action</span><input data-cv="cta" value="${esc(v.cta)}" placeholder="Book your session: link in bio or WhatsApp us."></label></div></section>
    ${caps.map((c, i) => `<section class="card mb ctcap"><pre>${esc(c)}</pre><button class="btn sm" data-copy="${i}">Copy</button></section>`).join('')}
    <p class="hint">Ask the client before you post their photos or tag them. Tagging them lets their friends see your work: that is how reels bring new clients.</p></div>
    <div class="ctside"><section class="card"><h2>Weekly posting plan</h2><div class="list">${L.PLAN.map(([d, t, s]) => `<div class="li" style="cursor:auto"><div class="m"><b>${d}: ${esc(t)}</b><small>${esc(s)}</small></div></div>`).join('')}</div><p class="hint">Post at times your followers are online: often 7–9 am and 7–10 pm.</p></section></div></div>`;
  box.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { v.kind = b.dataset.ck; capUI(box, L); });
  box.querySelectorAll('[data-cv]').forEach(i => i.onchange = () => { v[i.dataset.cv] = i.value.trim(); capUI(box, L); });
  box.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(caps[+b.dataset.copy]).then(() => toast('Caption copied', 'ok')));
}
/* ---------- Social media: plan, log, analyse, and set up the profiles to bring in clients ---------- */
let soMod = null; const soLib = async () => soMod || (soMod = await import('./social.js'));
const SO = () => ({ goal: 4, accounts: {}, profile: {}, ...(M.S.social || {}) });
const saveSO = async (patch) => { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), social: { ...SO(), ...patch } } }); };
const SO_URL = { Instagram: h => `https://instagram.com/${h}`, TikTok: h => `https://www.tiktok.com/@${h}`, Facebook: h => `https://facebook.com/${h}`, YouTube: h => `https://youtube.com/@${h}`, LinkedIn: h => /^https?:/.test(h) ? h : `https://www.linkedin.com/company/${h}`, WhatsApp: h => `https://wa.me/${String(h).replace(/\D/g, '')}` };
const SO_PLAN = [[1, 'Behind the scenes', 'Story', 'Behind the scenes'], [2, 'Tip: how to prepare for your shoot', 'Carousel', 'Tip / education'], [3, 'Reel from a recent shoot', 'Reel', 'Wedding'], [4, 'Client review image', 'Photo', 'Client review'], [5, 'Just delivered: favourites carousel', 'Carousel', 'Wedding'], [6, 'Stories from the day’s shoot', 'Story', 'Behind the scenes'], [0, 'Offer, mini sessions or open dates', 'Photo', 'Offer / promo']];
/* ---------- automatic numbers from Instagram, Facebook, YouTube and TikTok (tokens stay on the server) ---------- */
const TT_SCOPES = 'user.info.basic,user.info.profile,user.info.stats,video.list';
const ttRedirect = () => location.origin + location.pathname;
let soSyncing = false, ttChecked = false, soAutoAt = 0;
async function soSync(quiet, auto) {
  if (soSyncing) return; soSyncing = true;
  const L = await soLib(); let st; try { st = await driveStatus(store); } catch (e) { soSyncing = false; if (!quiet) toast(e.message, 'error'); return; }
  const jobs = [['Instagram', 'igsync', st.ig && st.ig.on], ['YouTube', 'ytsync', st.yt && st.yt.on], ['TikTok', 'ttsync', st.tt && st.tt.on], ['Facebook', 'fbsync', st.fb && st.fb.on]].filter(x => x[2]);
  if (!jobs.length) { soSyncing = false; if (auto) sessionStorage.setItem('jsnoconn', '1'); if (!quiet) toast('Connect an account first (Profile check tab).', 'error'); return; }
  const S = SO(), accounts = { ...S.accounts }, done = [], fails = [];
  for (const [pl, act] of jobs) {
    try {
      const r = await socialFn(store, act);
      let n = 0; for (const { id, d } of L.mergeMedia(pl, M.L('spost'), r.media || [])) { if (id) M.save('spost', id, d); else M.add('spost', d); n++; }
      accounts[pl] = L.logFollowers(accounts[pl], r.followers, today(), r.username);
      done.push(`${pl}: ${n} posts`);
    } catch (e) { fails.push(`${pl}: ${e.message}`); }
  }
  try { await saveSO({ accounts, synced: new Date().toISOString() }); } catch { /* keep going */ }
  soSyncing = false;
  if (!quiet || fails.length) toast([done.length ? 'Updated ' + done.join(' · ') : '', fails.join(' · ')].filter(Boolean).join(' — '), fails.length ? 'error' : 'ok');
  if (view === 'social') render();
}
/** Back from TikTok's login page: ?code=…&state=… */
async function ttReturn() {
  const q = new URLSearchParams(location.search), code = q.get('code'), state = q.get('state');
  if (!state || !state.startsWith('tt') || state !== sessionStorage.getItem('jsttstate')) return false;
  sessionStorage.removeItem('jsttstate'); history.replaceState(null, '', location.pathname + '#social');
  if (!code) { toast('TikTok was not connected: ' + (q.get('error_description') || q.get('error') || 'cancelled'), 'error'); return true; }
  try { const r = await socialFn(store, 'ttconnect', { code, redirect: ttRedirect() }); toast(`TikTok connected${r.username ? ' as @' + r.username : ''}`, 'ok'); tabs.so = 'profile'; soSync(true); } catch (e) { toast(e.message, 'error'); }
  return true;
}
async function soConnCard() {
  const el = $('soconn'); if (!el) return;
  let st; try { st = await driveStatus(store); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  const admin = A() === 'admin', ig = st.ig || {}, yt = st.yt || {}, tt = st.tt || {}, fb = st.fb || {}, po = st.post || {};
  const postRow = (on, id, steps) => `<div class="sopost"><b>Posting from jOsei</b> ${on ? '<span class="chip c-green">Allowed</span>' : '<span class="chip c-grey">Not yet</span>'}<p class="hint">${steps}</p>${id ? `<button class="btn sm" id="${id}">${on ? 'Allow again' : 'Allow posting'}</button>` : ''}</div>`;
  const row = (name, on, who, body) => `<details class="soconn"${on ? '' : ' open'}><summary><b>${name}</b> ${on ? `<span class="chip c-green">Connected${who ? ' · ' + esc(who) : ''}</span>` : '<span class="chip c-grey">Not connected</span>'}</summary>${admin ? body : '<p class="hint">Only an admin can connect accounts.</p>'}</details>`;
  el.innerHTML = `<h2>Automatic numbers</h2><p class="hint">Connect your accounts and the posts, views, likes, comments, saves, shares and followers fill in by themselves (every time this page opens, at most every 6 hours, or with “Sync now”). Keys stay on the server.</p>
    ${row('Instagram', ig.on, ig.username && '@' + ig.username, `<p class="hint">Your Instagram must be a <b>Professional account</b> (Business or Creator): Instagram app → Settings → Account type and tools. Then use <b>one</b> of these two ways.</p><p><b>Way 1 · Instagram login</b> (needs a Meta business portfolio)</p><ol class="sosteps"><li><a href="https://developers.facebook.com/apps" target="_blank" rel="noopener">developers.facebook.com/apps</a> → <b>Create app</b> → use case <b>“Manage messaging & content on Instagram”</b>.</li><li>Use cases → Customize → <b>API setup with Unified login</b> → <b>Add account</b> → <b>Generate token</b> (it starts with IGAA). Copy it.</li></ol><p><b>Way 2 · Facebook login</b> (if Meta says you can't create a business)</p><ol class="sosteps"><li>Link Instagram to your Facebook Page: Facebook → switch to your Page → <b>Settings → Linked accounts → Instagram → Connect</b>.</li><li>In your Meta app: Use cases → Customize → <b>Permissions and features</b> → Add <b>instagram_basic, instagram_manage_insights, pages_show_list, pages_read_engagement, business_management</b>.</li><li>Open <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener">Graph API Explorer</a>: pick your app, <b>User token</b>, add those same 5 permissions → <b>Generate Access Token</b>; tick your jOsei Page and Instagram when Facebook asks.</li><li>Make it last: paste it in the <a href="https://developers.facebook.com/tools/debug/accesstoken/" target="_blank" rel="noopener">Access Token Debugger</a> → Debug → <b>Extend Access Token</b> (bottom). Copy the new token (it starts with EAA).</li></ol><p class="hint">Paste the token from either way here and press Connect. The app can stay in development mode: it only reads your own account.</p>
      <div class="row" style="gap:6px"><input id="igtok" type="password" placeholder="Paste the access token (IGAA… or EAA…)" style="flex:1" autocomplete="off"><button class="btn pri" id="igsave">Connect</button>${ig.on ? '<button class="btn" id="igoff">Disconnect</button>' : ''}</div>${ig.on ? `<p class="hint">${ig.via === 'fb' ? `Connected through the Facebook Page ${esc(ig.page || '')}. ${ig.expires ? `The token runs out on ${esc(new Date(ig.expires).toLocaleDateString('en-GB'))}: make a new one before then.` : 'The token does not expire.'}` : ig.expires ? `Token renews itself weekly (next expiry ${esc(new Date(ig.expires).toLocaleDateString('en-GB'))}).` : ''}</p>` : ''}`)}
    ${row('YouTube', yt.on, yt.title, `<ol class="sosteps"><li>Open <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">YouTube Data API v3</a> in the same Google Cloud project you use for Drive → <b>Enable</b>.</li><li><b>APIs & Services → Credentials → Create credentials → API key</b>. Restrict it to “YouTube Data API v3”.</li><li>Paste the key and your channel handle (e.g. @joseimediahub).</li></ol>
      <div class="row" style="gap:6px;flex-wrap:wrap"><input id="ytkey" type="password" placeholder="${yt.on ? 'Key saved (paste to change)' : 'YouTube API key'}" style="flex:1;min-width:180px" autocomplete="off"><input id="ythandle" placeholder="@handle" value="${esc(yt.handle || '')}" style="width:160px"><button class="btn pri" id="ytsave">Connect</button>${yt.on ? '<button class="btn" id="ytoff">Disconnect</button>' : ''}</div>
      ${postRow(po.yt, st.clientId ? 'ytpostgo' : '', `${po.yt ? `Posting to ${esc(po.ytTitle || 'your channel')}. ` : ''}In Google Cloud → <b>Google Auth Platform → Data access → Add scopes</b>, add <code>…/auth/youtube.upload</code> and <code>…/auth/youtube.readonly</code>, Save. Then press the button and pick your jOsei channel.${st.clientId ? '' : ' Set up Google Drive in Settings first.'}`)}${po.yt ? '<button class="btn sm" id="ytpostoff">Stop posting</button>' : ''}`)}
    ${row('TikTok', tt.on, tt.username && '@' + tt.username, `<ol class="sosteps"><li>Go to <a href="https://developers.tiktok.com/apps" target="_blank" rel="noopener">developers.tiktok.com</a> → <b>Manage apps → Connect an app</b>.</li><li>Add products <b>Login Kit</b> and the scopes <b>user.info.basic, user.info.profile, user.info.stats, video.list</b>.</li><li>Under Login Kit, add this <b>Redirect URI</b>: <code>${esc(ttRedirect())}</code> (and under Web, the site <code>${esc(location.origin)}</code>).</li><li>Switch the app to <b>Sandbox</b>, add your TikTok account under <b>Target users</b>. (No review needed for your own account.)</li><li>Copy the <b>Client key</b> and <b>Client secret</b> here, press Save, then <b>Log in with TikTok</b>.</li></ol>
      <div class="row" style="gap:6px;flex-wrap:wrap"><input id="ttkey" placeholder="Client key" value="${esc(tt.clientKey || '')}" style="flex:1;min-width:160px" autocomplete="off"><input id="ttsec" type="password" placeholder="${tt.set ? 'Secret saved (paste to change)' : 'Client secret'}" style="flex:1;min-width:160px" autocomplete="off"><button class="btn" id="ttsave">Save</button>${tt.set ? '<button class="btn pri" id="ttgo">Log in with TikTok</button>' : ''}${tt.set ? '<button class="btn" id="ttoff">Disconnect</button>' : ''}</div>
      ${tt.on ? postRow(po.tt, 'ttpostgo', 'In your TikTok developer app add the product <b>Content Posting API</b> and the scope <b>video.upload</b> (Brave works if Chrome spins). Then press the button and log in again. Videos go to your TikTok inbox as drafts.') : ''}`)}
    ${row('Facebook Page', fb.on, fb.name, `<ol class="sosteps"><li>Open <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener">developers.facebook.com/apps</a> → your app → <b>Use cases → Add use case → “Manage everything on your Page”</b>. Then Customize → add <b>pages_show_list, pages_read_engagement, read_insights</b>.</li><li>Open <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener">Graph API Explorer</a>: pick your app, <b>User token</b>, add those 3 permissions → <b>Generate Access Token</b>; tick your jOsei Page when Facebook asks.</li><li>Make it last: paste it in the <a href="https://developers.facebook.com/tools/debug/accesstoken/" target="_blank" rel="noopener">Access Token Debugger</a> → Debug → <b>Extend Access Token</b>. Copy the new token (EAA…) and paste it here.</li></ol>
      <div class="row" style="gap:6px"><input id="fbtok" type="password" placeholder="Paste the Facebook token (EAA…)" style="flex:1" autocomplete="off"><button class="btn pri" id="fbsave">Connect</button>${fb.on ? '<button class="btn" id="fboff">Disconnect</button>' : ''}</div>${fb.on ? `<p class="hint">${fb.expires ? `The token runs out on ${esc(new Date(fb.expires).toLocaleDateString('en-GB'))}: make a new one before then.` : 'The token does not expire.'}</p>${postRow(po.fbPosting, '', po.fbPosting ? 'This token can post videos to the Page.' : 'To post from jOsei: in Graph API Explorer add <b>pages_manage_posts</b> to the permissions you tick, make a new token the same way, and paste it above.')}` : ''}`)}
    <details class="soconn"><summary><b>LinkedIn</b> <span class="chip c-grey">By hand</span></summary><p class="hint">LinkedIn only gives page numbers to approved marketing partners, so log LinkedIn posts and followers by hand (New post, and the follower boxes below).</p></details>`;
  if (!admin) return;
  const act = (id, fn) => { const b = $(id); if (b) b.onclick = async () => { b.disabled = true; try { await fn(); } catch (e) { toast(e.message, 'error'); } b.disabled = false; }; };
  act('igsave', async () => { const r = await socialFn(store, 'ig', { token: $('igtok').value }); toast(`Instagram connected: @${r.username} (${r.followers} followers)`, 'ok'); await soSync(true); soConnCard(); });
  act('fbsave', async () => { const r = await socialFn(store, 'fb', { token: $('fbtok').value }); toast(`Facebook connected: ${r.name} (${r.followers} followers)`, 'ok'); await soSync(true); soConnCard(); });
  act('fboff', async () => { if (!await ask('Disconnect Facebook? Numbers already saved stay.')) return; await socialFn(store, 'off-fb'); soConnCard(); });
  act('igoff', async () => { if (!await ask('Disconnect Instagram? Numbers already saved stay.')) return; await socialFn(store, 'off-ig'); soConnCard(); });
  act('ytsave', async () => { const r = await socialFn(store, 'yt', { key: $('ytkey').value, handle: $('ythandle').value }); toast(`YouTube connected: ${r.title} (${r.followers} subscribers)`, 'ok'); await soSync(true); soConnCard(); });
  act('ytoff', async () => { if (!await ask('Disconnect YouTube?')) return; await socialFn(store, 'off-yt'); soConnCard(); });
  act('ttsave', async () => { await socialFn(store, 'tt', { clientKey: $('ttkey').value, secret: $('ttsec').value }); toast('Saved. Now press “Log in with TikTok”.', 'ok'); soConnCard(); });
  act('ytpostgo', async () => { const r = await ytPostConnect(store, st.clientId); toast(`YouTube posting allowed${r.title ? ': ' + r.title : ''}`, 'ok'); soConnCard(); });
  act('ytpostoff', async () => { if (!await ask('Stop posting to YouTube from jOsei?')) return; await socialFn(store, 'off-ytpost'); soConnCard(); });
  act('ttpostgo', async () => {
    const state = 'tt' + Math.random().toString(36).slice(2, 12); sessionStorage.setItem('jsttstate', state);
    location.href = `https://www.tiktok.com/v2/auth/authorize/?client_key=${encodeURIComponent(tt.clientKey)}&scope=${encodeURIComponent(TT_SCOPES + ',video.upload')}&response_type=code&redirect_uri=${encodeURIComponent(ttRedirect())}&state=${state}`;
  });
  act('ttoff', async () => { if (!await ask('Disconnect TikTok?')) return; await socialFn(store, 'off-tt'); soConnCard(); });
  act('ttgo', async () => {
    const state = 'tt' + Math.random().toString(36).slice(2, 12); sessionStorage.setItem('jsttstate', state);
    location.href = `https://www.tiktok.com/v2/auth/authorize/?client_key=${encodeURIComponent(tt.clientKey)}&scope=${encodeURIComponent(TT_SCOPES)}&response_type=code&redirect_uri=${encodeURIComponent(ttRedirect())}&state=${state}`;
  });
}
function social() {
  return `<div class="ph"><div><h1>Social media</h1><p class="sub">Plan your posts, log how they do, see what brings clients, and set up your profiles to win more bookings</p></div><button class="btn pri" id="sonew">${ic('plus')}New post</button></div>
    ${tabBar('so', [['dash', '📊 Dashboard'], ['post', '🚀 Post a video'], ['plan', '🗓️ Planner'], ['posts', '📝 Posts'], ['profile', '✅ Profile check']], 'dash')}<div id="sobody"><p class="hint">Loading…</p></div>`;
}
social.after = async () => {
  const L = await soLib(), box = $('sobody'); if (!box) return;
  $('sonew').onclick = () => spostSheet(null, L);
  const tab = tabs.so || 'dash', S = SO(), posts = M.L('spost');
  const st = L.socialStats({ posts, bookings: M.L('booking'), money: b => M.money(b), accounts: S.accounts, today: today(), goal: +S.goal || 4 });
  if (tab === 'dash') box.innerHTML = soDash(L, st, S);
  else if (tab === 'post') {
    box.innerHTML = '<p class="hint">Loading…</p>';
    const [PV, stt] = await Promise.all([import('./postvid.js'), A() === 'admin' ? driveStatus(store).catch(() => ({})) : Promise.resolve({})]);
    if ((tabs.so || 'dash') !== 'post' || !$('sobody')) return;
    PV.mount(box, { store, admin: A() === 'admin', post: stt.post || {}, toast,
      log: (platform, d) => { const n = new Date(); M.add('spost', { date: today(), time: `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`, platform, topic: L.guessTopic(d.caption || ''), ...d, caption: String(d.caption || '').slice(0, 2200), title: String(d.title || '').slice(0, 100) || `${platform} video` }); },
      done: () => soSync(true) });
    return;
  }
  else if (tab === 'plan') box.innerHTML = soPlan(L, posts);
  else if (tab === 'posts') box.innerHTML = soPosts(posts);
  else box.innerHTML = soProfile(L, S, st);
  box.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => spostSheet(b.dataset.sp, L));
  box.querySelectorAll('[data-spnew]').forEach(b => b.onclick = () => spostSheet(null, L, { date: b.dataset.spnew }));
  box.querySelectorAll('[data-ctgo]').forEach(b => b.onclick = () => { tabs.ct = b.dataset.ctgo; go('content'); });
  box.querySelectorAll('[data-tabgo]').forEach(b => b.onclick = () => { const [g, v] = b.dataset.tabgo.split(':'); tabs[g] = v; render(); });
  const fill = $('sofill'); if (fill) fill.onclick = () => {
    const start = new Date(today() + 'T12:00'); let made = 0;
    for (let i = 1; i <= 7; i++) { const d = new Date(start); d.setDate(d.getDate() + i); const iso = d.toISOString().slice(0, 10), p = SO_PLAN.find(x => x[0] === d.getDay());
      if (!p || posts.some(x => x.date === iso)) continue; M.add('spost', { date: iso, time: '19:00', platform: 'Instagram', type: p[2], topic: p[3], title: p[1], status: 'Planned' }); made++; }
    toast(made ? `${made} posts planned for next week` : 'Next week is already planned', 'ok'); render();
  };
  if (tab === 'profile') { soProfileWire(L, S); soConnCard(); }
  const sy = $('sosync'); if (sy) sy.onclick = () => { sessionStorage.removeItem('jsnoconn'); sy.disabled = true; sy.textContent = 'Syncing…'; soSync(false); };
  if (!soSyncing && !sessionStorage.getItem('jsnoconn') && Date.now() - soAutoAt > 6 * 3600e3 && (!S.synced || Date.now() - Date.parse(S.synced) > 6 * 3600e3)) { soAutoAt = Date.now(); soSync(true, true); }
};
const pct = x => `${(x * 100).toFixed(1)}%`;
const delta = (a, b) => !b ? '' : `<em class="${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) / b * 100))}%</em>`;
function soDash(L, st, S) {
  const n = st.now, b = st.before, adv = L.advice(st, S.profile), tbl = (title, rows) => rows.length ? `<section class="card"><h2>${title}</h2><table class="sotbl"><tr><th></th><th>Posts</th><th>Avg score</th><th>Eng. rate</th><th>Enquiries</th></tr>${rows.slice(0, 6).map((r, i) => `<tr${i === 0 ? ' class="best"' : ''}><td>${esc(r.k)}</td><td>${r.posts}</td><td>${r.avg.toFixed(0)}</td><td>${r.rate ? pct(r.rate) : '–'}</td><td>${r.leads}</td></tr>`).join('')}</table></section>` : '';
  const tile = (l, v, f) => `<div class="stat"><div class="t"><div><div class="l">${l}</div><div class="v">${v}</div></div></div><div class="f">${f}</div></div>`;
  const fol = st.followers;
  return `<div class="row mb" style="gap:8px;align-items:center"><button class="btn sm" id="sosync">↻ Sync now</button><small class="hint">${S.synced ? `Numbers from Instagram, Facebook, YouTube and TikTok last updated ${esc(ago(S.synced))}` : 'Connect your accounts under Profile check to fill the numbers in by themselves.'}</small></div><div class="stats mb">${tile('Posts (30 days)', n.posts, `${delta(n.posts, b.posts)} goal ${st.goal}/week`)}${tile('Views (30 days)', n.views.toLocaleString(), delta(n.views, b.views))}${tile('Engagement rate', n.views ? pct(n.rate) : '–', 'likes, comments, shares, saves per view')}${tile('Enquiries from social', st.recentEnq, `bookings with a social source, 30 days · ${n.leads} logged on posts`)}${tile('Followers', fol.length ? fol.reduce((s, f) => s + (f.n || 0), 0).toLocaleString() : '–', fol.map(f => `${f.platform} ${f.n ?? '?'}${f.change ? ` (${f.change > 0 ? '+' : ''}${f.change})` : ''}`).join(' · ') || '<a href="#social" data-tabgo="so:profile">Add your accounts</a>')}</div>
    <div class="sogrid"><section class="card"><h2>What to do next</h2><ol class="soadv">${adv.map(([p, t]) => `<li class="p${p}">${esc(t)}</li>`).join('')}</ol></section>
    <section class="card"><h2>Posting rhythm</h2><div class="soweeks">${[...st.weeks].reverse().map((w, i) => `<div><i style="height:${Math.min(100, w / Math.max(st.goal, 1) * 100)}%" class="${w >= st.goal ? 'ok' : ''}"></i><small>${i === 3 ? 'This week' : `${3 - i} wk ago`}</small><b>${w}</b></div>`).join('')}</div><p class="hint">Goal: ${st.goal} posts a week. ${st.planned.length} planned ahead.</p><button class="btn sm" data-tabgo="so:plan">Open the planner</button></section></div>
    ${st.bySource.length ? `<section class="card mb"><h2>Which platform brings paying clients</h2><table class="sotbl"><tr><th></th><th>Enquiries</th><th>Booked</th><th>Paid so far</th></tr>${st.bySource.map(r => `<tr><td>${r.platform}</td><td>${r.enquiries}</td><td>${r.won}</td><td>${fmt(r.paid)}</td></tr>`).join('')}</table><p class="hint">From the “Enquiry source” on bookings.</p></section>` : ''}
    ${st.top.length ? `<section class="card mb"><h2>Best posts</h2><div class="list">${st.top.map(p => `<button class="li" data-sp="${p.id}"><div class="m"><b>${esc(p.title || p.type || 'Post')}</b><small>${esc([p.date, p.platform, p.type, p.topic].filter(Boolean).join(' · '))}</small></div><small>${(+p.views || 0).toLocaleString()} views · ${L.engage(p).e} eng.${+p.leads ? ` · ${p.leads} enq.` : ''}</small></button>`).join('')}</div></section>` : ''}
    <div class="sogrid">${tbl('By type', st.byType)}${tbl('By topic', st.byTopic)}${tbl('By day', st.byDay)}${tbl('By time of day', st.byHour)}${tbl('By platform', st.byPlatform)}</div>
    ${st.count ? '' : '<p class="hint">Log your posts (Posts tab) with their numbers from Instagram / TikTok insights a few days after posting. The dashboard and the advice fill in from those.</p>'}`;
}
function soPlan(L, posts) {
  const d0 = new Date(today() + 'T12:00'), days = [...Array(14)].map((_, i) => { const d = new Date(d0); d.setDate(d.getDate() + i); return d; });
  const ideas = posts.filter(p => p.status === 'Idea');
  return `<div class="row mb" style="gap:8px;flex-wrap:wrap"><button class="btn pri" id="sofill">✨ Plan next week for me</button><button class="btn" data-ctgo="reel">🎬 Make a reel</button><button class="btn" data-ctgo="post">🖼️ Make a post</button></div>
    <div class="socal">${days.map(d => { const iso = d.toISOString().slice(0, 10), ps = posts.filter(p => p.date === iso).sort((a, b) => String(a.time).localeCompare(String(b.time)));
      return `<div class="soday${iso === today() ? ' tod' : ''}"><div class="sodh"><b>${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</b><button class="btn sm" data-spnew="${iso}" aria-label="Add a post">+</button></div>${ps.map(p => `<button class="sochip st-${(p.status || 'Planned').toLowerCase()}" data-sp="${p.id}"><small>${esc([p.time, p.platform, p.type].filter(Boolean).join(' · '))}</small>${esc(p.title || p.topic || 'Post')}</button>`).join('')}</div>`; }).join('')}</div>
    <section class="card" style="margin-top:12px"><h2>Ideas (${ideas.length})</h2>${ideas.length ? `<div class="list">${ideas.map(p => `<button class="li" data-sp="${p.id}"><div class="m"><b>${esc(p.title || 'Idea')}</b><small>${esc([p.type, p.topic].filter(Boolean).join(' · '))}</small></div></button>`).join('')}</div>` : '<p class="empty">Save ideas as you get them (New post → status Idea).</p>'}</section>`;
}
function soPosts(posts) {
  const all = [...posts].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return `<section class="card">${all.length ? `<table class="sotbl wide"><tr><th>Date</th><th>Post</th><th>Status</th><th>Views</th><th>Likes</th><th>Comments</th><th>Shares</th><th>Saves</th><th>Follows</th><th>Enquiries</th></tr>${all.map(p => `<tr data-sp="${p.id}" style="cursor:pointer"><td>${esc(p.date || '')}</td><td class="sopt">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<div><b>${esc(p.title || p.topic || 'Post')}</b><br><small>${esc([p.platform, p.type, p.ext ? 'auto' : ''].filter(Boolean).join(' · '))}</small></div></td><td>${esc(p.status || '')}</td>${['views', 'likes', 'comments', 'shares', 'saves', 'follows', 'leads'].map(k => `<td>${p[k] !== undefined && p[k] !== '' ? (+p[k]).toLocaleString() : '–'}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="empty">No posts logged yet. Add the posts you put up, then fill in their numbers from the app’s insights a few days later.</p>'}</section>`;
}
function soProfile(L, S, st) {
  const done = L.PROFILE_CHECKS.filter(([k]) => S.profile[k]).length, biz = M.biz || {};
  const bio = `${biz.name || 'jOsei Media Hub'} | Photographer & Videographer\n📸 Weddings · Portraits · Events · Corporate\n📍 Bolgatanga, Upper East · travels across Ghana\n✨ Your Precious Memories: Our Priority\n👇 Book / prices: ${biz.whatsapp ? 'WhatsApp ' + biz.whatsapp : 'link below'}`;
  return `<section class="card mb" id="soconn"><p class="hint">Loading connections…</p></section><div class="sogrid"><section class="card"><h2>Your accounts</h2><p class="hint">Add your @handles and update the follower count now and then (e.g. every Monday) to see growth.</p>
      <div class="form">${L.PLATFORMS.map(pl => { const a = S.accounts[pl] || {}, last = (a.log || []).slice(-1)[0]; return `<div class="soacc"><b>${pl}</b><input data-soh="${pl}" value="${esc(a.handle || '')}" placeholder="${pl === 'WhatsApp' ? 'Business number' : '@handle'}"><input data-sof="${pl}" inputmode="numeric" placeholder="Followers${last ? ' (' + last.n + ')' : ''}">${a.handle && SO_URL[pl] ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(SO_URL[pl](a.handle.replace(/^@/, '')))}">Open</a>` : ''}</div>`; }).join('')}
      <label class="fld"><span>Posting goal (posts per week)</span><input id="sogoal" type="number" min="1" max="21" value="${+S.goal || 4}"></label></div><button class="btn pri" id="soacsave" style="margin-top:8px">Save accounts</button></section>
    <section class="card"><h2>Bio that brings bookings</h2><pre class="sobio">${esc(bio)}</pre><button class="btn sm" id="sobiocp">Copy bio</button><p class="hint">Instagram bios allow 150 characters: shorten if needed. Put your Links page (Links & QR) as the link.</p></section></div>
    <section class="card"><h2>Profile check · ${done} of ${L.PROFILE_CHECKS.length} done</h2><div class="sobar"><i style="width:${done / L.PROFILE_CHECKS.length * 100}%"></i></div>
      <div class="list">${L.PROFILE_CHECKS.map(([k, t, why]) => `<label class="li sochk"><input type="checkbox" data-soc="${k}"${S.profile[k] ? ' checked' : ''}><div class="m"><b>${esc(t)}</b><small>${esc(why)}</small></div></label>`).join('')}</div></section>`;
}
function soProfileWire(L, S) {
  document.querySelectorAll('[data-soc]').forEach(c => c.onchange = async () => { await saveSO({ profile: { ...S.profile, [c.dataset.soc]: c.checked } }); render(); });
  $('sobiocp').onclick = () => navigator.clipboard.writeText(document.querySelector('.sobio').textContent).then(() => toast('Bio copied', 'ok'));
  $('soacsave').onclick = async () => {
    const accounts = { ...S.accounts };
    document.querySelectorAll('[data-soh]').forEach(i => { const pl = i.dataset.soh, a = { ...(accounts[pl] || {}), handle: i.value.trim().replace(/^@/, '') }; const f = document.querySelector(`[data-sof="${pl}"]`).value.trim();
      if (f !== '' && +f >= 0) { a.log = [...(a.log || []).filter(x => x.date !== today()), { date: today(), n: +f }].slice(-104); } accounts[pl] = a; });
    try { await saveSO({ accounts, goal: Math.max(1, +$('sogoal').value || 4) }); toast('Saved', 'ok'); render(); } catch (er) { toast(er.message, 'error'); }
  };
}
function spostSheet(id, L, pre = {}) {
  const p = id ? M.get(id) : { date: today(), time: '19:00', platform: 'Instagram', type: 'Reel', status: 'Planned', ...pre };
  const sel = (n, opts, v) => `<select name="${n}">${opts.map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  const numf = (k, l) => `<label class="fld"><span>${l}</span><input name="${k}" inputmode="numeric" value="${esc(p[k] ?? '')}"></label>`;
  open(`<div class="sh"><h2>${id ? 'Post' : 'New post'}</h2><button class="x" data-close aria-label="Close">×</button></div><form class="form" id="spf">
    <label class="fld wide"><span>What is it? <b class="req">*</b></span><input name="title" required value="${esc(p.title || '')}" placeholder="e.g. Reel: Ama & Kofi's wedding highlights"></label>
    <label class="fld"><span>Date</span><input name="date" type="date" value="${esc(p.date || '')}"></label><label class="fld"><span>Time</span><input name="time" type="time" value="${esc(p.time || '')}"></label>
    <label class="fld"><span>Platform</span>${sel('platform', L.PLATFORMS, p.platform)}</label><label class="fld"><span>Type</span>${sel('type', L.POST_TYPES, p.type)}</label>
    <label class="fld"><span>Topic</span>${sel('topic', L.TOPICS, p.topic || 'Wedding')}</label><label class="fld"><span>Status</span>${sel('status', ['Idea', 'Planned', 'Posted'], p.status)}</label>
    <label class="fld wide"><span>Caption</span><textarea name="caption" rows="4">${esc(p.caption || '')}</textarea></label>
    <label class="fld wide"><span>Link to the post (after posting)</span><input name="link" type="url" value="${esc(p.link || '')}"></label>
    <p class="hint wide" style="margin:6px 0 0">Numbers from the post's insights (fill in 3–7 days after posting):</p>
    ${numf('views', 'Views / reach')}${numf('likes', 'Likes')}${numf('comments', 'Comments')}${numf('shares', 'Shares')}${numf('saves', 'Saves')}${numf('follows', 'New followers')}${numf('leads', 'Enquiries / DMs about booking')}
    <div class="fa">${id ? '<button type="button" class="btn l del" id="spdel">Delete</button>' : ''}${p.link ? `<a class="btn" href="${esc(safeUrl(p.link))}" target="_blank" rel="noopener">Open post</a>` : ''}<button type="button" class="btn" id="spcap">✍️ Caption ideas</button><button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('spcap').onclick = () => { close(); tabs.ct = 'cap'; go('content'); };
    $('spf').onsubmit = e => { e.preventDefault(); const f = e.target, d = {};
      ['title', 'date', 'time', 'platform', 'type', 'topic', 'status', 'caption', 'link'].forEach(k => d[k] = f[k].value.trim());
      ['views', 'likes', 'comments', 'shares', 'saves', 'follows', 'leads'].forEach(k => { const v = f[k].value.replace(/[, ]/g, ''); d[k] = v === '' ? '' : Math.max(0, +v || 0); });
      if (id) M.save('spost', id, d); else M.add('spost', d); close(); toast('Saved', 'ok'); render(); };
    const del = $('spdel'); if (del) del.onclick = async () => { if (await ask('Delete this post from the log?')) { M.remove(id); close(); render(); } };
  });
}
function minis() {
  const t = today(), all = M.L('mini').sort((a, b) => String(b.date).localeCompare(String(a.date))), here = location.origin + location.pathname;
  const bk = m => M.L('booking').filter(b => b.mini === m.id && !['Cancelled', 'Lost'].includes(b.status));
  return `<div class="ph"><div><h1>Mini sessions</h1><p class="sub">Short themed sessions (Christmas, Valentine's, Mother's Day…) with times clients book themselves</p></div><div class="row"><button class="btn" id="mncopy" data-link="${esc(here + '#mini')}">${ic('link')}Copy page link</button>${can('booking', true) ? `<button class="btn pri" id="mnnew">${ic('plus')}New mini session</button>` : ''}</div></div>
    ${all.length ? all.map(m => { const b = bk(m), live = m.on !== 'No' && m.date >= t;
      return `<section class="card mb"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div><h2 style="margin:0">${esc(m.title)}</h2><p class="sub" style="margin:2px 0 0">${esc(dayLabel(m.date, true))} · ${esc(m.from)}–${esc(m.to)} · ${num(m.len)} min · ${fmt(m.price)}${m.loc ? ' · ' + esc(m.loc) : ''}</p></div>
        <div class="row" style="gap:6px">${chip(live ? 'c-green' : 'c-grey', live ? 'Open' : m.date < t ? 'Over' : 'Hidden')}<button class="btn sm" data-mnlink="${esc(here + '#mini/' + m.id)}">${ic('link')}Link</button>${can('booking', true) ? `<button class="btn sm" data-mnedit="${m.id}">${ic('edit')}Edit</button>` : ''}</div></div>
        ${b.length ? `<div class="list" style="margin-top:8px">${b.sort((x, y) => String(x.stime).localeCompare(String(y.stime))).map(x => { const c = M.get(x.client); return `<button class="li" data-open="${x.id}"><div class="m"><b>${esc(x.stime)} · ${esc(c ? c.name : '')}</b><small>${esc(x.code)} · ${esc(x.status)}</small></div></button>`; }).join('')}</div>` : '<p class="hint" style="margin-top:8px">No bookings yet.</p>'}</section>`; }).join('')
    : `<div class="card"><p class="empty">No mini sessions yet. Make one, share its link on WhatsApp and Instagram, and clients pick their own times.</p></div>`}`;
}
minis.after = () => {
  const cp = (l, m) => navigator.clipboard.writeText(l).then(() => toast(m, 'ok'), () => askText('Copy this link', l));
  const c = $('mncopy'); if (c) c.onclick = () => cp(c.dataset.link, 'Link copied');
  document.querySelectorAll('[data-mnlink]').forEach(b => b.onclick = () => cp(b.dataset.mnlink, 'Booking link copied'));
  const n = $('mnnew'); if (n) n.onclick = () => miniSheet();
  document.querySelectorAll('[data-mnedit]').forEach(b => b.onclick = () => miniSheet(b.dataset.mnedit));
};
function miniSheet(id) {
  const m = id ? M.get(id) : { title: '', date: addDays(today(), 14), from: '09:00', to: '13:00', len: 20, gap: 10, price: 300, dep: 0, loc: 'Studio', on: 'Yes' };
  const F = (k, l, ty = 'text', x = '') => `<label class="fld${ty === 'area' ? ' wide' : ''}"><span>${l}</span>${ty === 'area' ? `<textarea name="${k}" rows="3">${esc(m[k] || '')}</textarea>` : `<input name="${k}" type="${ty}" value="${esc(m[k] ?? '')}" ${x}>`}</label>`;
  open(`<div class="sh"><h2>${id ? 'Edit' : 'New'} mini session</h2><button class="x" data-close aria-label="Close">×</button></div><form class="form" id="mnf">
    ${F('title', 'Name', 'text', 'required placeholder="e.g. Christmas minis"')}${F('date', 'Day', 'date', 'required')}${F('from', 'First start', 'time', 'required')}${F('to', 'Last finish', 'time', 'required')}
    ${F('len', 'Minutes per session', 'number', 'min="5" required')}${F('gap', 'Break between (minutes)', 'number', 'min="0"')}${F('price', 'Price (GH₵)', 'number', 'min="0"')}${F('dep', 'Pay when booking (GH₵, 0 = pay later)', 'number', 'min="0"')}
    ${F('loc', 'Place', 'text', 'list="jsvenues"')}${F('incl', 'Included', 'text', 'placeholder="e.g. 5 edited photos, 1 outfit"')}${F('cover', 'Cover photo (Google Drive file ID, optional)')}
    <label class="fld"><span>Show on the booking page</span><select name="on"><option${m.on !== 'No' ? ' selected' : ''}>Yes</option><option${m.on === 'No' ? ' selected' : ''}>No</option></select></label>
    ${F('desc', 'Description', 'area')}<p class="hint wide" id="mnn"></p>
    <div class="fa">${id ? '<button type="button" class="btn l del" id="mndel">Delete</button>' : ''}<button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('mnf'), mm = s => /^\d\d:\d\d$/.test(s) ? +s.slice(0, 2) * 60 + +s.slice(3) : NaN;
    const info = () => { const a = mm(f.from.value), z = mm(f.to.value), l = +f.len.value || 0, st = l + (+f.gap.value || 0); const n = l && !isNaN(a) && !isNaN(z) && z > a ? Math.floor((z - a - l) / st) + 1 : 0; $('mnn').textContent = n > 0 ? `${n} time slots · up to ${fmt(n * (+f.price.value || 0))} if all are booked` : 'Check the times.'; };
    f.oninput = info; info();
    f.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(['title', 'date', 'from', 'to', 'loc', 'incl', 'cover', 'on', 'desc'].map(k => [k, f[k].value.trim()]));
      ['len', 'gap', 'price', 'dep'].forEach(k => d[k] = num(f[k].value)); if (id) M.save('mini', id, d); else M.add('mini', d); close(); toast('Saved', 'ok'); render(); };
    const del = $('mndel'); if (del) del.onclick = async () => { if (!await ask('Delete this mini session? Its bookings stay.')) return; M.remove(id); close(); render(); };
  });
}
const calDays = () => document.querySelectorAll('[data-day]').forEach(d => d.onclick = () => {
  const day = d.dataset.day, ev = calEvents(day, day);
  open(`<div class="sh"><h2>${esc(dayLabel(day, true))}</h2><button class="x" data-close aria-label="Close">×</button></div>
    ${ev.length ? `<div class="list">${ev.map(e => `<button class="li" data-open="${e.id}"><div class="m"><b>${esc(e.t)}</b><small>${{ book: 'Shoot', job: 'Delivery due', appt: 'Appointment', task: 'Task due', co: 'Gear due back' }[e.k]}</small></div></button>`).join('')}</div>` : '<p class="empty">Nothing on this day.</p>'}
    <div class="fa">${can('appt', true) ? `<button class="btn" data-new="appt" data-preset='${esc(JSON.stringify({ date: day }))}'>Add appointment</button>` : ''}${can('booking', true) ? `<button class="btn pri" data-new="booking" data-preset='${esc(JSON.stringify({ sdate: day }))}'>Book this day</button>` : ''}</div>`, s => wire(s));
});

/* ==========================================================
   Follow-ups, dates, appointments
   ========================================================== */
function followups() {
  const g = tabs.fu || 'open', t = today();
  const all = M.L('followup');
  const rows = all.filter(f => g === 'open' ? !['Done', 'Cancelled'].includes(f.status) : g === 'done' ? f.status === 'Done' : true).sort((a, b) => g === 'open' ? String(a.due).localeCompare(String(b.due)) : String(b.due).localeCompare(String(a.due)));
  return `<div class="ph"><div><h1>Follow-ups</h1><p class="sub">Quotes, payments, feedback and keeping in touch</p></div><div class="row"><button class="btn" data-go="dates">Important dates</button>${can('followup', true) ? `<button class="btn pri" data-new="followup">${ic('plus')}Follow-up</button>` : ''}</div></div>
    ${tabBar('fu', [['open', 'Open'], ['done', 'Done'], ['all', 'All']], 'open')}
    <section class="card">${filt('fu', 'Search…')}${listOr(rows, fuLi, 'No follow-ups here.')}</section>`;
}
function datesView() {
  const t = today(), sp = specialDays(M.L('client'), M.L('date'), t, 366);
  return `<div class="ph"><div><button class="more" data-go="followups">← Follow-ups</button><h1>Important dates</h1><p class="sub">Birthdays and anniversaries for the next 12 months</p></div>${can('date', true) ? `<button class="btn pri" data-new="date">${ic('plus')}Add date</button>` : ''}</div>
    <section class="card">${filt('sd', 'Search…')}${sp.length ? `<div class="list">${sp.map(s => { const wa = M.wa(s.client, M.msgFor(s.occasion, s.client, s.who)); return `<div class="li" data-row="sd">${dbadge(s.date)}<div class="m" data-open="${s.id || s.client.id}" style="cursor:pointer"><b>${esc(s.who)} · ${esc(s.occasion)}${s.age ? ' (' + s.age + ')' : ''}</b><small>${esc(s.client.name)} · ${s.days === 0 ? 'today' : 'in ' + s.days + ' days'}</small></div><div class="r">${wa && s.days <= 7 ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">Send wish</a>` : ''}</div></div>`; }).join('')}</div>` : '<p class="empty">No dates saved yet.</p>'}</section>`;
}
function apptsView() {
  const t = today(), rows = M.L('appt').sort((a, b) => String(b.date + b.time).localeCompare(String(a.date + a.time)));
  return `<div class="ph"><h1>Appointments</h1>${can('appt', true) ? `<button class="btn pri" data-new="appt">${ic('plus')}Appointment</button>` : ''}</div><section class="card">${listOr(rows, apptLi, 'No appointments yet.')}</section>`;
}

/* ==========================================================
   Money: invoices, payments, expenses
   ========================================================== */
function invoices() {
  if (!money()) return noAccess();
  const g = tabs.inv || 'owing';
  const rows = M.L('booking').filter(b => !['Cancelled', 'Lost'].includes(b.status)).map(b => ({ b, m: M.money(b) })).filter(x => x.m.total > 0)
    .filter(x => g === 'owing' ? x.m.balance > 0 && LIVE.includes(x.b.status) : g === 'quotes' ? EARLY.includes(x.b.status) : g === 'paid' ? x.m.balance <= 0 : true)
    .sort((a, b) => String(b.b.sdate || b.b.edate).localeCompare(String(a.b.sdate || a.b.edate)));
  const tot = sum(rows, x => x.m.balance);
  return `<div class="ph"><div><h1>Invoices</h1><p class="sub">Quotations, invoices and receipts on the jOsei Media letterhead</p></div></div>
    ${tabBar('inv', [['owing', 'Owing'], ['quotes', 'Quotes to send'], ['paid', 'Paid'], ['all', 'All']], 'owing')}
    <section class="card">${filt('inv', 'Search…')}
    ${rows.length ? `<div class="tw"><table><thead><tr><th>Client</th><th>Booking</th><th class="n">Total</th><th class="n">Paid</th><th class="n">Balance</th><th>Status</th><th></th></tr></thead><tbody>
      ${rows.map(({ b, m }) => `<tr data-open="${b.id}" data-row="inv"><td><b>${esc(cname(b.client))}</b><small>${esc(dayLabel(b.sdate) || '')}</small></td><td>${esc(b.code)}<small>${esc(b.service || '')}</small></td><td class="n">${fmt(m.total)}</td><td class="n">${fmt(m.paid)}</td><td class="n"><b>${fmt(m.balance)}</b></td><td>${chip(statusCls(m.pstat), m.pstat)}</td>
        <td class="n"><button class="btn sm" data-doc="${EARLY.includes(b.status) ? 'quotation' : 'invoice'}:${b.id}">${EARLY.includes(b.status) ? 'Quotation' : 'Invoice'}</button></td></tr>`).join('')}
      </tbody></table></div><p class="sub" style="margin-top:10px">Balance on this list: <b>${fmt(tot)}</b></p>` : '<p class="empty">Nothing here.</p>'}</section>`;
}
function payments() {
  if (!money()) return noAccess();
  const t = today(), ym = tabs.pm || t.slice(0, 7);
  const pt = tabs.pt || 'list';
  if (pt === 'ref' || pt === 'acc') return payTabs(pt);
  if (pt === 'links') return plinkTab();
  const rows = M.L('payment').filter(p => String(p.date).slice(0, 7) === ym).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const months = [...new Set(M.L('payment').map(p => String(p.date).slice(0, 7)).filter(Boolean).concat(t.slice(0, 7)))].sort().reverse();
  return `<div class="ph"><div><h1>Payments</h1><p class="sub">${fmt(sum(rows, p => p.amount))} received in ${MN[+ym.slice(5) - 1]} ${ym.slice(0, 4)}</p></div>${can('payment', true) ? `<button class="btn pri" data-new="payment">${ic('plus')}Record payment</button>` : ''}</div>
    ${payBar('list')}<div class="filters"><select id="pmm" aria-label="Month">${months.map(x => `<option value="${x}"${x === ym ? ' selected' : ''}>${MN[+x.slice(5) - 1]} ${x.slice(0, 4)}</option>`).join('')}</select></div>
    <section class="card">${rows.length ? `<div class="list">${rows.map(p => { const b = M.booking(p.booking); return `<div class="li"><span class="actv">${ic('money')}</span><div class="m" data-open="${p.refund || p.id}" style="cursor:pointer"><b>${p.amount < 0 ? '−' + fmt(-p.amount) : fmt(p.amount)} · ${esc(b ? cname(b.client) : '')}${p.refund ? ` ${chip('c-red', p.rpart === 'credit' ? 'Credit held' : 'Refund')}` : p.method === 'Client credit' ? ` ${chip('c-blue', 'Paid with credit')}` : ''}</b><small>${esc([p.code, dayLabel(p.date), p.method, p.ref, b && b.code, p.recv].filter(Boolean).join(' · '))}</small></div><div class="r">${b && p.amount > 0 ? `<button class="btn sm" data-doc="receipt:${b.id}:${p.id}">Receipt</button>` : ''}</div></div>`; }).join('')}</div>` : '<p class="empty">No payments this month.</p>'}</section>`;
}
payments.after = () => { const s = $('pmm'); if (s) s.onchange = () => { tabs.pm = s.value; render(); }; plinkWire(); };
const payBar = cur => tabBar('pt', [['list', 'Payments'], ['links', 'Payment links'], ['ref', 'Refunds & credits'], ['acc', 'Accounts']], cur);
/* Reusable payment links (like Pixieset's): one link per product, fee or tip jar, paid online at #buy/<id>. */
const PL_STARTERS = [
  ['Tips for the team', { ptype: 'free', min: 10, sugg: '20, 50, 100', about: 'Thank you for choosing us! Tips go to the photographers and editors who worked on your shoot.', btn: 'Send tip' }],
  ['Session deposit', { ptype: 'fixed', amount: 300, about: 'Secure your date. The deposit comes off your package price.', ask: 'Your shoot date and type' }],
  ['Consultation', { ptype: 'fixed', amount: 100, about: 'A one-to-one planning call or studio visit for your wedding or event. Comes off your package if you book.', ask: 'Best day and time for you' }],
  ['Photography workshop', { ptype: 'fixed', amount: 150, qty: 'Yes', maxQty: 5, about: 'Hands-on class: camera settings, light and posing. Bring your camera or phone.', limit: 20 }],
  ['Extra album copy', { ptype: 'fixed', amount: 250, qty: 'Yes', maxQty: 10, about: 'An extra copy of your printed album for family.', ask: 'Your gallery or booking name' }],
  ['Lightroom preset pack', { ptype: 'fixed', amount: 100, about: 'The jOsei colour looks for your own photos. Sent to your WhatsApp or email after payment.', btn: 'Buy' }],
  ['Extra edited photos', { ptype: 'free', min: 20, sugg: '50, 100, 200', about: 'Pay for extra edited photos beyond your package.', ask: 'Which photos (numbers or names)?' }],
];
const plWa = (ph, t) => { let d = String(ph || '').replace(/\D/g, ''); if (d.length === 10 && d[0] === '0') d = '233' + d.slice(1); return `https://wa.me/${d}?text=${encodeURIComponent(t)}`; };
function plinkTab() {
  const here = location.origin + location.pathname, ls = M.L('paylink').sort((a, b) => String(a.code).localeCompare(String(b.code)));
  const pr = L => L.ptype === 'free' ? (num(L.max) ? `${fmt(num(L.min) || 1)} – ${fmt(L.max)}` : `Client chooses (from ${fmt(num(L.min) || 1)})`) : fmt(L.amount) + (L.qty === 'Yes' ? ' each' : '');
  const pays = M.L('payment').filter(p => p.plink);
  return `<div class="ph"><div><h1>Payments</h1><p class="sub">Reusable links clients pay online: products, fees, classes and tips</p></div>${can('payment', true) ? `<button class="btn pri" id="pladd">${ic('plus')}New payment link</button>` : ''}</div>
    ${payBar('links')}
    <section class="card mb"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div><b>All your links on one page</b><p class="sub" style="margin:2px 0 0"><a href="${here}#buy" target="_blank" rel="noopener">${esc(here)}#buy</a>${(store.settings.pay || {}).on ? '' : ' · Online payment is off, so clients are asked to WhatsApp you (Settings → Online payment).'}</p></div><button class="btn sm" data-plcopy="${esc(here + '#buy')}">${ic('link')}Copy</button></div></section>
    <section class="card">${ls.length ? `<div class="list">${ls.map(L => { const n = pays.filter(p => p.plink === L.id); const full = num(L.limit) > 0 && num(L.sold) >= num(L.limit); return `<div class="li" style="cursor:auto"><span class="actv">${ic('money')}</span><div class="m"><b>${esc(L.title)}</b><small>${esc(L.code)} · ${pr(L)} · ${num(L.sold) || 0} sold${num(L.limit) ? ' of ' + num(L.limit) : ''} · ${fmt(sum(n, p => p.amount))} in</small></div>
      ${chip(L.active === 'No' ? 'c-grey' : full ? 'c-amber' : 'c-green', L.active === 'No' ? 'Off' : full ? 'Sold out' : 'On')}
      <div class="row" style="gap:4px"><button class="btn sm" data-plcopy="${esc(here + '#buy/' + L.id)}" title="Copy link">${ic('link')}</button>${`<a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${L.title}: pay here with MoMo or card 👇\n${here}#buy/${L.id}`)}" title="Share on WhatsApp">${ic('wa')}</a>`}${can('payment', true) ? `<button class="btn sm" data-pledit="${L.id}">Edit</button>` : ''}</div></div>`; }).join('')}</div>`
      : `<p class="empty">No payment links yet. Start from one of these:</p><div class="row" style="gap:6px;flex-wrap:wrap;justify-content:center">${PL_STARTERS.map(([t], i) => `<button class="btn sm" data-plstart="${i}">${esc(t)}</button>`).join('')}</div>`}</section>
    ${pays.length ? `<section class="card" style="margin-top:14px"><h3>Recent link payments</h3><div class="list">${pays.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 15).map(p => `<div class="li" data-open="${p.id}" style="cursor:pointer"><span class="actv">${ic('money')}</span><div class="m"><b>${fmt(p.amount)} · ${esc(p.pname || '')}</b><small>${esc([dayLabel(p.date), p.notes].filter(Boolean).join(' · '))}</small></div>${p.pphone ? `<a class="btn sm wa" target="_blank" rel="noopener" href="${esc(plWa(p.pphone, `Hello ${p.pname || ''}, thank you for your payment of ${fmt(p.amount)}!`))}" onclick="event.stopPropagation()">${ic('wa')}</a>` : ''}</div>`).join('')}</div></section>` : ''}`;
}
function plinkSheet(id, start) {
  const L = id ? M.get(id) : { ptype: 'fixed', active: 'Yes', list: 'Yes', ...(start || {}) }, sel = (n, v, opts) => `<select name="${n}">${opts.map(([k, l]) => `<option value="${k}"${String(v) === k ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
  open(`<div class="sh"><h2>${id ? 'Edit payment link' : 'New payment link'}</h2><button class="x" data-close aria-label="Close">×</button></div><form class="form" id="plf">
    ${id ? '' : `<label class="fld wide"><span>Start from</span><select id="plst"><option value="">Blank</option>${PL_STARTERS.map(([t], i) => `<option value="${i}">${esc(t)}</option>`).join('')}</select></label>`}
    <label class="fld wide"><span>Name clients see</span><input name="title" required maxlength="100" value="${esc(L.title || '')}" placeholder="e.g. Photography workshop"></label>
    <label class="fld wide"><span>Description</span><textarea name="about" rows="3" maxlength="1000">${esc(L.about || '')}</textarea></label>
    <label class="fld"><span>Price</span>${sel('ptype', L.ptype, [['fixed', 'Fixed amount'], ['free', 'Client chooses']])}</label>
    <label class="fld" data-pf="fixed"><span>Amount (GH₵)</span><input name="amount" type="number" min="1" step="any" value="${esc(L.amount || '')}"></label>
    <label class="fld" data-pf="fixed"><span>Clients can buy more than one</span>${sel('qty', L.qty || 'No', [['No', 'No'], ['Yes', 'Yes']])}</label>
    <label class="fld" data-pf="fixed"><span>Most at once</span><input name="maxQty" type="number" min="1" max="50" value="${esc(L.maxQty || 10)}"></label>
    <label class="fld" data-pf="free"><span>Lowest (GH₵)</span><input name="min" type="number" min="1" step="any" value="${esc(L.min || 10)}"></label>
    <label class="fld" data-pf="free"><span>Highest (GH₵, empty = no limit)</span><input name="max" type="number" min="1" step="any" value="${esc(L.max || '')}"></label>
    <label class="fld wide" data-pf="free"><span>Suggested amounts (comma separated)</span><input name="sugg" value="${esc(L.sugg || '')}" placeholder="20, 50, 100"></label>
    <label class="fld"><span>Stop after this many sold (empty = no limit)</span><input name="limit" type="number" min="0" value="${esc(L.limit || '')}"></label>
    <label class="fld"><span>Button word</span><input name="btn" maxlength="40" value="${esc(L.btn || '')}" placeholder="Pay"></label>
    <label class="fld wide"><span>Question for the client (optional)</span><input name="ask" maxlength="100" value="${esc(L.ask || '')}" placeholder="e.g. Your booking name"></label>
    <label class="fld wide"><span>Cover photo link (optional, a Drive or image link)</span><input name="cover" maxlength="300" value="${esc(L.cover || '')}"></label>
    <label class="fld"><span>Link is on</span>${sel('active', L.active || 'Yes', [['Yes', 'Yes'], ['No', 'No (closed)']])}</label>
    <label class="fld"><span>Show on the #buy page</span>${sel('list', L.list || 'Yes', [['Yes', 'Yes'], ['No', 'No, only by its own link']])}</label>
    <div class="fa">${id ? '<button type="button" class="btn" id="pldel" style="margin-right:auto">Delete</button>' : ''}<button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('plf'), show = () => sh.querySelectorAll('[data-pf]').forEach(x => { x.hidden = x.dataset.pf !== f.ptype.value; }); f.ptype.onchange = show; show();
    const st = $('plst'); if (st) st.onchange = () => { const p = PL_STARTERS[+st.value]; if (!st.value || !p) return; close(); plinkSheet(null, { title: p[0], ...p[1] }); };
    const dl = $('pldel'); if (dl) dl.onclick = async () => { if (await ask('Delete this payment link? Payments already made stay in Payments.')) { M.remove(id); close(); render(); } };
    f.onsubmit = e => { e.preventDefault();
      const d = Object.fromEntries(['title', 'about', 'ptype', 'qty', 'sugg', 'btn', 'ask', 'cover', 'active', 'list'].map(k => [k, f[k].value.trim()]));
      ['amount', 'maxQty', 'min', 'max', 'limit'].forEach(k => { d[k] = f[k].value === '' ? '' : num(f[k].value); });
      if (d.ptype === 'fixed' && !(num(d.amount) > 0)) { toast('Add the amount', 'error'); return; }
      if (id) M.save('paylink', id, d); else M.add('paylink', { ...d, sold: 0, total: 0 });
      close(); toast(id ? 'Saved' : 'Link made: copy it to share', 'ok'); render(); };
  });
}
function plinkWire() {
  document.querySelectorAll('[data-plcopy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.plcopy).then(() => toast('Link copied', 'ok'), () => askText('Copy this link', b.dataset.plcopy)));
  document.querySelectorAll('[data-pledit]').forEach(b => b.onclick = () => plinkSheet(b.dataset.pledit));
  document.querySelectorAll('[data-plstart]').forEach(b => b.onclick = () => { const p = PL_STARTERS[+b.dataset.plstart]; plinkSheet(null, { title: p[0], ...p[1] }); });
  const a = $('pladd'); if (a) a.onclick = () => plinkSheet(null);
}
/* Refunds & client credits, and money accounts (MoMo, bank, cash…) worked out from payments, refunds and expenses. */
function payTabs(pt) {
  const head = `<div class="ph"><div><h1>Payments</h1><p class="sub">${pt === 'ref' ? 'Money returned, cancellation fees kept and credit held for future bookings' : 'What came in and went out of each account'}</p></div>${pt === 'ref' && can('refund', true) ? `<button class="btn pri" data-new="refund">${ic('plus')}Refund / credit</button>` : ''}</div>${payBar(pt)}`;
  if (pt === 'ref') {
    const rf = M.L('refund').sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const credits = M.L('client').map(c => ({ c, v: M.creditOf(c.id) })).filter(x => x.v > 0.004).sort((a, b) => b.v - a.v);
    const amt = (l, v) => `<div><small>${l}</small><b>${fmt(v || 0)}</b></div>`;
    return head + `${credits.length ? `<section class="card mb"><h3>Client credits</h3><div class="list">${credits.map(({ c, v }) => `<button class="li" data-open="${c.id}"><span class="actv">${ic('gift')}</span><div class="m"><b>${esc(c.name)}</b><small>Use it from the client's next booking (Money → Use client credit)</small></div><div class="r"><b>${fmt(v)}</b></div></button>`).join('')}</div></section>` : ''}
      <section class="card">${rf.length ? `<div class="list">${rf.map(r => { const b = M.booking(r.booking); return `<button class="li rfli" data-open="${r.id}"><span class="actv">${ic('money')}</span><div class="m"><b>${esc(r.code)} · ${esc(b ? cname(b.client) : '')}</b><small>${esc([dayLabel(r.date), b && b.code, r.method, r.reason].filter(Boolean).join(' · '))}</small><div class="rfa">${amt('Cash refunded', r.cash)}${amt('Fee kept', r.fee)}${amt('Client credit', r.credit)}</div></div><div class="r"><b>${fmt(num(r.cash) + num(r.credit))}</b></div></button>`; }).join('')}</div>` : '<p class="empty">No refunds yet. Open a booking and use “Refund / credit” when a client cancels: say how much goes back, what fee you keep and what stays as credit.</p>'}</section>`;
  }
  const ym = today().slice(0, 7), acc = new Map();
  const row = k => { if (!acc.has(k)) acc.set(k, { k, inn: 0, out: 0, minn: 0, mout: 0 }); return acc.get(k); };
  M.L('payment').filter(p => p.method !== 'Client credit').forEach(p => { const a = row(p.method || 'Other'), v = num(p.amount), m = String(p.date).slice(0, 7) === ym; if (v >= 0) { a.inn += v; if (m) a.minn += v; } else { a.out -= v; if (m) a.mout -= v; } });
  M.L('expense').forEach(x => { const a = row(x.method || 'Other'), v = num(x.amount); a.out += v; if (String(x.date).slice(0, 7) === ym) a.mout += v; });
  const list = [...acc.values()].sort((a, b) => (b.inn - b.out) - (a.inn - a.out));
  return head + `<div class="acg">${list.map(a => `<section class="card acc"><p class="hint">${esc(a.k)}</p><b class="big">${fmt(a.inn - a.out)}</b><small>Balance from all records</small><dl class="kv"><dt>Money in</dt><dd>${fmt(a.inn)}</dd><dt>Money out</dt><dd>−${fmt(a.out)}</dd><dt>This month</dt><dd>+${fmt(a.minn)} / −${fmt(a.mout)}</dd></dl></section>`).join('') || '<p class="empty">No payments or expenses yet.</p>'}</div>
    <p class="hint">Money in is payments received by that method; money out is expenses paid and refunds sent back that way. Credit kept for clients is not counted as cash.</p>`;
}
function expenses() {
  if (!money()) return noAccess();
  const t = today(), ym = tabs.ex || t.slice(0, 7);
  const rows = M.L('expense').filter(p => String(p.date).slice(0, 7) === ym).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const months = [...new Set(M.L('expense').map(p => String(p.date).slice(0, 7)).filter(Boolean).concat(t.slice(0, 7)))].sort().reverse();
  const byCat = {}; rows.forEach(e => byCat[e.cat || 'Other'] = (byCat[e.cat || 'Other'] || 0) + num(e.amount));
  return `<div class="ph"><div><h1>Expenses</h1><p class="sub">${fmt(sum(rows, e => e.amount))} spent in ${MN[+ym.slice(5) - 1]} ${ym.slice(0, 4)}</p></div>${can('expense', true) ? `<button class="btn pri" data-new="expense">${ic('plus')}Expense</button>` : ''}</div>
    <div class="filters"><select id="exm" aria-label="Month">${months.map(x => `<option value="${x}"${x === ym ? ' selected' : ''}>${MN[+x.slice(5) - 1]} ${x.slice(0, 4)}</option>`).join('')}</select></div>
    <div class="grid g2"><section class="card">${rows.length ? `<div class="list">${rows.map(e => `<button class="li" data-open="${e.id}"><span class="actv">${ic('out')}</span><div class="m"><b>${fmt(e.amount)} · ${esc(e.desc || e.cat)}</b><small>${esc([e.code, dayLabel(e.date), e.cat, e.paidto, e.paidby].filter(Boolean).join(' · '))}</small></div></button>`).join('')}</div>` : '<p class="empty">No expenses this month.</p>'}</section>
    ${card('By category', Object.keys(byCat).length ? `<dl class="kv">${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${fmt(v)}</dd>`).join('')}</dl>` : '<p class="empty">—</p>')}</div>`;
}
expenses.after = () => { const s = $('exm'); if (s) s.onchange = () => { tabs.ex = s.value; render(); }; };
/* ---------- payment schedules and reminders ---------- */
const SCH = { paid: ['c-green', 'Paid'], part: ['c-amber', 'Part paid'], overdue: ['c-red', 'Overdue'], today: ['c-amber', 'Due today'], soon: ['c-amber', 'Due soon'], upcoming: ['', 'Upcoming'] };
const schChip = r => chip(SCH[r.state][0], r.state === 'overdue' && r.days !== null ? `${-r.days} day${r.days === -1 ? '' : 's'} late` : r.state === 'soon' ? `In ${r.days} day${r.days === 1 ? '' : 's'}` : SCH[r.state][1]);
function schedRows(b) {
  const rows = M.schedule(b, today());
  if (!rows.length) return '';
  return `<h3 style="margin:14px 0 6px;font-size:14px">Payment schedule</h3><div class="list">${rows.map(r => `<div class="li"><div class="m"><b>${esc(r.label)} · ${fmt(r.amount)}</b><small>${esc(dayLabel(r.due) || 'no date')}${r.paid && r.owe ? ' · ' + fmt(r.owe) + ' left' : ''}</small></div><div class="r">${schChip(r)}</div></div>`).join('')}</div>`;
}
function instLi({ b, r }) {
  const c = M.clientOf(b), wa = c ? M.wa(c, M.instalmentText(b, r)) : '';
  return `<div class="li" data-row="rem"><div class="av">${initials(c && c.name)}</div><div class="m" data-open="${b.id}" style="cursor:pointer"><b>${esc(c ? c.name : b.code)} · ${fmt(r.owe)}</b><small>${esc([b.code, r.label, dayLabel(r.due)].filter(Boolean).join(' · '))}</small></div>
    <div class="r">${schChip(r)}<span class="row">${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${c && c.email ? `<a class="btn sm" href="mailto:${esc(c.email)}?subject=${encodeURIComponent('Payment reminder ' + b.code)}&body=${encodeURIComponent(M.instalmentText(b, r))}">Email</a>` : ''}<button class="btn sm" data-copytext="${esc(M.instalmentText(b, r))}">Copy</button></span></div></div>`;
}
function reminders() {
  if (!money()) return noAccess();
  const t = today(), g = tabs.rem || 'due';
  const due = M.dueInstalments(t);
  const other = M.L('booking').filter(b => !(Array.isArray(b.sched) && b.sched.length) && ['Confirmed', 'Rescheduled', 'Completed'].includes(b.status) && okDate(b.sdate) && b.sdate <= addDays(t, M.S.dueSoon))
    .map(b => ({ b, m: M.money(b) })).filter(x => x.m.balance > 0).sort((x, y) => String(x.b.sdate).localeCompare(String(y.b.sdate)));
  const upcoming = M.L('booking').filter(b => Array.isArray(b.sched) && b.sched.length && !['Cancelled', 'Lost'].includes(b.status)).flatMap(b => M.schedule(b, t).filter(r => r.state === 'upcoming' || r.state === 'part').map(r => ({ b, r }))).sort((x, y) => String(x.r.due).localeCompare(String(y.r.due)));
  const otherLi = ({ b, m }) => { const c = M.clientOf(b), txt = M.reminderText(b), wa = c ? M.wa(c, txt) : ''; return `<div class="li" data-row="rem"><div class="av">${initials(c && c.name)}</div><div class="m" data-open="${b.id}" style="cursor:pointer"><b>${esc(c ? c.name : b.code)} · ${fmt(m.balance)}</b><small>${esc([b.code, b.service, 'shoot ' + dayLabel(b.sdate)].filter(Boolean).join(' · '))}</small></div><div class="r"><span class="row">${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${c && c.email ? `<a class="btn sm" href="mailto:${esc(c.email)}?subject=${encodeURIComponent('Payment reminder ' + b.code)}&body=${encodeURIComponent(txt)}">Email</a>` : ''}<button class="btn sm" data-copytext="${esc(txt)}">Copy</button></span></div></div>`; };
  return `<div class="ph"><div><h1>Payment reminders</h1><p class="sub">Instalments that are late or due within ${M.S.dueSoon} days, with a message ready to send</p></div></div>
    ${tabBar('rem', [['due', `Due now (${due.length})`], ['next', `Coming up (${upcoming.length})`], ['other', `Balances without a schedule (${other.length})`]], 'due')}
    <section class="card">${filt('rem', 'Search…')}${g === 'due' ? listOr(due, instLi, 'Nothing late or due soon. 🎉') : g === 'next' ? listOr(upcoming, instLi, 'No instalments coming up. Add a payment schedule from a booking.') : listOr(other, otherLi, 'No balances to chase.')}</section>
    <p class="hint">Add instalments from a booking: Money → Payment schedule. Reminders count every payment recorded against the booking, oldest instalment first.</p>`;
}
reminders.after = () => document.querySelectorAll('[data-copytext]').forEach(b => b.onclick = e => { e.stopPropagation(); navigator.clipboard.writeText(b.dataset.copytext).then(() => toast('Message copied', 'ok'), () => askText('Message', b.dataset.copytext)); });
function schedSheet(bid) {
  const b = M.booking(bid); if (!b) return;
  const m = M.money(b);
  let rows = (Array.isArray(b.sched) && b.sched.length ? b.sched : []).map(r => ({ ...r }));
  const first = okDate(b.sdate) && b.sdate > today() ? b.sdate : addDays(today(), 30);
  open(`<div class="sh"><h2>Payment schedule · ${esc(b.code)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">Total ${fmt(m.total)} · paid so far ${fmt(m.paid)}. Fill it in quickly below, then change any line.</p>
    <form class="form" id="sgf"><label class="fld"><span>Deposit %</span><input name="dep" inputmode="decimal" value="${Math.round(m.depp * 100)}"></label><label class="fld"><span>Number of instalments after it</span><input name="n" inputmode="numeric" value="2"></label>
      <label class="fld"><span>First instalment due</span><input type="date" name="first" value="${first}"></label><label class="fld"><span>Days between instalments</span><input name="gap" inputmode="numeric" value="30"></label>
      <button type="button" class="btn" id="sgo" style="grid-column:1/-1">Fill in the schedule</button></form>
    <div id="srows" class="mb"></div><button class="btn sm" id="sadd">${ic('plus')}Add a line</button>
    <div class="fa">${b.sched && b.sched.length ? '<button class="btn del l" id="sclr">Remove schedule</button>' : ''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ssv">Save schedule</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
    const draw = () => {
      const tot = sum(rows, r => r.amount), diff = Math.round((m.total - tot) * 100) / 100;
      $('srows').innerHTML = rows.map((r, i) => `<div class="sched" style="margin-top:8px"><label class="fld"><span>Name</span><input data-i="${i}" data-k="label" value="${esc(r.label)}"></label><label class="fld"><span>Due</span><input type="date" data-i="${i}" data-k="due" value="${esc(r.due)}"></label><label class="fld"><span>GH₵</span><input inputmode="decimal" data-i="${i}" data-k="amount" value="${esc(r.amount)}"></label><button class="btn sm del x2" data-rm="${i}" aria-label="Remove line">×</button></div>`).join('')
        + `<p class="hint" style="margin-top:8px">${rows.length ? `Schedule adds up to <b>${fmt(tot)}</b>${diff ? ` · <span style="color:var(--red)">${diff > 0 ? fmt(diff) + ' short of' : fmt(-diff) + ' more than'} the total</span>` : ' · matches the total ✓'}` : 'No lines yet.'}</p>`;
      sh.querySelectorAll('[data-k]').forEach(inp => inp.onchange = () => { const r = rows[+inp.dataset.i]; r[inp.dataset.k] = inp.dataset.k === 'amount' ? num(inp.value) : inp.value.trim(); draw(); });
      sh.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { rows.splice(+x.dataset.rm, 1); draw(); });
    };
    draw();
    $('sgo').onclick = () => { const f = $('sgf'); rows = makeSchedule({ total: m.total, depp: num(f.dep.value) / 100, count: num(f.n.value), first: f.first.value, gap: num(f.gap.value), today: today() }); draw(); };
    $('sadd').onclick = () => { rows.push({ label: `Instalment ${rows.length + 1}`, due: addDays(today(), 30), amount: 0 }); draw(); };
    const cl = $('sclr'); if (cl) cl.onclick = () => { M.save('booking', bid, { sched: [] }); close(); toast('Schedule removed'); };
    $('ssv').onclick = async () => {
      const clean = rows.filter(r => num(r.amount) > 0).map(r => ({ label: r.label || 'Instalment', due: r.due, amount: num(r.amount) }));
      if (clean.some(r => !okDate(r.due))) return toast('Every line needs a due date.', 'error');
      const tot = sum(clean, r => r.amount);
      if (Math.abs(tot - m.total) > 0.01 && !await ask(`The schedule adds up to ${fmt(tot)} but the booking total is ${fmt(m.total)}. Save anyway?`)) return;
      M.save('booking', bid, { sched: clean.sort((x, y) => x.due.localeCompare(y.due)) }); close(); toast('Payment schedule saved', 'ok');
    };
  });
}

/* ---------- coupons / discount codes ---------- */
function coupons() {
  if (!money()) return noAccess();
  const all = M.L('coupon').sort((a, b) => String(b.code).localeCompare(String(a.code))), t = today();
  const state = c => c.active === 'No' ? ['c-grey', 'Off'] : okDate(c.expires) && c.expires < t ? ['c-grey', 'Expired'] : num(c.max) > 0 && num(c.uses) >= num(c.max) ? ['c-grey', 'Used up'] : ['c-green', 'Active'];
  const used = M.L('booking').filter(b => b.coupon).length + M.L('order').filter(o => o.coupon).length;
  return `<div class="ph"><div><h1>Coupons</h1><p class="sub">Discount codes clients can type when they book online or order prints</p></div>${can('coupon', true) ? `<button class="btn pri" data-new="coupon">${ic('plus')}New code</button>` : ''}</div>
    <section class="card">${all.length ? `<div class="list">${all.map(c => { const [cl, st] = state(c); return `<button class="li" data-open="${c.id}"><span class="actv">${ic('gift')}</span><div class="m"><b>${esc(couponKey(c.ccode))} · ${c.type === 'amt' ? fmt(c.value) : num(c.value) + '%'} off</b><small>${esc([{ all: 'Bookings and prints', booking: 'Bookings', prints: 'Prints' }[c.where || 'all'], num(c.min) ? 'min ' + fmt(c.min) : '', c.expires ? 'until ' + dayLabel(c.expires) : '', `used ${num(c.uses)}${num(c.max) ? ' of ' + num(c.max) : ''}`].filter(Boolean).join(' · '))}</small></div><div class="r">${chip(cl, st)}</div></button>`; }).join('')}</div>` : '<p class="empty">No codes yet. Make one, e.g. XMAS10 for 10% off.</p>'}</section>
    <p class="hint">${used} booking${used === 1 ? '' : 's'} and order${used === 1 ? '' : 's'} have used a code. You can also type a code on a booking in the app.</p>
    ${giftSection()}`;
}
/* Gift vouchers (like Fotostudio's): sold on #gift; once paid each becomes a one-time GH₵ code. */
function giftSection() {
  const gs = M.L('gift').sort((a, b) => String(b.code).localeCompare(String(a.code))), G = (M.S.gift || {}), here = location.origin + location.pathname;
  const st = g => { const cp = g.coupon && M.get(g.coupon); return g.status === 'Unpaid' ? ['c-gold', 'Awaiting payment'] : cp && num(cp.uses) >= num(cp.max || 1) ? ['c-grey', 'Used'] : okDate(g.expires) && g.expires < today() ? ['c-grey', 'Expired'] : ['c-green', 'Paid · not used yet']; };
  return `<section class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div><h2 style="margin:0">Gift vouchers</h2><p class="sub" style="margin:2px 0 0">People buy a session as a gift on <a href="${here}#gift" target="_blank" rel="noopener">your gift page</a>${G.on === false ? ' (switched off)' : ''}.</p></div>
    <div class="row" style="gap:6px"><button class="btn sm" id="gfcopy" data-link="${esc(here + '#gift')}">${ic('link')}Copy gift page link</button><button class="btn sm" id="gfset">${ic('set')}Settings</button>${can('coupon', true) ? `<button class="btn sm pri" id="gfadd">${ic('plus')}Sell one in person</button>` : ''}</div></div>
    ${gs.length ? `<div class="list" style="margin-top:10px">${gs.map(g => { const [cl, s] = st(g); return `<div class="li" style="cursor:auto"><span class="actv">${ic('gift')}</span><div class="m"><b>${esc(g.code)} · ${fmt(g.amount)} for ${esc(g.to)}</b><small>From ${esc(g.from)}${g.phone ? ' · ' + esc(g.phone) : ''}${g.status !== 'Unpaid' ? ' · ' + esc(g.gcode) : ''}${g.expires ? ' · until ' + esc(g.expires) : ''}</small></div>${chip(cl, s)}
      <div class="row" style="gap:4px">${g.status === 'Unpaid' && can('coupon', true) ? `<button class="btn sm" data-gfpaid="${g.id}">Mark paid</button>` : ''}<button class="btn sm" data-gfcard="${esc(here + '#giftcard/' + g.id)}" title="Copy the voucher card link">${ic('link')}</button></div></div>`; }).join('')}</div>` : '<p class="empty" style="margin-top:10px">No gift vouchers yet.</p>'}</section>`;
}
coupons.after = () => giftWire();
function giftPaid(id, method = 'MoMo') {
  const g = M.get(id); if (!g || g.status !== 'Unpaid') return;
  const cp = M.add('coupon', { ccode: g.gcode, type: 'amt', value: num(g.amount), where: 'all', max: 1, uses: 0, active: 'Yes', expires: g.expires || '', notes: `Gift voucher from ${g.from || 'a client'} to ${g.to || ''}`, gift: id });
  M.add('payment', { booking: '', date: today(), amount: num(g.amount), method, recv: 'In person', notes: `Gift voucher ${g.gcode} (${g.from || ''} → ${g.to || ''})` });
  M.save('gift', id, { status: 'Paid', paidAt: new Date().toISOString(), method, coupon: cp });
}
function giftWire() {
  const cp = (l, m) => navigator.clipboard.writeText(l).then(() => toast(m, 'ok'), () => askText('Copy this link', l));
  const c = $('gfcopy'); if (c) c.onclick = () => cp(c.dataset.link, 'Gift page link copied');
  document.querySelectorAll('[data-gfcard]').forEach(b => b.onclick = () => cp(b.dataset.gfcard, 'Voucher card link copied'));
  document.querySelectorAll('[data-gfpaid]').forEach(b => b.onclick = async () => { const m = await askText('How was it paid? (MoMo, Cash, Bank…)', 'MoMo'); if (m === null) return; giftPaid(b.dataset.gfpaid, m.trim() || 'MoMo'); toast('Paid: the code now works', 'ok'); render(); });
  const s = $('gfset'); if (s) s.onclick = () => {
    const G = M.S.gift || {};
    open(`<div class="sh"><h2>Gift voucher settings</h2><button class="x" data-close aria-label="Close">×</button></div><form class="form" id="gsf">
      <label class="fld wide"><span>Sell gift vouchers on the gift page</span><select name="on"><option value="1"${G.on !== false ? ' selected' : ''}>Yes</option><option value="0"${G.on === false ? ' selected' : ''}>No</option></select></label>
      <label class="fld wide"><span>Amounts to choose from (GH₵, comma separated)</span><input name="amounts" value="${esc((G.amounts || [200, 500, 1000, 2000]).join(', '))}"></label>
      <label class="fld"><span>Let buyers type their own amount</span><select name="free"><option value="1"${G.free !== false ? ' selected' : ''}>Yes</option><option value="0"${G.free === false ? ' selected' : ''}>No</option></select></label>
      <label class="fld"><span>Lowest own amount (GH₵)</span><input name="min" type="number" min="10" value="${esc(G.min || 100)}"></label>
      <label class="fld"><span>Valid for (months)</span><input name="months" type="number" min="1" max="36" value="${esc(G.months || 12)}"></label>
      <label class="fld wide"><span>Note on the gift page (optional)</span><input name="note" maxlength="300" value="${esc(G.note || '')}" placeholder="e.g. Covers any studio or outdoor session."></label>
      <div class="fa"><button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form>`, sh => {
      sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
      $('gsf').onsubmit = async e => { e.preventDefault(); const f = e.target;
        const gift = { on: f.on.value === '1', free: f.free.value === '1', amounts: f.amounts.value.split(/[,\s]+/).map(x => Math.round(+x)).filter(x => x >= 10).slice(0, 8), min: Math.max(10, +f.min.value || 100), months: Math.max(1, Math.min(36, +f.months.value || 12)), note: f.note.value.trim() };
        try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), gift } }); toast('Saved', 'ok'); close(); render(); } catch (er) { toast(er.message, 'error'); } };
    });
  };
  const ad = $('gfadd'); if (ad) ad.onclick = () => {
    const G = M.S.gift || {};
    open(`<div class="sh"><h2>Sell a gift voucher</h2><button class="x" data-close aria-label="Close">×</button></div><form class="form" id="gaf">
      <label class="fld"><span>Amount (GH₵)</span><input name="amount" type="number" min="10" required value="${esc((G.amounts || [500])[0] || 500)}"></label><label class="fld"><span>Paid by</span><input name="how" value="MoMo"></label>
      <label class="fld"><span>For (their name)</span><input name="to" required></label><label class="fld"><span>From (buyer)</span><input name="from" required></label>
      <label class="fld"><span>Buyer's phone</span><input name="phone" type="tel"></label><label class="fld wide"><span>Message on the card</span><input name="msg" maxlength="300"></label>
      <div class="fa"><button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save as paid</button></div></form>`, sh => {
      sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
      $('gaf').onsubmit = e => { e.preventDefault(); const f = e.target, A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => A[x % A.length]).join('');
        const exp = new Date(); exp.setMonth(exp.getMonth() + (num(G.months) || 12));
        const id = M.add('gift', { gcode: `GIFT-${r(4)}-${r(4)}`, amount: num(f.amount.value), to: f.to.value.trim(), from: f.from.value.trim(), phone: f.phone.value.trim(), msg: f.msg.value.trim(), status: 'Unpaid', expires: exp.toISOString().slice(0, 10), made: today() });
        giftPaid(id, f.how.value.trim() || 'MoMo'); close(); toast('Voucher made: copy its card link to send', 'ok'); render(); };
    });
  };
}

const noAccess = () => `<div class="card"><h1>Not available</h1><p class="sub">Money pages are only for people whose role includes money.</p></div>`;
const noRole = () => `<div class="card"><h1>Not available</h1><p class="sub">Your role doesn't include this page. Ask an administrator if you need it.</p></div>`;

/* ---------- quote link the client accepts online (#quote/<booking id>) ---------- */
function quoteSnap(d) {
  const b = d.b, c = d.c, t = today();
  return {
    no: d.no, first: c ? (c.nick || c.name || '').split(' ')[0] : '', date: t, valid: addDays(t, num(M.S.quoteDays) || 14),
    title: [b.service, b.package].filter(Boolean).join(' · '), when: [b.sdate && dayLabel(b.sdate, true), b.loc].filter(Boolean).join(' · '),
    items: d.items.map(x => ({ t: x.t, d: x.d, a: x.a })), incl: d.incl, total: d.m.total, dep: d.m.depReq,
    sched: (d.sched || []).map(x => ({ label: x.label, due: x.due, amount: x.amount })),
  };
}
function quoteLinkText(d) {
  const first = d.c ? (d.c.nick || d.c.name || '').split(' ')[0] : '';
  return M.sign(`Hello ${first}, here is your quotation ${d.no} for ${fmt(d.m.total)}:\n\n${publicLink('quote', d.b.id)}\n\nTap “Accept quote” when you are happy with it, or reply here with any changes.`);
}
function sendQuoteLink(d) {
  const b = d.b;
  M.save('booking', b.id, { qsnap: quoteSnap(d), qsent: new Date().toISOString(), ...(b.qacc ? {} : { qseen: '' }), ...(b.status === 'New Enquiry' ? { status: 'Quote Sent' } : {}) });
  toast('Quote link sent. You will see here when they open and accept it.', 'ok');
}
function quoteState(b) {
  if (b.qacc) return `✓ Accepted online by <b>${esc(b.qacc.name)}</b> ${ago(b.qacc.at)}.`;
  if (b.qseen) return `👀 Quote link opened ${ago(b.qseen)}, not accepted yet.`;
  if (b.qsent) return `Quote link sent ${ago(b.qsent)}, not opened yet.`;
  return '';
}

function payFor(bookingId) {
  const b = M.booking(bookingId), m = M.money(b);
  edit('payment', null, { booking: b.id, amount: m.paid < m.depReq ? m.depReq - m.paid : Math.max(0, m.balance), recv: store.me.name }, id => {
    setTimeout(async () => { if (await ask('Payment saved. Open the receipt?')) docSheet('receipt', b.id, id); }, 200);
  });
}

/** ✨ Ask about a job: the assistant reads a message or a description; the app prices it from the saved rates. */
function askJob(pre = {}) {
  if (!money() || !can('booking', true)) return toast("Your role can't do that.", 'error');
  askSheet({ M, store, open, close, toast, go, edit, docSheet, canRate: can('rate', true) }, pre);
}

/* ---------- document sheet ---------- */
function docSheet(type, bookingId, paymentId) {
  if (!money()) return;
  const d = docData(M.refresh(), type, bookingId, paymentId);
  const html = docHTML(d), c = d.c, text = docText(d, x => M.sign(x));
  const wa = c ? M.wa(c, text) : '';
  const title = `${d.no} ${c ? c.name : ''}`.trim();
  open(`<div class="sh"><h2>${{ quotation: 'Quotation', invoice: 'Invoice', receipt: 'Receipt' }[type]} ${esc(d.no)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="row mb"><button class="btn pri" id="dp">${ic('print')}Print / save PDF</button>${wa ? `<a class="btn wa" href="${wa}" target="_blank" rel="noopener">${ic('wa')}Send on WhatsApp</a>` : ''}<button class="btn" id="dc">Copy text</button>
    ${type === 'quotation' && c && can('booking') ? `<a class="btn wa" id="ql" href="${M.wa(c, quoteLinkText(d))}" target="_blank" rel="noopener">${ic('link')}Send link to accept</a>` : ''}
    ${type === 'quotation' && d.b.status === 'New Enquiry' && can('booking') ? `<button class="btn" id="qs">Mark quote sent</button>` : ''}</div>
    ${type === 'quotation' && d.b.qsnap ? `<p class="hint mb">${quoteState(d.b)}</p>` : ''}
    ${!M.biz.momo && !M.biz.acctNo ? `<p class="next">Add your MoMo and bank details under <b>Settings → Business details</b> so they print on documents.</p>` : ''}
    <div class="docwrap">${html}</div>`, s => {
    s.closest('#sheet').classList.add('wide');
    $('dp').onclick = () => printDoc(html, title);
    $('dc').onclick = () => navigator.clipboard.writeText(text).then(() => toast('Copied', 'ok'));
    const qs = $('qs'); if (qs) qs.onclick = () => { quickSet(bookingId, 'status', 'Quote Sent'); close(); };
    const ql = $('ql'); if (ql) ql.onclick = () => { sendQuoteLink(d); setTimeout(close, 300); };
    return () => s.closest('#sheet').classList.remove('wide');
  });
}

/* ==========================================================
   Equipment & gallery
   ========================================================== */
/* ---------- recycle bin (Pixsilos-style): anything deleted in the last 30 days can be put back ---------- */
function trashView() {
  if (A() !== 'admin') return `<div class="card"><h1>Not available</h1><p class="sub">The recycle bin is for the admin.</p></div>`;
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const hide = ['gstat', 'paylog', 'remlog', 'visitor', 'notif', 'wstat', 'wvis', 'nlog'];
  const l = [...store.rows.values()].filter(r => r.deleted && !hide.includes(r.kind) && KINDS[r.kind] && String(r.updated_at) >= since).sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  const label = r => { const d = r.data || {}; return [d.code, r.kind === 'booking' ? cname(d.client) : d.name || d.title || d.task || d.desc || ''].filter(Boolean).join(' · ') || KINDS[r.kind][2]; };
  return `<div class="ph"><div><h1>Recycle bin</h1><p class="sub">Things deleted in the last 30 days. Put one back and it returns exactly as it was.</p></div></div>
    <section class="card">${l.length ? `<div class="list">${l.map(r => `<div class="li"><span class="actv">${ic('out')}</span><div class="m"><b>${esc(label(r))}</b><small>${esc(KINDS[r.kind][2])} · deleted ${ago(r.updated_at)}${r.updated_by ? ' by ' + esc(store.who(r.updated_by)) : ''}${r.kind === 'gallery' ? ' · photos in Drive stay in Drive’s own bin for 30 days' : ''}</small></div><div class="r"><button class="btn sm" data-restore="${esc(r.id)}">Put back</button></div></div>`).join('')}</div>` : '<p class="empty">The recycle bin is empty.</p>'}</section>`;
}
trashView.after = () => document.querySelectorAll('[data-restore]').forEach(b => b.onclick = () => {
  const r = store.rows.get(b.dataset.restore); if (!r) return;
  store.put(r.kind, { ...r.data }, r.id);
  toast(`${KINDS[r.kind][2]} put back`, 'ok');
});

/* ---------- smart photo search across every gallery (CLIP, runs on this computer) ---------- */
let psRes = null, psQ = '', psBusy = false;
function psearch() {
  const gals = M.L('gallery'), total = gals.reduce((n, g) => n + galleryFiles(g).length, 0);
  const byG = new Map(gals.map(g => [g.id, g]));
  const res = (psRes || []).filter(r => byG.has(r.gallery));
  return `<div class="ph"><div><h1>Photo search</h1><p class="sub">Find photos by what is in them, across all ${gals.length} galleries (${total} photos)</p></div></div>
    <section class="card mb"><form id="psf" class="row"><input name="q" value="${esc(psQ)}" placeholder="e.g. children at a borehole, nurse holding a baby, bride laughing" style="flex:1;min-width:220px" autocomplete="off"><button class="btn pri" id="psgo">Search</button></form><p class="hint" id="psm"></p>
      ${psRes ? (res.length ? `<div class="pgrid">${res.map(r => { const g = byG.get(r.gallery), f = galleryFiles(g).find(x => x.id === r.photo); return `<figure data-go="gal" data-arg="${g.id}" style="cursor:pointer" title="${esc((g.title || '') + ' · ' + ((f && f.n) || ''))}">${tImg(r.photo)}<figcaption>${esc(g.title || 'Gallery')}</figcaption></figure>`; }).join('')}</div>` : '<p class="empty">Nothing close. Try other words, or scan the photos below first.</p>') : ''}</section>
    <section class="card"><h2>Photo index <small id="psc">checking…</small></h2>
      <p class="sub mb">The app looks at each photo once, here on this computer, and saves only a list of numbers describing it. The first time it downloads the free AI model (about 150 MB), then the browser keeps it. Scan again after adding galleries.</p>
      <button class="btn" id="psscan"${psBusy ? ' disabled' : ''}>Scan new photos</button><div class="upbar" style="margin-top:10px"><i id="psbar" style="width:0"></i></div><p class="hint" id="psp"></p></section>`;
}
async function clipKeys() {
  const have = new Set();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await store.sb.from('studio_clip').select('gallery,photo').range(from, from + 999);
    if (error) throw error;
    data.forEach(r => have.add(r.gallery + '/' + r.photo));
    if (data.length < 1000) return have;
  }
}
psearch.after = async () => {
  const gals = M.L('gallery'), all = gals.flatMap(g => photoFiles(g).map(f => ({ g: g.id, id: f.id })));
  const f = $('psf'), msg = $('psm');
  f.onsubmit = async e => {
    e.preventDefault(); psQ = f.q.value.trim(); if (!psQ) return;
    $('psgo').disabled = true; msg.textContent = 'Thinking… (the first search downloads the AI model, so it takes a moment)';
    try {
      const { wordsVec } = await import('./clip.js');
      const q = await wordsVec(psQ);
      const { data, error } = await store.sb.rpc('studio_clip_search', { q: JSON.stringify(q), k: 120 });
      if (error) throw error;
      psRes = (data || []).filter(r => r.score > 0.18).slice(0, 80); render();
    } catch (er) { msg.textContent = er.message; $('psgo').disabled = false; }
  };
  let have;
  try { have = await clipKeys(); } catch (e) { if ($('psc')) $('psc').textContent = e.message; return; }
  const todo = all.filter(x => !have.has(x.g + '/' + x.id));
  if ($('psc')) $('psc').textContent = `${all.length - todo.length} of ${all.length} photos scanned`;
  $('psscan').onclick = async () => {
    if (!todo.length) return toast('Every photo is scanned already', 'ok');
    psBusy = true; $('psscan').disabled = true;
    const { photoVec } = await import('./clip.js');
    let done = 0, fails = 0, batch = [];
    const flush = async () => { if (!batch.length) return; const b = batch; batch = []; const { error } = await store.sb.from('studio_clip').upsert(b); if (error) throw error; };
    try {
      for (const x of todo) {
        if (view !== 'psearch') break; // left the page: stop, carry on next time
        // Small copy from Google first; when Google says "too many" (429), read the file through Drive instead.
        let vec = null;
        for (let t = 0; t < 4 && !vec; t++) { try { vec = await photoVec(t ? await driveBlob(store, x.id) : thumb(x.id, 384)); } catch { if (t) await new Promise(r => setTimeout(r, 1500 * t)); } }
        if (vec) batch.push({ gallery: x.g, photo: x.id, e: JSON.stringify(vec) }); else fails++;
        done++;
        if (batch.length >= 20) await flush();
        if ($('psbar')) $('psbar').style.width = Math.round(done / todo.length * 100) + '%';
        if ($('psp')) $('psp').textContent = `Scanning ${done} of ${todo.length}…${fails ? ` (${fails} could not be read)` : ''}`;
      }
      await flush();
      toast(`Scanned ${done - fails} photos`, 'ok');
    } catch (e) { toast(e.message, 'error'); }
    psBusy = false; if (view === 'psearch') render();
  };
};

/* ---------- one film review: the client's time-stamped notes, tick them off as you fix them ---------- */
function vrView() {
  tabs.gl = 'vr';
  const x = M.get(arg);
  if (!x) return `<p class="empty">Not found. <button class="more" data-go="gallery">Back</button></p>`;
  const c = M.clients.get(x.client), link = publicLink('v', x.id), ed = can('vr');
  const cuts = String(x.cuts || '').split('\n').map(s => s.trim()).filter(Boolean).map((l, i) => { const p = l.split('|'); return p.length > 1 ? p[0].trim() : `Cut ${i + 1}`; });
  const notes = (x.vnotes || []).map((n, i) => ({ ...n, i }));
  const mm = t => t === null || t === undefined ? 'General' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const wa = c ? M.wa(c, M.sign(`Hello ${(c.nick || c.name || '').split(' ')[0]}, ${x.vnotes && x.vnotes.length ? 'the new cut of' : 'here is'} ${x.title} for you to review:\n\n${link}\n\nPause where you'd like a change and add a note, or tap Approve when you're happy.`)) : '';
  return `<div class="ph"><div><button class="more" data-go="gallery">← Film review</button><h1>${esc(x.title || 'Film')} <small style="font-weight:500;color:var(--mute);font-size:15px">${esc(x.code || '')}</small></h1><p class="sub">${esc([c && c.name, x.status].filter(Boolean).join(' · '))}${x.vseen ? ` · opened ${ago(x.vseen)}` : ''}</p></div>
      <div class="row">${ed ? `<button class="btn" data-edit="${x.id}">${ic('edit')}Edit / add a cut</button>` : ''}<a class="btn" href="${link}" target="_blank" rel="noopener">${ic('link')}Open</a>${wa && x.status !== 'Draft' ? `<a class="btn wa" href="${wa}" target="_blank" rel="noopener">${ic('wa')}Send to client</a>` : ''}</div></div>
    ${x.status === 'Draft' ? '<div class="next">This is a Draft, so the link does not open yet. Edit it and set the status to “In review”.</div>' : ''}
    ${x.ok ? `<div class="next">✓ Approved by <b>${esc(x.ok.name)}</b> ${ago(x.ok.at)} (${esc(cuts[x.ok.cut] || 'newest cut')}).</div>` : ''}
    ${cuts.map((name, ci) => { const l = notes.filter(n => (+n.cut || 0) === ci).sort((a, b) => (a.t ?? 1e9) - (b.t ?? 1e9)); return card(`${esc(name)} <small>${l.length} note${l.length === 1 ? '' : 's'}</small>`, l.length ? `<div class="list">${l.map(n => `<label class="li" style="cursor:${ed ? 'pointer' : 'default'}"><input type="checkbox" data-vn="${n.i}"${n.done ? ' checked' : ''}${ed ? '' : ' disabled'} style="width:auto"><span class="vrt">${mm(n.t)}</span><div class="m"${n.done ? ' style="opacity:.55"' : ''}><b style="font-weight:500;white-space:pre-wrap">${esc(n.text)}</b><small>${esc(n.name)} · ${ago(n.at)}</small></div></label>`).join('')}</div>` : '<p class="empty">No notes on this cut.</p>'); }).reverse().join('')}`;
}
vrView.after = () => {
  document.querySelectorAll('[data-vn]').forEach(cb => cb.onchange = () => {
    const x = M.get(arg); if (!x) return;
    const vnotes = (x.vnotes || []).map((n, i) => i === +cb.dataset.vn ? { ...n, done: cb.checked } : n);
    M.save('vr', x.id, { vnotes });
  });
};

function equipment() {
  const t = today(), g = tabs.eq || 'gear', cos = M.L('checkout');
  const all = M.L('equipment'), st = all.map(e => eqStat(e, cos, t)), mts = M.L('maint'), openFix = mts.filter(m => m.status !== 'Done');
  const tile = (n, l, c) => `<div class="eqt ${c}"><b>${n}</b><small>${l}</small></div>`;
  const head = `<div class="ph"><div><h1>Equipment</h1><p class="sub">Know what you own, where it is and whether it's ready for the next shoot</p></div><div class="row">${all.length ? `<button class="btn" id="eqlab">${ic('print')}Print QR labels</button>` : ''}<button class="btn" id="eqrep">${ic('chart')}Report</button>${canScan() ? `<button class="btn" id="eqscan">${ic('cam')}Scan</button>` : ''}${can('maint', true) ? `<button class="btn" data-new="maint">${ic('plus')}Maintenance</button>` : ''}${can('checkout', true) ? `<button class="btn pri" data-new="checkout">${ic('plus')}Check out gear</button>` : ''}${can('equipment', true) ? `<button class="btn" data-new="equipment">${ic('plus')}Equipment</button>` : ''}</div></div>
    <div class="eqts">${tile(all.length, 'Total items', 'c0')}${tile(st.filter(s => s.free).length, 'Available', 'c1')}${tile(st.filter(s => ['out', 'overdue'].includes(s.state)).length, 'Checked out', 'c2')}${tile(st.filter(s => ['repair', 'missing'].includes(s.state)).length, 'Damaged, missing or in repair', 'c3')}</div>
    ${tabBar('eq', [['gear', 'All gear'], ['moves', 'Gear for jobs'], ['out', 'Out now'], ['log', 'Item log'], ['maint', `Maintenance${openFix.length ? ` (${openFix.length})` : ''}`]], 'gear')}`;
  if (g === 'maint') {
    const rows = mts.sort((a, b) => (a.status === 'Done') - (b.status === 'Done') || String(b.date).localeCompare(String(a.date)));
    return head + `<section class="card">${filt('mt', 'Search maintenance…')}${rows.length ? `<div class="list">${rows.map(m => { const e = M.get(m.equip) || {}; return `<button class="li" data-open="${m.id}" data-row="mt"><span class="actv">${ic('set')}</span><div class="m"><b>${esc(e.name || 'Equipment')} · ${esc(m.type || 'Repair')}</b><small>${esc([m.code, dayLabel(m.date), m.who, m.back && m.status !== 'Done' ? 'back ' + dayLabel(m.back) : '', m.done ? 'done ' + dayLabel(m.done) : '', m.notes].filter(Boolean).join(' · '))}</small></div><div class="r">${money() && +m.cost ? `<b>${fmt(m.cost)}</b>` : ''}${chip(m.status === 'Done' ? 'c-green' : 'c-red', m.status || 'In maintenance')}</div></button>`; }).join('')}</div>` : '<p class="empty">No maintenance logged. Use “Maintenance” when a camera goes for repair or cleaning: it shows as unavailable until it is done.</p>'}</section>`;
  }
  if (g === 'gear') {
    const rows = M.L('equipment').sort((a, b) => String(a.code).localeCompare(String(b.code)));
    return head + `<section class="card">${filt('eq', 'Search gear…')}${rows.length ? `<div class="list">${rows.map(e => { const s = eqStat(e, cos, t); return `<button class="li" data-open="${e.id}" data-row="eq"><span class="actv">${ic('cam')}</span><div class="m"><b>${esc(e.name)}</b><small>${esc([e.code, e.cat, e.serial, e.loc ? '📍 ' + e.loc : '', s.with ? 'with ' + s.with : '', s.due ? 'back ' + dayLabel(s.due) : '', s.next ? 'booked ' + dayLabel(s.next.out) : ''].filter(Boolean).join(' · '))}</small></div><div class="r">${chip(GEAR_CLS[s.state] || '', s.label)}</div></button>`; }).join('')}</div>` : '<p class="empty">No equipment yet.</p>'}</section>`;
  }
  if (g === 'moves') {
    const ms = M.L('move').map(m => ({ m, rows: moveRows(m, cos) })).map(x => ({ ...x, st: moveState(x.m, x.rows, t) })).sort((a, b) => (['Returned', 'Closed with missing items'].includes(a.st) - ['Returned', 'Closed with missing items'].includes(b.st)) || String(b.m.out).localeCompare(String(a.m.out)));
    return head + `<section class="card">${filt('mv', 'Search jobs, people, gear…')}${listOr(ms, ({ m, rows, st: s2 }) => `<button class="li" data-open="${m.id}" data-row="mv" data-find="${esc(rows.map(r => (M.get(r.equip) || {}).code).join(' '))}">${dbadge(m.out)}<div class="m"><b>${esc(m.event || m.code)}</b><small>${esc([m.code, rows.length + ' item' + (rows.length === 1 ? '' : 's'), m.who, 'back ' + dayLabel(m.due)].filter(Boolean).join(' · '))}</small></div><div class="r">${chip(MOVE_CLS[s2] || '', s2)}</div></button>`, 'No gear checked out for a job yet. Use “Check out gear” before leaving for a shoot.')}</section>`;
  }
  const rows = cos.filter(c => g === 'out' ? ['Out', 'Overdue', 'Booked'].includes(checkoutState(c, t)) : true).sort((a, b) => String(b.out).localeCompare(String(a.out)));
  return head + `<section class="card">${filt('co', 'Search…')}${listOr(rows, coLi, 'Nothing checked out.')}</section>`;
}
equipment.after = () => {
  const b = $('eqlab'); if (b) b.onclick = () => eqLabels(M.L('equipment'));
  const r = $('eqrep'); if (r) r.onclick = gearReport;
  const sc = $('eqscan'); if (sc) sc.onclick = () => scanInto(id => { const e = findGear(id); if (!e) return 'Not found: ' + id; const ov = document.querySelector('.scanov button'); if (ov) ov.click(); eqSheet(e.id); return ''; }, 'Scan a gear label');
};
/** Equipment status, counting open maintenance. */
const eqStat = (e, cos = M.L('checkout'), t = today()) => gearState(e, cos, t, M.L('maint'));
const eqUrl = e => `${location.origin}${location.pathname}#eq/${e.id}`;
const eqQR = async (e, w) => (w ? QRCode.toDataURL(eqUrl(e), { width: w, margin: 2, color: { dark: '#1b1520' } }) : QRCode.toString(eqUrl(e), { type: 'svg', margin: 1, color: { dark: '#1b1520', light: '#ffffff' } }));
/* One piece of gear: its QR label, details, where it has been and what to do next. */
async function eqSheet(id) {
  const e = M.get(id); if (!e) return toast('That item is not in the list (it may have been deleted).', 'error');
  const s = eqStat(e), svg = await eqQR(e);
  const cos = M.L('checkout').filter(c => c.equip === id).sort((a, b) => String(b.out).localeCompare(String(a.out)));
  const mts = M.L('maint').filter(m => m.equip === id).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
  const fact = (k, v) => v ? `<div><small>${k}</small><b>${esc(v)}</b></div>` : '';
  open(`<div class="sh"><h2>${esc(e.name)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="eqs"><div class="eqqr"><p class="eqb">${esc(M.biz.name || 'jOsei Media')}</p>${svg}<b>${esc(e.code)}</b>${chip(GEAR_CLS[s.state] || '', s.label)}</div>
    <div class="eqf">${e.photo && imgSrc(e.photo) ? `<img class="eqph" src="${esc(imgSrc(e.photo))}" alt="">` : ''}${fact('Category', e.cat)}${fact('Brand / model', [e.brand, e.model].filter(Boolean).join(' '))}${fact('Custodian', s.with || e.keeper)}${money() && +e.pcost ? fact('Bought', [e.pdate && dayLabel(e.pdate), fmt(e.pcost)].filter(Boolean).join(' · ')) : ''}${fact('Condition', e.cond)}${fact('Serial number', e.serial)}${fact('Storage location', e.loc)}${s.with ? fact('With', s.with) : ''}${s.due ? fact('Due back', dayLabel(s.due)) : ''}${s.fix ? fact('In maintenance', `${s.fix.type || 'Repair'}${s.fix.back ? ', back ' + dayLabel(s.fix.back) : ''}`) : ''}</div></div>
    <p class="hint">Stick the printed label on the item. Anyone on the team can scan it with their phone camera to open this page.</p>
    ${s.state === 'missing' && s.co ? `<p class="cardwarn">Missing since ${esc(dayLabel(s.co.retdate || s.co.due) || '?')}${s.co.who ? ', last with ' + esc(s.co.who) : ''}.</p>` : ''}
    ${cos.length ? `<h3>Movement log (${cos.length})</h3><div class="list">${cos.map(coLi).join('')}</div>` : ''}
    ${mts.length ? `<h3>Maintenance</h3><div class="list">${mts.map(m => `<button class="li" data-open="${m.id}"><div class="m"><b>${esc(m.type || 'Repair')} · ${dayLabel(m.date)}</b><small>${esc([m.who, m.notes].filter(Boolean).join(' · '))}</small></div><div class="r">${chip(m.status === 'Done' ? 'c-green' : 'c-red', m.status || 'In maintenance')}</div></button>`).join('')}</div>` : ''}
    <div class="fa">${can('equipment') ? `<button class="btn" data-edit="${e.id}">${ic('edit')}Edit</button>` : ''}<button class="btn" id="eqdl">Download QR</button><button class="btn" id="eqpr">${ic('print')}Print label</button>${can('maint', true) ? `<button class="btn" data-new="maint" data-preset='${esc(JSON.stringify({ equip: e.id }))}'>Log maintenance</button>` : ''}${office() && s.co && s.state === 'missing' ? `<button class="btn" data-eqfix="found">Found it</button>` : ''}${office() && s.co && s.label === 'Damaged' ? `<button class="btn" data-eqfix="fine">It's fine</button>` : ''}${s.free && can('checkout', true) ? `<button class="btn pri" data-new="checkout" data-preset='${esc(JSON.stringify({ equip: e.id }))}'>Check out</button>` : ''}</div>`, sh => {
    sh.querySelectorAll('[data-eqfix]').forEach(b => b.onclick = () => { M.save('checkout', s.co.id, b.dataset.eqfix === 'found' ? { lost: 'Found', returned: 'Yes', retdate: today(), retnote: 'Found (marked by the office)' } : { damaged: 'Checked OK' }); toast('Saved', 'ok'); eqSheet(id); });
    wire(sh);
    sh.querySelector('#eqpr').onclick = () => eqLabels([e]);
    sh.querySelector('#eqdl').onclick = async () => { const a = document.createElement('a'); a.href = await eqQR(e, 1000); a.download = `${e.code} ${e.name} QR.png`.replace(/[\\/:*?"<>|]/g, '_'); a.click(); };
  });
}
/* Printable QR labels: a sheet of small stickers, one per item. */
async function eqLabels(list) {
  const items = list.slice().sort((a, b) => String(a.code).localeCompare(String(b.code)));
  const cards = await Promise.all(items.map(async e => `<div class="eql">${await eqQR(e)}<div><small>${esc(M.biz.name || 'jOsei Media')}</small><b>${esc(e.name)}</b><span>${esc(e.code)}${e.cat ? ' · ' + esc(e.cat) : ''}</span>${e.serial ? `<span>S/N ${esc(e.serial)}</span>` : ''}</div></div>`));
  printDoc(`<style>.eqls{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;font-family:Poppins,Arial,sans-serif}.eql{display:flex;gap:3mm;align-items:center;border:1px dashed #999;border-radius:3mm;padding:3mm;break-inside:avoid}.eql svg{width:24mm;height:24mm;flex:none}.eql small{display:block;font-size:7pt;color:#666;text-transform:uppercase;letter-spacing:.08em}.eql b{display:block;font-size:10pt;margin:1mm 0}.eql span{display:block;font-size:8pt;color:#333}</style><div class="eqls">${cards.join('')}</div>`, `Equipment QR labels (${items.length})`);
}

/* ==========================================================
   Gear for a job: check out several items with signatures, check them back in
   ========================================================== */
const GEAR = () => ({ equipment: M.L('equipment'), checkouts: M.L('checkout'), maints: M.L('maint') });
const findGear = q => { const s = String(q || '').trim().toLowerCase(); return s ? M.L('equipment').find(e => e.id === q || String(e.code).toLowerCase() === s) : null; };
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const sigBox = (id, label) => `<div class="sigb"><span>${esc(label)}</span><canvas id="${id}"></canvas><button type="button" class="lk" data-sclear="${id}">Clear</button></div>`;
const sigImg = (src, label) => src ? `<figure class="sigi"><img src="${esc(src)}" alt="Signature of ${esc(label)}"><figcaption>${esc(label)}</figcaption></figure>` : '';
function wirePads(sh) {
  const pads = {};
  sh.querySelectorAll('.sigb canvas').forEach(cv => { pads[cv.id] = signPad(cv); });
  sh.querySelectorAll('[data-sclear]').forEach(b => b.onclick = () => pads[b.dataset.sclear].clear());
  return pads;
}
/** A scanner window over the open sheet: each QR read calls onCode(id), which returns a line to show. */
async function scanInto(onCode, title = 'Scan QR labels') {
  if (!canScan()) return tell('This phone’s browser can’t read QR codes inside the app.\n\nType the code from the label instead (for example EQ-003 or SD-001), or open the phone’s Camera app and point it at the label: that opens the item’s page.');
  const ov = document.createElement('div'); ov.className = 'scanov';
  ov.innerHTML = `<div class="scanbx"><b>${esc(title)}</b><video></video><p id="scanmsg">Point the camera at a label.</p><button class="btn pri">Done</button></div>`;
  document.body.appendChild(ov);
  let stop = () => {};
  const end = () => { stop(); ov.remove(); };
  ov.querySelector('button').onclick = end;
  try { stop = await startScan(ov.querySelector('video'), t => { const msg = onCode(scannedId(t)); const m = ov.querySelector('#scanmsg'); if (m) m.textContent = msg || 'Read: ' + t; if (navigator.vibrate) navigator.vibrate(60); }); }
  catch (e) { end(); toast('The camera could not be opened: ' + e.message, 'error'); }
}

/** Check out gear for a job or event: several items, conflict checks, both signatures. */
function moveOut(preset = {}) {
  if (!can('move', true) || !can('checkout', true)) return toast("Your role can't check out gear.", 'error');
  const me = store.me.name, picked = new Map((preset.items || []).map(id => [id, null]));
  const jobs = M.pickItems('job');
  open(`<div class="sh"><h2>Check out gear</h2><button class="x" data-close aria-label="Close">×</button></div>
    <form class="form" id="mvf" novalidate>
      ${field(['job', 'Job (optional)', 'pick', { items: jobs, wide: 1 }], preset.job || '', ctx())}
      ${field(['event', 'Event name', 'text', { req: 1, wide: 1, hint: 'e.g. Mensah wedding' }], preset.event || '', ctx())}
      ${field(['edate', 'Event date', 'date'], preset.edate || today(), ctx())}${field(['loc', 'Event location', 'text', { dl: 'jsvenues' }], preset.loc || '', ctx())}
      ${field(['who', 'Collected by', 'staff', { req: 1 }], preset.who || me, ctx())}${field(['issuer', 'Issued by', 'staff', { req: 1 }], office() ? me : '', ctx())}
      ${field(['use', 'Used for', 'list:Equipment Use'], 'Job', ctx())}
      ${field(['out', 'Collected on', 'date', { req: 1 }], today(), ctx())}${field(['outtime', 'Time collected', 'time'], nowHM(), ctx())}
      ${field(['due', 'Back by (date)', 'date', { req: 1 }], preset.due || addDays(today(), 1), ctx())}${field(['duetime', 'Back by (time)', 'time'], '18:00', ctx())}
      <div class="sect">Equipment</div>
      <div class="wide mvadd"><input id="mvq" list="mveq" placeholder="Type a code or name (EQ-003…)" autocomplete="off" aria-label="Add equipment"><datalist id="mveq">${M.L('equipment').sort((a, b) => String(a.code).localeCompare(String(b.code))).map(e => `<option value="${esc(e.code)}">${esc(e.name)}</option>`).join('')}</datalist><button type="button" class="btn" id="mvaddb">Add</button>${canScan() ? `<button type="button" class="btn" id="mvscan">${ic('cam')}Scan</button>` : ''}</div>
      <div class="wide" id="mvitems"></div>
      ${field(['notes', 'Notes', 'area', { wide: 1, rows: 2 }], '', ctx())}
      <div class="sect">Signatures</div>
      <div class="wide sigs">${sigBox('sgwho', 'Person collecting')}${sigBox('sgiss', 'Person issuing')}</div>
    </form>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="mvsave">Check out</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const form = $('mvf'), pads = wirePads(sh);
    const draw = () => {
      const cf = gearConflicts([...picked.keys()], form.out.value, form.due.value, GEAR());
      $('mvitems').innerHTML = picked.size ? `<div class="list">${[...picked.keys()].map(id => { const e = M.get(id); return `<div class="li"><span class="actv">${ic('cam')}</span><div class="m"><b>${esc(e.code)} · ${esc(e.name)}</b>${cf[id] ? `<small style="color:var(--red)">⚠️ Not free: ${esc(cf[id])}</small>` : `<small>${esc(e.cat || '')}</small>`}</div>
        <div class="r row"><select data-mvcond="${id}" aria-label="Condition before leaving">${M.lists.Condition.map(c => `<option${(picked.get(id) || e.cond || 'Good') === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><button type="button" class="btn sm" data-mvrm="${id}" aria-label="Remove">×</button></div></div>`; }).join('')}</div>
        ${Object.keys(cf).length ? `<p class="hint" style="color:var(--red)">${office() ? 'Items marked ⚠️ clash with another job or are not usable. Remove them, or tick to send them anyway: <label><input type="checkbox" id="mvover"> send anyway</label>' : 'Items marked ⚠️ clash with another job or are not usable. Remove them, or ask the office.'}</p>` : ''}` : '<p class="hint">No equipment added yet.</p>';
      sh.querySelectorAll('[data-mvrm]').forEach(b => b.onclick = () => { picked.delete(b.dataset.mvrm); draw(); });
      sh.querySelectorAll('[data-mvcond]').forEach(s => s.onchange = () => picked.set(s.dataset.mvcond, s.value));
    };
    wirePicks(sh, () => jobs, (k, x) => {
      const j = M.job(x.id), b = j && M.booking(j.booking), c = b && M.clientOf(b);
      if (c && !form.event.value) form.event.value = [c.name, b.service].filter(Boolean).join(' · ');
      if (b && b.sdate) { form.edate.value = b.sdate; if (form.out.value === today() && b.sdate > today()) form.out.value = b.sdate; if (form.due.value <= b.sdate) form.due.value = addDays(b.sdate, 1); }
      if (b && b.loc && !form.loc.value) form.loc.value = b.loc;
      draw();
    });
    const addOne = q => { const e = findGear(q); if (!e) return 'Not found: ' + q; if (picked.has(e.id)) return `${e.code} is already on the list`; picked.set(e.id, null); draw(); return `Added ${e.code} · ${e.name}`; };
    $('mvaddb').onclick = () => { const m = addOne($('mvq').value); if (/^Not found/.test(m)) toast(m, 'error'); $('mvq').value = ''; };
    $('mvq').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('mvaddb').click(); } };
    const sc = $('mvscan'); if (sc) sc.onclick = () => scanInto(addOne, 'Scan the gear going out');
    form.out.onchange = draw; form.due.onchange = draw;
    draw();
    $('mvsave').onclick = () => {
      const d = readForm(form, [['job'], ['event'], ['edate'], ['loc'], ['who'], ['issuer'], ['use'], ['out'], ['outtime'], ['due'], ['duetime'], ['notes']]);
      const miss = [!d.event && 'event name', !d.who && 'who is collecting', !d.issuer && 'who is issuing', !d.out && 'date collected', !d.due && 'back-by date', !picked.size && 'at least one item'].filter(Boolean);
      if (miss.length) return toast('Please add: ' + miss.join(', '), 'error');
      if (d.due < d.out) return toast('The back-by date is before the collection date.', 'error');
      const cf = gearConflicts([...picked.keys()], d.out, d.due, GEAR());
      if (Object.keys(cf).length && !($('mvover') && $('mvover').checked)) return toast('Some items are not free on those dates. Remove them' + (office() ? ' or tick “send anyway”.' : '.'), 'error');
      if (pads.sgwho.empty() || pads.sgiss.empty()) return toast('Both people need to sign.', 'error');
      const j = d.job && M.job(d.job), b = j && M.booking(j.booking);
      const mid = M.add('move', { ...d, client: b ? b.client : '', sigWho: pads.sgwho.png(), sigIss: pads.sgiss.png(), at: new Date().toISOString(), items: [...picked.keys()] });
      for (const [id, cond] of picked) M.add('checkout', { equip: id, use: d.use || 'Job', ref: d.event, who: d.who, issuer: d.issuer, out: d.out, outtime: d.outtime, due: d.due, duetime: d.duetime, cond: cond || (M.get(id) || {}).cond || 'Good', move: mid, job: d.job || '', returned: 'No', notes: d.notes });
      const n = picked.size, mv = M.get(mid);
      if (d.who !== me) M.notify([{ to: d.who, title: `Gear checked out to you: ${n} item${n === 1 ? '' : 's'}`, body: `${d.event} · back by ${dayLabel(d.due)}${d.duetime ? ' ' + d.duetime : ''}` }], mid, 'gear');
      close(); toast(`${n} item${n === 1 ? '' : 's'} checked out (${mv ? mv.code : ''})`, 'ok'); moveSheet(mid);
    };
  });
}

function moveSheet(id) {
  const mv = M.get(id); if (!mv) return toast('That gear record was deleted.', 'error');
  const rows = moveRows(mv, M.L('checkout')), st = moveState(mv, rows, today()), j = M.job(mv.job);
  const rowSt = r => r.lost === 'Yes' ? ['Missing', 'c-red'] : r.returned === 'Yes' ? (r.damaged === 'Yes' ? ['Damaged', 'c-red'] : ['Returned', 'c-green']) : checkoutState(r, today()) === 'Overdue' ? ['Overdue', 'c-red'] : checkoutState(r, today()) === 'Booked' ? ['Reserved', 'c-blue'] : ['Out', 'c-amber'];
  const out = rows.filter(r => r.returned !== 'Yes' && r.lost !== 'Yes');
  open(`<div class="sh"><h2>${esc(mv.event || 'Gear')} <small class="hint">${esc(mv.code || '')}</small></h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="row mb">${chip(MOVE_CLS[st] || '', st)}<small class="hint">${rows.length} item${rows.length === 1 ? '' : 's'}${out.length && out.length < rows.length ? ` · ${out.length} still out` : ''}</small></div>
    <div class="det">${[['Event date', mv.edate && dayLabel(mv.edate, true)], ['Location', mv.loc], ['Client', cname(mv.client)], ['Job', j && j.code], ['Collected by', mv.who], ['Issued by', mv.issuer], ['Collected', `${dayLabel(mv.out)}${mv.outtime ? ' ' + mv.outtime : ''}`], ['Back by', `${dayLabel(mv.due)}${mv.duetime ? ' ' + mv.duetime : ''}`], ['Used for', mv.use]].filter(x => x[1]).map(([l, v]) => `<div><span>${l}</span>${esc(v)}</div>`).join('')}</div>
    ${mv.notes ? `<p class="note">${esc(mv.notes)}</p>` : ''}
    <h3 class="tsub">Equipment</h3>
    <div class="list">${rows.map(r => { const e = M.get(r.equip) || {}, [s2, c2] = rowSt(r); return `<div class="li"><span class="actv">${ic('cam')}</span><div class="m" data-open="${r.equip}" style="cursor:pointer"><b>${esc(e.code || '')} · ${esc(e.name || 'Equipment')}</b><small>${esc(['out: ' + (r.cond || '?'), r.returned === 'Yes' ? 'back: ' + (r.retcond || '?') + (r.retdate ? ' on ' + dayLabel(r.retdate) : '') : '', r.retby && 'returned by ' + r.retby, r.recv && 'received by ' + r.recv, r.retnote].filter(Boolean).join(' · '))}</small>${r.retphoto ? `<small><a href="${esc(safeUrl(r.retphoto))}" target="_blank" rel="noopener">Damage photo</a></small>` : ''}</div>
      <div class="r row">${chip(c2, s2)}${office() && r.lost === 'Yes' ? `<button class="btn sm" data-found="${r.id}">Found it</button>` : ''}${office() && r.damaged === 'Yes' ? `<button class="btn sm" data-fine="${r.id}">It's fine</button>` : ''}</div></div>`; }).join('')}</div>
    <h3 class="tsub">Signatures</h3><div class="sigs">${sigImg(mv.sigWho, 'Collected by ' + (mv.who || ''))}${sigImg(mv.sigIss, 'Issued by ' + (mv.issuer || ''))}</div>
    ${(mv.checkins || []).map(c => `<h3 class="tsub">Check-in · ${esc(whenAt(c.at))}</h3><p class="hint">${c.items.length} item${c.items.length === 1 ? '' : 's'} · returned by ${esc(c.by || '')} · received by ${esc(c.recv || '')}${c.notes ? ' · ' + esc(c.notes) : ''}</p><div class="sigs">${sigImg(c.sigBy, 'Returned by ' + (c.by || ''))}${sigImg(c.sigRecv, 'Received by ' + (c.recv || ''))}</div>`).join('')}
    <div class="fa"><button class="btn l" id="mvpr">${ic('print')}Print</button>${out.length && can('checkout') ? `<button class="btn pri" id="mvin">Check in</button>` : ''}<button class="btn" data-close>Close</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    wire(sh);
    const ci = $('mvin'); if (ci) ci.onclick = () => checkIn(id);
    $('mvpr').onclick = () => gearReportPrint([mv], `${mv.code} ${mv.event || ''}`);
    sh.querySelectorAll('[data-found]').forEach(b => b.onclick = () => { M.save('checkout', b.dataset.found, { lost: 'Found', returned: 'Yes', retdate: today(), retnote: 'Found (marked by the office)' }); toast('Marked as found', 'ok'); moveSheet(id); });
    sh.querySelectorAll('[data-fine]').forEach(b => b.onclick = () => { M.save('checkout', b.dataset.fine, { damaged: 'Checked OK' }); toast('Marked as fine', 'ok'); moveSheet(id); });
  });
}

/** The check-in checklist: every item still out → back / damaged / missing / still out. */
function checkIn(id) {
  const mv = M.get(id), me = store.me.name, rows = moveRows(mv, M.L('checkout')).filter(r => r.returned !== 'Yes' && r.lost !== 'Yes');
  const how = new Map(rows.map(r => [r.id, 'returned']));
  open(`<div class="sh"><h2>Check in · ${esc(mv.event || mv.code)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">Mark each item as it comes back. Anything left as “Still out” stays with ${esc(mv.who || 'the person who took it')}.</p>
    ${canScan() ? `<button class="btn mb" id="ciscan">${ic('cam')}Scan items back in</button>` : ''}
    <form class="form" id="cif" novalidate>
      <div class="wide list">${rows.map(r => { const e = M.get(r.equip) || {}; return `<div class="li cirow" data-ci="${r.id}"><div class="m"><b>${esc(e.code || '')} · ${esc(e.name || '')}</b><small>left in ${esc(r.cond || '?')} condition</small>
        <div class="seg cihow" role="group" aria-label="${esc(e.code || '')}">${[['returned', 'Back'], ['damaged', 'Damaged'], ['missing', 'Missing'], ['out', 'Still out']].map(([v, l]) => `<button type="button" data-how="${v}" aria-pressed="${v === 'returned'}">${l}</button>`).join('')}</div>
        <div class="row cimore"><select data-cicond aria-label="Condition now">${M.lists.Condition.map(c => `<option${(r.cond || 'Good') === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><input data-cinote placeholder="Note (what happened)" style="flex:1;min-width:120px"><input data-ciphoto placeholder="Damage photo link" hidden style="flex:1;min-width:120px"></div></div></div>`; }).join('')}</div>
      ${field(['by', 'Returned by', 'staff', { req: 1 }], mv.who || me, ctx())}${field(['recv', 'Received by', 'staff', { req: 1 }], me, ctx())}
      ${field(['notes', 'Notes', 'area', { wide: 1, rows: 2 }], '', ctx())}
      <div class="wide sigs">${sigBox('sgby', 'Person returning')}${sigBox('sgrecv', 'Person receiving')}</div>
    </form>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="cisave">Save check-in</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const pads = wirePads(sh);
    const setHow = (rid, v) => { how.set(rid, v); const row = sh.querySelector(`[data-ci="${rid}"]`); row.querySelectorAll('[data-how]').forEach(b => b.setAttribute('aria-pressed', b.dataset.how === v)); row.querySelector('.cimore').hidden = v === 'out'; row.querySelector('[data-ciphoto]').hidden = v !== 'damaged'; row.querySelector('[data-cicond]').hidden = v === 'missing'; };
    sh.querySelectorAll('[data-ci]').forEach(row => row.querySelectorAll('[data-how]').forEach(b => b.onclick = () => setHow(row.dataset.ci, b.dataset.how)));
    const sc = $('ciscan'); if (sc) sc.onclick = () => { rows.forEach(r => setHow(r.id, 'out')); scanInto(q => { const e = findGear(q); const r = e && rows.find(x => x.equip === e.id); if (!r) return 'Not on this list: ' + q; setHow(r.id, 'returned'); return `Back: ${e.code} · ${e.name}`; }, 'Scan the gear coming back'); };
    $('cisave').onclick = () => {
      const f = $('cif'), by = f.by.value, recv = f.recv.value;
      if (!by || !recv) return toast('Say who returned it and who received it.', 'error');
      const done = rows.filter(r => how.get(r.id) !== 'out');
      if (!done.length) return toast('Nothing is marked as back, damaged or missing.', 'error');
      if (pads.sgby.empty() || pads.sgrecv.empty()) return toast('Both people need to sign.', 'error');
      const at = new Date().toISOString();
      for (const r of done) {
        const row = sh.querySelector(`[data-ci="${r.id}"]`);
        const p = checkinPatch(how.get(r.id), { cond: row.querySelector('[data-cicond]').value, note: row.querySelector('[data-cinote]').value.trim(), photo: row.querySelector('[data-ciphoto]').value.trim(), by, recv, at });
        if (p) M.save('checkout', r.id, p);
      }
      M.save('move', id, { checkins: [...(mv.checkins || []), { at, by, recv, items: done.map(r => r.id), notes: f.notes.value.trim(), sigBy: pads.sgby.png(), sigRecv: pads.sgrecv.png() }] });
      const left = rows.filter(r => how.get(r.id) === 'out');
      if (left.length && mv.who && mv.who !== me) M.notify([{ to: mv.who, title: `Still with you: ${left.length} item${left.length === 1 ? '' : 's'}`, body: `${mv.event} · ${left.map(r => (M.get(r.equip) || {}).code).join(', ')}` }], id, 'gear');
      close(); toast(`Checked in ${done.length} item${done.length === 1 ? '' : 's'}${left.length ? `, ${left.length} still out` : ''}`, 'ok'); moveSheet(id);
    };
  });
}

/* ---------- gear movement report (print / CSV) ---------- */
function gearReportPrint(moves, title) {
  const all = M.L('checkout');
  const body = moves.map(mv => { const rows = moveRows(mv, all); return `<h2>${esc(mv.code)} · ${esc(mv.event || '')}</h2><p>${esc([mv.edate && dayLabel(mv.edate, true), mv.loc, 'collected by ' + (mv.who || '?'), 'issued by ' + (mv.issuer || '?'), `out ${mv.out} ${mv.outtime || ''}`, `back by ${mv.due} ${mv.duetime || ''}`, moveState(mv, rows, today())].filter(Boolean).join(' · '))}</p>
    <table><tr><th>Item</th><th>Out</th><th>Back</th><th>Returned by / received by</th><th>Notes</th></tr>${rows.map(r => { const e = M.get(r.equip) || {}; return `<tr><td>${esc(e.code || '')} ${esc(e.name || '')}</td><td>${esc(r.cond || '')}</td><td>${r.lost === 'Yes' ? '<b>MISSING</b>' : r.returned === 'Yes' ? esc((r.retcond || '') + ' ' + (r.retdate || '')) + (r.damaged === 'Yes' ? ' <b>DAMAGED</b>' : '') : '<b>Still out</b>'}</td><td>${esc([r.retby, r.recv].filter(Boolean).join(' / '))}</td><td>${esc(r.retnote || '')}</td></tr>`; }).join('')}</table>
    <div class="sg">${mv.sigWho ? `<figure><img src="${mv.sigWho}"><figcaption>Collected: ${esc(mv.who || '')}</figcaption></figure>` : ''}${mv.sigIss ? `<figure><img src="${mv.sigIss}"><figcaption>Issued: ${esc(mv.issuer || '')}</figcaption></figure>` : ''}${(mv.checkins || []).map(c => `${c.sigBy ? `<figure><img src="${c.sigBy}"><figcaption>Returned: ${esc(c.by || '')}</figcaption></figure>` : ''}${c.sigRecv ? `<figure><img src="${c.sigRecv}"><figcaption>Received: ${esc(c.recv || '')}</figcaption></figure>` : ''}`).join('')}</div>`; }).join('');
  printDoc(`<style>body{font-family:Poppins,Arial,sans-serif;font-size:10pt}h1{font-size:15pt}h2{font-size:12pt;margin:14px 0 2px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ccc;padding:4px;text-align:left;vertical-align:top}.sg{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 12px}.sg img{height:42px;border-bottom:1px solid #999}figure{margin:0}figcaption{font-size:8pt;color:#555}</style><h1>${esc(M.biz.name || 'jOsei Media Hub')}: equipment movement</h1>${body || '<p>No movements in this period.</p>'}`, title || 'Equipment movement report');
}
function gearReport() {
  const first = today().slice(0, 8) + '01';
  open(`<div class="sh"><h2>Equipment movement report</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="form"><label class="fld"><span>From</span><input type="date" id="grf" value="${first}"></label><label class="fld"><span>To</span><input type="date" id="grt" value="${today()}"></label></div>
    <div id="grsum" class="mb"></div>
    <div class="fa"><button class="btn" id="grcsv">Download (CSV)</button><button class="btn pri" id="grpr">${ic('print')}Print</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const pick = () => { const a = $('grf').value, b = $('grt').value; return M.L('move').filter(m => String(m.out) >= a && String(m.out) <= b).sort((x, y) => String(x.out).localeCompare(String(y.out))); };
    const show = () => { const ms = pick(), rows = ms.flatMap(m => moveRows(m, M.L('checkout'))); $('grsum').innerHTML = `<dl class="kv"><dt>Jobs / events</dt><dd>${ms.length}</dd><dt>Items taken out</dt><dd>${rows.length}</dd><dt>Still out</dt><dd>${rows.filter(r => r.returned !== 'Yes' && r.lost !== 'Yes').length}</dd><dt>Damaged</dt><dd>${rows.filter(r => r.damaged === 'Yes').length}</dd><dt>Missing</dt><dd>${rows.filter(r => r.lost === 'Yes').length}</dd></dl>`; };
    $('grf').onchange = show; $('grt').onchange = show; show();
    $('grpr').onclick = () => gearReportPrint(pick(), `Equipment movement ${$('grf').value} to ${$('grt').value}`);
    $('grcsv').onclick = () => downloadCSV(`Equipment movement ${$('grf').value} to ${$('grt').value}.csv`, [['Movement', 'Event', 'Event date', 'Location', 'Item code', 'Item', 'Collected by', 'Issued by', 'Out date', 'Out time', 'Back by', 'Condition out', 'Status', 'Returned on', 'Condition back', 'Returned by', 'Received by', 'Notes'],
      ...pick().flatMap(m => moveRows(m, M.L('checkout')).map(r => { const e = M.get(r.equip) || {}; return [m.code, m.event, m.edate, m.loc, e.code, e.name, m.who, m.issuer, m.out, m.outtime, m.due, r.cond, r.lost === 'Yes' ? 'Missing' : r.returned === 'Yes' ? (r.damaged === 'Yes' ? 'Damaged' : 'Returned') : 'Still out', r.retdate, r.retcond, r.retby, r.recv, r.retnote]; }))]);
  });
}

/* ==========================================================
   Memory cards: which card was used where, and is it safe to format?
   ========================================================== */
const cardUrl = c => `${location.origin}${location.pathname}#card/${c.id}`;
const cardLi = (c, u, past) => { const s2 = past ? 'Used before' : cStatus(c), uu = u || c.use || {};
  return `<button class="li" data-open="${c.id}" data-row="card"><span class="actv"${holdsUnsafeFiles(c) && !past ? ' style="background:var(--redL);color:var(--red)"' : ''}>${ic('sd')}</span><div class="m"><b>${esc(c.code)}${c.capacity ? ' · ' + esc(c.capacity) : ''}${uu.event ? ' · ' + esc(uu.event) : ''}</b><small>${esc([c.brand, uu.edate && dayLabel(uu.edate), uu.who, uu.primary && 'main: ' + uu.primary, uu.backup && 'backup: ' + uu.backup, past && uu.fmtAt ? 'formatted ' + dayLabel(uu.fmtAt.slice(0, 10)) : ''].filter(Boolean).join(' · '))}</small></div>
  <div class="r">${chip(past ? 'c-grey' : CARD_CLS[s2] || '', s2 === 'Formatted and Available' ? 'Available' : s2)}</div></button>`; };
function cardsView() {
  const all = M.L('card').sort((a, b) => String(a.code).localeCompare(String(b.code))), g = tabs.cd || 'all', q = tabs.cdq || '';
  const unsafe = all.filter(holdsUnsafeFiles), waiting = all.filter(c => ['Backup Verified', 'Approved for Formatting'].includes(cStatus(c))), free = all.filter(cardFree);
  const tile = (n, l, c) => `<div class="eqt ${c}"><b>${n}</b><small>${l}</small></div>`;
  const head = `<div class="ph"><div><h1>Memory cards</h1><p class="sub">Which card was used for which shoot, who has it, and where its files went</p></div><div class="row">${all.length ? `<button class="btn" id="cdlab">${ic('print')}Print labels</button>` : ''}${canScan() ? `<button class="btn" id="cdscan">${ic('cam')}Scan</button>` : ''}${can('card', true) ? `<button class="btn pri" data-new="card">${ic('plus')}Card</button>` : ''}</div></div>
    <div class="eqts">${tile(all.length, 'Cards', 'c0')}${tile(free.length, 'Empty and free', 'c1')}${tile(unsafe.length, 'Files not backed up', unsafe.length ? 'c3' : 'c0')}${tile(waiting.length, 'Backed up, not formatted', 'c2')}</div>
    ${unsafe.length ? `<div class="cardwarn mb">⚠️ <b>Do not format ${unsafe.map(c => esc(c.code)).join(', ')}.</b> Their files are not backed up and checked yet.</div>` : ''}
    <div class="filters mb"><input type="search" id="cdq" placeholder="Find a shoot: event, client, date, card, photographer, camera, file name, drive…" value="${esc(q)}" aria-label="Search cards"></div>`;
  if (q.trim()) { const hits = cardSearch(all, q, id => { const x = id && M.get(id); return x ? x.name || x.code || '' : ''; }); return head + `<section class="card"><h2>${hits.length} match${hits.length === 1 ? '' : 'es'}</h2>${listOr(hits, h => cardLi(h.c, h.u, h.past), 'Nothing found. Try the client’s name, the date (2026-12) or the drive name.')}</section>`; }
  const rows = g === 'unsafe' ? unsafe : g === 'free' ? free : g === 'out' ? all.filter(c => ['Assigned to Event', 'In Use'].includes(cStatus(c))) : all;
  return head + tabBar('cd', [['all', 'All'], ['out', 'Out on shoots'], ['unsafe', 'Files not safe yet'], ['free', 'Free']], 'all') + `<section class="card">${listOr(rows, c => cardLi(c), all.length ? 'No cards here.' : 'No memory cards yet. Add each card once (it gets a number like SD-001), print its label and stick it on.')}</section>`;
}
cardsView.after = () => {
  const q = $('cdq'); if (q) { let t; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { tabs.cdq = q.value; render(); const n = $('cdq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 350); }; }
  const l = $('cdlab'); if (l) l.onclick = () => cardLabels(M.L('card'));
  const s = $('cdscan'); if (s) s.onclick = () => scanInto(id => { const c = M.get(id) || M.L('card').find(x => String(x.code).toLowerCase() === String(id).toLowerCase()); if (!c) return 'Not a card: ' + id; const ov = document.querySelector('.scanov button'); if (ov) ov.click(); cardSheet(c.id); return ''; }, 'Scan a card label');
};
async function cardLabels(list) {
  const items = list.slice().sort((a, b) => String(a.code).localeCompare(String(b.code)));
  const cards = await Promise.all(items.map(async c => `<div class="eql">${await QRCode.toString(cardUrl(c), { type: 'svg', margin: 1 })}<div><small>${esc(M.biz.name || 'jOsei Media')}</small><b>${esc(c.code)}</b><span>${esc([c.type, c.capacity, c.brand].filter(Boolean).join(' · '))}</span></div></div>`));
  printDoc(`<style>.eqls{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;font-family:Poppins,Arial,sans-serif}.eql{display:flex;gap:2mm;align-items:center;border:1px dashed #999;border-radius:2mm;padding:2mm;break-inside:avoid}.eql svg{width:16mm;height:16mm;flex:none}.eql small{display:block;font-size:6pt;color:#666;text-transform:uppercase}.eql b{display:block;font-size:10pt}.eql span{display:block;font-size:7pt}</style><div class="eqls">${cards.join('')}</div>`, `Memory card labels (${items.length})`);
}
function cardSheet(id) {
  const c = M.get(id); if (!c) return toast('That card is not in the list.', 'error');
  const u = c.use || {}, nx = cardNext(c), s2 = cStatus(c), j = u.job && M.job(u.job), cam = u.camera && M.get(u.camera);
  const D = (l, v) => v ? `<div><span>${l}</span>${esc(v)}</div>` : '';
  const blockers = formatBlockers(u), stepOK = nx && can('card') && (nx.act !== 'approve' || office());
  const k = CARD_FLOW.indexOf(s2 === 'Formatted and Available' ? 'Available' : s2);
  open(`<div class="sh"><h2>${esc(c.code)}${c.capacity ? ' · ' + esc(c.capacity) : ''}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="row mb">${chip(CARD_CLS[s2] || '', s2)}<small class="hint">${esc([c.type, c.brand, c.label].filter(Boolean).join(' · '))}${+c.uses ? ` · used ${c.uses} time${+c.uses === 1 ? '' : 's'} before` : ''}</small></div>
    ${holdsUnsafeFiles(c) ? `<div class="cardwarn mb">⚠️ <b>DO NOT FORMAT THIS CARD.</b> Its files are not backed up and checked yet.</div>` : ''}
    ${k >= 0 ? `<ol class="cflow">${CARD_FLOW.slice(0, 9).map((f, i) => `<li class="${i < k ? 'done' : i === k ? 'now' : ''}">${esc(f)}</li>`).join('')}</ol>` : ''}
    ${Object.keys(u).length ? `<div class="det">${D('Event', u.event)}${D('Client', cname(u.client))}${D('Job', j && j.code)}${D('Event date', u.edate && dayLabel(u.edate, true))}${D('Camera', cam ? `${cam.code} · ${cam.name}` : '')}${D('Shot by', u.who)}${D('Content', u.content)}${D('Files', u.files)}${D('File names', u.range)}${D('Transferred by', u.xferBy)}${D('Transferred', u.xferAt && whenAt(u.xferAt))}${D('Main copy', u.primary)}${D('Backup copy', u.backup)}${D('Backup checked by', u.verBy && `${u.verBy}, ${whenAt(u.verAt)}`)}${D('Formatting approved by', u.okBy)}</div>` : '<p class="hint">Empty and free. Assign it to an event when it goes out.</p>'}
    ${nx && nx.act === 'approve' && blockers.length ? `<p class="note" style="color:var(--red)">Before it can be formatted we still need: ${esc(blockers.join('; '))}.</p>` : ''}
    <div class="row" style="margin:12px 0">${stepOK ? `<button class="btn pri" id="cdnext">${esc(nx.label)}</button>` : nx && nx.act === 'approve' ? '<span class="hint">Waiting for the admin or secretary to approve formatting.</span>' : ''}${office() && !['Lost', 'Damaged'].includes(s2) ? `<button class="btn del" data-cdbad="lost">Lost</button><button class="btn del" data-cdbad="damaged">Damaged</button>` : ''}${office() && ['Lost', 'Damaged'].includes(s2) ? `<button class="btn" id="cdback">Found / working again</button>` : ''}</div>
    ${(c.history || []).length ? `<h3 class="tsub">Used before (kept for good)</h3><div class="list">${[...c.history].reverse().map(h => `<div class="li"><div class="m"><b>${esc(h.event || 'Event')}${h.edate ? ' · ' + esc(dayLabel(h.edate)) : ''}</b><small style="white-space:normal">${esc([h.who && 'shot by ' + h.who, h.files && h.files + ' files', h.range, h.primary && 'main: ' + h.primary, h.backup && 'backup: ' + h.backup, h.verBy && 'checked by ' + h.verBy, h.fmtBy && 'formatted by ' + h.fmtBy + (h.fmtAt ? ' ' + dayLabel(h.fmtAt.slice(0, 10)) : '')].filter(Boolean).join(' · '))}</small></div></div>`).join('')}</div>` : ''}
    ${(c.log || []).length ? `<details style="margin-top:12px"><summary>Every step (${c.log.length})</summary><div class="tlog">${[...c.log].reverse().map(h => `<div><small>${esc(whenAt(h.at))}</small> <b>${esc(h.by || '')}</b> ${esc(h.text)}</div>`).join('')}</div></details>` : ''}
    <div class="fa"><button class="btn l" id="cdpr">${ic('print')}Label</button>${can('card') ? `<button class="btn" data-edit="${c.id}">${ic('edit')}Edit</button>` : ''}<button class="btn" data-close>Close</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    wire(sh);
    $('cdpr').onclick = () => cardLabels([c]);
    const nb = $('cdnext'); if (nb) nb.onclick = () => cardStep(id, nx);
    sh.querySelectorAll('[data-cdbad]').forEach(b => b.onclick = async () => { const note = await askText(b.dataset.cdbad === 'lost' ? 'Where was it last seen?' : 'What is wrong with it?'); if (note === null || note === undefined) return; cardDo(id, b.dataset.cdbad, { note }); });
    const bk = $('cdback'); if (bk) bk.onclick = () => { const u2 = M.get(id).use || {}; M.save('card', id, { status: Object.keys(u2).length ? (u2.backup ? 'Backup Completed' : 'Returned with Files') : 'Available', log: [...(c.log || []), { at: new Date().toISOString(), by: store.me.name, text: 'Found / working again' }] }); cardSheet(id); };
  });
}
function cardDo(id, act, d) {
  const c = M.get(id), r = cardAct(c, act, d, { by: store.me.name, office: office() });
  if (r.error) { toast(r.error, 'error'); return false; }
  M.save('card', id, r.patch);
  if (act === 'verify') M.notify(M.officeNames().map(to => ({ to, title: `${c.code} backed up and checked`, body: `${(c.use || {}).event || ''} · ready for you to approve formatting` })), id, 'card');
  if (act === 'queue' && d.xferBy && d.xferBy !== store.me.name) M.notify([{ to: d.xferBy, title: `Copy the files off ${c.code}`, body: (c.use || {}).event || '' }], id, 'card');
  if (act === 'lost') M.notify(M.officeNames().map(to => ({ to, title: `Memory card lost: ${c.code}`, body: [(c.use || {}).event, d.note].filter(Boolean).join(' · ') })), id, 'card');
  toast(`${c.code}: ${r.patch.status}`, 'ok'); cardSheet(id); return true;
}
/** The form for one step of a card's journey. */
function cardStep(id, nx) {
  const c = M.get(id), u = c.use || {}, me = store.me.name, cx = ctx();
  const F = {
    assign: [['job', 'Job (optional)', 'pick', { items: M.pickItems('job'), wide: 1 }], ['event', 'Event name', 'text', { req: 1, wide: 1 }], ['edate', 'Event date', 'date'], ['camera', 'Camera', 'pick', { items: M.pickItems('equipment').filter(x => /camera|drone/i.test(x.sub || '')), wide: 1 }], ['who', 'Photographer / videographer', 'staff', { req: 1 }], ['content', 'What will be recorded', 'select', { options: ['Photos', 'Video', 'Photos and video', 'Drone footage', 'Audio', 'Other'] }]],
    back: [['files', 'Number of files', 'num'], ['range', 'File names (first to last)', 'text', { wide: 1, hint: 'e.g. IMG_1001 to IMG_1450' }]],
    queue: [['xferBy', 'Who will copy the files off', 'staff', { req: 1 }]],
    xfer: [['primary', 'Copied to (main storage)', 'text', { req: 1, wide: 1, hint: 'e.g. Studio PC D:\\2026\\Mensah wedding, or a Drive folder link' }], ['xferBy', 'Copied by', 'staff']],
    backup: [['backup', 'Backup copy is on', 'text', { req: 1, wide: 1, hint: 'A different drive from the main copy, e.g. Backup HDD 2 or Google Drive' }]],
    verify: [['files', 'Files counted in the backup', 'num']],
  }[nx.act] || [];
  const def = { who: u.who || me, xferBy: u.xferBy || me, files: u.files, range: u.range, camera: c.camera, edate: today() };
  open(`<div class="sh"><h2>${esc(c.code)}: ${esc(nx.label)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    ${nx.act === 'approve' ? `<p class="note">Main copy: <b>${esc(u.primary || '—')}</b><br>Backup: <b>${esc(u.backup || '—')}</b><br>Checked by: <b>${esc(u.verBy || '—')}</b>${u.verFiles !== undefined && u.verFiles !== '' ? ` (${esc(u.verFiles)} files${u.files ? ', ' + esc(u.files) + ' on the card' : ''})` : ''}</p>` : ''}
    ${nx.act === 'format' ? `<p class="cardwarn">Only press this after you have formatted the card in the camera. The shoot details stay in this card’s history.</p>` : ''}
    ${nx.act === 'use' ? '<p class="sub">The card is in the camera and recording.</p>' : ''}
    <form class="form" id="cdf" novalidate>${F.map(f => field(f, def[f[0]], cx)).join('')}
      ${nx.act === 'verify' ? `<label class="wide chk"><input type="checkbox" name="checked"> I opened the backup copy, the photos/videos open, and the number of files matches the card.</label>` : ''}</form>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="cdgo">${esc(nx.act === 'approve' ? 'Approve formatting' : nx.act === 'format' ? 'Yes, it is formatted' : 'Save')}</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = () => cardSheet(id));
    const form = $('cdf');
    wirePicks(sh, k => (F.find(f => f[0] === k) || [])[3].items, (k, x) => { if (k === 'job') { const j = M.job(x.id), b = j && M.booking(j.booking), cl = b && M.clientOf(b); if (cl && !form.event.value) form.event.value = [cl.name, b.service].filter(Boolean).join(' · '); if (b && b.sdate) form.edate.value = b.sdate; } });
    $('cdgo').onclick = () => {
      const d = readForm(form, F);
      const miss = F.filter(f => f[3] && f[3].req && !d[f[0]]).map(f => f[1]);
      if (miss.length) return toast('Please fill in: ' + miss.join(', '), 'error');
      if (nx.act === 'assign' && d.job) { const j = M.job(d.job), b = j && M.booking(j.booking); d.client = b ? b.client : ''; }
      if (nx.act === 'verify') d.checked = form.checked.checked;
      cardDo(id, nx.act, d);
    };
  });
}


/* ==========================================================
   Weekend planner and duty roster (the plan lives on each booking)
   ========================================================== */
const planDays = () => {
  const off = +(tabs.plo || 0), wk = (tabs.plm || 'weekend') === 'week';
  if (wk) { const w0 = addDays(weekStart(today()), off * 7); return [...Array(7)].map((_, i) => addDays(w0, i)); }
  return weekendOf(addDays(today(), off * 7));
};
const planEvents = days => M.L('booking').filter(b => days.includes(b.sdate) && !['Cancelled', 'Lost'].includes(b.status))
  .sort((a, b) => (String(a.sdate) + ((a.plan || {}).report || a.stime || '99')).localeCompare(String(b.sdate) + ((b.plan || {}).report || b.stime || '99')));
const evName = b => { const c = M.clientOf(b); return [c && c.name, b.etype || b.service].filter(Boolean).join(' · ') || b.code; };
const evMap = b => { const p = b.plan || {}, v = venueOf(b.loc); return p.map || (v ? mapLink(v) : b.loc ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.loc)}` : ''); };
/** Everything about the planned events: clashes (with each other, appointments, and gear booked elsewhere). */
function planCheck(evs) {
  const cl = planClashes(evs, M.L('appt'));
  const all = GEAR(), byEv = {};
  for (const b of evs) {
    const g = (b.plan || {}).gear || [];
    if (!g.length || !okDate(b.sdate)) continue;
    const j = M.jobByBooking.get(b.id), mine = new Set(M.L('move').filter(m => j && m.job === j.id).map(m => m.id));
    const cf = gearConflicts(g, b.sdate, b.sdate, { ...all, checkouts: all.checkouts.filter(c => !mine.has(c.move)) });
    Object.entries(cf).forEach(([id, why]) => cl.push({ kind: 'gear', gear: id, a: b.id, why }));
  }
  for (const c of cl) { (byEv[c.a] = byEv[c.a] || []).push(c); if (c.b && !c.appt) (byEv[c.b] = byEv[c.b] || []).push({ ...c, a: c.b, b: c.a }); }
  return { list: cl, byEv };
}
const clashText = c => {
  if (c.kind === 'staff') { const o = M.get(c.b); return `${c.who} is also ${c.appt ? 'at ' + (o ? o.title || o.type : 'an appointment') + (o && o.time ? ' at ' + timeLabel(o.time) : '') : 'on ' + (o ? evName(o) : 'another event')} at the same time`; }
  const e = M.get(c.gear) || {}, o = c.b && M.get(c.b);
  return `${e.code || ''} ${e.name || 'Gear'}: ${c.why || 'also planned for ' + (o ? evName(o) : 'another event')}`;
};
function plannerView() {
  const days = planDays(), evs = planEvents(days), chk = planCheck(evs), wk = (tabs.plm || 'weekend') === 'week', off = +(tabs.plo || 0);
  const rows = evs.map(b => ({ b, name: evName(b) }));
  const duty = dutiesByPerson(rows), people = Object.keys(duty).sort();
  const unplanned = evs.filter(b => !crewOf(b.plan).length);
  const range = `${dayLabel(days[0])} to ${dayLabel(days[days.length - 1])}`;
  const evCard = b => {
    const p = b.plan || {}, c = M.clientOf(b), crew = crewOf(p), gear = (p.gear || []).map(id => M.get(id)).filter(Boolean), map = evMap(b), cs = chk.byEv[b.id] || [];
    const T = [p.report && `Report <b>${timeLabel(p.report)}</b>`, p.depart && `Leave <b>${timeLabel(p.depart)}</b>`, b.stime && `Starts <b>${timeLabel(b.stime)}</b>${b.etime ? '–' + timeLabel(b.etime) : ''}`].filter(Boolean).join(' · ');
    return `<section class="card plev${cs.length ? ' bad' : ''}"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">${esc(evName(b))}</h2><p class="sub" style="margin:2px 0 0">${esc([b.code, b.service, b.package].filter(Boolean).join(' · '))}${EARLY.includes(b.status) ? ' · <b style="color:var(--amber)">not confirmed yet</b>' : ''}</p></div>${chip(statusCls(b.status), b.status)}</div>
      ${T ? `<p class="pltime">⏰ ${T}</p>` : '<p class="hint">No times yet.</p>'}
      ${b.loc ? `<p>📍 ${esc(b.loc)}${map ? ` · <a href="${esc(safeUrl(map))}" target="_blank" rel="noopener">Map</a>` : ''}</p>` : ''}
      ${c ? `<p>📞 ${esc(c.name)}${c.phone ? ` · <a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>` : ''}${c.phone || c.wa ? ` · <a href="${M.wa(c, `Hello ${firstName(c)}, `)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</p>` : ''}
      ${crew.length ? `<div class="plcrew">${crew.map(x => `<span><small>${esc(roleName(x.role))}</small>${esc(x.name)}</span>`).join('')}</div>` : '<p class="hint" style="color:var(--amber)">No crew planned yet.</p>'}
      ${gear.length ? `<p>🎒 ${gear.map(e => esc(e.code + ' ' + e.name)).join(', ')}</p>` : ''}
      ${p.transport ? `<p>🚐 ${esc(p.transport)}</p>` : ''}${p.instr ? `<p class="note">📝 ${esc(p.instr)}</p>` : ''}${p.deliver ? `<p>📦 ${esc(p.deliver)}</p>` : ''}
      ${cs.length ? `<div class="cardwarn">${cs.map(x => `⚠️ ${esc(clashText(x))}`).join('<br>')}</div>` : ''}
      <div class="row" style="margin-top:10px">${can('booking') ? `<button class="btn pri sm" data-plan="${b.id}">${ic('edit')}Plan crew & gear</button>` : ''}${gear.length && can('checkout', true) ? `<button class="btn sm" data-plout="${b.id}">${ic('cam')}Check out this gear</button>` : ''}<button class="btn sm" data-go="booking" data-arg="${b.id}">Open booking</button></div></section>`;
  };
  return `<div class="ph"><div><h1>${wk ? 'Week planner' : 'Weekend planner'}</h1><p class="sub">${esc(range)} · ${evs.length} event${evs.length === 1 ? '' : 's'} · ${people.length} on duty${chk.list.length ? ` · <b style="color:var(--red)">${chk.list.length} clash${chk.list.length === 1 ? '' : 'es'}</b>` : ''}${unplanned.length ? ` · ${unplanned.length} without crew` : ''}</p></div>
      <div class="row">${evs.length ? `<button class="btn" id="plwa">${ic('wa')}WhatsApp</button><button class="btn" id="plmail">${ic('mail')}Email</button><button class="btn" id="plpdf">${ic('print')}PDF</button>` : ''}</div></div>
    <div class="row mb" style="flex-wrap:wrap;gap:6px"><div class="seg" role="group" style="min-width:200px">${[['weekend', 'Weekend'], ['week', 'Whole week']].map(([v, l]) => `<button data-tab="plm:${v}" aria-pressed="${(tabs.plm || 'weekend') === v}">${l}</button>`).join('')}</div>
      <button class="btn sm" data-tab="plo:${off - 1}">← Before</button><button class="btn sm" data-tab="plo:0">${wk ? 'This week' : 'This weekend'}</button><button class="btn sm" data-tab="plo:${off + 1}">Next →</button></div>
    ${days.map(d => { const l = evs.filter(b => b.sdate === d); return `<h2 class="plday">${esc(dayLabel(d, true))}</h2>${l.length ? l.map(evCard).join('') : '<p class="hint mb">Nothing booked.</p>'}`; }).join('')}
    ${people.length ? `<h2 class="plday">Who is on duty</h2><section class="card"><div class="list">${people.map(n => `<div class="li"><div class="av">${initials(n)}</div><div class="m"><b>${esc(n)}</b><small>${duty[n].map(x => `${dayLabel(x.date)}${x.report ? ' ' + timeLabel(x.report) : ''}: ${roleName(x.role)}, ${x.event}`).map(esc).join('<br>')}</small></div></div>`).join('')}</div></section>` : ''}`;
}
const rosterRows = evs => evs.map(b => { const c = M.clientOf(b); return { b, name: evName(b), client: '', phone: c ? c.phone || '' : '', map: evMap(b), gearNames: ((b.plan || {}).gear || []).map(id => M.get(id)).filter(Boolean).map(e => `${e.code} ${e.name}`) }; });
plannerView.after = () => {
  document.querySelectorAll('[data-plout]').forEach(btn => btn.onclick = () => { const b = M.booking(btn.dataset.plout), j = M.jobByBooking.get(b.id); moveOut({ items: (b.plan || {}).gear || [], job: j ? j.id : '', event: evName(b), edate: b.sdate, loc: b.loc, who: (b.plan || {}).lead || '', due: addDays(b.sdate, 1) }); });
  const days = planDays(), evs = planEvents(days);
  if (!evs.length) return;
  const title = `${(tabs.plm || 'weekend') === 'week' ? 'Week' : 'Weekend'} duty roster: ${dayLabel(days[0])} to ${dayLabel(days[days.length - 1])}`;
  const txt = () => rosterText(rosterRows(evs), { title, biz: M.biz.name || 'jOsei Media Hub' });
  $('plwa').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(txt()), '_blank', 'noopener');
  $('plmail').onclick = () => { const to = store.staff.filter(s => s.active && s.email && evs.some(b => crewOf(b.plan).some(c => c.name === s.name))).map(s => s.email).join(','); location.href = `mailto:${to}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(txt().replace(/\*/g, ''))}`; };
  $('plpdf').onclick = () => printDoc(`<style>body{font-family:Poppins,Arial,sans-serif;font-size:10.5pt}h1{font-size:16pt;margin:0 0 4px}h2{font-size:12.5pt;margin:16px 0 6px;border-bottom:2px solid #4a0154;color:#4a0154}.ev{border:1px solid #ccc;border-radius:6px;padding:8px 10px;margin:0 0 8px;break-inside:avoid}.ev b{font-size:11.5pt}.ev p{margin:3px 0}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:4px;text-align:left;vertical-align:top}</style>
    <h1>${esc(M.biz.name || 'jOsei Media Hub')}: ${esc(title)}</h1>
    ${days.map(d => { const l = evs.filter(b => b.sdate === d); return l.length ? `<h2>${esc(dayLabel(d, true))}</h2>${l.map(b => { const p = b.plan || {}, c = M.clientOf(b); return `<div class="ev"><b>${esc(evName(b))}</b><p>${esc([p.report && 'Report ' + timeLabel(p.report), p.depart && 'Leave ' + timeLabel(p.depart), b.stime && 'Starts ' + timeLabel(b.stime) + (b.etime ? '–' + timeLabel(b.etime) : '')].filter(Boolean).join(' · '))}</p>${b.loc ? `<p>Venue: ${esc(b.loc)}</p>` : ''}${c ? `<p>Client: ${esc(c.name)}${c.phone ? ' · ' + esc(c.phone) : ''}</p>` : ''}<p>${crewOf(p).map(x => `${esc(roleName(x.role))}: <b>${esc(x.name)}</b>`).join(' · ') || 'Crew not planned'}</p>${(p.gear || []).length ? `<p>Gear: ${esc(p.gear.map(id => M.get(id)).filter(Boolean).map(e => e.code + ' ' + e.name).join(', '))}</p>` : ''}${p.transport ? `<p>Transport: ${esc(p.transport)}</p>` : ''}${p.instr ? `<p>Instructions: ${esc(p.instr)}</p>` : ''}${p.deliver ? `<p>Deliverables: ${esc(p.deliver)}</p>` : ''}</div>`; }).join('')}` : ''; }).join('')}
    <h2>Who is on duty</h2><table>${Object.entries(dutiesByPerson(rosterRows(evs))).sort().map(([n, l]) => `<tr><th>${esc(n)}</th><td>${l.map(x => esc(`${dayLabel(x.date)}${x.report ? ' ' + timeLabel(x.report) : ''}: ${roleName(x.role)}, ${x.event}`)).join('<br>')}</td></tr>`).join('')}</table>`, title);
};

/** Plan one event: times, crew, gear, transport, instructions and deliverables. */
function planSheet(id) {
  const b = M.booking(id); if (!b) return;
  if (!can('booking')) return toast("Your role can't change the plan.", 'error');
  const p = b.plan || {}, cx = ctx(), v = venueOf(b.loc), j = M.jobByBooking.get(b.id);
  const sel = new Set(p.gear || []);
  const F1 = [['report', 'Report time (at the studio)', 'time'], ['depart', 'Departure time', 'time'], ['stime', 'Event starts', 'time'], ['etime', 'Event ends', 'time']];
  const F2 = [['lead', 'Lead photographer', 'staff'], ['asst', 'Assistant photographer', 'staff'], ['videog', 'Videographer', 'staff'], ['drone', 'Drone pilot', 'staff'], ['live', 'Livestream team', 'staffs', { wide: 1 }]];
  const F3 = [['map', 'Google Maps link', 'url', { wide: 1, hint: v && v.map ? 'Empty = the saved venue’s map link' : 'Paste the pin from Google Maps (Share → Copy link)' }], ['transport', 'Transport', 'text', { wide: 1, hint: 'e.g. Studio car, driver Kwame, leaves from the studio' }], ['instr', 'Special instructions', 'area', { wide: 1, rows: 2 }], ['deliver', 'Deliverables needed', 'area', { wide: 1, rows: 2, hint: 'e.g. 300 edited photos, 3-minute highlight film, same-day edit' }]];
  const def = { ...p, stime: b.stime, etime: b.etime, lead: p.lead || (j && j.photog) || b.staff, videog: p.videog || (j && j.videog) };
  const eq = M.L('equipment').filter(e => e.life !== 'Retired').sort((a, c) => String(a.cat + a.code).localeCompare(String(c.cat + c.code)));
  open(`<div class="sh"><h2>Plan: ${esc(evName(b))}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">${esc([b.sdate && dayLabel(b.sdate, true), b.loc].filter(Boolean).join(' · '))}</p>
    <form class="form" id="plf" novalidate>
      <div class="sect">Times</div>${F1.map(f => field(f, def[f[0]], cx)).join('')}
      <div class="sect">Crew</div>${F2.map(f => field(f, def[f[0]], cx)).join('')}
      <div class="sect">Equipment</div><div class="wide plgear">${eq.map(e => `<label data-plg="${e.id}"><input type="checkbox" value="${e.id}"${sel.has(e.id) ? ' checked' : ''}><span><b>${esc(e.code)}</b> ${esc(e.name)}<small></small></span></label>`).join('') || '<p class="hint">No equipment in the list yet.</p>'}</div>
      <div class="sect">Getting there and what to deliver</div>${F3.map(f => field(f, def[f[0]], cx)).join('')}
    </form>
    <div id="plcl" class="mb"></div>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="plsave">Save plan</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
    const form = $('plf');
    const read = () => { const d = readForm(form, [...F1, ...F2, ...F3]); d.gear = [...form.querySelectorAll('.plgear input:checked')].map(i => i.value); return d; };
    const check = () => {
      const d = read(), draft = { ...b, stime: d.stime, etime: d.etime, plan: { ...p, ...d } };
      const others = M.L('booking').filter(x => x.id !== b.id && x.sdate === b.sdate && !['Cancelled', 'Lost'].includes(x.status));
      const cl = planCheck([draft, ...others]).byEv[b.id] || [];
      $('plcl').innerHTML = cl.length ? `<div class="cardwarn">${cl.map(x => '⚠️ ' + esc(clashText(x))).join('<br>')}</div>` : (crewOf(d).length ? '<p class="hint" style="color:var(--green)">✓ No clashes for this crew and gear.</p>' : '');
      const bad = new Set(cl.filter(x => x.kind === 'gear').map(x => x.gear));
      sh.querySelectorAll('[data-plg]').forEach(l => { const s = gearState(M.get(l.dataset.plg), M.L('checkout'), b.sdate || today(), M.L('maint')); l.querySelector('small').textContent = bad.has(l.dataset.plg) ? ' · clash' : s.free ? '' : ' · ' + s.label.toLowerCase(); l.classList.toggle('bad', bad.has(l.dataset.plg)); });
    };
    form.addEventListener('change', check); check();
    $('plsave').onclick = () => {
      const d = read(), { stime, etime } = d; delete d.stime; delete d.etime;
      M.save('booking', id, { plan: { ...p, ...d }, stime, etime, staff: b.staff || d.lead || '' });
      if (j && ((d.lead && d.lead !== j.photog) || (d.videog && d.videog !== j.videog))) M.save('job', j.id, { photog: d.lead || j.photog, videog: d.videog || j.videog });
      const newly = crewOf(d).map(x => x.name).filter(n => !crewOf(p).some(x => x.name === n) && n !== store.me.name);
      M.notify(newly.map(to => ({ to, title: `You're on ${evName(b)}`, body: [dayLabel(b.sdate), d.report && 'report ' + timeLabel(d.report), roleName(crewOf(d).find(x => x.name === to).role)].filter(Boolean).join(' · ') })), id, 'plan');
      close(); toast('Plan saved', 'ok'); render();
    };
  });
}


/* ==========================================================
   Leads pipeline and website visitors
   ========================================================== */
const jobDoneOf = b => { const j = M.jobByBooking.get(b.id); return !!(j && JOB_DONE.includes(j.status)); };
/** The stage shown for a client (bookings move it on their own). */
const stageOf = c => leadStage(c, M.L('booking').filter(b => b.client === c.id), { paid: b => M.money(b).paid, jobDone: jobDoneOf });
const leadAge = c => { const a = c.leadAt || c.added; if (!a) return ''; const d = Math.floor((Date.now() - Date.parse(a.length === 10 ? a + 'T12:00' : a)) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
const webOf = c => M.L('wvis').find(v => v.client === c.id);
function leadList() {
  const bks = M.L('booking'), early = new Set(bks.filter(b => EARLY.includes(b.status)).map(b => b.client));
  const cut = new Date(Date.now() - 60 * 864e5).toISOString();
  return M.L('client').filter(c => c.stage || c.leadAt || early.has(c.id)).map(c => ({ c, st: stageOf(c) })).filter(x => x.st)
    .filter(x => LEAD_OPEN.includes(x.st) || String(x.c.lastHeard || x.c.leadAt || x.c.added || '') >= cut.slice(0, String(x.c.lastHeard || x.c.leadAt || x.c.added || '').length || 10));
}
/** Move a lead to a stage by hand. Stages that wait on the client start the follow-up clock again. */
function setStage(c, stage, extra = {}) {
  const now = new Date().toISOString(), d = { stage, ...extra };
  if (['Quotation Sent', 'Awaiting Response', 'Follow-Up Required'].includes(stage) && stage !== c.stage) d.fuFrom = now;
  if (!c.leadAt && LEAD_OPEN.includes(stage)) d.leadAt = now;
  M.save('client', c.id, d);
}
function leadsView() {
  const q = (tabs.lq || '').toLowerCase(), src = tabs.lsrc || '';
  const all = leadList(), list = all.filter(x => (!q || `${x.c.name} ${x.c.phone} ${x.c.interest || ''}`.toLowerCase().includes(q)) && (!src || (x.c.leadSrc || x.c.source || '') === src));
  const fus = M.L('followup').filter(f => f.reason === 'Lead follow-up' && !['Done', 'Cancelled'].includes(f.status));
  const srcs = [...new Set(all.map(x => x.c.leadSrc || x.c.source).filter(Boolean))].sort();
  const openN = all.filter(x => LEAD_OPEN.includes(x.st)).length, won = all.filter(x => ['Booking Confirmed', 'Deposit Paid', 'Job Completed'].includes(x.st)).length;
  const cardOf = ({ c, st }) => {
    const fu = fus.find(f => f.client === c.id), wv = webOf(c), wa = M.wa(c, `Hello ${firstName(c)}, `);
    return `<div class="lcard" data-go="client" data-arg="${c.id}"><b>${esc(c.name || 'No name')}</b>
      <small>${esc([c.interest, c.edate && 'event ' + dayLabel(c.edate)].filter(Boolean).join(' · ') || '')}</small>
      <small>${esc([c.leadSrc || c.source, leadAge(c)].filter(Boolean).join(' · '))}${c.pref ? ' · prefers ' + esc(c.pref) : ''}</small>
      ${c.abandoned && LEAD_OPEN.includes(st) ? '<small style="color:var(--amber)">Started a booking but did not send it</small>' : ''}
      ${wv ? `<small>🌐 ${wv.visits || 1} visit${(wv.visits || 1) === 1 ? '' : 's'} to the website</small>` : ''}
      ${fu ? `<small class="due">⏰ Follow up ${fu.due && fu.due <= today() ? 'today' : dayLabel(fu.due)}</small>` : ''}${c.fuOff === 'Yes' ? '<small>Follow-ups stopped</small>' : ''}
      <div class="row" data-stop style="flex-wrap:wrap">${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener" aria-label="WhatsApp">${ic('wa')}</a>` : ''}${c.phone ? `<a class="btn sm" href="tel:${esc(c.phone)}" aria-label="Call">${ic('phone')}</a>` : ''}${can('client') && LEAD_OPEN.includes(st) ? `<button class="btn sm" data-lrep="${c.id}" title="They answered: stop the reminders">Replied</button>` : ''}
        ${can('client') ? `<select data-lst="${c.id}" aria-label="Stage" style="width:100%;font-size:12.5px;padding:5px">${LEAD_STAGES.map(s => `<option${s === st ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>` : ''}</div></div>`;
  };
  return `<div class="ph"><div><h1>Leads</h1><p class="sub">${openN} open · ${won} booked in the last 60 days · ${fus.length} follow-up${fus.length === 1 ? '' : 's'} waiting</p></div>
      <div class="row">${money() ? `<button class="btn" data-go="web">${ic('chart')}Website visitors</button>` : ''}${can('client') ? `<button class="btn pri" id="lnew">+ Lead</button>` : ''}</div></div>
    <div class="row mb" style="gap:6px;flex-wrap:wrap"><input type="search" id="lq" placeholder="Search name, phone, interest…" value="${esc(tabs.lq || '')}" style="max-width:260px">
      <select id="lsrc" style="width:auto"><option value="">All sources</option>${srcs.map(s => `<option${s === src ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
    <div class="lboard">${LEAD_STAGES.map(s => { const l = list.filter(x => x.st === s).sort((a, b) => String(b.c.lastHeard || b.c.leadAt || '').localeCompare(String(a.c.lastHeard || a.c.leadAt || ''))); return `<div class="lcol"><h3>${esc(s)}<span class="sub">${l.length}</span></h3>${l.slice(0, 60).map(cardOf).join('') || '<p class="hint" style="margin:4px">None</p>'}${l.length > 60 ? `<p class="hint">+${l.length - 60} more (search to find them)</p>` : ''}</div>`; }).join('')}</div>
    <p class="hint">Leads come in from booking requests, bookings started but not sent, contact forms, “I'm interested” and “Send me these prices” on the website, and print or photobook orders. Booked, paid and delivered move on their own. Reminders: Settings → Website visitors and leads.</p>`;
}
leadsView.after = () => {
  const lq = $('lq'); if (lq) lq.onchange = () => { tabs.lq = lq.value; render(); };
  const ls = $('lsrc'); if (ls) ls.onchange = () => { tabs.lsrc = ls.value; render(); };
  document.querySelectorAll('[data-stop]').forEach(x => x.onclick = e => e.stopPropagation());
  document.querySelectorAll('[data-lst]').forEach(s => s.onchange = () => { const c = M.client(s.dataset.lst); setStage(c, s.value); toast(`${c.name}: ${s.value}`, 'ok'); render(); });
  document.querySelectorAll('[data-lrep]').forEach(b => b.onclick = () => leadReplied(M.client(b.dataset.lrep)));
  const ln = $('lnew'); if (ln) ln.onclick = () => edit('client', null, { stage: 'New Lead' });
};
/** They answered: the reminders stop (a new quote or "Follow-Up Required" starts them again). */
function leadReplied(c) {
  const now = new Date().toISOString(), st = stageOf(c);
  M.save('client', c.id, { fuStop: now, lastHeard: now, ...(['New Lead', 'Contact Pending', 'Follow-Up Required'].includes(st) ? { stage: 'Contacted' } : {}) });
  M.L('followup').filter(f => f.client === c.id && f.reason === 'Lead follow-up' && !['Done', 'Cancelled'].includes(f.status)).forEach(f => M.save('followup', f.id, { status: 'Done', outcome: (f.outcome || '') + ' · They replied.' }));
  toast('Noted: they replied. Reminders stopped.', 'ok'); render();
}
/** The lead box on a client's page. */
function leadBox(c) {
  const st = stageOf(c), wv = webOf(c);
  if (!st && !wv) return '';
  return `<section class="card mb"><h2>Lead ${st ? chip(LEAD_OPEN.includes(st) ? 'c-amber' : st === 'Lost Lead' ? 'c-grey' : 'c-green', st) : ''}</h2>
    <div class="det">${[['Came in through', c.leadSrc], ['Interested in', c.interest], ['Event date', c.edate && dayLabel(c.edate, true)], ['Event place', c.evloc], ['Became a lead', c.leadAt && whenAt(c.leadAt)], ['Last heard from them', c.lastHeard && whenAt(c.lastHeard)]].filter(x => x[1]).map(([l, v]) => `<div><span>${l}</span>${esc(v)}</div>`).join('')}</div>
    ${c.abandoned && LEAD_OPEN.includes(st) ? `<p class="hint" style="color:var(--amber)">Started a booking on the website (${esc(c.abandoned.what || '')}${c.abandoned.date ? ', ' + esc(dayLabel(c.abandoned.date)) : ''}) but did not send it.</p>` : ''}
    ${can('client') ? `<div class="row" style="margin-top:8px"><select id="cldst" style="width:auto">${LEAD_STAGES.map(s => `<option${s === st ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>${LEAD_OPEN.includes(st) ? `<button class="btn sm" id="clrep">They replied</button>` : ''}<button class="btn sm" id="clfu">${c.fuOff === 'Yes' ? 'Start follow-ups again' : 'Stop follow-ups (they opted out)'}</button></div>` : ''}
    ${wv ? `<h3 class="sub" style="margin:12px 0 4px">On the website: ${wv.visits || 1} visit${(wv.visits || 1) === 1 ? '' : 's'}, first ${esc(whenAt(wv.first))}, from ${esc(wv.ref || 'Direct')} (${esc([wv.dev, wv.br].filter(Boolean).join(', '))})</h3><div class="list">${(wv.pages || []).slice().reverse().slice(0, 12).map(x => `<div class="li"><div class="m"><b>${esc(x.p)}${x.sv ? ': ' + esc(x.sv) : ''}${x.pk ? ' · ' + esc(x.pk) : ''}</b><small>${esc(whenAt(x.at))}</small></div></div>`).join('')}</div>` : ''}</section>`;
}
function leadBoxWire(c) {
  const s = $('cldst'); if (s) s.onchange = () => { setStage(c, s.value); toast('Stage saved', 'ok'); render(); };
  const r = $('clrep'); if (r) r.onclick = () => leadReplied(c);
  const f = $('clfu'); if (f) f.onclick = () => { M.save('client', c.id, { fuOff: c.fuOff === 'Yes' ? '' : 'Yes' }); toast(c.fuOff === 'Yes' ? 'Follow-ups on' : 'Follow-ups stopped', 'ok'); render(); };
}

/** Website visitors: anonymous counts per day, and the visits of people who said OK and later got in touch. */
function webView() {
  const n = +(tabs.wd || 30), from = addDays(today(), -(n - 1));
  const days = M.L('wstat').filter(w => w.day >= from).sort((a, b) => a.day.localeCompare(b.day));
  const sumK = k => days.reduce((t, w) => t + (+w[k] || 0), 0);
  const merge = k => { const o = {}; days.forEach(w => Object.entries(w[k] || {}).forEach(([x, v]) => { o[x] = (o[x] || 0) + v; })); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const uniq = new Set(days.flatMap(w => Object.keys(w.ids || {}))).size;
  const byDay = [...Array(n)].map((_, i) => { const d = addDays(from, i); return { d, v: +((days.find(w => w.day === d) || {}).views || 0) }; }), max = Math.max(1, ...byDay.map(x => x.v));
  const top = (t, k, f = x => x) => { const l = merge(k).slice(0, 10); return `<section class="card"><h2>${t}</h2>${l.length ? `<div class="wtop">${l.map(([x, v]) => `<span>${esc(f(x))}</span><span>${v}</span>`).join('')}</div>` : '<p class="empty">Nothing yet.</p>'}</section>`; };
  const known = M.L('wvis').filter(v => v.client && v.last >= from).sort((a, b) => String(b.last).localeCompare(String(a.last)));
  const back = M.L('wvis').filter(v => !v.client && v.last >= from && (+v.visits || 0) > 1).length;
  const W = (store.settings.system || {}).web || {};
  return `<div class="ph"><div><button class="more" data-go="leads">← Leads</button><h1>Website visitors</h1><p class="sub">Last ${n} days${W.track === false ? ' · <b style="color:var(--red)">counting is off</b> (Settings)' : ''}</p></div>
      <div class="seg" role="group" style="min-width:220px">${[7, 30, 90].map(d => `<button data-tab="wd:${d}" aria-pressed="${n === d}">${d} days</button>`).join('')}</div></div>
    <div class="stats mb">${[['Page views', sumK('views'), 'eye', 'i-blue'], ['Visits', sumK('visits'), 'users', 'i-purple'], ['Visitors who said OK', uniq, 'heart', 'i-red'], ['Returning visits', sumK('back'), 'clock', 'i-green']].map(([l, v, i, c]) => `<div class="stat"><div class="t"><span class="ico ${c}">${ic(i)}</span><div><div class="l">${l}</div><div class="v">${num(v)}</div></div></div></div>`).join('')}</div>
    <section class="card mb"><h2>Page views per day</h2><div class="wbars">${byDay.map(x => `<i style="height:${Math.round(x.v / max * 100)}%" title="${esc(dayLabel(x.d))}: ${x.v}"></i>`).join('')}</div><p class="hint">${esc(dayLabel(from))} to today</p></section>
    <div class="grid g2 mb">${top('Pages', 'pages')}${top('Services and categories viewed', 'svc', x => x.replace(/[-_]/g, ' '))}${top('Packages looked at', 'pkg')}${top('Where visitors came from', 'ref')}${top('Phone or computer', 'dev')}${top('Browser', 'br')}${top('Country', 'geo')}</div>
    <section class="card mb"><h2>Visitors who got in touch <small>they said OK to the privacy notice, then sent their details</small></h2>${known.length ? `<div class="list">${known.slice(0, 80).map(v => { const c = M.client(v.client) || {}, st = c.id ? stageOf(c) : ''; return `<div class="li" data-go="client" data-arg="${v.client}" style="cursor:pointer"><div class="av">${initials(c.name || '?')}</div><div class="m"><b>${esc(c.name || 'Client')}</b><small>${v.visits || 1} visit${(v.visits || 1) === 1 ? '' : 's'} · last ${esc(whenAt(v.last))} · from ${esc(v.ref || 'Direct')} · ${esc(Object.keys(v.svc || {}).slice(0, 3).join(', ') || (v.pages || []).slice(-1).map(x => x.p).join(''))}</small></div>${st ? `<div class="r">${chip(LEAD_OPEN.includes(st) ? 'c-amber' : 'c-green', st)}</div>` : ''}</div>`; }).join('')}</div>` : '<p class="empty">No one yet.</p>'}
      <p class="hint" style="margin-top:8px">${back} other returning visitor${back === 1 ? '' : 's'} stayed anonymous. People who did not say OK are only counted, never followed. Nothing is kept that could identify anyone who has not sent us their details.</p></section>`;
}
webView.after = () => {};

/** Settings: website counting, the privacy notice, how long visit data is kept, and lead reminders. */
function webLeadCard() {
  const el = $('wlb'); if (!el) return;
  const sys = store.settings.system || {}, W = sys.web || {}, L = sys.leads || {}, adm = A() === 'admin';
  const hrs = Array.isArray(L.hours) && L.hours.length ? L.hours : LEAD_FU.map(h => h[0]);
  const dis = adm ? '' : ' disabled';
  el.innerHTML = `<div class="list">
      <label class="li" style="cursor:pointer"><input type="checkbox" data-w="track"${W.track !== false ? ' checked' : ''} style="width:auto"${dis}><div class="m"><b>Count website visits</b><small style="white-space:normal">Pages, services and packages viewed, where visitors came from, phone or computer, browser and country (when known). Anonymous unless they say OK.</small></div></label>
      <label class="li" style="cursor:pointer"><input type="checkbox" data-w="banner"${W.banner !== false ? ' checked' : ''} style="width:auto"${dis}><div class="m"><b>Show the privacy notice</b><small style="white-space:normal">“OK / No thanks” at the bottom of the website, with a link to the privacy page (#privacy). Without an OK, visits are only counted.</small></div></label>
      <label class="li"><div class="m"><b>Keep visit data for</b></div><select id="wkeep" style="width:auto"${dis}>${[90, 180, 365, 730].map(d => `<option value="${d}"${(+W.keep || 180) === d ? ' selected' : ''}>${d < 365 ? d + ' days' : d / 365 + (d === 365 ? ' year' : ' years')}</option>`).join('')}</select></label>
      <label class="li" style="cursor:pointer"><input type="checkbox" data-l="fu"${L.fu !== false ? ' checked' : ''} style="width:auto"${dis}><div class="m"><b>Remind us to follow up leads</b><small style="white-space:normal">A follow-up and a bell notification each morning, for leads that have not booked. Stops when they reply (press “Replied”), book, decline (Lost Lead) or opt out.</small></div></label>
      <div class="li"><div class="m"><b>Remind after</b><div class="row" style="gap:10px;margin-top:6px">${LEAD_FU.map(([h, l]) => `<label style="display:flex;gap:5px;align-items:center"><input type="checkbox" data-lh="${h}"${hrs.includes(h) ? ' checked' : ''} style="width:auto"${dis}>${l}</label>`).join('')}</div></div></div></div>`;
  const save = async patch => { try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), ...patch } }); toast('Saved', 'ok'); webLeadCard(); } catch (e) { toast(e.message, 'error'); webLeadCard(); } };
  el.querySelectorAll('[data-w]').forEach(cb => cb.onchange = () => save({ web: { ...W, [cb.dataset.w]: cb.checked } }));
  $('wkeep').onchange = e => save({ web: { ...W, keep: +e.target.value } });
  el.querySelectorAll('[data-l]').forEach(cb => cb.onchange = () => save({ leads: { ...L, fu: cb.checked } }));
  el.querySelectorAll('[data-lh]').forEach(cb => cb.onchange = () => { const h = +cb.dataset.lh, l = cb.checked ? [...new Set([...hrs, h])].sort((a, b) => a - b) : hrs.filter(x => x !== h); save({ leads: { ...L, hours: l } }); });
}


/* ==========================================================
   Phone notifications, email and summaries: each person's choices, and the studio's settings
   ========================================================== */
let pcfgP = null;
const pcfg = () => (pcfgP = pcfgP || publicApi({ a: 'pcfg' }).catch(() => ({})));
const b64ToU8 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
const pushReady = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function mySub() { if (!pushReady()) return null; const reg = await navigator.serviceWorker.getRegistration(); return reg ? reg.pushManager.getSubscription() : null; }
const token = async () => (await store.sb.auth.getSession()).data.session?.access_token || '';
const devName = () => { const u = navigator.userAgent; return `${/iPhone|iPad/.test(u) ? 'iPhone/iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Device'} · ${/Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : /Firefox\//.test(u) ? 'Firefox' : 'browser'}`; };
/** Turn phone notifications on for this device. */
async function pushSubscribe() {
  const c = await pcfg();
  if (!c.push || !c.vapid) throw new Error('Phone notifications are not set up on the server yet (Settings → Integrations).');
  if (!pushReady()) throw new Error(/iPhone|iPad/.test(navigator.userAgent) ? 'On iPhone: first add jOsei Studio to your Home Screen (Share → Add to Home Screen), open it from there, then turn this on.' : 'This browser cannot get notifications.');
  if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications are blocked. Allow them for this site in the browser settings, then try again.');
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(c.vapid) });
  await publicApi({ a: 'psub', tok: await token(), sub: sub.toJSON(), dev: devName() });
}
async function pushUnsubscribe() { const s = await mySub(); if (!s) return; await publicApi({ a: 'punsub', tok: await token(), sub: { endpoint: s.endpoint } }).catch(() => {}); await s.unsubscribe(); }

/** My notifications: this device, which kinds come by phone or email, and quiet hours. */
async function notifPrefsSheet() {
  const me = store.staff.find(s => s.user_id === store.me.user_id) || store.me, prefs = { ...(me.prefs || {}) }, c = await pcfg(), sub = await mySub().catch(() => null);
  const box = (ch, k) => `<input type="checkbox" data-np="${ch}:${k}"${notifWants(prefs, ch, k) ? ' checked' : ''} style="width:auto"${ch === 'email' && !c.email ? ' disabled' : ''}>`;
  const [qa, qb] = prefs.quiet || ['', ''], waStaff = waLive && !!((((store.settings.system || {}).wa || {}).staff || {}).tpl);
  open(`<div class="sh"><h2>My notifications</h2><button class="x" data-close aria-label="Close">×</button></div>
    <section class="card mb"><h2>This device</h2>
      ${!c.push ? '<p class="note">Phone notifications are not switched on for the studio yet. George sets them up under Settings → Integrations.</p>'
        : sub ? `<p>✅ Notifications come to this device${Notification.permission === 'granted' ? '' : ' <b>(but they are blocked in the browser settings)</b>'}.</p><div class="row"><button class="btn sm" id="nptest">Send a test</button><button class="btn sm" id="npoff">Turn off on this device</button></div>`
        : `<p>Get notifications on this phone or computer, even when the app is closed.</p><button class="btn pri" id="npon">Turn on for this device</button>${/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? '<p class="hint" style="margin-top:6px">On iPhone, first add jOsei Studio to your Home Screen (Share → Add to Home Screen) and open it from there.</p>' : ''}`}
    </section>
    <section class="card mb"><h2>What comes where</h2><p class="sub mb">Everything is always in the bell.${c.email ? '' : ' Email is not set up yet.'}</p>
      <table class="nptbl"><tr><th></th><th>Phone</th><th>Email${me.email ? '' : ' <small>(add your email on Team)</small>'}</th>${waStaff ? `<th>WhatsApp${me.phone ? '' : ' <small>(add your phone on Team)</small>'}</th>` : ''}</tr>${NOTIF_CATS.map(([k, l]) => `<tr><td>${esc(l)}</td><td>${box('push', k)}</td><td>${box('email', k)}</td>${waStaff ? `<td>${box('wa', k)}</td>` : ''}</tr>`).join('')}</table></section>
    <section class="card mb"><h2>Quiet hours</h2><p class="sub mb">No phone notifications between these times, except urgent ones (overdue, gear not back).</p>
      <div class="row"><label class="fld" style="flex-direction:row;align-items:center;gap:6px">From <input type="time" id="nqa" value="${esc(qa)}" style="width:auto"></label><label class="fld" style="flex-direction:row;align-items:center;gap:6px">to <input type="time" id="nqb" value="${esc(qb)}" style="width:auto"></label></div></section>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="npsave">Save</button></div>`, sh => {
    wire(sh);
    const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { toast(e.message, 'error'); } btn.disabled = false; };
    const on = $('npon'); if (on) on.onclick = () => busy(on, async () => { await pushSubscribe(); toast('Notifications on for this device', 'ok'); notifPrefsSheet(); });
    const off = $('npoff'); if (off) off.onclick = () => busy(off, async () => { await pushUnsubscribe(); toast('Turned off on this device'); notifPrefsSheet(); });
    const te = $('nptest'); if (te) te.onclick = () => busy(te, async () => { await pushSubscribe(); const r = await publicApi({ a: 'ptest', tok: await token() }); toast(r.n ? 'Sent. It should arrive in a few seconds.' : 'No device got it. Turn it off and on again.', r.n ? 'ok' : 'error'); });
    $('npsave').onclick = async () => {
      const p = { push: {}, email: {}, wa: {}, quiet: [] };
      sh.querySelectorAll('[data-np]').forEach(cb => { const [ch, k] = cb.dataset.np.split(':'); p[ch][k] = cb.checked; });
      const a = $('nqa').value, b = $('nqb').value; p.quiet = a && b ? [a, b] : [];
      const { error } = await store.sb.rpc('studio_set_prefs', { p });
      if (error) return toast(error.message, 'error');
      me.prefs = p; close(); toast('Saved', 'ok');
    };
  });
}

/** Settings: when the summaries go out and which reminders. */
function notifyCard() {
  const el = $('ntfb'); if (!el) return;
  const N = (store.settings.system || {}).notify || {}, R = N.remind || {}, adm = A() === 'admin', dis = adm ? '' : ' disabled';
  const t = (id, v, def) => `<input type="time" id="${id}" value="${esc(v === '' ? '' : v || def)}" style="width:auto"${dis}>`;
  const ck = (k, l, h) => `<label class="li" style="cursor:pointer"><input type="checkbox" data-nr="${k}"${R[k] !== false ? ' checked' : ''} style="width:auto"${dis}><div class="m"><b>${l}</b><small style="white-space:normal">${h}</small></div></label>`;
  el.innerHTML = `<p class="sub mb">Each person gets these in the bell, and on their phone or by email if they turned that on (bell → My notifications). Times are Ghana time.</p>
    <div class="list">
      <div class="li"><div class="m"><b>Morning summary</b><small>Each person's events, tasks due, overdue work and gear to bring back today. Empty = off.</small></div>${t('ndaily', N.daily, '07:00')}</div>
      <div class="li"><div class="m"><b>Monday summary</b><small>The whole week for each person. Empty = off.</small></div>${t('nweekly', N.weekly, '07:30')}</div>
      ${ck('due', 'Deadline tomorrow', 'At the morning summary time, to everyone on a task due the next day.')}
      ${ck('over', 'Overdue tasks', 'Once, the morning after a task was due (marked urgent).')}
      ${ck('weekend', 'Weekend duties', 'On Friday morning: the events each person is on this weekend.')}
      ${ck('gear', 'Gear to bring back', 'On the day it is due, and to the office too when it is late.')}
      <div class="li"><div class="m"><b>Task not acknowledged</b><small>Remind the person if they have not pressed Acknowledge after:</small></div><select id="nunack" style="width:auto"${dis}>${[[0, 'Never'], [2, '2 hours'], [4, '4 hours'], [8, '8 hours'], [24, '1 day']].map(([v, l]) => `<option value="${v}"${(R.unack === 0 ? 0 : +R.unack || 4) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
    </div>`;
  const save = async patch => { try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), notify: { ...N, ...patch } } }); toast('Saved', 'ok'); notifyCard(); } catch (e) { toast(e.message, 'error'); notifyCard(); } };
  $('ndaily').onchange = e => save({ daily: e.target.value });
  $('nweekly').onchange = e => save({ weekly: e.target.value });
  $('nunack').onchange = e => save({ remind: { ...R, unack: +e.target.value } });
  el.querySelectorAll('[data-nr]').forEach(cb => cb.onchange = () => save({ remind: { ...R, [cb.dataset.nr]: cb.checked } }));
}
/** Settings → Integrations: what is connected, and what each one needs. */
async function integrationsCard() {
  const el = $('intb'); if (!el) return;
  const c = await pcfg(), drive = driveOn(); let sms = false; try { sms = !!((await driveStatus(store)).sms || {}).on; } catch { /* offline */ }
  const row = (ok, name, what, need) => `<div class="li"><span class="actv" style="background:${ok ? 'var(--greenL)' : 'var(--amberL, #fff4e0)'}">${ok ? '✓' : '…'}</span><div class="m"><b>${name}: ${ok ? 'connected' : 'not connected'}</b><small style="white-space:normal">${what}${ok ? '' : '<br><b>Needs:</b> ' + need}</small></div></div>`;
  el.innerHTML = `<div class="list">
    ${row(c.push, 'Phone and computer notifications', 'Notices on phones and computers even when the app is closed (Android, computers, and iPhones with the app on the Home Screen).', 'its keys set on the server (Claude sets these up; nothing to buy).')}
    ${row(c.email, 'Email', c.email ? `Summaries, selections and the kinds each person chose, sent from ${esc(c.from || '')}.` : 'Summaries, finished selections (with the file list) and the notices each person chooses, by email.', 'a free Resend account (resend.com) and its API key saved as the Supabase secret RESEND_API_KEY. To email anyone other than yourself, also add your own domain in Resend and set EMAIL_FROM (e.g. jOsei Studio &lt;studio@yourdomain&gt;).')}
    ${row(waLive, 'WhatsApp Business', waLive ? 'Chats on the studio number, sending from the app, templates and automatic messages (Settings → WhatsApp Business).' : 'Chats and sending inside the app. Until it is connected, the WhatsApp buttons open WhatsApp on your phone.', 'your number on the WhatsApp Business Platform (Meta) and four Supabase secrets: WA_TOKEN, WA_PHONE_ID, WA_WABA_ID, WA_APP_SECRET. Steps under WhatsApp Business above.')}
    ${row(drive, 'Google Drive (galleries)', 'Gallery photos and uploads live in your Google Drive.', 'connecting Drive above, under Google Drive.')}
    ${row(sms, 'SMS (Arkesel)', 'Text messages for reminders and sign-in codes.', 'an Arkesel API key, under SMS above.')}
  </div><p class="hint" style="margin-top:8px">Keys are kept as server secrets (environment variables), never in the app or the database.</p>`;
}


/* ==========================================================
   WhatsApp Business: chats, sending from the studio number, templates, files
   ========================================================== */
let waCfgP = null, waLive = false, waLinked = false; // waLinked: by QR code through the studio PC (text only, no templates)
const waCfg = (fresh) => { if (fresh || !waCfgP) waCfgP = (async () => { try { const c = await publicApi({ a: 'wacfg', tok: await token() }); waLive = !!c.on; waLinked = !!c.link; return c; } catch { return {}; } })(); return waCfgP; };
const waApi = async body => publicApi({ ...body, tok: await token() });
let waTplP = null;
const waTpls = () => (waTplP = waTplP || waApi({ a: 'watpl' }).then(r => r.list || []).catch(() => []));
const waMsgCache = {};
async function waMsgs(conv) {
  const { data, error } = await store.sb.from('studio_wa_msgs').select('*').eq('conv', conv).order('at', { ascending: false }).limit(200);
  if (error) throw error;
  return (waMsgCache[conv] = (data || []).reverse());
}
const waMediaUrls = {};
async function waMediaUrl(id) {
  if (waMediaUrls[id]) return waMediaUrls[id];
  const c = getConfig();
  const r = await fetch(c.url + '/functions/v1/studio-public', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey }, body: JSON.stringify({ a: 'wamedia', id, tok: await token() }) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Could not load the file');
  return (waMediaUrls[id] = URL.createObjectURL(await r.blob()));
}
const fileB64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(new Error('Could not read the file')); r.readAsDataURL(f); });
/** Big or unusual pictures → a clear JPEG that WhatsApp takes and slow internet can carry. */
async function waShrink(f) {
  try {
    const bm = await createImageBitmap(f), k = Math.min(1, 2048 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
    c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88)); return b ? new File([b], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : f;
  } catch { return f; }
}
/** Look at the picture or file, add words, then send. */
function waFileSheet(f, num, text, done) {
  const url = URL.createObjectURL(f), img = /^image\//.test(f.type);
  open(`<div class="sh"><h2>Send ${img ? 'picture' : 'file'}</h2><button class="x" data-close aria-label="Close">×</button></div>
    ${img ? `<img src="${url}" alt="" style="display:block;max-width:100%;max-height:45vh;margin:0 auto 10px;border-radius:12px">` : `<p>📎 <b>${esc(f.name)}</b></p>`}
    <label class="fld"><span>Words to go with it (optional)</span><textarea id="wfc" rows="3" maxlength="1000">${esc(text)}</textarea></label>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="wfs">Send</button></div>`, sh => {
    wire(sh);
    $('wfs').onclick = async () => { const b = $('wfs'); b.disabled = true; b.textContent = 'Sending…'; try { await waApi({ a: 'wasend', to: num, media: { ...(await waUpload(f)), caption: $('wfc').value.trim() } }); close(); toast(waLinked ? 'On its way' : 'Sent', 'ok'); done(); } catch (e) { toast(e.message, 'error'); b.disabled = false; b.textContent = 'Send'; } };
  });
}
/** Everyone George can write to, 100 at a time: clients first, then (admin only) the whole phone book. Kept, so a redraw does not start over. */
let waPpl = { q: null };
async function waPeople(box, q) {
  if (waPpl.q !== q || waPpl.n !== M.L('client').length) {
    const typed = waNumOf(q);
    waPpl = { q, n: M.L('client').length, seen: new Set(), rows: [], from: 0, total: 0, end: A() !== 'admin', shown: 100, busy: null };
    M.L('client').filter(c => !q || `${c.name} ${c.phone} ${c.wa || ''}`.toLowerCase().includes(q)).sort((a, b) => String(a.name).localeCompare(String(b.name))).forEach(c => waPplAdd(waPpl, c.name, c.wa || c.phone, 'Client'));
    waPpl.typed = typed;
  }
  const P = waPpl;
  const fill = async () => {
    while (!P.end && P.rows.length < P.shown) {
      let r = store.sb.from('studio_contacts').select('name,phone,wa', { count: 'exact' }).neq('phone', '').or('wa.is.null,wa.neq.no').order('name').order('id').range(P.from, P.from + 199); if (q) r = r.ilike('search', `%${q.replace(/[%_]/g, '')}%`);
      const { data, error, count } = await r; if (error) { P.err = error.message; return; }
      P.err = ''; P.total = count || 0; P.from += data.length; if (data.length < 200) P.end = true;
      data.forEach(c => waPplAdd(P, c.name, c.wa || c.phone, c.wa ? 'On WhatsApp ✓' : 'Phone book'));
    }
  };
  P.busy = (P.busy || Promise.resolve()).then(fill); await P.busy;
  if (P !== waPpl || !box.isConnected) return;
  const extra = P.typed && !P.seen.has(P.typed) ? [[P.typed, '+' + P.typed, 'This number']] : [], left = !P.end || P.rows.length > P.shown;
  box.innerHTML = (extra.concat(P.rows.slice(0, P.shown)).map(([n, name, kind]) => `<button class="li" data-nc="${n}"><div class="av">${initials(name)}</div><div class="m"><b>${esc(name)}</b><small>+${n}</small></div><div class="r"><small>${kind}</small></div></button>`).join('') || (P.err ? '' : '<p class="empty">Nobody found. Type a full number to write to it.</p>'))
    + (P.err ? `<p class="empty">Could not load the phone book (${esc(P.err)}).</p>` : '')
    + (left ? `<button class="btn" data-more style="width:100%;margin-top:8px">Show 100 more</button>` : '')
    + (P.total && !q ? `<p class="hint" style="text-align:center">${P.total.toLocaleString('en-GB')} people from your phone book. Those WhatsApp says are not on WhatsApp are left out.</p>` : '');
  box.querySelectorAll('[data-nc]').forEach(b => b.onclick = () => { const n = b.dataset.nc; close(); if (M.get('wc-' + n)) go('whatsapp', 'wc-' + n); else setTimeout(() => waSendSheet(n, ''), 200); });
  const m = box.querySelector('[data-more]'); if (m) m.onclick = () => { m.disabled = true; m.textContent = 'Loading…'; P.shown += 100; waPeople(box, q); };
}
function waPplAdd(P, name, phone, kind) { const n = waNumOf(phone); if (n && !P.seen.has(n)) { P.seen.add(n); P.rows.push([n, name || '+' + n, kind]); } }
/** How much of the phone book is on WhatsApp, and the button to check it. */
async function waCheckCard() {
  const box = $('wachk'); if (!box) return;
  const n = async f => { let q = f(store.sb.from('studio_contacts').select('id', { count: 'exact', head: true })); const { count, error } = await q; if (error) throw error; return count || 0; };
  let all, un, no, l;
  try { [all, un, no, l] = await Promise.all([n(q => q), n(q => q.is('wa', null)), n(q => q.eq('wa', 'no')), waApi({ a: 'walink', do: 'state' })]); } catch (e) { box.textContent = 'Could not count: ' + e.message; return; }
  if (!box.isConnected) return;
  const k = l.check || {}, f = x => x.toLocaleString('en-GB'), done = all - un, min = Math.ceil(un / 50 * 25 / 60);
  box.innerHTML = `${done ? `<b>${f(done - no)} of your ${f(all)} phone book contacts are on WhatsApp</b><br>${f(no)} are not${un ? `, ${f(un)} still to check` : ''}.` : `<b>${f(all)} people in your phone book.</b> Not checked yet who is on WhatsApp.`}${k.on ? `<br>Checking now, about ${min < 60 ? min + ' minutes' : Math.round(min / 60) + ' hours'} to go. It waits while messages to many people are going out, and while the link is off.` : k.err ? `<br><b style="color:var(--red)">It stopped: ${esc(k.err)}.</b> Try again tomorrow.` : ''}<div style="margin-top:6px">${k.on ? '<button class="btn sm" id="wachkx">Stop checking</button>' : un ? `<button class="btn sm pri" id="wachkgo">${done ? 'Check the rest' : 'Check who is on WhatsApp'}</button>` : '<button class="btn sm" id="wachkre">Check everyone again</button>'}</div>`;
  const go = async (b, x) => { b.disabled = true; try { await waApi({ a: 'walink', do: 'check', ...x }); await waCheckCard(); } catch (e) { toast(e.message, 'error'); b.disabled = false; } };
  const s = $('wachkgo'), x = $('wachkx'), r = $('wachkre');
  if (s) s.onclick = () => go(s, { on: true }); if (x) x.onclick = () => go(x, { on: false });
  if (r) r.onclick = async () => { if (await ask('Check the whole phone book again from the start?', 'Check again')) go(r, { on: true, again: true }); };
  if (k.on) setTimeout(() => { if (box.isConnected) waCheckCard(); }, 30000);
}
/** Start a chat with anyone. */
function waNewChat() {
  open(`<div class="sh"><h2>New chat</h2><button class="x" data-close aria-label="Close">×</button></div><input id="ncq" type="search" placeholder="Name or number" style="width:100%;margin-bottom:8px"><div class="list" id="ncl"><p class="empty">Loading…</p></div>`, sh => {
    wire(sh); let t; const draw = () => waPeople($('ncl'), $('ncq').value.trim().toLowerCase());
    $('ncq').oninput = () => { clearTimeout(t); t = setTimeout(() => $('ncq') && draw(), 250); }; draw(); $('ncq').focus();
  });
}
async function waUpload(f) {
  if (/^image\//.test(f.type) && f.type !== 'image/gif' && (f.size > 1.5e6 || !/jpeg|png/.test(f.type))) f = await waShrink(f);
  if (f.size > 16 * 1024 * 1024) throw new Error('Files up to 16 MB can be sent on WhatsApp.');
  const { id } = await waApi({ a: 'waup', name: f.name, mime: f.type, b64: await fileB64(f) });
  const type = /^image\/(jpeg|png)$/.test(f.type) ? 'image' : /^video\/(mp4|3gpp)$/.test(f.type) ? 'video' : /^audio\//.test(f.type) ? 'audio' : 'document';
  return { id, type, name: f.name, mime: f.type };
}
const waFree = conv => waLinked || !!waWindow(conv);
const waLeft = conv => { if (waLinked) return 'as long as the link on the studio PC is running'; const ms = waWindow(conv); if (!ms) return ''; const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); return h ? `${h} h ${m} min` : `${m} min`; };
const tick = s => s === 'read' ? '<span class="wtk rd" title="Read">✓✓</span>' : s === 'delivered' ? '<span class="wtk" title="Delivered">✓✓</span>' : s === 'sent' ? '<span class="wtk" title="Sent">✓</span>' : s === 'queued' || s === 'sending' ? '<span class="wtk" title="Waiting for the studio PC">🕓</span>' : s === 'failed' ? '<span class="wtk bad" title="Not delivered">!</span>' : '';
const convName = cv => { const c = cv.client && M.get(cv.client); return (c && c.name) || cv.name || cv.phone || 'WhatsApp'; };

/** The template part of the send box: pick an approved template and fill its {{1}}, {{2}}… */
async function tplPicker(el, text, onPick) {
  el.innerHTML = '<p class="hint">Loading your approved templates…</p>';
  const list = await waTpls();
  if (!list.length) { el.innerHTML = '<p class="hint">No approved templates yet. Create them in WhatsApp Manager (business.facebook.com → WhatsApp Manager → Message templates) and wait for Meta to approve them.</p>'; return; }
  const draw = i => {
    const t = list[i], n = waTplCount(t.body), def = waParams(['name', 'message', 'link', 'business'].slice(0, n), text, store.settings.business?.name || 'jOsei Media Hub');
    el.innerHTML = `<label class="fld"><span>Approved template</span><select id="tpls">${list.map((x, j) => `<option value="${j}"${j === i ? ' selected' : ''}>${esc(x.name)} (${esc(x.lang)}, ${esc(String(x.cat || '').toLowerCase())})</option>`).join('')}</select></label>
      <p class="wtpl">${esc(t.body)}</p>${Array.from({ length: n }, (_, k) => `<label class="fld"><span>{{${k + 1}}}</span><input data-tp="${k}" value="${esc(def[k] || '')}"></label>`).join('')}`;
    $('tpls').onchange = e => draw(+e.target.value);
    onPick(() => ({ name: t.name, lang: t.lang, params: [...el.querySelectorAll('[data-tp]')].map(x => x.value.trim() || '-') }));
  };
  draw(0);
}

/** Every WhatsApp button in the app comes here once WhatsApp Business is connected. */
function waSendSheet(num, text = '', opt = {}) {
  const cid = 'wc-' + num, cv = M.get(cid) || { phone: '+' + num }, open24 = waFree(cv);
  const fallback = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
  let getTpl = null, mode = open24 ? 'text' : 'tpl';
  open(`<div class="sh"><h2>WhatsApp to ${esc(convName(cv))}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">+${esc(num)} · ${cv.optout ? '<b style="color:var(--red)">replied STOP: no messages</b>' : waLinked ? 'linked through the studio PC' : open24 ? `they wrote recently: you can send anything for ${waLeft(cv)}` : 'more than 24 hours since they last wrote: WhatsApp needs an approved template'}</p>
    <div class="seg mb" role="group"><button data-wm="text" aria-pressed="${mode === 'text'}"${open24 ? '' : ' disabled'}>Message</button>${waLinked ? '' : `<button data-wm="tpl" aria-pressed="${mode === 'tpl'}">Template</button>`}</div>
    <div id="wmt"${mode === 'text' ? '' : ' hidden'}><textarea id="wst" rows="7" style="width:100%">${esc(text)}</textarea>
      <label class="btn sm" style="margin-top:6px">${ic('link')}Attach a photo, video or file<input type="file" id="wsf" hidden></label> <small id="wsfn" class="hint"></small></div>
    <div id="wmp"${mode === 'tpl' ? '' : ' hidden'}></div>
    <div class="fa"><a class="btn" href="${esc(fallback)}" target="_blank" rel="noopener" id="wsopen">${ic('wa')}Open WhatsApp instead</a><button class="btn pri" id="wsgo"${cv.optout ? ' disabled' : ''}>Send from the studio number</button></div>`, sh => {
    wire(sh);
    let file = null;
    $('wsopen').onclick = () => close();
    $('wsf').onchange = e => { file = e.target.files[0] || null; $('wsfn').textContent = file ? file.name : ''; };
    const setMode = m => { mode = m; sh.querySelectorAll('[data-wm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.wm === m)); $('wmt').hidden = m !== 'text'; $('wmp').hidden = m !== 'tpl'; if (m === 'tpl' && !getTpl) tplPicker($('wmp'), $('wst').value, f => { getTpl = f; }); };
    sh.querySelectorAll('[data-wm]').forEach(b => b.onclick = () => setMode(b.dataset.wm));
    if (mode === 'tpl') setMode('tpl');
    $('wsgo').onclick = async () => {
      const go = $('wsgo'); go.disabled = true;
      try {
        if (mode === 'tpl') { if (!getTpl) throw new Error('Pick a template first.'); await waApi({ a: 'wasend', to: num, tpl: getTpl(), promo: opt.promo }); }
        else {
          const t = $('wst').value.trim();
          if (file) await waApi({ a: 'wasend', to: num, media: { ...(await waUpload(file)), caption: t }, promo: opt.promo });
          else await waApi({ a: 'wasend', to: num, text: t, promo: opt.promo });
        }
        close(); toast('Sent on WhatsApp', 'ok');
      } catch (e) { go.disabled = false; toast(e.message, 'error'); if (/template/i.test(e.message)) setMode('tpl'); }
    };
  });
}
/** Catch WhatsApp links (wa.me/<number>) anywhere in the app and offer to send from the studio number. */
function waIntercept() {
  document.addEventListener('click', e => {
    if (!waLive || !store.me) return;
    const a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (!a || a.id === 'wsopen' || a.dataset.wadirect !== undefined || a.closest('.wachat')) return;
    const m = /^https:\/\/wa\.me\/(\d{9,15})(?:\?text=(.*))?$/.exec(a.getAttribute('href') || '');
    if (!m) return;
    e.preventDefault(); e.stopPropagation();
    let t = ''; try { t = decodeURIComponent(m[2] || ''); } catch { t = m[2] || ''; }
    waSendSheet(m[1], t, { promo: view === 'campaigns' });
  }, true);
}

/* ---------- the assistant that answers clients on WhatsApp ---------- */
const WAAI = () => ({ ...WAAI_DEF, ...((store.settings.system || {}).waai || {}) });
const waAiQuiet = cv => !!cv.aiOff || (cv.aiUntil && String(cv.aiUntil) > new Date().toISOString());
const waAiState = cv => cv.aiOff ? 'The AI is paused in this chat.' : waAiQuiet(cv) ? `The AI is quiet until ${new Date(cv.aiUntil).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}, because a person has this chat.` : WAAI().mode === 'auto' ? 'The AI answers this chat.' : 'The AI suggests answers here; you send them.';
const waAiAsk = (chat, first, W = WAAI()) => aiFn({ action: 'reply', chat, first, know: W.know, bot: W.name });
const waAiNote = r => r.handover ? `<p class="hint" style="margin:4px 0 0">👤 It would call you: ${esc(r.why)}${r.draft ? `<br>It first wrote: “${esc(r.draft)}”` : ''}</p>` : '';
function waAiSheet() {
  const W = WAAI(), modes = [['off', 'Off', 'Nobody gets an automatic answer.'], ['draft', 'Suggest', 'The AI writes an answer in each chat. You read it and press send.'], ['auto', 'Answer by itself', 'The AI answers clients day and night, and calls you when a person is needed.']];
  open(`<div class="sh"><h2>🤖 WhatsApp AI assistant</h2><button class="x" data-close aria-label="Close">×</button></div>
    ${waLive ? '' : '<div class="note mb">WhatsApp Business is not connected yet, so clients cannot reach the assistant. You can set it up and try it here now; it starts working when the number is connected.</div>'}
    <form class="form" id="waf">
      <div class="wide askop" style="display:grid;gap:8px">${modes.map(([k, l, d]) => `<label class="li" style="cursor:pointer"><input type="radio" name="mode" value="${k}"${W.mode === k ? ' checked' : ''} style="width:auto"><div class="m"><b>${l}</b><small style="white-space:normal">${d}</small></div></label>`).join('')}</div>
      <label class="fld wide"><span>What it should know (it already knows your price list)</span><textarea name="know" rows="8" maxlength="12000" placeholder="Opening hours, where the studio is, how clients pay, delivery times, travel outside Bolga, answers to common questions…">${esc(W.know)}</textarea></label>
      <label class="fld"><span>Who it answers</span><select name="who"><option value="all"${W.who !== 'known' ? ' selected' : ''}>Everyone who writes</option><option value="known"${W.who === 'known' ? ' selected' : ''}>Only saved clients</option></select></label>
      <label class="fld"><span>Its name</span><input name="name" value="${esc(W.name)}" maxlength="40"></label>
      <label class="fld"><span>When it answers</span><select name="hours"><option value="always"${W.hours !== 'closed' ? ' selected' : ''}>Day and night</option><option value="closed"${W.hours === 'closed' ? ' selected' : ''}>Only when the studio is closed</option></select></label>
      <label class="fld" data-hrs><span>Studio open from</span><input type="time" name="from" value="${esc(W.from)}"></label><label class="fld" data-hrs><span>to</span><input type="time" name="to" value="${esc(W.to)}"></label>
      <label class="fld"><span>Stays quiet after a person answers (hours)</span><input type="number" name="pauseH" min="1" max="168" value="${+W.pauseH}"></label>
      <label class="fld"><span>Most answers a day, all chats</span><input type="number" name="maxDay" min="1" max="1000" value="${+W.maxDay}"></label>
      <div class="fa wide"><button type="button" class="btn" data-close>Close</button><button class="btn pri">Save</button></div></form>
    <p class="hint">It never makes up a price, gives a discount or confirms a date. It calls you for bookings, payments, complaints, voice notes and photos. Clients who wrote STOP get nothing.</p>
    <h3 style="margin-top:14px">Try it</h3><p class="sub">Write as if you were a client. Nothing is sent to anyone. Each answer uses a little of your Claude credit.</p>
    <div class="wamsgs watry" id="wtb"><p class="empty">e.g. “How much is a birthday shoot?”</p></div>
    <div class="row" style="gap:6px;margin-top:6px"><input id="wtq" placeholder="Type a client's message" style="flex:1"><button class="btn pri" id="wtg">Ask</button></div>`, sh => {
    wire(sh);
    const f = $('waf'), E = f.elements, read = () => ({ mode: (f.querySelector('[name=mode]:checked') || {}).value || 'off', know: E.know.value.trim(), name: E.name.value.trim() || WAAI_DEF.name, who: E.who.value, hours: E.hours.value, from: E.from.value || '08:00', to: E.to.value || '18:00', pauseH: Math.min(168, Math.max(1, +E.pauseH.value || 12)), maxDay: Math.min(1000, Math.max(1, +E.maxDay.value || 150)), maxChat: W.maxChat });
    const hrs = () => f.querySelectorAll('[data-hrs]').forEach(x => { x.hidden = E.hours.value !== 'closed'; }); E.hours.onchange = hrs; hrs();
    f.onsubmit = async e => { e.preventDefault(); const w = read();
      if (w.mode === 'auto' && W.mode !== 'auto' && !await ask('Let the AI answer clients by itself? Try a few questions first. You can pause it in any chat, or switch it off here.', 'Switch it on')) return;
      try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), waai: w } }); toast('Saved', 'ok'); close(); render(); } catch (er) { toast(er.message, 'error'); } };
    const msgs = [], box = $('wtb'), q = $('wtq'), go = $('wtg');
    const paint = wait => { box.innerHTML = msgs.map(m => `<div class="wb ${m.dir}"><div><p>${esc(m.body)}</p></div></div>${m.r ? waAiNote(m.r) : ''}`).join('') + (wait ? '<p class="hint">Writing…</p>' : ''); box.scrollTop = box.scrollHeight; };
    go.onclick = async () => { const t = q.value.trim(); if (!t || go.disabled) return; msgs.push({ dir: 'in', body: t, at: new Date().toISOString() }); q.value = ''; go.disabled = true; paint(true);
      try { const r = await waAiAsk(replyChat(msgs), '', read()); msgs.push({ dir: 'out', body: r.reply, at: new Date().toISOString(), r }); paint(); } catch (er) { msgs.pop(); q.value = t; paint(); toast(er.message, 'error'); } go.disabled = false; q.focus(); };
    q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go.click(); } };
  });
}

/** Link the studio number by QR code, like WhatsApp Web. The program in the "linker" folder runs on the studio PC and keeps the link. */
function waLinkSheet() {
  let timer = 0, shown = '', code = '';
  open(`<div class="sh"><h2>📱 Link with QR code</h2><button class="x" data-close aria-label="Close">×</button></div><div id="lkb"><p class="empty">Checking…</p></div>`, sh => {
    wire(sh);
    const box = $('lkb'), call = async (x = {}) => publicApi({ a: 'walink', ...x, tok: await token() });
    const warn = `<div class="note mb"><b>Before you scan:</b> this links like WhatsApp Web, but it is not WhatsApp's official way for businesses. WhatsApp can block a number that uses it, sometimes for good, mostly for sending to many people. Use a second number if you can. Campaigns go out slowly, at most 80 a day; SMS is safer for big groups.</div>`;
    const draw = async () => {
      if (!document.body.contains(box)) return clearTimeout(timer);
      let l; try { l = await call(); } catch (e) { box.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
      const key = [l.official, l.paired, l.state, l.qr, code, l.old].join('|');
      if (key !== shown) { shown = key;
        const off = '<button class="btn del" id="lkoff">Unlink</button>';
        if (l.official) box.innerHTML = '<p>The official WhatsApp Business connection is on, so the QR link is not needed.</p>';
        else if (!l.paired || code) box.innerHTML = `${l.paired && l.state !== 'offline' ? '' : warn}<ol class="steps"><li>On the studio PC, open the folder <b>josei-studio-app → linker</b> and double-click <b>Start WhatsApp link</b>.</li><li>${code ? `Paste this PC code in its window and press Enter:<br><code style="user-select:all;word-break:break-all">${esc(code)}</code> <button class="btn sm" id="lkcopy">Copy</button><br><small>Shown once. Do not send it to anyone.</small>` : '<label class="chk" style="display:block;margin-bottom:6px"><input type="checkbox" id="lkold" style="width:auto"> Bring my old chats and contacts too</label><button class="btn pri" id="lkcode">Get a PC code</button>'}</li><li>The QR code shows here. Scan it with your phone.</li></ol>${code ? '<p class="hint">Waiting for the PC…</p>' : ''}`;
        else if (l.state === 'qr') { box.innerHTML = `<p>On your phone: <b>WhatsApp → Linked devices → Link a device</b>, then scan:</p><div style="text-align:center"><canvas id="lkqr"></canvas></div><p class="hint">The code changes every few seconds; this page follows it.</p>${warn}<div class="fa">${off}</div>`; QRCode.toCanvas($('lkqr'), l.qr, { width: 280, margin: 2 }).catch(() => {}); }
        else if (l.open) box.innerHTML = `<p>${chip('c-green', 'Linked')} <b>+${esc(l.number)}</b></p><p>Chats arrive on the WhatsApp page while the program runs on the studio PC. Keep that PC on and online. Your phone keeps working as usual.</p><p class="hint">${l.old ? 'Old chats and contacts come in during the first minutes after scanning. People who are not clients show as Personal: only you can see them.' : 'Only new messages come in.'} Groups and statuses never do.</p><div class="fa"><button class="btn" id="lkolds">${l.old ? 'Bring them again' : 'Bring old chats and contacts'}</button>${off}</div>`;
        else box.innerHTML = `<p>${chip('c-amber', l.state === 'offline' ? 'PC is off' : 'Starting')} ${l.state === 'offline' ? 'The link program is not running. On the studio PC, double-click <b>Start WhatsApp link</b> in the linker folder.' : 'The PC is getting ready. The code will show here.'}</p><div class="fa"><button class="btn" id="lkcode">New PC code</button>${off}</div>`;
        const g = $('lkcode'); if (g) g.onclick = async () => { if (l.paired && !await ask('Make a new PC code? The old one stops working.', 'New code')) return; try { const o = $('lkold'); code = (await call({ do: 'code', old: o ? o.checked : !!l.old })).code; draw(); } catch (e) { toast(e.message, 'error'); } };
        const c = $('lkcopy'); if (c) c.onclick = () => navigator.clipboard.writeText(code).then(() => toast('Copied', 'ok'));
        const od = $('lkolds'); if (od) od.onclick = async () => { if (!await ask('Bring your old chats and contacts into the Studio app? WhatsApp gives them only right after a scan, so a new QR code shows here within half a minute and you scan it again. WhatsApp decides how far back they go.', 'Show the QR code')) return; try { await call({ do: 'old' }); box.innerHTML = '<p class="empty">A new QR code is coming…</p>'; shown = ''; clearTimeout(timer); timer = setTimeout(draw, 9000); } catch (e) { toast(e.message, 'error'); } };
        const o = $('lkoff'); if (o) o.onclick = async () => { if (!await ask('Unlink WhatsApp from the Studio app? Messages waiting to go out are cancelled.', 'Unlink')) return; try { await call({ do: 'off' }); code = ''; waCfg(true); draw(); toast('Unlinked', 'ok'); } catch (e) { toast(e.message, 'error'); } };
      }
      if (code && ['qr', 'open'].includes(l.state)) { code = ''; clearTimeout(timer); return draw(); }
      if (l.open !== undefined && !!l.open !== (waLive && waLinked) && !l.official) waCfg(true);
      clearTimeout(timer); timer = setTimeout(draw, 3000);
    };
    draw();
  });
}

/* ---------- "Tell it what to do": George's words → a plan he checks → done ---------- */
const DO_NAMES = { send_many: '📣 Send to many, one by one', broadcast: '📢 Broadcast list', send_one: '💬 Message one person', remember: '🧠 Remember', ai_mode: '🤖 AI assistant', pause_chat: '⏸️ AI quiet in a chat', resume_chat: '▶️ AI back in a chat' };
function waDoInfo() {
  const yes = M.L('client').filter(c => c.updates === 'Yes'), uniq = l => [...new Set(l.map(x => String(x || '').trim()).filter(Boolean))].slice(0, 40);
  return [`Now: ${new Date().toISOString().slice(0, 16)} (${new Date().toLocaleDateString('en-GB', { weekday: 'long' })})`, `WhatsApp connected: ${waLive ? 'yes' : 'no'}. SMS: yes.`, `The answering assistant is: ${WAAI().mode}`,
    `Clients who agreed to messages: ${yes.length} of ${M.L('client').length}`, `Services: ${uniq(yes.flatMap(c => String(c.wants || '').split(','))).join('; ') || 'none recorded'}`, `Towns: ${uniq(yes.map(c => String(c.loc || '').replace(/^bolgatanga$/i, 'Bolga'))).join('; ') || 'none recorded'}`,
    `Kinds of contact (id = name): ${CRM_CATS.filter(k => k[0] !== 'dnc').map(k => `${k[0]} = ${k[2]}`).join('; ')}`, `Special days: ${nextWishes(today()).map(w => `${w.name} ${w.date}${w.moon ? ' (expected)' : ''}`).join('; ')}`].join('\n');
}
const waDoFind = q => { const t = String(q || '').toLowerCase().trim(), n = waNumOf(t); if (!t) return []; const l = M.L('client').filter(c => (n && [c.phone, c.wa].some(p => waNumOf(p) === n)) || `${c.name || ''} ${c.nick || ''}`.toLowerCase().includes(t)); const ex = l.filter(c => [c.name, c.nick].some(x => String(x || '').toLowerCase() === t)); return (ex.length ? ex : l).slice(0, 20); };
/** Everyone with a WhatsApp chat, newest first: clients, family, and numbers that are not saved. nm: the name to greet them with ('' = none). */
const chatPeople = () => M.L('waconv').filter(w => { const c = w.client && M.get(w.client); return !w.optout && !w.priv && !(c && (c.dnc === 'Yes' || c.updates === 'No')); })
  .sort((a, b) => String(b.lastAt || b.at || '').localeCompare(String(a.lastAt || a.at || ''))).map(w => { const c = w.client && M.get(w.client); return { id: w.id, name: convName(w), nm: c && c.nick ? c.nick : greetName((c && c.name) || w.name) }; });
/** One person to write to: clients first, then chats and (George) the phone book, or a number typed in full. → [{ to, name, client }] */
async function waDoOne(q) {
  const t = String(q || '').toLowerCase().trim(), n = waNumOf(t), seen = new Set(), out = [], add = (phone, name, client) => { const to = waNumOf(phone); if (to && !seen.has(to)) { seen.add(to); out.push({ to, name: name || '+' + to, client }); } };
  if (!t) return out;
  waDoFind(q).forEach(c => add(c.wa || c.phone, c.name, c));
  M.L('waconv').filter(w => !w.priv && (n ? w.id === 'wc-' + n : convName(w).toLowerCase().includes(t))).slice(0, 20).forEach(w => add(w.id.slice(3), convName(w), (w.client && M.get(w.client)) || null));
  if (!n && A() === 'admin') { const { data } = await store.sb.from('studio_contacts').select('name,phone,wa').neq('phone', '').or('wa.is.null,wa.neq.no').ilike('search', `%${t.replace(/[%_]/g, '')}%`).order('name').limit(20); (data || []).forEach(c => add(c.wa || c.phone, c.name, null)); }
  if (n) add(n, '', null);
  return out;
}
/** Messages to many chats that are still going out: how far, and a Stop button. */
function waManyCard() {
  if (A() !== 'admin') return '';
  const q = M.L('fuq').filter(x => x.conv);
  const ready = M.L('campaign').filter(x => x.book && x.status === 'Draft').map(x => `<div class="note mb"><b>📒 ${esc(x.name)}</b><br>Ready for ${x.chats.length.toLocaleString('en-GB')} people, up to ${+x.perDay || 100} a day.${x.note ? ` <b style="color:var(--red)">${esc(x.note)}.</b>` : ''} <button class="btn sm pri" data-wastart="${x.id}">Start</button></div>`).join('');
  return ready + M.L('campaign').filter(x => x.onWish && x.status === 'On' && x.until > new Date().toISOString()).map(x => `<div class="note mb"><b>🎁 Thank-you for new Christmas wishes is on</b><br>Someone you have not wished yet who sends you a wish gets your thank-you and flyer, once. It ends on ${esc(dayLabel(x.until.slice(0, 10)))}. <button class="btn sm" data-wastop="${x.id}">Stop</button></div>`).join('') + M.L('campaign').filter(x => x.chats && ['Scheduled', 'Queued'].includes(x.status)).map(x => {
    const l = q.filter(y => y.camp === x.id), left = l.filter(y => ['approved', 'sending'].includes(y.state)).length, sent = l.filter(y => y.state === 'sent').length, bad = l.filter(y => ['failed', 'skipped'].includes(y.state)).length;
    if (x.status === 'Queued' && !left) return '';
    return `<div class="note mb"><b>💌 ${esc(x.name || 'Message to your chats')}</b><br>${x.status === 'Scheduled' ? `Waiting to start, for ${x.chats.length} people.` : `${sent} of ${l.length} handed to WhatsApp${bad ? `, ${bad} not sent` : ''}. ${left} to go${x.book ? `, up to ${+x.perDay || 100} a day` : ''}.`} <button class="btn sm" data-wastop="${x.id}">Stop</button></div>`; }).join('');
}
let waDoPic = null; // the picture to go with the command: { f, url, up } (up: once uploaded)
let waDoEl = null; // the command card is kept while the page redraws (new messages), so a plan being checked is not lost
function waDoWire() {
  const now = document.querySelector('.wado'); if (!now) return;
  if (waDoEl && waDoEl !== now) { now.replaceWith(waDoEl); return; }
  waDoEl = now;
  const go = $('wadogo'), q = $('wado'), out = $('wadoout'); if (!go) return;
  q.oninput = () => { tabs.wado = q.value; };
  const pf = $('wadof'), pb = $('wadop'), show = () => {
    pb.innerHTML = waDoPic ? `<img src="${waDoPic.url}" alt="Picture to send" style="height:52px;max-width:90px;object-fit:cover;border-radius:8px"><button class="btn sm" id="wadox">Remove</button>` : '';
    const x = $('wadox'); if (x) x.onclick = () => { URL.revokeObjectURL(waDoPic.url); waDoPic = null; show(); out.innerHTML = ''; };
  };
  pf.onchange = () => { const f = pf.files[0]; pf.value = ''; if (!f) return; if (!waLive) { toast('Link your WhatsApp first: pictures go by WhatsApp.', 'error'); return; } if (waDoPic) URL.revokeObjectURL(waDoPic.url); waDoPic = { f, url: URL.createObjectURL(f) }; out.innerHTML = ''; show(); }; // a plan made without the picture is out of date
  show();
  q.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go.click(); } };
  go.onclick = async () => {
    const text = q.value.trim(); if (!text || go.disabled) return;
    go.disabled = true; out.innerHTML = '<p class="hint">Thinking…</p>';
    try { const plan = await aiFn({ action: 'do', text, info: waDoInfo() + (waDoPic ? '\nA picture is attached to this command. The app sends it together with the message, so write the message as the words under the picture and use WhatsApp, not SMS.' : '') }), ph = (text.match(/\+?\d[\d\s-]{7,}\d/) || [''])[0].replace(/[\s-]/g, ''); // numbers are hidden from the AI, so a client named by number is looked up here
      plan.steps.forEach(s => { if (ph && s.do !== 'send_many' && !waDoFind(s.client).length) s.client = ph; if (s.do === 'send_many') s.chats = waLive && !s.service && !s.town && !s.category && /\b(chats?|contacts?|every ?(one|body)|(not|un) ?saved|all (the )?people)\b/i.test(text); });
      for (const s of plan.steps) if (s.do === 'send_one') s.one = await waDoOne(s.client);
      waDoPlan(out, plan); } catch (e) { out.innerHTML = `<p class="note">${esc(e.message)}</p>`; }
    go.disabled = false;
  };
}
/** The plan as cards: every message can be changed, and nothing happens until "Do it". */
function waDoPlan(out, plan) {
  const pic = waDoPic, img = pic ? `<img src="${pic.url}" alt="Picture to send" style="display:block;max-height:120px;max-width:100%;border-radius:8px;margin-bottom:6px">` : '';
  const L = plan.steps.map(s => ({ ...s, aud: { who: 'clients', svc: s.service, town: s.town, cat: CRM_CATS.some(k => k[0] === s.category) ? s.category : '' }, chan: pic || s.channel === 'whatsapp' ? 'wa' : 'sms', found: ['pause_chat', 'resume_chat'].includes(s.do) ? waDoFind(s.client) : [], one: s.one || [] }));
  const chats = chatPeople(), off = new Set(); let fast = false, names = true;
  L.forEach(s => { if (s.chats && s.do === 'send_many') s.chan = 'wa'; });
  const people = s => campPeople({ chan: s.chan, aud: s.aud, stop: false });
  const when = s => { const w = okDate(String(s.when).slice(0, 10)) ? new Date(s.when + 'Z') : null; return w && w > new Date() ? w.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) : 'starts within 15 minutes, inside your sending hours (' + SEQ().promoFrom + ' to ' + SEQ().promoTo + ')'; };
  const who = (s, i) => waLive && chats.length ? `<select data-dw="${i}" aria-label="Who gets it" style="width:auto;max-width:100%;margin-bottom:6px"><option value="chats"${s.chats ? ' selected' : ''}>Everyone in my WhatsApp chats (${chats.length})</option><option value="clients"${s.chats ? '' : ' selected'}>Clients who agreed to messages</option></select>` : '';
  const many = (s, i) => { const n = chats.length - off.size, days = Math.ceil(n / 80), h = Math.max(1, Math.ceil(n / 120)); // 120 an hour, as the server sends them
    return `${who(s, i)}${img}<textarea data-dm="${i}" rows="3" style="width:100%">${esc(s.message)}</textarea><small><span data-dcount>${n}</span> people, saved or not, each in their own chat · ${when(s)}</small>
      <label class="chk" style="display:block;margin-top:6px"><input type="checkbox" data-dnames style="width:auto"${names ? ' checked' : ''}> Greet people by name when they are saved</label>
      ${n > 80 ? `<label class="chk" style="display:block;margin-top:6px"><input type="checkbox" data-dfast style="width:auto"${fast ? ' checked' : ''}> <span style="font-weight:700">Send them all in one day</span> (about ${h} hours)</label><small>Without this it sends 80 a day, so the last people get it after ${days} days. Sending to very many people in one day can make WhatsApp block a number for a while, mostly when people report it.</small>` : ''}
      <details style="margin-top:6px"><summary>See who gets it, and untick anyone</summary><div style="max-height:260px;overflow:auto">${chats.map(p => `<label style="display:block;padding:5px 0"><input type="checkbox" data-dp="${p.id}" style="width:auto"${off.has(p.id) ? '' : ' checked'}> ${esc(p.name)}${p.nm ? ` <small>greeted as ${esc(p.nm)}</small>` : ' <small>no name used</small>'}</label>`).join('')}</div></details>`; };
  const body = (s, i) => {
    if (s.do === 'send_many' && s.chats) return many(s, i);
    if (s.do === 'send_many') { const n = people(s).length, f = [s.service, s.town, s.aud.cat && (CRM_CATS.find(k => k[0] === s.aud.cat) || [])[2]].filter(Boolean).join(', ');
      return `${who(s, i)}${img}<textarea data-dm="${i}" rows="3" style="width:100%">${esc(s.message)}</textarea><small><span>${n}</span> ${n === 1 ? 'client' : 'clients'} who agreed to messages${f ? ` (${esc(f)})` : ''} · by ${s.chan === 'wa' ? 'WhatsApp' : `SMS, about ${n * smsParts(campMessage({ body: s.message, stop: false }, { nick: 'Emmanuel' }, M.biz.name || 'jOsei Media Hub'))} credits`} · ${when(s)}${s.chan === 'wa' ? `<br>${waOneNote(n)}` : ''}</small>`; }
    if (s.do === 'broadcast') return `<textarea data-dm="${i}" rows="3" style="width:100%">${esc(bcText(s.message))}</textarea><small>Opens the broadcast page: you press send once on your phone.${pic ? ' <b>Add the picture there yourself:</b> a broadcast is sent from your phone.' : ''}</small>`;
    if (s.do === 'send_one') return `${s.one.length ? `<select data-dc="${i}" style="width:auto;max-width:100%">${s.one.map((c, k) => `<option value="${k}">${esc(c.name)} · +${esc(c.to)}</option>`).join('')}</select>` : `<b style="color:var(--red)">I could not find “${esc(s.client)}”. Type their full number instead.</b>`}${img ? `<div style="margin-top:6px">${img}</div>` : ''}<textarea data-dm="${i}" rows="3" style="width:100%;margin-top:6px">${esc(s.message)}</textarea>`;
    if (s.do === 'remember') return `<textarea data-dn="${i}" rows="2" style="width:100%">${esc(s.note)}</textarea><small>Added to what the AI assistant knows.</small>`;
    if (s.do === 'ai_mode') return `<p style="margin:0">${{ auto: 'It answers clients by itself.', draft: 'It suggests answers; you send them.', off: 'It is switched off.' }[s.mode] || ''}</p>`;
    return s.found.length ? `<select data-dc="${i}" style="width:auto;max-width:100%">${s.found.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>` : `<b style="color:var(--red)">I could not find “${esc(s.client)}”.</b>`;
  };
  out.innerHTML = `<p style="margin:10px 0 6px">${esc(plan.say)}</p>${L.map((s, i) => `<div class="li" style="cursor:auto;align-items:flex-start"><div class="m"><b>${DO_NAMES[s.do]}</b><div style="white-space:normal">${body(s, i)}</div></div></div>`).join('')}${pic && !L.some(s => ['send_many', 'send_one', 'broadcast'].includes(s.do)) ? '<p class="note">Your picture is not used: say who should get it.</p>' : ''}${L.length ? '<div class="row" style="gap:6px;margin-top:8px"><button class="btn pri" id="wady">Do it</button><button class="btn" id="wadn">Cancel</button></div>' : ''}`;
  if (!L.length) return;
  // changing who gets it draws that card again; the words typed so far are kept
  const card = i => out.querySelectorAll('.li .m > div')[i], redo = i => { L[i].message = card(i).querySelector('[data-dm]').value; const op = card(i).querySelector('details')?.open; card(i).innerHTML = body(L[i], i); if (op && card(i).querySelector('details')) card(i).querySelector('details').open = true; };
  out.onchange = e => {
    const t = e.target, i = [...out.querySelectorAll('.li .m > div')].findIndex(d => d.contains(t)); if (i < 0) return;
    if (t.dataset.dw !== undefined) { L[i].chats = t.value === 'chats'; if (L[i].chats) L[i].chan = 'wa'; redo(i); }
    else if (t.dataset.dfast !== undefined) fast = t.checked;
    else if (t.dataset.dnames !== undefined) names = t.checked;
    else if (t.dataset.dp) { t.checked ? off.delete(t.dataset.dp) : off.add(t.dataset.dp); card(i).querySelector('[data-dcount]').textContent = chats.length - off.size; }
  };
  $('wadn').onclick = () => { out.innerHTML = ''; };
  $('wady').onclick = async () => {
    const btn = $('wady'); btn.disabled = true; const done = [];
    const val = (k, i) => (out.querySelector(`[data-${k}="${i}"]`) || { value: '' }).value.trim();
    // uploaded only now, and once: nothing leaves this computer before "Do it"
    const media = async t => { if (!pic) return null; if (t.length > 1000) throw new Error('Words under a picture can be at most 1,000 letters.'); return pic.up || (pic.up = await waUpload(pic.f)); };
    try {
      for (const [i, s] of L.entries()) {
        if (s.ok) continue;
        if (s.do === 'send_many' && s.chats) {
          const text = val('dm', i), to = chats.filter(p => !off.has(p.id)), at = new Date(s.when ? s.when + 'Z' : Date.now());
          if (!text) throw new Error('The message is empty.'); if (!to.length) throw new Error('Tick at least one person.');
          const md = await media(text), later = at > new Date();
          M.add('campaign', { name: String(plan.say).slice(0, 50) || 'Message to my chats', own: true, body: text, chan: 'wa', stop: false, direct: true, aud: { who: 'chats' }, sent: [], ids: [], chats: to.map(p => ({ id: p.id, nm: names ? p.nm : '' })), fast: fast && to.length > 80, status: 'Scheduled', when: (later ? at : new Date()).toISOString(), ...(md ? { pic: md } : {}), by: store.me ? store.me.name : '' });
          done.push(later ? 'planned' : 'on its way');
        } else if (s.do === 'send_many') {
          const text = val('dm', i), ppl = people(s), at = new Date(s.when ? s.when + 'Z' : Date.now()), later = at > new Date(), all = !s.aud.svc && !s.aud.town && !s.aud.cat;
          if (!text || !ppl.length) throw new Error(ppl.length ? 'The message is empty.' : 'Nobody who agreed to messages fits that.');
          const md = await media(text);
          M.add('campaign', { name: `${String(plan.say).slice(0, 50) || 'Message'}`, head: '', body: text, btn: '', link: '', linkUrl: '', chan: s.chan, stop: false, aud: s.aud, sent: [], status: 'Scheduled', when: (later ? at : new Date()).toISOString(), everyone: later && all, ids: later && all ? [] : ppl.map(p => p.id), ...(s.chan === 'wa' ? { direct: true } : {}), ...(md ? { pic: md } : {}), by: store.me ? store.me.name : '' });
          done.push(later ? 'planned' : 'on its way');
        } else if (s.do === 'broadcast') {
          const t = val('dm', i); setTimeout(() => bcSheet(t), 300); done.push('broadcast ready');
        } else if (s.do === 'send_one') {
          const c = s.one[+val('dc', i)], nm = c && ((c.client && c.client.nick) || greetName(c.name)), text = c ? campMessage({ body: val('dm', i), stop: false }, nm ? { nick: nm } : { anon: true }, M.biz.name || 'jOsei Media Hub') : ''; if (!c) throw new Error('Pick who gets the message.'); if (!text && !pic) throw new Error('The message is empty.');
          const num = c.to;
          const md = await media(text);
          if (waLive) await waApi(md ? { a: 'wasend', to: num, media: { ...md, caption: text } } : { a: 'wasend', to: num, text }); else window.open(`https://wa.me/${num}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
          done.push(waLive ? 'sent to ' + c.name : 'WhatsApp is open: press send there');
        } else if (s.do === 'remember' || s.do === 'ai_mode') {
          const W = WAAI(), p = s.do === 'remember' ? { know: `${W.know}${W.know ? '\n' : ''}- ${val('dn', i)}`.slice(0, 12000) } : { mode: ['off', 'draft', 'auto'].includes(s.mode) ? s.mode : W.mode };
          await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), waai: { ...W, ...p } } }); done.push(s.do === 'remember' ? 'remembered' : 'AI set');
        } else {
          const c = M.get(val('dc', i)), num = c && waNumOf(c.wa || c.phone), cv = c && M.L('waconv').find(w => w.client === c.id || (num && w.id === 'wc-' + num)); if (!cv) throw new Error('There is no WhatsApp chat with that person yet.');
          M.save('waconv', cv.id, s.do === 'pause_chat' ? { aiOff: true } : { aiOff: false, aiUntil: '' }); done.push('done');
        }
        s.ok = true;
      }
      tabs.wado = ''; waDoEl = null; waDoPic = null; toast(done.join(', ').replace(/^./, x => x.toUpperCase()), 'ok'); render();
    } catch (e) { toast(e.message, 'error'); btn.disabled = false; }
  };
}

function waView() {
  const all = M.L('waconv').filter(x => !x.priv).sort((a, b) => String(b.lastAt || b.at || '').localeCompare(String(a.lastAt || a.at || '')));
  const me = store.me.name, f = tabs.waf || 'all', q = String(tabs.waq || '').toLowerCase();
  const pick = all.filter(cv => f === 'own' ? !!cv.own : f === 'cl' ? !cv.own : f === 'mine' ? cv.assigned === me : f === 'none' ? !cv.assigned : f === 'unread' ? +cv.unread > 0 : f === 'needs' ? !!cv.needs : f === 'stop' ? !!cv.optout : true)
    .filter(cv => !q || `${convName(cv)} ${cv.phone} ${cv.last || ''}`.toLowerCase().includes(q));
  const cv = arg ? M.get(arg) : null;
  const list = `<div class="walist"><div class="seg mb waseg" role="group">${[['all', 'All'], ...(waLive && can('waconv') ? [['ct', 'Contacts']] : []), ...(all.some(x => x.own) ? [['cl', 'Clients'], ['own', 'Personal']] : []), ['needs', `Needs a person${all.some(x => x.needs) ? ` (${all.filter(x => x.needs).length})` : ''}`], ['unread', 'Unread'], ['mine', 'Mine'], ['none', 'Not assigned'], ['stop', 'Said STOP']].map(([v, l]) => `<button data-tab="waf:${v}" aria-pressed="${f === v}">${l}</button>`).join('')}</div>
    <input id="waq" placeholder="${f === 'ct' ? 'Search contacts…' : 'Search chats…'}" value="${esc(tabs.waq || '')}" style="width:100%;margin-bottom:8px">
    ${f === 'ct' ? (A() === 'admin' && waLinked ? '<div class="note mb" id="wachk">Counting…</div>' : '') + '<div class="list" id="wact"><p class="empty">Loading…</p></div></div>' : `<div class="list">${pick.length ? pick.slice(0, 100).map(x => `<button class="li${x.id === arg ? ' on' : ''}" data-go="whatsapp" data-arg="${x.id}"><div class="av">${initials(convName(x))}</div><div class="m"><b>${esc(convName(x))}</b><small>${x.lastDir === 'out' ? 'You: ' : ''}${esc(x.last || '')}</small></div>
      <div class="r">${+x.unread ? `<span class="badge">${+x.unread}</span>` : ''}<small>${x.lastAt ? esc(ago(x.lastAt)) : ''}</small>${x.assigned ? `<small>${esc(x.assigned.split(' ')[0])}</small>` : ''}${x.optout ? chip('c-red', 'STOP') : x.needs ? chip('c-amber', 'Needs you') : x.own ? chip('c-grey', 'Personal') : ''}</div></button>`).join('') + (pick.length > 100 ? `<p class="hint" style="text-align:center">Showing the newest 100 of ${pick.length}. Search to find the others.</p>` : '') : `<p class="empty">${all.length ? 'No chats match.' : 'No WhatsApp chats yet. When clients write to the studio number, their chats show here.'}</p>`}</div></div>`}`;
  const chat = cv ? (() => {
    const c = cv.client && M.get(cv.client), left = waLeft(cv), canSend = can('waconv');
    return `<div class="wachat"><div class="wahd"><button class="more wabk" data-go="whatsapp">← Chats</button><div class="m"><b>${esc(convName(cv))}</b><small>${esc(cv.phone || '')}${c ? ` · <a href="#client/${c.id}">${esc(c.code || 'client')}</a>` : ''}</small></div>
      <div class="row" style="gap:6px;flex-wrap:wrap"><select id="wasg" aria-label="Assigned to"${canSend ? '' : ' disabled'}><option value="">Not assigned</option>${store.staff.filter(s => s.active).map(s => `<option${cv.assigned === s.name ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
      ${!c ? `<button class="btn sm" id="walink">Link to a client</button><button class="btn sm" id="wanewc">${ic('plus')}Add as client</button>` : ''}${aiOK() ? '<button class="btn sm" id="wapriv">Private</button>' : ''}<a class="btn sm" data-wadirect href="https://wa.me/${esc(String(cv.phone || '').replace(/\D/g, ''))}" target="_blank" rel="noopener">${ic('wa')}Open in WhatsApp</a></div></div>
      <p class="hint wawin">${cv.optout ? `<b style="color:var(--red)">This client wrote STOP on ${esc(dayLabel(String(cv.optout).slice(0, 10)))}.</b> No messages until they write START.` : left ? `You can reply freely for ${left}.` : 'More than 24 hours since they last wrote: start with an approved template.'}</p>
      ${cv.own ? '<p class="hint wawin">Personal chat: only you (admin) can see it, and the AI never answers here. If this is a client, press “Add as client”.</p>' : ''}
      ${cv.needs ? `<div class="waneed"><span><b>Needs a person:</b> ${esc(cv.needs)}</span>${canSend ? '<button class="btn sm" id="waneedok">Done</button>' : ''}</div>` : ''}
      ${WAAI().mode !== 'off' && !cv.optout && !cv.own ? `<p class="hint wawin">🤖 ${waAiState(cv)}${canSend ? ` <button class="btn sm" id="waaisw">${waAiQuiet(cv) ? 'Resume the AI' : 'Pause the AI'}</button>` : ''}</p>` : ''}
      ${cv.draft && canSend ? `<div class="waneed dr"><span><b>Suggested answer:</b> ${esc(cv.draft)}</span><button class="btn sm" id="wadr">Use it</button></div>` : ''}
      <div class="wamsgs" id="wamsgs">${waMsgHtml(waMsgCache[cv.id]) || '<p class="empty">Loading…</p>'}</div>
      ${canSend && !cv.optout && waLive ? `<div class="wacomp"><textarea id="wat" rows="2" placeholder="${left ? 'Type a message' : 'Pick a template to start the chat'}"${left ? '' : ' disabled'}></textarea>
        <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" id="wasr"${left ? '' : ' disabled'}>Saved replies</button>${aiOK() ? `<button class="btn sm" id="wasug"${left ? '' : ' disabled'}>🤖 Suggest reply</button>` : ''}<label class="btn sm${left ? '' : ' dis'}">🖼️ Picture<input type="file" id="wapic" accept="image/*" hidden${left ? '' : ' disabled'}></label><label class="btn sm${left ? '' : ' dis'}">${ic('link')}File<input type="file" id="waatt" hidden${left ? '' : ' disabled'}></label>${waLinked ? '' : '<button class="btn sm" id="watp">Template</button>'}<button class="btn pri sm" id="wasd"${left ? '' : ' disabled'} style="margin-left:auto">Send</button></div></div>` : ''}</div>`;
  })() : '<div class="wachat empty-chat"><p class="empty">Pick a chat.</p></div>';
  return `<div class="ph"><div><h1>WhatsApp</h1><p class="sub">Chats on the studio number${waLive ? '' : ' · not connected yet'}</p></div><div class="row">${waLive && can('waconv') ? `<button class="btn pri" id="wanew">${ic('plus')}New chat</button>` : ''}${A() === 'admin' ? `<button class="btn" id="walinkb">📱 ${waLinked ? 'Linked phone' : 'Link with QR code'}</button><button class="btn" id="wabcb">📢 Broadcast</button><button class="btn" id="waaib">🤖 AI assistant: ${{ off: 'off', draft: 'suggests', auto: 'answers' }[WAAI().mode] || 'off'}</button>` : ''}</div></div>
    ${waLive ? '' : `<div class="note mb">WhatsApp Business is not connected yet, so chats cannot arrive here. Until it is, every WhatsApp button opens WhatsApp on your phone. ${A() === 'admin' ? '<button class="btn sm" data-go="settings">Official connection</button>' : ''}</div>`}
    ${!cv ? waManyCard() : ''}${A() === 'admin' && !cv ? `<section class="card mb wado"><label for="wado"><b>Tell it what to do</b></label><div class="row" style="gap:6px;margin-top:6px;align-items:flex-start"><textarea id="wado" rows="2" style="flex:1;min-width:200px" placeholder="Send Happy New Year wishes to all my clients on 1 January">${esc(tabs.wado || '')}</textarea><button class="btn pri" id="wadogo">Go</button></div>
      <div class="row" style="gap:8px;margin-top:6px;align-items:center"><label class="btn sm">🖼️ Add a picture<input type="file" id="wadof" accept="image/*" hidden></label><span id="wadop" class="row" style="gap:8px;align-items:center"></span></div>
      <p class="hint" style="margin:6px 0 0">Or: “Tell clients we close at 6 pm” · “Answer my clients by yourself” · “Tell Ama her photos are ready”. It shows you the plan first.</p><div id="wadoout"></div></section>` : ''}
    <div class="wagrid${cv ? ' has' : ''}">${list}${chat}</div>`;
}
function waMsgHtml(list) {
  if (!list) return '';
  if (!list.length) return '<p class="empty">No messages yet.</p>';
  let day = '';
  return list.map(m => {
    const d = String(m.at).slice(0, 10), sep = d !== day ? `<div class="wday">${esc(dayLabel(d))}</div>` : ''; day = d;
    const media = m.media && m.media.id ? (['image', 'sticker'].includes(m.type) && !(m.status === 'failed' && !m.media.id) ? `<img class="wimg" data-wmid="${esc(m.media.id)}" alt="Photo">` : `<button class="btn sm" data-wmfile="${esc(m.media.id)}" data-wmname="${esc(m.media.name || m.type)}">📎 ${esc(m.media.name || m.type)}</button>`) : '';
    return `${sep}<div class="wb ${m.dir}"><div>${media}${m.body ? `<p>${esc(m.body)}</p>` : ''}${!media && m.type !== 'text' && m.type !== 'template' ? `<p class="hint" style="margin:0">${({ image: '🖼️ Picture', video: '🎬 Video', audio: '🎤 Voice note', document: '📄 File', sticker: 'Sticker' })[m.type] || m.type}: open it on your phone</p>` : ''}<small>${m.by && m.dir === 'out' ? esc(m.by.split(' ')[0]) + ' · ' : ''}${new Date(m.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} ${m.dir === 'out' ? tick(m.status) : ''}</small>${m.err ? `<small style="color:var(--red)">${esc(m.err)}</small>` : ''}</div></div>`;
  }).join('');
}
waView.after = async () => {
  const q = $('waq'); if (q) q.oninput = () => { tabs.waq = q.value; clearTimeout(q._t); q._t = setTimeout(() => { render(); const n = $('waq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
  const ab = $('waaib'); if (ab) ab.onclick = waAiSheet;
  document.querySelectorAll('[data-wastart]').forEach(b => { b.onclick = async () => { const x = M.get(b.dataset.wastart); if (!x || !await ask(`Start sending to ${x.chats.length.toLocaleString('en-GB')} people?`, 'Start')) return; M.save('campaign', x.id, { status: 'Scheduled', when: new Date().toISOString(), note: '' }); toast('On its way', 'ok'); render(); }; });
  document.querySelectorAll('[data-wastop]').forEach(b => b.onclick = async () => { if (!await ask('Stop sending? Whoever already got the message keeps it; nobody else gets it.', 'Stop')) return; b.disabled = true; try { const r = await waApi({ a: 'walink', do: 'stop', id: b.dataset.wastop }); toast(`Stopped. ${r.n} not sent.`, 'ok'); await store.sync(); render(); } catch (e) { toast(e.message, 'error'); b.disabled = false; } });
  if ($('wachk')) waCheckCard();
  const wc = $('wact'); if (wc) waPeople(wc, String(tabs.waq || '').trim().toLowerCase());
  const nb = $('wanew'); if (nb) nb.onclick = waNewChat;
  const bb = $('wabcb'); if (bb) bb.onclick = () => bcSheet();
  const lb = $('walinkb'); if (lb) lb.onclick = waLinkSheet;
  waDoWire();
  const cv = arg ? M.get(arg) : null; if (!cv) return;
  const box = $('wamsgs');
  const paint = () => { if (!$('wamsgs')) return; box.innerHTML = waMsgHtml(waMsgCache[cv.id]); box.scrollTop = box.scrollHeight; wireMedia(box); };
  paint();
  waMsgs(cv.id).then(paint).catch(e => { box.innerHTML = `<p class="empty">${esc(e.message)}</p>`; });
  if (+cv.unread && waLive) waApi({ a: 'waread', conv: cv.id }).catch(() => M.save('waconv', cv.id, { unread: 0 }));
  const sg = $('wasg'); if (sg) sg.onchange = () => { const to = sg.value; M.save('waconv', cv.id, { assigned: to }); if (to && to !== store.me.name) M.notify([to], `WhatsApp chat given to you: ${convName(cv)}`, cv.id, 'wa'); toast(to ? 'Assigned to ' + to : 'Not assigned', 'ok'); };
  const ln = $('walink'); if (ln) ln.onclick = () => pickClient(c => { M.save('waconv', cv.id, { client: c.id, own: false }); toast('Linked to ' + c.name, 'ok'); render(); });
  const nw = $('wanewc'); if (nw) nw.onclick = () => { const id = M.add('client', { name: convName(cv), phone: cv.phone, wa: '', ctype: 'Individual', source: 'WhatsApp', active: 'Active' }); M.save('waconv', cv.id, { client: id, own: false }); toast('Added to Clients', 'ok'); render(); };
  const num = String(cv.phone || '').replace(/\D/g, '');
  const after = () => { waMsgs(cv.id).then(paint); };
  const sd = $('wasd'), ta = $('wat');
  if (sd) sd.onclick = async () => { const t = ta.value.trim(); if (!t) return; sd.disabled = true; try { await waApi({ a: 'wasend', to: num, text: t }); ta.value = ''; after(); } catch (e) { toast(e.message, 'error'); } sd.disabled = false; };
  if (ta) ta.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) sd.click(); };
  [$('waatt'), $('wapic')].forEach(at => { if (at) at.onchange = () => { const f = at.files[0]; at.value = ''; if (f) waFileSheet(f, num, ta.value.trim(), () => { if ($('wat')) $('wat').value = ''; after(); }); }; });
  const sr = $('wasr'); if (sr) sr.onclick = () => savedReplies(t => { ta.value = t; ta.focus(); }, cv);
  const pv = $('wapriv'); if (pv) pv.onclick = async () => {
    if (!await ask('Make this chat private? For family and friends: the messages kept here are deleted for good, new ones are not kept, and the AI never answers. WhatsApp on your phone is not touched.', 'Make private')) return;
    try { await publicApi({ a: 'wapriv', conv: cv.id, tok: await token() }); await store.sync(); toast('This chat is private now', 'ok'); go('whatsapp'); } catch (e) { toast(e.message, 'error'); } };
  const nk = $('waneedok'); if (nk) nk.onclick = () => { M.save('waconv', cv.id, { needs: '', draft: '' }); render(); };
  const sw = $('waaisw'); if (sw) sw.onclick = () => { const q = waAiQuiet(cv); M.save('waconv', cv.id, q ? { aiOff: false, aiUntil: '' } : { aiOff: true }); toast(q ? 'The AI is back in this chat' : 'The AI is paused in this chat', 'ok'); render(); };
  const dr = $('wadr'); if (dr) dr.onclick = () => { if (!ta) return toast('WhatsApp is not connected yet', 'error'); ta.value = cv.draft; ta.focus(); };
  const sug = $('wasug'); if (sug) sug.onclick = async () => { sug.disabled = true; const l = sug.textContent; sug.textContent = '🤖 Writing…'; try { const r = await waAiAsk(replyChat(await waMsgs(cv.id)), convName(cv).split(' ')[0]); if ($('wat')) { $('wat').value = r.draft || r.reply; $('wat').focus(); } if (r.handover) toast(r.why); } catch (e) { toast(e.message, 'error'); } sug.textContent = l; sug.disabled = false; };
  const tp = $('watp'); if (tp) tp.onclick = () => waSendSheet(num, ta ? ta.value : '', {});
};
function wireMedia(root) {
  root.querySelectorAll('[data-wmid]').forEach(img => waMediaUrl(img.dataset.wmid).then(u => { img.src = u; img.onclick = () => window.open(u, '_blank'); }, () => { img.replaceWith(Object.assign(document.createElement('small'), { textContent: '(photo no longer available)' })); }));
  root.querySelectorAll('[data-wmfile]').forEach(b => b.onclick = async () => { try { const u = await waMediaUrl(b.dataset.wmfile); const a = Object.assign(document.createElement('a'), { href: u, download: b.dataset.wmname }); a.click(); } catch (e) { toast(e.message, 'error'); } });
}
function pickClient(done) {
  open(`<div class="sh"><h2>Link to a client</h2><button class="x" data-close aria-label="Close">×</button></div><input id="pcq" placeholder="Search by name or phone" style="width:100%;margin-bottom:8px"><div class="list" id="pcl"></div>`, sh => {
    wire(sh);
    const draw = () => { const q = $('pcq').value.toLowerCase(); $('pcl').innerHTML = M.L('client').filter(c => !q || `${c.name} ${c.phone} ${c.wa || ''}`.toLowerCase().includes(q)).slice(0, 40).map(c => `<button class="li" data-pc="${c.id}"><div class="m"><b>${esc(c.name)}</b><small>${esc(c.phone || '')}</small></div></button>`).join(''); $('pcl').querySelectorAll('[data-pc]').forEach(b => b.onclick = () => { close(); done(M.get(b.dataset.pc)); }); };
    $('pcq').oninput = draw; draw();
  });
}
/** Saved replies: the studio's own list (Settings → WhatsApp) plus the message wording already in the app. */
function savedReplies(use, cv) {
  const c = cv && cv.client && M.get(cv.client), first = c ? firstName(c).split(' ')[0] : (cv && cv.name ? cv.name.split(' ')[0] : '');
  const own = ((store.settings.system || {}).wa || {}).replies || [];
  open(`<div class="sh"><h2>Saved replies</h2><button class="x" data-close aria-label="Close">×</button></div>
    ${own.length ? `<div class="list">${own.map((r, i) => `<button class="li" data-sr="${i}"><div class="m"><b>${esc(r.title)}</b><small style="white-space:normal">${esc(String(r.text).slice(0, 160))}</small></div></button>`).join('')}</div>` : `<p class="empty">No saved replies yet.${A() === 'admin' ? ' Add them under Settings → WhatsApp Business.' : ''}</p>`}`, sh => {
    wire(sh);
    sh.querySelectorAll('[data-sr]').forEach(b => b.onclick = () => { close(); use(fill(own[+b.dataset.sr].text, { name: first, studio: store.settings.business?.name || 'jOsei Media Hub' })); });
  });
}

/** Settings → WhatsApp Business: connection, automatic messages by template, staff alerts, saved replies. */
async function waCard() {
  const el = $('wab'); if (!el) return;
  const c = await waCfg(true), W = (store.settings.system || {}).wa || {}, adm = A() === 'admin';
  const save = async patch => { try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), wa: { ...((store.settings.system || {}).wa || {}), ...patch } } }); toast('Saved', 'ok'); waCard(); } catch (e) { toast(e.message, 'error'); } };
  const steps = `<ol class="steps">
      <li>In <a href="https://business.facebook.com" target="_blank" rel="noopener">Meta Business Suite</a>, open <b>WhatsApp Manager</b> and add your studio number to the WhatsApp Business Platform (Cloud API). <b>Note:</b> a number on the Cloud API stops working in the WhatsApp Business app on the phone, unless Meta offers "coexistence" for your number when you add it.</li>
      <li>In <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener">Meta for Developers</a>, create an app (type Business), add <b>WhatsApp</b>, and note the <b>Phone number ID</b> and <b>WhatsApp Business Account ID</b>.</li>
      <li>Under Business Settings → System users, make a system user with access to the app and the WhatsApp account, and generate a <b>permanent token</b> with <i>whatsapp_business_messaging</i> and <i>whatsapp_business_management</i>.</li>
      <li>Save these as Supabase secrets (Project → Edge Functions → Secrets), never in a chat: <code>WA_TOKEN</code>, <code>WA_PHONE_ID</code>, <code>WA_WABA_ID</code>, and the app's <b>App secret</b> (App settings → Basic) as <code>WA_APP_SECRET</code>.</li>
      <li>In the app's WhatsApp → Configuration, set the webhook to the address below with the verify token below, and subscribe to <b>messages</b> and, if the number also stays on your phone, <b>smb_message_echoes</b> (so the AI keeps quiet when you answer from the phone).</li>
      <li>In WhatsApp Manager → Message templates, create the templates you want for reminders (category Utility) and offers (Marketing). Meta approves them, usually within a day.</li></ol>`;
  const hook = adm && c.url ? `<div class="form" style="margin-top:8px"><label class="fld wide"><span>Webhook address (callback URL)</span><input readonly value="${esc(c.url)}"></label><label class="fld wide"><span>Verify token</span><input readonly value="${esc(c.verify || '')}"></label></div>` : '';
  if (c.link) { el.innerHTML = `<p>${chip(c.on ? 'c-green' : 'c-amber', c.on ? 'Linked by QR code' : 'QR link: PC is off')} Manage it on the WhatsApp page. Automatic reminders keep going by SMS.</p>${adm ? `<details><summary>Move to the official connection</summary>${steps + hook}</details>` : ''}`; return; }
  if (!c.on) { el.innerHTML = `<p>${chip('c-grey', 'Not connected')} Until it is, every WhatsApp button opens WhatsApp on the phone, as now.</p>${adm ? steps + hook : ''}`; return; }
  const tpls = await waTpls();
  const tSel = (id, cur) => `<select data-wt="${id}" style="width:auto;max-width:220px"${adm ? '' : ' disabled'}><option value="">${id === 'staff' ? 'Off' : 'SMS (as now)'}</option>${tpls.map(t => `<option value="${esc(t.name + '|' + t.lang)}"${cur && cur.tpl === t.name && (cur.lang || 'en') === t.lang ? ' selected' : ''}>${esc(t.name)} (${esc(t.lang)})</option>`).join('')}</select>`;
  const pSel = (id, cur) => { const t = cur && tpls.find(x => x.name === cur.tpl && x.lang === (cur.lang || 'en')); const n = t ? waTplCount(t.body) : 0; return n ? `<div class="row" style="gap:4px;flex-wrap:wrap;margin-top:4px">${Array.from({ length: n }, (_, k) => `<label style="font-size:12px">{{${k + 1}}} <select data-wp="${id}:${k}" style="width:auto"${adm ? '' : ' disabled'}>${WA_VARS.map(([v, l]) => `<option value="${v}"${((cur.params || [])[k] || ['name', 'message', 'link', 'business'][k]) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div>` : ''; };
  const auto = W.auto || {}, replies = W.replies || [];
  el.innerHTML = `<p>${chip('c-green', 'Connected')} ${esc(c.number || '')}${c.hook ? '' : ' · <b>incoming messages are off until WA_APP_SECRET is set</b>'}</p>
    <details class="mb"><summary>Webhook details</summary>${hook}</details>
    <h3 class="mb">Automatic messages by WhatsApp</h3><p class="sub mb">Each reminder you switched on under Automatic reminders goes by SMS unless you pick an approved template here. If WhatsApp fails, it goes by SMS. Clients who wrote STOP never get WhatsApp messages.</p>
    <div class="list">${WA_AUTO.map(([k, l]) => `<div class="li"><div class="m"><b>${esc(l)}</b>${pSel(k, auto[k])}</div>${tSel(k, auto[k])}</div>`).join('')}
      <div class="li"><div class="m"><b>Staff alerts</b><small style="white-space:normal">Team notifications by WhatsApp, for people who turn it on under My notifications. Needs a Utility template with {{1}} name and {{2}} message.</small>${pSel('staff', W.staff)}</div>${tSel('staff', W.staff)}</div></div>
    <h3 class="mb" style="margin-top:14px">Saved replies</h3><p class="sub mb">Quick answers for the chat. {name} becomes the client's first name, {studio} the studio name.</p>
    <div class="list" id="wars">${replies.map((r, i) => `<div class="li"><div class="m"><b>${esc(r.title)}</b><small style="white-space:normal">${esc(r.text)}</small></div>${adm ? `<button class="btn sm" data-rdel="${i}">Remove</button>` : ''}</div>`).join('') || '<p class="empty">None yet.</p>'}</div>
    ${adm ? `<div class="form" style="margin-top:8px"><label class="fld"><span>Title</span><input id="rnt" placeholder="e.g. Prices"></label><label class="fld wide"><span>Reply</span><textarea id="rnx" rows="3" placeholder="Hello {name}, here are our prices…"></textarea></label><button class="btn sm" id="radd">Add saved reply</button></div>` : ''}`;
  el.querySelectorAll('[data-wt]').forEach(s => s.onchange = () => { const [tpl, lang] = s.value.split('|'); const id = s.dataset.wt, v = tpl ? { tpl, lang, params: [] } : null; if (id === 'staff') save({ staff: v || {} }); else save({ auto: { ...auto, [id]: v || {} } }); });
  el.querySelectorAll('[data-wp]').forEach(s => s.onchange = () => { const [id, k] = s.dataset.wp.split(':'); const cur = id === 'staff' ? { ...(W.staff || {}) } : { ...(auto[id] || {}) }; const p = [...(cur.params || [])]; p[+k] = s.value; for (let i = 0; i < p.length; i++) p[i] = p[i] || ['name', 'message', 'link', 'business'][i]; cur.params = p; if (id === 'staff') save({ staff: cur }); else save({ auto: { ...auto, [id]: cur } }); });
  el.querySelectorAll('[data-rdel]').forEach(b => b.onclick = () => save({ replies: replies.filter((_, i) => i !== +b.dataset.rdel) }));
  const ra = $('radd'); if (ra) ra.onclick = () => { const t = $('rnt').value.trim(), x = $('rnx').value.trim(); if (!t || !x) return toast('Give the reply a title and text.', 'error'); save({ replies: [...replies, { title: t, text: x }] }); };
}


/* ==========================================================
   Business at a glance (dashboard) and the business report (any period, PDF and Excel)
   ========================================================== */
const glanceData = () => ({
  bookings: M.L('booking'), jobs: M.L('job'), tasks: M.L('task'), staff: store.staff.filter(s => s.active).map(s => s.name),
  equipment: M.L('equipment'), checkouts: M.L('checkout'), maints: M.L('maint'), cards: M.L('card'), moves: M.L('move'),
  galleries: M.L('gallery'), gstats: M.L('gstat'), wstats: M.L('wstat'), clients: M.L('client'), waconvs: M.L('waconv'),
  followups: M.L('followup'), reviews: M.L('review'), payments: money() ? M.L('payment') : [], expenses: money() ? M.L('expense') : [],
});
function glanceCard() {
  if (A() === 'staff' && !Object.keys(PM()).length) return '';
  const tiles = glance(glanceData(), today()).filter(x => areaOK(x.go) && (x.k !== 'web' || navOK(NAV.find(n => n[0] === 'web') || [])));
  return `<section class="card mb"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">Business at a glance</h2>${A() !== 'staff' ? `<button class="more" data-go="breport">Reports and exports →</button>` : ''}</div>
    <div class="glance">${tiles.map(x => `<button class="gl" data-go="${x.go}"><small>${esc(x.title)}</small><b>${esc(String(x.main[0]))}</b><span>${esc(x.main[1])}</span>
      <ul>${x.more.map(([v, l, c]) => `<li${c ? ` class="${c}"` : ''}><b>${esc(String(v))}</b> ${esc(l)}</li>`).join('')}</ul></button>`).join('')}</div></section>`;
}
const PERIODS = [['day', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This week'], ['lastweek', 'Last week'], ['month', 'This month'], ['lastmonth', 'Last month'], ['year', 'This year'], ['custom', 'Custom']];
const reportNow = () => {
  const r = tabs.br || { k: 'month' };
  const [from, to, label] = periodOf(r.k, today(), r.from, r.to);
  const S = periodReport(glanceData(), from, to, { money: money(), clientName: id => (M.get(id) || {}).name || '' });
  return { r, from, to, label, S };
};
function bReport() {
  if (A() === 'staff' && !Object.keys(PM()).length) return noRole();
  const { r, from, to, label, S } = reportNow();
  return `<div class="ph"><div><h1>Business report</h1><p class="sub">${esc(label)}: ${esc(dayLabel(from))}${from !== to ? ' to ' + esc(dayLabel(to)) : ''}</p></div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="brpdf">${ic('print')}PDF</button><button class="btn" id="brxl">${ic('inv')}Excel</button></div></div>
    <section class="card mb"><div class="seg" role="group" style="flex-wrap:wrap">${PERIODS.map(([k, l]) => `<button data-brk="${k}" aria-pressed="${r.k === k}">${l}</button>`).join('')}</div>
      ${r.k === 'custom' ? `<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><label class="fld"><span>From</span><input type="date" id="brf" value="${esc(from)}"></label><label class="fld"><span>To</span><input type="date" id="brt" value="${esc(to)}"></label></div>` : ''}</section>
    <div class="grid g2 mb">${S.map(s => card(esc(s.title), `<dl class="kv">${s.rows.map(([l, v, k]) => `<dt>${esc(l)}</dt><dd>${k === 'money' ? fmt(v) : esc(String(v))}</dd>`).join('')}</dl>
      ${s.table && s.table.rows.length ? `<details style="margin-top:8px"><summary>${s.table.rows.length} ${s.title === 'Events' ? 'events' : 'payments'}</summary><div class="tw"><table><thead><tr>${s.table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(row => `<tr style="cursor:auto">${row.map(c => `<td>${typeof c === 'number' ? fmt(c) : esc(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : ''}`)).join('')}</div>
    ${money() ? `<p class="hint">Money figures need the money permission, so they only appear for people whose role includes money. For tax and the accountant, use Reports → Accountant export.</p>` : ''}`;
}
bReport.after = () => {
  document.querySelectorAll('[data-brk]').forEach(b => b.onclick = () => { tabs.br = { ...(tabs.br || {}), k: b.dataset.brk }; render(); });
  const f = $('brf'), t = $('brt');
  if (f) f.onchange = () => { tabs.br = { ...tabs.br, from: f.value }; render(); };
  if (t) t.onchange = () => { tabs.br = { ...tabs.br, to: t.value }; render(); };
  const name = () => { const { from, to } = reportNow(); return `jOsei Studio report ${from}${from !== to ? ' to ' + to : ''}`; };
  $('brpdf').onclick = () => {
    const { from, to, label, S } = reportNow(), biz = store.settings.business || {};
    const cell = (v, k) => k === 'money' ? fmt(v) : esc(String(v));
    printDoc(`<div class="doc rep"><div class="dh"><div><h1>${esc(biz.name || 'jOsei Media Hub')}</h1><p>Business report · ${esc(label)}</p></div><div style="text-align:right"><b>${esc(dayLabel(from))}${from !== to ? ' – ' + esc(dayLabel(to)) : ''}</b><p>Made ${esc(dayLabel(today()))} by ${esc(store.me.name)}</p></div></div>
      ${S.map(s => `<h2>${esc(s.title)}</h2><table class="kvt">${s.rows.map(([l, v, k]) => `<tr><td>${esc(l)}</td><td>${cell(v, k)}</td></tr>`).join('')}</table>
      ${s.table && s.table.rows.length ? `<table class="dt"><thead><tr>${s.table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(row => `<tr>${row.map(c => `<td>${typeof c === 'number' ? fmt(c) : esc(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}`).join('')}</div>`, name());
  };
  $('brxl').onclick = () => {
    const { from, to, label, S } = reportNow();
    const sum = [[`Business report: ${label}`], [`${from} to ${to}`], []], bold = [0];
    S.forEach(s => { bold.push(sum.length); sum.push([s.title]); s.rows.forEach(([l, v]) => sum.push([l.trim(), typeof v === 'number' ? v : String(v)])); sum.push([]); });
    const sheets = [{ name: 'Summary', rows: sum, bold, widths: [40, 16] }];
    S.filter(s => s.table && s.table.rows.length).forEach(s => sheets.push({ name: s.title === 'Events' ? 'Events' : 'Payments', rows: [s.table.head, ...s.table.rows], bold: [0], widths: s.table.head.map((h, i) => i === 2 ? 30 : 14) }));
    downloadXlsx(sheets, name());
  };
};

/* ---------- galleries (Pixo-style, photos live in George's Google Drive) ---------- */
const driveOn = () => !!(store.settings.drive && store.settings.drive.connected);
// On the live site, gallery links go through a small share page (g/<slug>/) so WhatsApp's preview shows the cover photo.
const galLink = g => /\.github\.io$/.test(location.hostname) && /^[a-z0-9-]{3,80}$/i.test(g.slug || '') ? location.origin + location.pathname.replace(/[^/]*$/, '') + 'g/' + g.slug + '/' : publicLink('g', g.slug);
const gstat = g => (store.get('gs-' + g.id) || {});
const favCount = st => Object.values(st.fav || {}).reduce((n, p) => n + (p.ids || []).length, 0);
/** A client's photo selection counts as sent until the studio reopens it. */
const selIsSent = (g, p) => !!(p && p.sent && !((g.reopen || {})[p.vid] > p.sent));
const selWaiting = g => g.sel === 'Yes' ? Object.entries(gstat(g).fav || {}).filter(([vid, p]) => selIsSent(g, { ...p, vid }) && !((g.selDone || {})[vid] >= p.sent)).length : 0;
/** A gallery file's picture: videos show their poster still, with a play badge and the length. */
const vLen = s => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');
const fImg = (f, w = 400) => (f.v ? `${tImg(f.po || f.id, w)}<b class="vbadge">▶ ${vLen(f.dur)}${f.pv ? '' : ' · no preview'}</b>` : tImg(f.id, w));
const tImg = (id, w = 400, cls = '') => `<img${cls ? ` class="${cls}"` : ''} loading="lazy" alt="" src="${thumb(id, w)}" onerror="this.onerror=null;this.src='https://drive.google.com/thumbnail?id=${id}&sz=w${w}'">`;
/** Selection galleries: short how-to steps added under the link in the message to the client. */
const SEL_FOR = { album: 'your album', edit: 'editing', prints: 'prints and frames', all: 'your album and editing' };
function selGuideMsg(g) {
  if (g.sel !== 'Yes') return '';
  const max = +g.selMax || 0, min = +g.selMin || 0, extra = +g.selExtra || 0;
  const rules = [max ? `${max} photos are included${extra ? ` (each extra photo is ${fmt(extra)})` : ' (you can choose up to ' + max + ')'}` : '', min ? `please choose at least ${min}` : '', g.selDue ? `please send it by ${dayLabel(g.selDue, true)}` : ''].filter(Boolean);
  const steps = [
    `Please choose the photos for ${SEL_FOR[g.selFor] || 'your album'}:`,
    `1. Open the link${g.pin ? ', type the password' : ''} and enter your name and phone number.`,
    '2. Tap the ♥ on each photo you want. Tap a photo to see it big.',
    g.fnotes !== 'No' ? '3. Want a change on a photo (e.g. "remove the person behind")? Open it and tap the note icon.' : '',
    `${g.fnotes !== 'No' ? 4 : 3}. Tap "Chosen" to check your list, then tap "Send my selection". After sending, the list is locked so we can start work.`,
  ].filter(Boolean);
  return steps.join('\n') + (rules.length ? '\n\n' + rules.map(r => r[0].toUpperCase() + r.slice(1)).join('. ') + '.' : '');
}
function galShare(g) {
  const c = M.client(g.client); if (!c) return '';
  return M.wa(c, M.sign(`Hello ${(c.nick || c.name || '').split(' ')[0]}, your photos are ready! 🎉\n\n${g.title}\n${galLink(g)}${g.pin ? `\n\nPassword: ${g.pin}` : ''}\n\n${selGuideMsg(g) || 'Tap a photo to see it big, and the heart to mark your favourites.'}`));
}
/* Named gallery presets (Pixsilos-style): design + protection + download + selection settings, reused. */
const PRESET_KEYS = ['cstyle', 'font', 'theme', 'grid', 'focus', 'showdate', 'wm', 'wmText', 'wmPos', 'reg', 'regq', 'otp', 'faces', 'lock', 'dl', 'sizes', 'favs', 'fnotes', 'flimit', 'ask', 'shop', 'slide', 'social', 'creel', 'sel', 'selFor', 'selMax', 'selMin', 'selExtra', 'dprice', 'dall', 'music', 'book'];
const gPresets = () => ((store.settings.system || {}).gpresets || []).filter(p => p && p.name);
/** Photos for look previews: this gallery's, then other galleries', then random stand-ins. */
function samplePhotos(g) {
  const seen = new Set(), out = [];
  const add = f => { if (f && f.id && !seen.has(f.id) && out.length < 8) { seen.add(f.id); out.push({ src: thumb(f.id, 480), r: f.w && f.h ? +(f.w / f.h).toFixed(3) : 1.5 }); } };
  if (g) { if (g.cover) add({ id: g.cover, ...(galleryFiles(g).find(f => f.id === g.cover) || {}) }); photoFiles(g).forEach(add); }
  if (out.length < 8) M.L('gallery').filter(x => x !== g).sort((x, y) => String(y.code).localeCompare(String(x.code))).forEach(x => photoFiles(x).slice(0, 3).forEach(add));
  return out.length >= 4 ? out : [...out, ...randomPhotos(8 - out.length)];
}
function presetPick(then, g) {
  loadThemeFonts();
  const ph = samplePhotos(g), mine = gPresets(), title = (g && g.title) || 'Your gallery';
  const card = (attr, name, about, values, extra = '') => `<button ${attr}>${themeMock(values, ph, title)}<span>${esc(name)}</span><small>${esc(about)}</small>${extra}</button>`;
  open(`<div class="sh"><h2>Choose a preset</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">Each preset sets the look and the gallery settings in one go. The pictures show your own photos where you have some, otherwise stand-in photos.</p>
    <div class="gthm big">${mine.length ? '<h3>Your presets</h3>' + mine.map((p, i) => card(`data-pp="${i}"`, p.name, Object.keys(p.values).length + ' settings' + (p.values.sel === 'Yes' ? ' · photo selection' : ''), p.values, A() === 'admin' ? `<span class="btn sm del pdel" role="button" data-pd="${i}">Delete</span>` : '')).join('') : ''}
      <h3>Pixieset and OurPixo looks</h3>${STARTER_PRESETS.map(p => card(`data-ps="${p.id}"`, p.name, p.about, p.values)).join('')}</div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    sh.querySelectorAll('[data-pp]').forEach(b => b.onclick = ev => { if (ev.target.closest('[data-pd]')) return; const p = gPresets()[+b.dataset.pp]; close(); then(p); });
    sh.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { const p = STARTER_PRESETS.find(x => x.id === b.dataset.ps); close(); then(p); });
    sh.querySelectorAll('[data-pd]').forEach(b => b.onclick = async ev => { ev.stopPropagation(); const p = gPresets()[+b.dataset.pd]; if (!await ask(`Delete the preset “${p.name}”?`)) return; await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), gpresets: gPresets().filter(x => x !== p) } }); close(); toast('Preset deleted'); });
  });
}
function galCard(g, i) {
  const n = galleryFiles(g).length, st = gstat(g), c = M.client(g.client), wa = galShare(g);
  const bg = g.cover ? `url("${thumb(g.cover, 800)}") center/cover` : ['linear-gradient(135deg,#4a0154,#c9a227)', 'linear-gradient(135deg,#1b2a4a,#6d1f7c)'][i % 2];
  const sw = selWaiting(g), fl = galleryFiles(g), mos = !g.cover && fl.length > 1 ? `<span class="gmos n${Math.min(4, fl.length)}">${fl.slice(0, 4).map(f => `<img loading="lazy" alt="" src="${thumb(f.id, 400)}">`).join('')}</span>` : '';
  const on = galSel.has(g.id);
  return `<article class="gcard${on ? ' picked' : ''}" data-row="gl" data-find="${esc([(c && c.name) || '', g.gfold || ''].join(' '))}"><button class="gpick" data-gpick="${esc(g.id)}" aria-pressed="${on}" aria-label="Select ${esc(g.title || 'gallery')}" title="Select">${ic('check')}</button><button class="dots" data-gmenu="${esc(g.id)}" aria-label="More options for ${esc(g.title || 'this gallery')}" title="More">⋯</button><button class="gimg" data-go="gal" data-arg="${g.id}" style="background:${esc(bg)}">${mos}<span>${esc(g.title || 'Untitled')}</span>${sw ? `<em class="gsel">📋 ${sw} selection${sw > 1 ? 's' : ''} to do</em>` : ''}</button>
    <div class="gmeta"><div><b>${esc(g.title || 'Untitled')} <em class="gkind${g.sel === 'Yes' ? ' sel' : ''}">${g.sel === 'Yes' ? 'Selection' : 'Delivery'}</em>${g.arch === 'Yes' ? ' ' + chip('c-grey', 'Archived') : ''}${g.pub === 'No' ? ' ' + chip('c-amber', 'Draft') : ''}</b><small>${esc([c && c.name, g.date && dayLabel(g.date)].filter(Boolean).join(' · '))}${g.gfold ? ` · <span class="gfl">${ic('archive')}${esc(g.gfold)}</span>` : ''}</small><small>${n} photo${n === 1 ? '' : 's'} · ${num(st.views)} view${num(st.views) === 1 ? '' : 's'}${favCount(st) ? ` · ♥ ${favCount(st)}` : ''}</small></div>
    <span class="row"><button class="btn sm" data-copy="${esc(galLink(g))}" title="Copy link" aria-label="Copy link">${ic('link')}</button>${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">Send</a>` : ''}</span></div></article>`;
}
function gallery() {
  const g = tabs.gl || 'all';
  const art = i => ['linear-gradient(135deg,#4a0154,#c9a227)', 'linear-gradient(135deg,#1b2a4a,#6d1f7c)', 'linear-gradient(135deg,#b10303,#4a0154)', 'linear-gradient(135deg,#6d1f7c,#2f5fd0)'][i % 4];
  const head = `<div class="ph"><div><h1>Gallery</h1><p class="sub">Client galleries stored in your Google Drive, and your public portfolio</p><div class="dq" id="dq"></div></div>
    <div class="row"><a class="btn" href="${publicLink('portfolio')}" target="_blank" rel="noopener">${ic('link')}View portfolio</a>${g === 'all' && can('gallery', true) ? `<button class="btn" id="gnewp">New from a preset</button>` : ''}${g === 'vr' ? (can('vr', true) ? `<button class="btn pri" data-new="vr">${ic('plus')}Film for review</button>` : '') : g === 'drop' ? (can('drop', true) ? `<button class="btn pri" data-new="drop">${ic('plus')}Upload link</button>` : '') : g === 'kit' ? (can('kit', true) ? `<button class="btn pri" data-new="kit">${ic('plus')}Brand kit</button>` : '') : g === 'albums' ? (can('album', true) ? `<button class="btn pri" data-new="album">${ic('plus')}Album</button>` : '') : g === 'pf' ? (can('pf', true) ? `<button class="btn pri" data-new="pf">${ic('plus')}Section</button>` : '') : can('gallery', true) ? `<button class="btn pri" id="gnew">${ic('plus')}New gallery</button>` : ''}</div></div>
    ${tabBar('gl', [['all', 'Galleries'], ['waiting', 'Waiting for a gallery'], ['vr', 'Film review'], ['drop', 'Upload links'], ['kit', 'Brand kits'], ['pf', 'Portfolio'], ['albums', 'Portfolio albums']], 'all')}`;
  if (g === 'drop' || g === 'kit') {
    const l = M.L(g).sort((a, b) => String(b._at || '').localeCompare(String(a._at || '')));
    const kb = n => n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
    const intro = g === 'drop' ? '<b>Let clients send you files.</b> <span class="sub">Logos, briefs, old photos or videos go straight into your Google Drive, in a folder called “Uploads · …”. Nobody needs an account.</span>'
      : '<b>One page with a client’s brand.</b> <span class="sub">Logos to download, colour codes to copy, fonts, approved photos and documents. Great for NGO partners and their designers.</span>';
    return head + `<div class="card mb note-card">${intro}</div><section class="card">${l.length ? `<div class="list">${l.map(x => { const link = publicLink(g === 'drop' ? 'up' : 'kit', x.id), c = M.clients.get(x.client), files = x.files || [];
      const wa = c ? M.wa(c, M.sign(g === 'drop' ? `Hello ${(c.nick || c.name || '').split(' ')[0]}, please send your files for ${x.title} here (no account needed):\n\n${link}${x.pin ? `\n\nPassword: ${x.pin}` : ''}` : `Hello ${(c.nick || c.name || '').split(' ')[0]}, here is the ${x.title} brand kit (logos, colours, fonts and approved photos):\n\n${link}${x.pin ? `\n\nPassword: ${x.pin}` : ''}`)) : '';
      return `<div class="li" style="flex-wrap:wrap"><span class="actv">${ic(g === 'drop' ? 'up' : 'gallery')}</span><div class="m"><b>${esc(x.title || x.code)}</b><small>${esc([x.code, c && c.name, g === 'drop' && `${files.length} file${files.length === 1 ? '' : 's'} received`, g === 'drop' && x.last && 'last ' + ago(x.last), x.status === 'Closed' && 'Closed'].filter(Boolean).join(' · '))}</small></div>
        <div class="r row">${x.folder ? `<a class="btn sm" href="${folderUrl(x.folder)}" target="_blank" rel="noopener">Drive</a>` : ''}<button class="btn sm" data-copy="${esc(link)}">${ic('link')}</button><a class="btn sm" href="${link}" target="_blank" rel="noopener">Open</a>${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">Send</a>` : ''}${can(g) ? `<button class="btn sm" data-edit="${x.id}">${ic('edit')}</button>` : ''}</div>
        ${files.length ? `<details style="flex-basis:100%;margin:6px 0 0 44px"><summary class="sub">See the files</summary><div class="list">${files.slice().reverse().slice(0, 100).map(f => `<div class="li"><div class="m"><b style="font-weight:500">${esc(f.name)}</b><small>${esc([f.by, kb(f.size || 0), f.at && ago(f.at)].filter(Boolean).join(' · '))}</small></div></div>`).join('')}</div></details>` : ''}</div>`; }).join('')}</div>` : `<p class="empty">Nothing here yet.</p>`}</section>`;
  }
  if (g === 'vr') {
    const l = M.L('vr').sort((a, b) => String(b._at || '').localeCompare(String(a._at || '')));
    const cls = { Draft: 'c-grey', 'In review': 'c-blue', 'Changes asked': 'c-amber', Approved: 'c-green' };
    return head + `<div class="card mb note-card"><b>Send a film for review.</b> <span class="sub">The client watches each cut, leaves notes at the exact second, and taps Approve when it's final. Paste the Drive or YouTube link of each new cut on a new line.</span></div>`
      + `<section class="card">${l.length ? `<div class="list">${l.map(x => { const n = (x.vnotes || []).filter(v => !v.done).length, cuts = String(x.cuts || '').split('\n').filter(s => s.trim()).length; return `<button class="li" data-open="${x.id}"><span class="actv">${ic('gallery')}</span><div class="m"><b>${esc(x.title || x.code)}</b><small>${esc([x.code, cname(x.client), cuts && `${cuts} cut${cuts > 1 ? 's' : ''}`, n && `${n} open note${n > 1 ? 's' : ''}`].filter(Boolean).join(' · '))}</small></div><div class="r">${chip(cls[x.status] || 'c-grey', x.status || 'In review')}</div></button>`; }).join('')}</div>` : '<p class="empty">No films sent for review yet.</p>'}</section>`;
  }
  if (g === 'pf') {
    const T = { intro: 'Top of the page', work: 'Work by sector', logos: 'Client logo wall', client: 'Client case studies', cards: 'More clients (cards)', film: 'Films', table: 'Projects table', person: 'Team', text: 'Text', approach: 'Approach, ethics and kit' };
    const all = M.L('pf').sort((a, b) => num(a.order) - num(b.order));
    const pic = x => { const l = String(x.photos || '').split('\n')[0] || x.logo || ''; return l.split('|')[0].trim().replace('/portfolio/canvas/', '/portfolio/canvas/t/').replace('/canvas/t/t/', '/canvas/t/'); };
    const groups = Object.keys(T).map(t => [t, all.filter(x => (x.type || 'text') === t)]).filter(([, l]) => l.length);
    return head + `<div class="card mb note-card"><b>This is your public portfolio page.</b> <span class="sub">Each section below is one part of it. Tap one to change its words or photos, hide it, or move it with “Order”. Photos: paste a Drive photo link (or any image link), then | and a caption, one per line.</span></div>`
      + (groups.length ? groups.map(([t, l]) => `<h2 class="sect2">${esc(T[t])} <small class="sub">${l.length}</small></h2><div class="list card mb">${l.map(x => `<div class="li" data-open="${x.id}" role="button" tabindex="0"><div class="av" style="background:${esc(coverBg(pic(x), 'var(--brandL)'))}">${pic(x) ? '' : initials(x.title)}</div><div class="m"><b>${esc(x.title || 'Untitled')}</b><small>${esc([x.label, (String(x.photos || '').split('\n').filter(Boolean).length || '') && String(x.photos).split('\n').filter(Boolean).length + ' photos', x.link && 'has a link'].filter(Boolean).join(' · '))}</small></div><div class="r">${x.show === 'No' ? chip('c-grey', 'Hidden') : ''}</div></div>`).join('')}</div>`).join('')
      : `<div class="card"><p class="empty">No portfolio sections yet. Tap “Section” to add one.</p></div>`);
  }
  if (g === 'albums') {
    const al = M.L('album').sort((a, b) => num(a.order) - num(b.order));
    return head + (al.length ? `<div class="grid g3 gg">${al.map((a, i) => `<article class="gcard"><button class="gimg" data-open="${a.id}" style="background:${esc(coverBg(a.cover, art(i)))}"><span>${esc(a.title)}</span></button>
      <div class="gmeta">${chip(a.show === 'No' ? 'c-grey' : 'c-green', a.show === 'No' ? 'Hidden' : 'On portfolio')}${a.link ? `<a class="btn sm" href="${esc(safeUrl(a.link))}" target="_blank" rel="noopener">Open</a>` : ''}</div></article>`).join('')}</div>`
      : `<div class="card"><p class="empty">No albums yet. Add one per category (Weddings, Kids, Funerals, NGO…) with a cover photo and a link. They show on your public portfolio page.</p></div>`);
  }
  const gals = M.L('gallery');
  if (g === 'waiting') {
    const has = new Set(gals.map(x => x.job));
    const w = M.L('job').filter(j => !j.link && !has.has(j.id) && !['Cancelled', 'Closed'].includes(j.status));
    return head + `<section class="card">${w.length ? `<div class="list">${w.map(j => { const b = M.booking(j.booking), c = M.clientOf(b); return `<div class="li"><div class="av">${initials(c && c.name)}</div><div class="m"><b>${esc(c ? c.name : j.code)}</b><small>${esc([j.code, b && b.service, b && b.sdate && dayLabel(b.sdate), j.status].filter(Boolean).join(' · '))}</small></div><div class="r">${can('gallery', true) ? `<button class="btn sm pri" data-new="gallery" data-preset='${esc(JSON.stringify({ job: j.id, client: c ? c.id : '', title: c ? c.name : '', date: (b && b.sdate) || '' }))}'>${ic('plus')}Gallery</button>` : ''}</div></div>`; }).join('')}</div>` : '<p class="empty">Every job has its gallery.</p>'}</section>`;
  }
  gals.sort((a, b) => String(b.date || b._at).localeCompare(String(a.date || a._at)));
  const arch = gals.filter(x => x.arch === 'Yes'); for (const x of arch) gals.splice(gals.indexOf(x), 1);
  const old = M.L('job').filter(j => j.link).map(j => ({ j, b: M.booking(j.booking) })).sort((a, b) => String((b.b && b.b.sdate) || b.j._at).localeCompare(String((a.b && a.b.sdate) || a.j._at)));
  const banner = driveOn() ? '' : `<div class="card mb note-card"><b>Connect Google Drive to upload photos.</b> <span class="sub">Photos go into your Drive (2 TB), in a folder called “jOsei Studio Galleries”.</span>${A() === 'admin' ? ` <button class="btn sm pri" data-go="settings">Set up Drive</button>` : ' Ask George to connect it under Settings.'}</div>`;
  const folds = galFolders(), fcur = tabs.gf ? decodeURIComponent(tabs.gf) : '';
  const fshow0 = fcur === '-' ? gals.filter(x => !x.gfold) : fcur ? gals.filter(x => x.gfold === fcur) : gals;
  const nDraft = gals.filter(x => x.pub === 'No').length, gst = nDraft ? tabs.gst || '' : '';
  const fshow = gst === 'draft' ? fshow0.filter(x => x.pub === 'No') : gst === 'pub' ? fshow0.filter(x => x.pub !== 'No') : fshow0;
  const sbar = nDraft ? `<div class="row mb" role="group" aria-label="Status" style="gap:6px"><span class="hint">Status</span><button class="chip${!gst ? ' on' : ''}" data-tab="gst:">All</button><button class="chip${gst === 'pub' ? ' on' : ''}" data-tab="gst:pub">Published</button><button class="chip${gst === 'draft' ? ' on' : ''}" data-tab="gst:draft">Drafts <small>${nDraft}</small></button></div>` : '';
  for (const id of [...galSel]) if (!M.get(id)) galSel.delete(id);
  const fbar = folds.length ? `<div class="gfolds" role="group" aria-label="Folders"><button data-tab="gf:" aria-pressed="${!fcur}">All <small>${gals.length}</small></button>${folds.map(([n, k]) => `<button data-tab="gf:${encodeURIComponent(n)}" aria-pressed="${fcur === n}">${ic('archive')}${esc(n)} <small>${k}</small></button>`).join('')}<button data-tab="gf:-" aria-pressed="${fcur === '-'}">Not in a folder <small>${gals.filter(x => !x.gfold).length}</small></button>${fcur && fcur !== '-' && can('gallery') ? `<span class="gfact"><button class="more" id="gfren">Rename folder</button><button class="more" id="gfdel">Remove folder</button></span>` : ''}</div>` : '';
  const bulk = galSel.size ? `<div class="gbulk" role="region" aria-label="Selected galleries"><b>${galSel.size} selected</b><button class="btn sm" id="gbsall">Select all ${fshow.length}</button>${can('gallery') ? `<button class="btn sm" id="gbmove">${ic('archive')}Move to folder</button><button class="btn sm" id="gbarch">Archive</button><button class="btn sm del" id="gbdel">${ic('trash')}Move to trash</button>` : ''}<button class="btn sm" id="gbclr">Clear</button></div>` : '';
  return head + banner + filt('gl', 'Search galleries by title or client…') + fbar + sbar + bulk
    + (fshow.length ? `<div class="grid g3 gg mb">${fshow.map(galCard).join('')}</div>` : gals.length ? `<div class="card mb"><p class="empty">No galleries in this folder.</p></div>` : `<div class="card mb"><p class="empty">No galleries yet. Tap “New gallery”, add the photos, then send the link to the client. They see a cover, the photos in a grid, can heart favourites and download.</p></div>`)
    + (arch.length ? `<details class="mb"><summary class="sect2" style="cursor:pointer">Archived galleries <small class="sub">${arch.length}</small></summary><div class="grid g3 gg" style="margin-top:10px">${arch.map(galCard).join('')}</div></details>` : '')
    + (old.length ? `<h2 class="sect2">Older delivery links (Pixo, Drive, WeTransfer)</h2><div class="grid g3">${old.map(({ j, b }, i) => {
      const c = b && M.clientOf(b), title = j.gtitle || (c ? c.name : j.code);
      const wa = c ? M.wa(c, M.sign(`Hello ${(c.nick || c.name || '').split(' ')[0]}, your ${(b && b.service) || 'photos'} gallery is ready 🎉\n\n${j.link}`)) : '';
      return `<article class="gcard" data-row="gl"><a class="gimg" href="${esc(safeUrl(j.link))}" target="_blank" rel="noopener" style="background:${esc(coverBg(j.cover, art(i)))}"><span>${esc(title)}</span></a>
      <div class="gmeta"><div><b>${esc(title)}</b><small>${esc(b && b.sdate ? dayLabel(b.sdate) : '')}${j.files ? ' · ' + num(j.files) + ' files' : ''}</small></div>
      <span class="row"><button class="btn sm" data-go="job" data-arg="${j.id}">Job</button>${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">Share</a>` : ''}</span></div></article>`; }).join('')}</div>` : '');
}
/* Drive space meter (like Pixieset's "2.38 GB of 3 GB used"), checked at most every 10 minutes. */
let dqCache = null;
async function dqPaint() {
  const el = $('dq'); if (!el || !driveOn()) return;
  const show = q => { const gb = b => (b / 1073741824).toFixed(b < 1e10 ? 2 : 1) + ' GB', pct = q.limit ? Math.min(100, q.used / q.limit * 100) : 0; el.innerHTML = `<span class="dqb${pct > 90 ? ' bad' : pct > 75 ? ' warn' : ''}"><i style="width:${pct.toFixed(1)}%"></i></span><small>${gb(q.used)}${q.limit ? ` of ${gb(q.limit)}` : ''} used in Google Drive${pct > 90 ? ' · almost full' : ''}</small>`; };
  if (dqCache && Date.now() - dqCache.at < 600000) return show(dqCache);
  try { dqCache = { ...(await driveQuota(store)), at: Date.now() }; if ($('dq')) show(dqCache); } catch { /* not connected or offline: no meter */ }
}
gallery.after = () => { dqPaint(); galAfter(); };
const galAfter = () => document.querySelectorAll('[data-copy]').forEach(b => b.onclick = e => { e.stopPropagation(); navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Gallery link copied', 'ok'), () => askText('Gallery link', b.dataset.copy)); });

{ const ga = gallery.after; gallery.after = () => { ga(); const b = $('gnewp'); if (b) b.onclick = () => presetPick(p => edit('gallery', null, { ...p.values })); document.querySelectorAll('[data-gmenu]').forEach(d => d.onclick = e => { e.stopPropagation(); galMenu(d, d.dataset.gmenu); }); const n = $('gnew'); if (n) n.onclick = newGallery;
  document.querySelectorAll('[data-gpick]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.gpick; if (galSel.has(id)) galSel.delete(id); else galSel.add(id); render(); });
  const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
  const picked = () => [...galSel].map(id => M.get(id)).filter(Boolean);
  on('gbclr', () => { galSel.clear(); render(); });
  on('gbsall', () => { document.querySelectorAll('[data-gpick]').forEach(b => galSel.add(b.dataset.gpick)); render(); });
  on('gbmove', () => galMoveTo(picked()));
  on('gbarch', () => { const l = picked(); l.forEach(g => M.save('gallery', g.id, { arch: 'Yes' })); galSel.clear(); toast(`Archived ${l.length} galler${l.length === 1 ? 'y' : 'ies'}`, 'ok'); });
  on('gbdel', async () => { const l = picked(); if (!await ask(`Move ${l.length} galler${l.length === 1 ? 'y' : 'ies'} to the trash? Client links stop working and the photos go to your Google Drive bin (you can restore them there for 30 days).`)) return; l.forEach(g => { M.remove(g.id); if (g.folder) trashFile(store, g.folder).catch(() => {}); }); galSel.clear(); toast('Moved to trash', 'ok'); });
  const cur = tabs.gf ? decodeURIComponent(tabs.gf) : '';
  on('gfren', async () => { const nn = (await askText('New name for the folder', cur) || '').trim().slice(0, 40); if (!nn || nn === cur) return; M.L('gallery').filter(g => g.gfold === cur).forEach(g => M.save('gallery', g.id, { gfold: nn })); tabs.gf = encodeURIComponent(nn); toast('Folder renamed', 'ok'); });
  on('gfdel', async () => { if (!await ask(`Remove the folder “${cur}”? The galleries in it stay, they just won't be in a folder.`)) return; M.L('gallery').filter(g => g.gfold === cur).forEach(g => M.save('gallery', g.id, { gfold: '' })); tabs.gf = ''; toast('Folder removed', 'ok'); });
}; }
/* Pixieset-style selection and folders */
function galFolders() { const m = new Map(); M.L('gallery').filter(g => g.arch !== 'Yes' && g.gfold).forEach(g => m.set(g.gfold, (m.get(g.gfold) || 0) + 1)); return [...m].sort((a, b) => a[0].localeCompare(b[0])); }
function galMoveTo(list) {
  if (!list.length) return;
  const folds = galFolders(), now = list.length === 1 ? list[0].gfold || '' : '';
  open(`<div class="sh"><h2>Move ${list.length === 1 ? `“${esc(list[0].title || 'gallery')}”` : list.length + ' galleries'} to a folder</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="gtypes">${folds.map(([n, k]) => `<button data-mv="${esc(n)}"${n === now ? ' aria-current="true"' : ''}><span class="gti d">${ic('archive')}</span><span><b>${esc(n)}</b><small>${k} galler${k === 1 ? 'y' : 'ies'}${n === now ? ' · in here now' : ''}</small></span><i>›</i></button>`).join('')}
    <button data-mv=""><span class="gti s">${ic('gallery')}</span><span><b>Not in a folder</b><small>Take ${list.length === 1 ? 'it' : 'them'} out of any folder</small></span><i>›</i></button></div>
    <form id="gmvf" class="form" style="margin-top:14px"><label class="fld wide"><span>Or a new folder</span><input name="nf" maxlength="40" placeholder="e.g. Weddings 2026, Funerals, NGO work"></label></form>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="gmvok">Create and move</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const move = name => { list.forEach(g => M.save('gallery', g.id, { gfold: name })); galSel.clear(); close(); toast(name ? `Moved to “${name}”` : 'Taken out of the folder', 'ok'); };
    sh.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => move(b.dataset.mv));
    const f = $('gmvf'), ok = () => { const v = f.elements.nf.value.trim(); if (!v) { f.elements.nf.focus(); return; } move(v); };
    $('gmvok').onclick = ok; f.onsubmit = e => { e.preventDefault(); ok(); };
  });
}

/* OurPixo-style ⋯ menus: a small list of actions that opens under the dots. */
function popMenu(anchor, items) {
  document.querySelectorAll('.popm').forEach(m => m.remove());
  const m = document.createElement('div'); m.className = 'popm'; m.setAttribute('role', 'menu');
  m.innerHTML = items.filter(Boolean).map((it, i) => `<button role="menuitem" data-i="${i}"${it.danger ? ' class="del"' : ''}>${it.icon ? ic(it.icon) : ''}${esc(it.label)}</button>`).join('');
  const list = items.filter(Boolean);
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
  m.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 4 > 0 ? r.top - h - 4 : r.bottom + 4) + scrollY + 'px';
  const shut = () => { m.remove(); document.removeEventListener('click', out, true); document.removeEventListener('keydown', key); };
  const out = e => { if (!m.contains(e.target)) { e.stopPropagation(); e.preventDefault(); shut(); } };
  const key = e => { if (e.key === 'Escape') { shut(); anchor.focus(); } };
  m.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); shut(); list[+b.dataset.i].fn(); });
  setTimeout(() => { document.addEventListener('click', out, true); document.addEventListener('keydown', key); }, 0);
  m.querySelector('button')?.focus();
}
async function galDelete(g) {
  if (!await ask('Delete this gallery? The client link stops working and its photos go to your Google Drive bin (you can restore them there for 30 days).')) return false;
  M.remove(g.id); toast('Deleted'); if (g.folder) trashFile(store, g.folder).catch(() => {}); return true;
}
function galMenu(anchor, id) {
  const g = M.get(id); if (!g) return;
  const link = galLink(g), ed = can('gallery'), sel = g.sel === 'Yes';
  popMenu(anchor, [
    { label: 'Open', icon: 'gallery', fn: () => go('gal', id) },
    { label: 'Share', icon: 'share', fn: () => galShareSheet(g) },
    { label: 'Preview client gallery', icon: 'eye', fn: () => window.open(link, '_blank', 'noopener') },
    ed && { label: 'Quick edit', icon: 'edit', fn: () => galQuick(g) },
    ed && { label: 'All settings', icon: 'set', fn: () => edit('gallery', id) },
    ed && { label: sel ? 'Switch to delivery gallery' : 'Switch to selection gallery', icon: 'swap', fn: () => { M.save('gallery', id, { sel: sel ? 'No' : 'Yes' }); toast(sel ? 'Now a delivery gallery' : 'Now a selection gallery: the client chooses photos', 'ok'); } },
    galleryFiles(g).length && { label: 'Photobook teaser video', icon: 'gallery', fn: () => window.open(publicLink('photobook', 'teaser/' + encodeURIComponent(id)), '_blank', 'noopener') },
    ed && { label: g.gfold ? `Move to folder (in “${g.gfold}”)` : 'Move to folder', icon: 'archive', fn: () => galMoveTo([g]) },
    can('gallery', true) && { label: 'Duplicate', icon: 'copy', fn: () => galDuplicate(g) },
    galleryFiles(g).length && { label: `Download all (${galleryFiles(g).length} photos)`, icon: 'up', fn: () => galDownloadAll(g) },
    g.folder && { label: 'Open in Drive', icon: 'out', fn: () => window.open(folderUrl(g.folder), '_blank', 'noopener') },
    ed && { label: g.arch === 'Yes' ? 'Unarchive gallery' : 'Archive gallery', icon: 'archive', fn: () => { M.save('gallery', id, { arch: g.arch === 'Yes' ? '' : 'Yes' }); toast(g.arch === 'Yes' ? 'Back with your galleries' : 'Archived. Find it at the bottom of the list. The client link still works.', 'ok'); } },
    ed && { label: 'Move to trash', icon: 'trash', danger: 1, fn: () => galDelete(g) },
  ]);
}
/* Share: copy the link, WhatsApp, email, or the phone's own share menu. */
/* ---------- Share a gallery (Pixieset-style share page: message templates, PIN, link preview, QR) ---------- */
const galPreview = g => location.origin + location.pathname + '?pv=' + encodeURIComponent(g.id) + '#g/' + g.slug;
const SHARE_TPL = [
  ['simple', 'Simple', 'Hello {first}, your photos are ready! 🎉\n\n{title}\n{link}\n\nTap a photo to see it big, and the heart to mark your favourites.'],
  ['wedding', 'Wedding', 'Hello {first}, the photos from your wedding are ready! 💍\n\nThank you for letting us be part of your special day. It was a joy to capture it.\n\n{title}\n{link}\n\nTap the heart on the ones you love, and feel free to share the gallery with family and friends.'],
  ['event', 'Event', 'Hello {first}, the photos from {title} are ready! 📸\n\n{link}\n\nPlease share the link with everyone who attended so they can find and download their photos.'],
  ['family', 'Portrait / family', 'Hello {first}, your portraits are ready! 😊\n\n{title}\n{link}\n\nMark your favourites with the heart and let us know which ones you would like printed or framed.'],
  ['newborn', 'Newborn / baby', 'Hello {first}, the photos of your little one are ready! 👶🏾\n\nIt was an honour to capture this new addition to your family.\n\n{title}\n{link}\n\nWe look forward to capturing the next big milestone!'],
  ['corporate', 'Corporate / NGO', 'Dear {first},\n\nThe photos from {title} are ready for your team.\n\n{link}\n\nAll files can be downloaded in full quality. Please let us know if you need any changes or extra formats.'],
];
function galShareSheet(g) {
  const link = galLink(g), c = M.client(g.client), first = (c && (c.nick || c.name || '').split(' ')[0]) || '';
  const st = { tpl: (store.settings.system || {}).shareTpl || 'simple', pin: !!g.pin, dpin: false };
  const extras = () => [st.pin && g.pin ? `Password: ${g.pin}` : '', st.dpin && g.dpin ? `Download PIN: ${g.dpin}` : '', g.expire ? `The gallery is open until ${dayLabel(g.expire, true)}. Please download your photos before then.` : ''].filter(Boolean);
  const fill = t => t.replace(/\{first\}/g, first || 'there').replace(/\{title\}/g, g.title || 'Your gallery').replace(/\{link\}/g, link).replace(/\{studio\}/g, M.biz.name || 'jOsei Media Hub');
  // selection galleries: the template's "mark your favourites" line gives way to the how-to steps
  const msg = () => { const t = SHARE_TPL.find(x => x[0] === st.tpl) || SHARE_TPL[0]; const ex = extras(); let body = fill(t[2]); if (g.sel === 'Yes') body = body.replace(/\n\n(Tap a photo|Tap the heart|Mark your favourites)[^\n]*$/, ''); const guide = selGuideMsg(g); return M.sign(body + (ex.length ? '\n\n' + ex.join('\n') : '') + (guide ? '\n\n' + guide : '')); };
  const cover = g.cover ? `https://lh3.googleusercontent.com/d/${g.cover}=w800` : '';
  const draft = g.pub === 'No';
  open(`<div class="sh"><h2>Share “${esc(g.title || 'Gallery')}”</h2><button class="x" data-close aria-label="Close">×</button></div>
    ${draft ? `<div class="card note-card mb"><b>This gallery is still a draft.</b> Clients who open the link see “not published yet” until you publish it. <button class="btn sm pri" id="gshpub">Publish now</button></div>` : ''}
    <div class="shr">
      <div class="shrl">
        <p class="hint">To: <b>${esc(c ? c.name : 'No client linked')}</b>${c && c.phone ? ` · ${esc(c.phone)}` : ''}${c && c.email ? ` · ${esc(c.email)}` : ''}</p>
        <div class="row shrt" role="group" aria-label="Message template">${SHARE_TPL.map(([id, name]) => `<button class="chip${st.tpl === id ? ' on' : ''}" data-tpl="${id}">${esc(name)}</button>`).join('')}</div>
        <label class="fld wide"><span>Message</span><textarea id="gshm" rows="9">${esc(msg())}</textarea></label>
        <div class="row" style="gap:14px;flex-wrap:wrap">${g.pin ? `<label class="chk"><input type="checkbox" id="gshp"${st.pin ? ' checked' : ''}> Include the gallery password</label>` : ''}${g.dpin ? `<label class="chk"><input type="checkbox" id="gshd"> Include the download PIN</label>` : ''}</div>
        <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
          ${c && (c.phone || c.whatsapp) ? `<button class="btn wa" id="gshw">${ic('wa')}WhatsApp ${esc(first)}</button>` : `<button class="btn wa" id="gshw">${ic('wa')}WhatsApp</button>`}
          <button class="btn" id="gshe">${ic('mail')}Email</button><button class="btn" id="gshcm">Copy message</button>${navigator.share ? `<button class="btn" id="gshn">${ic('share')}More…</button>` : ''}
        </div>
      </div>
      <div class="shrr">
        <p class="hint">How the link looks in WhatsApp</p>
        <div class="shrcard">${cover ? `<img src="${cover}" alt="">` : '<div class="shrnc">Pick a cover photo</div>'}<div><b>${esc(g.title || 'Your photos')}</b><small>${g.date ? esc(dayLabel(g.date, true)) + ' · ' : ''}Your photos from ${esc(M.biz.name || 'jOsei Media Hub')}</small><em>${esc(link.replace(/^https?:\/\//, ''))}</em></div></div>
        <div class="shrlk"><label class="fld wide"><span>Direct link</span><span class="row" style="gap:6px"><input readonly value="${esc(link)}" id="gshl"><button class="btn sm" id="gshc">Copy</button></span></label>
          ${g.pin ? `<label class="fld wide"><span>Gallery password</span><span class="row" style="gap:6px"><input readonly value="${esc(g.pin)}"><button class="btn sm" data-cp="${esc(g.pin)}">Copy</button></span></label>` : ''}
          ${g.dpin ? `<label class="fld wide"><span>Download PIN</span><span class="row" style="gap:6px"><input readonly value="${esc(g.dpin)}"><button class="btn sm" data-cp="${esc(g.dpin)}">Copy</button></span></label>` : ''}
          <div class="row" style="gap:8px"><button class="btn sm" id="gshq">QR code</button><a class="btn sm" href="${galPreview(g)}" target="_blank" rel="noopener">${ic('eye')}Preview</a></div></div>
      </div>
    </div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const ta = $('gshm'), redo = () => { ta.value = msg(); };
    sh.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => { st.tpl = b.dataset.tpl; sh.querySelectorAll('[data-tpl]').forEach(x => x.classList.toggle('on', x === b)); redo(); });
    const p = $('gshp'); if (p) p.onchange = () => { st.pin = p.checked; redo(); };
    const d = $('gshd'); if (d) d.onchange = () => { st.dpin = d.checked; redo(); };
    const copy = (t, what) => navigator.clipboard.writeText(t).then(() => toast(what + ' copied', 'ok'), () => askText(what, t));
    $('gshl').onfocus = e => e.target.select();
    $('gshc').onclick = () => copy(link, 'Gallery link');
    sh.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => copy(b.dataset.cp, 'Code'));
    $('gshcm').onclick = () => copy(ta.value, 'Message');
    const keepTpl = () => { if (((store.settings.system || {}).shareTpl || 'simple') !== st.tpl) store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), shareTpl: st.tpl } }).catch(() => {}); };
    $('gshw').onclick = () => { keepTpl(); window.open(c ? M.wa(c, ta.value) : 'https://wa.me/?text=' + encodeURIComponent(ta.value), '_blank', 'noopener'); };
    $('gshe').onclick = () => { keepTpl(); location.href = `mailto:${encodeURIComponent((c && c.email) || '')}?subject=${encodeURIComponent(`Photos for ${g.title || 'you'} are ready`)}&body=${encodeURIComponent(ta.value)}`; };
    const n = $('gshn'); if (n) n.onclick = () => navigator.share({ title: g.title || 'Gallery', text: ta.value }).catch(() => {});
    $('gshq').onclick = () => qrSheet(g);
    const pb = $('gshpub'); if (pb) pb.onclick = () => publishSheet(g);
  });
}
/* "Ready to publish?" — drafts are hidden from clients until this. */
/* Pick the cover from the gallery's photos (like Pixieset's "Change cover"). */
/* Instant reels: pick photos, add words and music, get a 9:16 video made on this device. */
function reelSheet(gid) {
  const g = M.get(gid), sets = (g.sets || []).filter(s => (s.files || []).some(f => !f.v || f.po));
  if (!sets.length) return toast('Add photos first.', 'error');
  const favs = new Set(Object.values(gstat(g).fav || {}).flatMap(p => p.ids || p.f || []));
  let si = 0, pick = sets.flatMap(s => s.files.filter(f => !f.v).map(f => f.id)).filter(id => favs.has(id)).slice(0, 12);
  if (pick.length < 6) pick = [...new Set([...pick, ...sets[0].files.filter(f => !f.v).slice(0, 10).map(f => f.id)])].slice(0, 10);
  let music = null;
  const grid = () => sets[si].files.filter(f => !f.v).slice(0, 600).map(f => { const n = pick.indexOf(f.id); return `<figure data-rp="${f.id}" class="${n >= 0 ? 'on' : ''}">${tImg(f.id, 240)}${n >= 0 ? `<b>${n + 1}</b>` : ''}</figure>`; }).join('');
  const biz = M.biz || {};
  open(`<div class="sh"><h2>Make a reel</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Tap photos in the order you want them (up to 30). The video is made on this device, ready for Instagram, TikTok and WhatsApp Status.</p>
    ${sets.length > 1 ? `<div class="tabs" role="group" aria-label="Sets">${sets.map((s, i) => `<button data-rs="${i}" aria-pressed="${i === 0}">${esc(s.name)}</button>`).join('')}</div>` : ''}
    <div class="pgrid rlpick" id="rlg">${grid()}</div><p class="hint" id="rln"></p>
    <form class="form" id="rlf"><label class="fld"><span>Title card</span><input name="title" value="${esc(g.title || '')}" maxlength="60"></label><label class="fld"><span>Under the title</span><input name="sub" value="${esc(g.date ? dayLabel(g.date, true) : '')}" maxlength="80"></label>
      <label class="fld"><span>End card</span><input name="end" value="${esc(biz.name || 'jOsei Media Hub')}" maxlength="60"></label><label class="fld"><span>Under it</span><input name="endSub" value="${esc(biz.whatsapp ? 'Book: ' + biz.whatsapp : '')}" maxlength="80"></label>
      <label class="fld"><span>Seconds per photo</span><select name="secs"><option value="1.5">1.5 (fast)</option><option value="2.5" selected>2.5</option><option value="3.5">3.5 (slow)</option></select></label>
      <label class="fld"><span>Card colour</span><input name="color" type="color" value="#3b1145"></label>
      <label class="fld wide"><span>Music (optional, an MP3 or M4A on this device)</span><input name="music" type="file" accept="audio/*"></label>
      <div class="wide" id="rlout"></div>
      <div class="fa"><button type="button" class="btn" data-close>Close</button><button class="btn pri" id="rlgo">${ic('cam')}Make the reel</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const paint = () => { $('rlg').innerHTML = grid(); $('rln').textContent = `${pick.length} photo${pick.length === 1 ? '' : 's'} chosen · about ${Math.round(pick.length * (+$('rlf').secs.value) + 4.6)} seconds`; wireGrid(); };
    const wireGrid = () => $('rlg').querySelectorAll('[data-rp]').forEach(f => f.onclick = () => { const id = f.dataset.rp, n = pick.indexOf(id); if (n >= 0) pick.splice(n, 1); else if (pick.length < 30) pick.push(id); else toast('30 photos at most', 'error'); paint(); });
    sh.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => { si = +b.dataset.rs; sh.querySelectorAll('[data-rs]').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); });
    const f = $('rlf'); f.secs.onchange = paint; f.music.onchange = () => { music = f.music.files[0] || null; };
    paint();
    f.onsubmit = async e => {
      e.preventDefault(); if (pick.length < 2) return toast('Choose at least 2 photos', 'error');
      const { makeReel, canMakeReel } = await import('./reel.js');
      if (!canMakeReel()) return toast('This browser cannot make videos. Try Chrome.', 'error');
      const go = $('rlgo'), out = $('rlout'); go.disabled = true;
      out.innerHTML = '<div class="rlbar"><i></i></div><p class="hint">Making your reel… keep this page open.</p>';
      try {
        const r = await makeReel(pick.map(id => thumb(id, 1600)), { title: f.title.value.trim(), sub: f.sub.value.trim(), end: f.end.value.trim(), endSub: f.endSub.value.trim(), secs: +f.secs.value, color: f.color.value, music, onProgress: x => { const i = out.querySelector('.rlbar i'); if (i) i.style.width = Math.round(x * 100) + '%'; } });
        const ext = r.type.includes('mp4') ? 'mp4' : 'webm', name = `${(g.title || 'reel').replace(/[^\w-]+/g, '-').slice(0, 40)}-reel.${ext}`, url = URL.createObjectURL(r.blob), file = new File([r.blob], name, { type: r.type });
        out.innerHTML = `<video class="rlvid" src="${url}" controls playsinline loop></video><div class="row" style="gap:6px;justify-content:center;margin-top:8px"><a class="btn pri" href="${url}" download="${esc(name)}">Download</a>${navigator.canShare && navigator.canShare({ files: [file] }) ? '<button type="button" class="btn wa" id="rlsh">Share</button>' : ''}</div>${r.skipped ? `<p class="hint">${r.skipped} photo${r.skipped === 1 ? '' : 's'} could not be loaded and were left out.</p>` : ''}${ext === 'webm' ? '<p class="hint">This browser saves WebM. Instagram may need MP4: make it in Chrome on a phone, or convert it.</p>' : ''}`;
        const s = $('rlsh'); if (s) s.onclick = () => navigator.share({ files: [file], title: g.title || 'Reel' }).catch(() => {});
      } catch (er) { out.innerHTML = `<p class="hint" style="color:var(--red)">${esc(er.message)}</p>`; }
      go.disabled = false;
    };
  });
}
function coverPicker(gid) {
  const g = M.get(gid), sets = (g.sets || []).filter(s => (s.files || []).some(f => !f.v || f.po));
  if (!sets.length) return toast('Add photos first, then pick one as the cover.', 'error');
  let si = 0;
  const grid = () => sets[si].files.filter(f => !f.v || f.po).slice(0, 600).map(f => { const id = f.v ? f.po : f.id; return `<figure data-cv="${f.id}" class="${id === g.cover ? 'cov' : ''}" title="${esc(f.n || '')}">${tImg(id, 300)}</figure>`; }).join('');
  open(`<div class="sh"><h2>Change cover</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Tap a photo to make it the cover clients see first. To choose which part stays in view, use 🎨 Design → Cover.</p>
    ${sets.length > 1 ? `<div class="tabs" role="group" aria-label="Sets">${sets.map((s, i) => `<button data-cvs="${i}" aria-pressed="${i === 0}">${esc(s.name)}</button>`).join('')}</div>` : ''}
    <div class="pgrid cvpick" id="cvg">${grid()}</div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const wire = () => sh.querySelectorAll('[data-cv]').forEach(fg => fg.onclick = () => { close(); photoCover(gid, fg.dataset.cv); });
    sh.querySelectorAll('[data-cvs]').forEach(b => b.onclick = () => { si = +b.dataset.cvs; sh.querySelectorAll('[data-cvs]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('cvg').innerHTML = grid(); wire(); });
    wire();
  });
}
/* A short story for one set (e.g. "Ceremony"), shown to clients above that set's photos. */
function setDescSheet(ss, i, saveSets) {
  open(`<div class="sh"><h2>Description · ${esc(ss[i].name)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <form class="form" id="sdf"><label class="fld wide"><span>Description <small class="hint" id="sdl"></small></span><textarea name="d" rows="5" maxlength="500" placeholder="Optional. e.g. The vows at St. Joseph's, with family from Navrongo and Accra.">${esc(ss[i].desc || '')}</textarea></label>
    <p class="hint wide">Clients see this above the photos in this set, to tell the story.</p>
    <div class="fa"><button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('sdf'), cnt = () => { $('sdl').textContent = `${f.elements.d.value.length} / 500`; }; f.oninput = cnt; cnt();
    f.onsubmit = e => { e.preventDefault(); const d = f.elements.d.value.trim().slice(0, 500); if (d) ss[i].desc = d; else delete ss[i].desc; close(); saveSets(ss); };
  });
}
function publishSheet(g) {
  const cover = g.cover ? `https://lh3.googleusercontent.com/d/${g.cover}=w900` : '';
  open(`<div class="sh"><h2>Ready to publish?</h2><button class="x" data-close aria-label="Close">×</button></div>
    ${cover ? `<img class="pubimg" src="${cover}" alt="">` : ''}
    <p>Once “${esc(g.title || 'this gallery')}” is published, your client can open the link and see the photos. You can keep editing it at any time, or turn it back into a draft from Quick edit.</p>
    ${galleryFiles(g).length ? '' : '<p class="hint" style="color:var(--red)">There are no photos in it yet.</p>'}
    <div class="pubopt" role="radiogroup" aria-label="How to publish">
      <label><input type="radio" name="pubm" value="notify" checked><span><b>📣 Publish &amp; notify</b><small>Publish, then send your client the link on WhatsApp or email</small></span></label>
      <label><input type="radio" name="pubm" value="only"><span><b>🌐 Publish only</b><small>Publish now and share the link yourself later</small></span></label>
    </div>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="pubgo">Publish</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('pubgo').onclick = () => {
      const notify = (sh.querySelector('[name=pubm]:checked') || {}).value !== 'only';
      M.save('gallery', g.id, { pub: 'Yes' }); close();
      if (notify) { toast('Published. Now send it to your client.', 'ok'); setTimeout(() => galShareSheet(M.get(g.id)), 250); } else toast('Published', 'ok');
    };
  });
}
function galDuplicate(g) {
  const skip = new Set(['id', 'code', 'slug', 'sets', 'cover', 'folder', 'stars', 'opx', 'opxLink', 'faces', 'arch', '_at', '_by', 'selSent', 'picks']);
  const d = Object.fromEntries(Object.entries(g).filter(([k]) => !skip.has(k) && !k.startsWith('_')));
  const id = M.add('gallery', { ...d, title: (g.title || 'Gallery') + ' (copy)', faces: g.faces });
  toast('Copied the settings into a new, empty gallery', 'ok'); go('gal', id);
}
/* New gallery, the OurPixo way: first what it is for, then the few things that matter. */
function newGallery() {
  open(`<div class="sh"><div><p class="pfk" style="margin:0">NEW GALLERY</p><h2>What is this gallery for?</h2></div><button class="x" data-close aria-label="Close">×</button></div>
    <div class="gtypes"><button data-gt="d"><span class="gti d">${ic('share')}</span><span><b>Photos / videos delivery</b><small>Send files to your client for downloading</small></span><i>›</i></button>
    <button data-gt="s"><span class="gti s">${ic('check')}</span><span><b>Selections</b><small>The client chooses files for editing, framing, printing or a photo book</small></span><i>›</i></button></div>
    <p class="hint" style="margin-top:10px">Want a saved look? <button class="more" id="gtpre">Start from a preset</button></p>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    sh.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => galQuick(null, b.dataset.gt === 's'));
    $('gtpre').onclick = () => { close(); presetPick(p => edit('gallery', null, { ...p.values })); };
  });
}
const WMPOS = [['lr', 'Lower right'], ['ll', 'Lower left'], ['c', 'Centre'], ['tile', 'Tiled across']];
/* Quick create / quick edit: name, date, client, watermark (and what the client may choose). */
function galQuick(g, selNew) {
  const isNew = !g, x = g || { ...(store.settings.gdef || {}), sel: selNew ? 'Yes' : 'No' }, sel = x.sel === 'Yes';
  const wmName = x.wmText || M.biz.short || M.biz.name || 'jOsei';
  const logo = wmLogo(), sw = studioWm();
  const wmVal = x.wm === 'Yes' ? (x.wmType === 'image' && logo ? 'i:' : 't:') + (x.wmPos || 'lr') : x.wm === 'No' ? 'none' : 's';
  const cl = M.L('client').filter(c => c.name).sort((a, b) => a.name.localeCompare(b.name));
  const cNow = x.client ? M.client(x.client) : null;
  open(`<div class="sh"><div><p class="pfk" style="margin:0">${isNew ? 'NEW ' : ''}${sel ? 'SELECTION' : 'DELIVERY'} GALLERY</p><h2>${isNew ? 'Create the gallery' : 'Quick edit'}</h2></div><button class="x" data-close aria-label="Close">×</button></div>
    <form id="gqf" class="form">
      <label class="fld wide"><span>Gallery name</span><input name="title" required maxlength="80" placeholder="e.g. Jessie & Ryan" value="${esc(x.title || '')}"></label>
      <label class="fld"><span>Event date</span><input name="date" type="date" value="${esc(x.date || '')}"></label>
      <label class="fld"><span>Client (optional)</span><input name="client" list="gqcl" autocomplete="off" placeholder="Type a name" value="${esc(cNow ? `${cNow.name} (${cNow.code})` : '')}"><datalist id="gqcl">${cl.map(c => `<option value="${esc(`${c.name} (${c.code})`)}"></option>`).join('')}</datalist></label>
      <label class="fld wide"><span>Watermark</span><select name="wm"><option value="s"${wmVal === 's' ? ' selected' : ''}>Studio watermark${sw.on === 'Yes' ? '' : ' (off in Settings)'}</option><option value="none"${wmVal === 'none' ? ' selected' : ''}>No watermark</option>${logo ? WMPOS.map(([v, l]) => `<option value="i:${v}"${wmVal === 'i:' + v ? ' selected' : ''}>This gallery: your logo · ${l}</option>`).join('') : ''}${WMPOS.map(([v, l]) => `<option value="t:${v}"${wmVal === 't:' + v ? ' selected' : ''}>This gallery: ${esc(wmName)} (text) · ${l}</option>`).join('')}</select><small class="hint">Shows while clients look. Set the studio watermark in Settings → Gallery watermark.</small></label>
      ${sel ? `<label class="fld"><span>Photos included</span><input name="selMax" type="number" min="0" inputmode="numeric" placeholder="e.g. 40" value="${esc(x.selMax || '')}"></label><label class="fld"><span>Choose by</span><input name="selDue" type="date" value="${esc(x.selDue || '')}"></label>` : ''}
    </form>
    <div class="fa">${isNew ? '' : '<button class="btn l" id="gqall">All settings</button>'}<button class="btn" data-close>Cancel</button><button class="btn pri" id="gqok">${isNew ? 'Create gallery' : 'Save'}</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('gqf'), F = f.elements; F.title.focus();
    const all = $('gqall'); if (all) all.onclick = () => { close(); edit('gallery', g.id); };
    const save = () => {
      if (!F.title.value.trim()) { F.title.focus(); F.title.reportValidity(); return; }
      const cv = F.client.value.trim(), code = (cv.match(/\(([A-Z]+-\d+)\)\s*$/) || [])[1];
      const c = code ? cl.find(y => y.code === code) : cl.find(y => y.name.toLowerCase() === cv.toLowerCase());
      if (cv && !c) { toast('Pick the client from the list, or leave it empty', 'error'); F.client.focus(); return; }
      const d = { title: F.title.value.trim(), date: F.date.value, client: c ? c.id : '', wm: F.wm.value === 's' ? '' : F.wm.value === 'none' ? 'No' : 'Yes', ...(/^[it]:/.test(F.wm.value) ? { wmPos: F.wm.value.slice(2), wmType: F.wm.value[0] === 'i' ? 'image' : 'text' } : {}) };
      if (sel) Object.assign(d, { selMax: F.selMax.value, selDue: F.selDue.value });
      if (isNew) { const id = M.add('gallery', { ...d, sel: sel ? 'Yes' : 'No', pub: 'No' }); close(); toast('Gallery created. Add the photos next.', 'ok'); go('gal', id); }
      else { M.save('gallery', g.id, d); close(); toast('Saved', 'ok'); }
    };
    $('gqok').onclick = save; f.onsubmit = e => { e.preventDefault(); save(); };
  });
}
/* Download photos the team picked: one photo saves as itself, several as one zip (originals from Drive). */
const saveBlob = (blob, name) => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); };
let dlBusy = false;
async function photosDownload(gid, ids, bid = 'pbdl') {
  const g = M.get(gid); if (!g || dlBusy || !ids.length) return;
  const vids = galleryFiles(g).filter(f => f.v && ids.includes(f.id));
  vids.forEach(f => window.open(videoDownload(f.id), '_blank', 'noopener')); // videos are too big to zip in the browser
  const files = photoFiles(g).filter(f => ids.includes(f.id)); if (!files.length) return;
  const btn = () => (bid ? $(bid) : null), say = t => { const b = btn(); if (b) { b.disabled = true; b.textContent = t; } else toast(t); };
  dlBusy = true;
  try {
    if (files.length === 1) { say('Downloading…'); saveBlob(await driveBlob(store, files[0].id), files[0].n || 'photo.jpg'); toast('Downloaded', 'ok'); return; }
    const { Zip, ZipPassThrough } = await import('fflate');
    const chunks = []; let ok, bad; const fin = new Promise((a, b) => { ok = a; bad = b; });
    const zip = new Zip((err, dat, final) => { if (err) return bad(err); chunks.push(dat); if (final) ok(); });
    const used = new Map(); let fails = 0;
    for (const [i, f] of files.entries()) {
      say(`Downloading ${i + 1} of ${files.length}…`);
      try {
        const buf = new Uint8Array(await (await driveBlob(store, f.id)).arrayBuffer());
        let name = (f.n || `photo-${i + 1}.jpg`).replace(/[\\/:*?"<>|]/g, '_'); const k = used.get(name) || 0; used.set(name, k + 1);
        if (k) name = name.replace(/(\.[^.]*)?$/, m => ` (${k})${m}`);
        const e = new ZipPassThrough(name); zip.add(e); e.push(buf, true);
      } catch { fails++; }
    }
    zip.end(); await fin;
    if (fails === files.length) throw new Error('Drive did not send any of the photos');
    saveBlob(new Blob(chunks, { type: 'application/zip' }), `${(g.title || 'Gallery').replace(/[\\/:*?"<>|]/g, '_')} - ${files.length - fails} photos.zip`);
    toast(fails ? `Zip saved. ${fails} photo${fails === 1 ? '' : 's'} could not be fetched from Drive.` : `Zip of ${files.length} photos saved`, fails ? 'error' : 'ok');
  } catch (e) { toast('Download failed: ' + e.message, 'error'); }
  finally { dlBusy = false; const b = btn(); if (b) { b.disabled = false; b.innerHTML = bid === 'gdlall' ? `${ic('up')}Download all <small>(${ids.length})</small>` : `${ic('up')}Download${ids.length > 1 ? ' (zip)' : ''}`; } }
}
async function galDownloadAll(g, bid) {
  const ids = photoFiles(g).map(f => f.id);
  if (!driveOn()) { toast('Connect Google Drive first (Settings)', 'error'); return; }
  if (dlBusy) { toast('A download is already running', 'error'); return; }
  if (ids.length > 150 && !await ask(`${ids.length} photos is a big zip to build in the browser and may be slow. For very large galleries, “Open in Drive” and downloading from there is faster. Download here anyway?`)) return;
  toast(`Getting ${ids.length} photos ready…`);
  photosDownload(g.id, ids, bid);
}
function photoCover(gid, fid) { const f = galleryFiles(M.get(gid)).find(x => x.id === fid); if (f && f.v && !f.po) return toast('This video has no still to use as a cover.', 'error'); M.save('gallery', gid, { cover: f && f.v ? f.po : fid }); toast('Cover photo set', 'ok'); }
async function photoRemove(gid, fid) {
  const g = M.get(gid), ss = (g.sets || []).map(s => ({ ...s, files: [...(s.files || [])] }));
  const f = ss.flatMap(s => s.files).find(x => x.id === fid); if (!f) return false;
  if (!await ask(`Remove ${f.n} from this gallery? ${f.v ? 'The video, its still and its preview go' : 'It goes'} to your Google Drive bin (you can restore it there for 30 days).`)) return false;
  ss.forEach(s => { s.files = s.files.filter(x => x.id !== fid); });
  M.save('gallery', gid, { sets: ss, ...(g.cover === fid || (f.po && g.cover === f.po) ? { cover: (ss.flatMap(s => s.files).find(x => !x.v) || {}).id || '' } : {}) });
  try { await trashFile(store, fid); for (const x of [f.po, f.pv]) if (x) await trashFile(store, x).catch(() => {}); toast('Removed', 'ok'); } catch (e) { toast('Removed from the gallery. Drive said: ' + e.message, 'error'); }
  return true;
}
function photoMenu(anchor, gid, fid) {
  const g = M.get(gid); if (!g) return;
  popMenu(anchor, [
    { label: 'View, stars and set', icon: 'gallery', fn: () => photoSheet(gid, fid) },
    g.cover !== fid && { label: 'Make cover', icon: 'edit', fn: () => photoCover(gid, fid) },
    { label: 'Download', icon: 'out', fn: () => window.open(galleryFiles(g).some(f => f.id === fid && f.v) ? videoDownload(encodeURIComponent(fid)) : `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fid)}`, '_blank', 'noopener') },
    { label: 'Open in Drive', icon: 'out', fn: () => window.open(`https://drive.google.com/file/d/${encodeURIComponent(fid)}/view`, '_blank', 'noopener') },
    { label: 'Remove', icon: 'trash', danger: 1, fn: () => photoRemove(gid, fid) },
  ]);
}

/* one gallery: sets, upload, cover, client picks */
let galSet = 0;
const ups = {}; // galleryId → { done, total, pct, fails, running }
/** The editing task made from one person's selection. */
const selTask = (g, vid) => M.L('task').find(t => t.sel && t.sel.gallery === g.id && t.sel.vid === vid);
/** Email the selection to the job's editor (and the office): your email app opens with everything filled in, plus the CSV list. */
function selMail(g, vid) {
  const p = (gstat(g).fav || {})[vid]; if (!p) return;
  const byId = new Map(galleryFiles(g).map(f => [f.id, f])), j = g.job ? M.job(g.job) : null, b = j && M.booking(j.booking);
  const names = (p.ids || []).filter(id => byId.has(id)).map(id => ({ id, n: byId.get(id).n }));
  const text = selBrief({ who: p.name || 'The client', gallery: g.title, event: b ? [b.etype || b.service, b.sdate && dayLabel(b.sdate)].filter(Boolean).join(', ') : '', n: names.length, at: p.sent, notes: p.notes, names, rev: (p.revs || []).length || 1, extra: p.extra, link: location.origin + location.pathname + '#gal/' + g.id });
  const ppl = [...new Set([j && j.editor, ...M.officeNames()].filter(Boolean))], to = store.staff.filter(x => x.active && x.email && ppl.includes(x.name) && x.name !== store.me.name).map(x => x.email);
  downloadCSV(`${g.title} selection - ${p.name || 'client'}.csv`, [['File name', 'Client comment'], ...names.map(x => [x.n, (p.notes || {})[x.id] || ''])]);
  const body = text.length > 1800 ? text.slice(0, 1800) + '\n…(the full list is in the CSV file)' : text;
  location.href = `mailto:${to.join(',')}?subject=${encodeURIComponent(`Selection: ${g.title} (${names.length} photos)`)}&body=${encodeURIComponent(body + '\n\nThe selection list is attached as a CSV file.')}`;
  toast('The list is downloaded: attach it to the email.', 'ok');
}
function galView() {
  const g = M.get(arg); if (!g || kindOf(arg) !== 'gallery') return `<p class="empty">Gallery not found. <button class="more" data-go="gallery">Back</button></p>`;
  const sets = g.sets && g.sets.length ? g.sets : [{ name: 'Highlights', files: [] }], st = gstat(g), all = galleryFiles(g), ed = can('gallery');
  const picks = tabs.gpick === 'y', ptab = tabs.gpick === 'pt', atab = tabs.gpick === 'act', ftab = tabs.gpick === 'face';
  if (galSet >= sets.length) galSet = 0;
  const c = M.client(g.client), b = g.job ? M.booking((M.job(g.job) || {}).booking) : null, bal = b && money() ? M.money(b).balance : 0;
  const wa = galShare(g), up = ups[g.id];
  const people = Object.entries(st.fav || {}).map(([vid, p]) => ({ ...p, vid })).filter(p => (p.ids || []).length);
  const byId = new Map(all.map(f => [f.id, f]));
  const flags = [g.reg === 'email' ? 'Registration: name, phone, email' : 'Registration: name, phone', g.shop === 'Yes' && 'Prints on sale', g.wm === 'Yes' ? 'Own watermark' : g.wm !== 'No' && studioWm().on === 'Yes' && 'Studio watermark', g.pin && 'Password', g.dl === 'No' ? 'No downloads' : g.dpin ? 'Download PIN' : 'Downloads on', (g.lock === 'Yes' || g.lock === 'dl') && (bal > 0 ? (g.lock === 'dl' ? 'Downloads locked: balance due' : 'Locked: balance due') : 'Paid, unlocked'), g.expire && 'Ends ' + dayLabel(g.expire)].filter(Boolean);
  const cvb = `<button class="gcvb" id="gcvb"${ed ? '' : ' disabled'} aria-label="Change cover">${g.cover ? tImg(g.cover, 480) : '<em>No cover yet</em>'}${ed ? `<span>${ic('edit')}Change cover</span>` : ''}</button>`;
  return `<div class="ph"><div class="gphl">${cvb}<div><button class="more" data-go="gallery">← Galleries</button><h1>${esc(g.title || 'Untitled')} <small style="font-weight:500;color:var(--mute);font-size:15px">${esc(g.code || '')}</small> ${g.pub === 'No' ? chip('c-amber', 'Draft') : chip('c-green', 'Published')}</h1><p class="sub">${esc([c && c.name, g.date && dayLabel(g.date, true)].filter(Boolean).join(' · '))}</p></div></div>
    <div class="row"><a class="btn" href="${galPreview(g)}" target="_blank" rel="noopener">${ic('eye')}Preview</a><button class="btn" id="gshare">${ic('link')}Share</button><button class="btn" id="greel" title="Make a 9:16 video for Instagram, TikTok or Status">${ic('cam')}Reel</button>${ed && g.pub === 'No' ? `<button class="btn pri" id="gpub">Publish</button>` : wa ? `<a class="btn wa" href="${wa}" target="_blank" rel="noopener">${ic('wa')}Send</a>` : ''}<button class="btn" id="gqr">QR code</button>${all.length ? `<button class="btn" id="gdlall"${driveOn() ? "" : " disabled title=\"Connect Google Drive first\""}>${ic("up")}Download all <small>(${all.length})</small></button>` : ""}${ed ? `<button class="btn" id="gthm">🎨 Design</button>` : ''}${ed ? `<button class="btn" data-edit="${g.id}">${ic('set')}Settings</button>` : ''}</div></div>
    <div class="stats mb">
      <div class="stat"><div class="t"><span class="ico i-purple">${ic('gallery')}</span><div><div class="l">Photos</div><div class="v">${all.filter(f => !f.v).length}</div></div></div><div class="f">${all.some(f => f.v) ? `${all.filter(f => f.v).length} video${all.filter(f => f.v).length === 1 ? '' : 's'} · ` : ''}${sets.length} set${sets.length === 1 ? '' : 's'}${g.folder ? `<a href="${folderUrl(g.folder)}" target="_blank" rel="noopener">Open in Drive</a>` : ''}</div></div>
      <div class="stat"><div class="t"><span class="ico i-blue">${ic('eye')}</span><div><div class="l">Views</div><div class="v">${num(st.views)}</div></div></div><div class="f">${st.last ? 'Last opened ' + ago(st.last) : 'Not opened yet'}</div></div>
      <div class="stat"><div class="t"><span class="ico i-red">${ic('heart')}</span><div><div class="l">Client favourites</div><div class="v">${favCount(st)}</div></div></div><div class="f">${people.length} person${people.length === 1 ? '' : 's'}${num(st.dls) ? ` · ${num(st.dls)} downloads` : ''}</div></div>
    </div>
    <div class="row mb">${flags.map(f => chip(/Locked/.test(f) ? 'c-red' : 'c-grey', f)).join('')}${A() === 'admin' ? `<button class="more" id="gdef" title="Save this gallery's design and settings as the starting point for new galleries">Use these settings for new galleries</button><button class="more" id="gpsave" title="Save this gallery's design and settings under a name, e.g. Wedding">Save as a preset</button>` : ''}${ed && true ? `<button class="more" id="gpapply">Apply a preset</button>` : ''}</div>
    ${!driveOn() && ed ? `<div class="card mb note-card"><b>Google Drive is not connected yet,</b> so photos can't be uploaded. ${A() === 'admin' ? `<button class="btn sm pri" data-go="settings">Set up Drive</button>` : 'Ask George to connect it under Settings.'}</div>` : ''}
    <div class="tabs" role="group" aria-label="Sets">${sets.map((s, i) => `<button data-gset="${i}" aria-pressed="${!tabs.gpick && i === galSet}">${esc(s.name)} <small>${(s.files || []).length}</small></button>`).join('')}<button data-gpick aria-pressed="${picks}">♥ Client picks <small>${favCount(st)}</small></button><button data-gpt aria-pressed="${tabs.gpick === 'pt'}">👥 Participants <small>${participants(g).length}</small></button><button data-gact aria-pressed="${tabs.gpick === 'act'}">📈 Activity</button>${g.faces === 'Yes' || ftab ? `<button data-gface aria-pressed="${ftab}">🤳 Faces</button>` : ''}${ed ? `<button data-gaddset title="Add a set">+ Set</button>` : ''}</div>
    ${ftab ? `<section class="card"><h2>Face search <small>guests take a selfie and see only their photos</small></h2>
        <p class="sub mb">The app looks at each photo on this device and saves only face fingerprints (numbers, not pictures). Guests' selfies stay on their phones. ${g.faces === 'Yes' ? 'Face search is <b>on</b> for this gallery.' : 'Turn on “Let guests find their photos with a selfie” in Settings to show the button to guests.'}</p>
        <div id="gfcb"><p class="empty">Checking…</p></div></section>`
    : ptab ? `<section class="card"><h2>Who opened this gallery <small>registered and guests, newest first</small><button class="more" id="gpcsv">Export to Excel (CSV)</button></h2>${filt('pt', 'Search…')}${partTable(participants(g))}</section>`
    : atab ? (() => { const pv = Object.entries(st.pv || {}).filter(([id]) => byId.has(id)).sort((a, b) => b[1] - a[1]).slice(0, 12); const visits = participants(g).flatMap(p => (p.log || []).map(t => ({ t, who: p.name || 'Guest' }))).sort((a, b) => b.t.localeCompare(a.t)).slice(0, 40);
        const acts = (st.act || []).slice().reverse().filter(a => !tabs.gaf || a.t === tabs.gaf);
        return `<section class="card mb"><h2>Everything clients did <small>newest first</small></h2>
          <div class="row mb" style="flex-wrap:wrap;gap:4px"><button class="chip${tabs.gaf ? '' : ' on'}" data-gaf="">All</button>${GAL_ACTS.filter(([t]) => (st.act || []).some(a => a.t === t)).map(([t, l]) => `<button class="chip${tabs.gaf === t ? ' on' : ''}" data-gaf="${t}">${esc(l)}</button>`).join('')}</div>
          ${acts.length ? `<div class="list">${acts.slice(0, 150).map(a => `<div class="li"><div class="av">${initials(a.name || 'Guest')}</div><div class="m"><b>${esc(a.name || 'A visitor')}: ${esc(galActLabel(a.t).toLowerCase())}${a.n ? ` (${a.n}${a.t === 'review' ? ' ★' : ''})` : ''}${a.rev > 1 ? ` · version ${a.rev}` : ''}</b><small style="white-space:normal">${esc(whenAt(a.at))}${a.x ? ' · ' + esc(a.x) : ''}</small></div></div>`).join('')}</div>` : '<p class="empty">Nothing yet. Openings, sign-ins, favourites, selections, downloads, shares, edit requests, orders and reviews show here from now on.</p>'}</section>
          <div class="grid g2"><section class="card"><h2>Most viewed photos</h2>${pv.length ? `<div class="pgrid">${pv.map(([id, n]) => `<figure>${tImg(id)}<figcaption>👁 ${n} · ${esc(byId.get(id).n)}</figcaption></figure>`).join('')}</div>` : '<p class="empty">No photo views yet.</p>'}</section>
        <section class="card"><h2>Recent visits</h2>${visits.length ? `<div class="list">${visits.map(v => `<div class="li"><div class="av">${initials(v.who)}</div><div class="m"><b>${esc(v.who)}</b><small>${esc(when(v.t))}</small></div></div>`).join('')}</div>` : '<p class="empty">No visits yet.</p>'}
        <h2 style="margin-top:16px">Downloads</h2>${(st.dlog || []).length ? `<div class="list">${st.dlog.slice().reverse().slice(0, 40).map(x => `<div class="li"><div class="m"><b>${esc(x.who)}</b><small>${x.n} photo${x.n === 1 ? '' : 's'} · ${esc(when(x.at))}</small></div></div>`).join('')}</div>` : '<p class="empty">No downloads yet.</p>'}</section></div>`; })()
    : picks ? (people.length ? people.map(p => `<section class="card mb"><h2>${esc(p.name || 'Client')} <small>${p.ids.length} ${g.sel === 'Yes' ? 'chosen' : 'favourite' + (p.ids.length === 1 ? '' : 's')}</small>${g.sel === 'Yes' ? (selIsSent(g, p) ? `${chip('c-green', 'Selection sent ' + dayLabel(p.sent.slice(0, 10)))}${p.extra ? chip('c-amber', `${p.extra} extra · ${fmt(p.extraCost)}`) : ''}${ed && !((g.selDone || {})[p.vid] >= p.sent) ? `<button class="more" data-seldone="${esc(p.vid)}">Mark as done</button>` : ''}${ed ? `<button class="more" data-reopen="${esc(p.vid)}">Reopen for changes</button>` : ''}` : chip('c-grey', 'Still choosing')) : ''}<button class="more" data-copy="${esc(p.ids.map(id => (byId.get(id) || {}).n).filter(Boolean).join(', '))}">Copy file names</button><button class="more" data-lr="${esc(p.ids.map(id => String((byId.get(id) || {}).n || '').replace(/\.[^.]+$/, '')).filter(Boolean).join(' OR '))}" title="Paste into the Lightroom filter bar">Lightroom filter</button><button class="more" data-pcsv="${esc(p.vid || '')}">CSV</button></h2>
        ${g.sel === 'Yes' && selIsSent(g, p) ? `<div class="row mb" style="gap:6px"><button class="btn sm" data-selmail="${esc(p.vid)}">${ic('mail')}Email the editor</button>${(t => t ? `<button class="btn sm" data-open="${t.id}">${ic('task')}Editing task ${esc(t.code || '')} · ${esc(tStatus(t))}${t.who ? ' · ' + esc(t.who) : ''}</button>` : '')(selTask(g, p.vid))}</div>` : ''}
        ${(p.revs || []).length > 1 ? `<details class="mb"><summary class="sub">Selection history: ${p.revs.length} versions</summary><div class="list">${p.revs.slice().reverse().map((r, i) => `<div class="li"><div class="m"><b>Version ${p.revs.length - i}: ${r.n} photos</b><small style="white-space:normal">${esc(whenAt(r.at))}${i === p.revs.length - 1 ? '' : ` · ${(r.add || []).length} added${(r.add || []).length ? ': ' + esc(r.add.slice(0, 12).map(id => (byId.get(id) || {}).n || '?').join(', ')) + (r.add.length > 12 ? '…' : '') : ''} · ${(r.rem || []).length} taken out${(r.rem || []).length ? ': ' + esc(r.rem.slice(0, 12).map(id => (byId.get(id) || {}).n || '?').join(', ')) + (r.rem.length > 12 ? '…' : '') : ''}`}</small></div></div>`).join('')}</div></details>` : ''}
        <div class="pgrid">${p.ids.filter(id => byId.has(id)).map(id => `<figure title="${esc((p.notes || {})[id] || '')}">${tImg(id)}<figcaption>${(p.notes || {})[id] ? '📝 ' : ''}${((p.pins || {})[id] || []).length ? '📍' + p.pins[id].length + ' ' : ''}${esc(byId.get(id).n)}</figcaption></figure>`).join('')}</div>${Object.keys(p.pins || {}).length ? `<h3 class="sub" style="margin:12px 0 6px">Spots marked on photos</h3><div class="list">${Object.entries(p.pins).filter(([id]) => byId.has(id)).map(([id, l]) => `<div class="li"><div class="pinth" style="position:relative;width:96px;flex:none">${tImg(id, 200)}${l.map((q, k) => `<i class="pindot" style="left:${q.x}%;top:${q.y}%">${k + 1}</i>`).join('')}</div><div class="m"><b>${esc(byId.get(id).n)}</b><small>${l.map((q, k) => `${k + 1}. ${esc(q.t)}`).join('<br>')}</small></div></div>`).join('')}</div>` : ''}${Object.keys(p.notes || {}).length ? `<div class="list" style="margin-top:10px">${Object.entries(p.notes).filter(([id]) => byId.has(id)).map(([id, t]) => `<div class="li"><div class="m"><b>${esc(byId.get(id).n)}</b><small>📝 ${esc(t)}</small></div></div>`).join('')}</div>` : ''}</section>`).join('') : `<div class="card"><p class="empty">When the client taps the heart on photos, their picks show here, so you know which ones to edit or print.</p></div>`) : `
    <section class="card${tabs.gsz === 'l' ? ' gsz-l' : ''}${tabs.gfn === 'off' ? ' gfn-off' : ''}" id="gdrop">
      <h2>${esc(sets[galSet].name)} <small>${(sets[galSet].files || []).length} files · ${esc(sortName(sets[galSet].sort))}</small>${ed && sets.length > 1 ? `<button class="more" data-gdelset>Delete set</button>` : ''}${ed ? `<button class="more" data-grenset>Rename</button><button class="more" data-gsetd>${sets[galSet].desc ? 'Edit description' : 'Add description'}</button>` : ''}</h2>
      ${sets[galSet].desc ? `<p class="sub setdesc">${esc(sets[galSet].desc)}</p>` : ''}
      ${ed ? `<div class="upbox${up && up.running ? ' on' : ''}" id="upbox">
        <label class="btn pri${driveOn() ? '' : ' dis'}">${ic('up')}Add photos or videos<input type="file" id="gfiles" multiple accept="image/*,.heic,video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v" hidden${driveOn() ? '' : ' disabled'}></label>
        <span class="hint" id="upmsg">${up ? (up.running ? `Uploading ${up.done} of ${up.total}…` : `Last upload: ${up.total - up.fails} added${up.fails ? `, <b style="color:var(--red)">${up.fails} failed</b> (try those again)` : ''}`) : 'Or drag photos and videos here. They go straight into your Google Drive. Each video also gets a 30-second watermarked preview (made here, so keep this tab open).'}</span>
        <div class="upbar"><i id="upbar" style="width:${up && up.running ? Math.round(up.pct * 100) : 0}%"></i></div></div>` : ''}
      ${(sets[galSet].files || []).length ? `<div class="row mb" style="gap:6px;align-items:center"><span class="hint">Team stars (only your team sees these):</span>${[0, 3, 4, 5].map(n => `<button class="chip${(+tabs.gstar || 0) === n ? ' on' : ''}" data-gstar="${n}">${n ? '★'.repeat(n) + (n < 5 ? '+' : '') : 'All'}</button>`).join('')}<span class="row gview" role="group" aria-label="Sort, grid size and file names">${ed ? `<label class="gsortl"><span class="hint">Sort by</span><select id="gsort" aria-label="Sort this set">${SORTS.map(([k, t]) => `<option value="${k}"${(sets[galSet].sort || 'name-az') === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` : ''}<span class="hint">Size</span><button class="chip${tabs.gsz === 'l' ? '' : ' on'}" data-gsz="s">Small</button><button class="chip${tabs.gsz === 'l' ? ' on' : ''}" data-gsz="l">Large</button><button class="chip${tabs.gfn === 'off' ? '' : ' on'}" data-gfn aria-pressed="${tabs.gfn !== 'off'}">File names</button></span></div>` : ''}
      ${ed && phSel.g === g.id && phSel.ids.size ? `<div class="gbulk" role="region" aria-label="Selected photos"><b>${phSel.ids.size} selected</b><button class="btn sm" id="pbsall">Select all ${(sets[galSet].files || []).length}</button><button class="btn sm" id="pbdl"${driveOn() ? '' : ' disabled title="Connect Google Drive first"'}>${ic('up')}Download${phSel.ids.size > 1 ? ' (zip)' : ''}</button>${phSel.ids.size === 1 ? '<button class="btn sm" id="pbcov">Make cover</button>' : ''}<span class="pbst" aria-label="Team stars">${[1, 2, 3, 4, 5].map(n => `<button class="tsb" data-pbst="${n}" aria-label="${n} stars">★</button>`).join('')}<button class="more" data-pbst="0">No stars</button></span>${sets.length > 1 ? `<label class="pbmv"><span class="sr">Move to set</span><select id="pbmv"><option value="">Move to set…</option>${sets.map((x, i) => i === galSet ? '' : `<option value="${i}">${esc(x.name)}</option>`).join('')}</select></label>` : ''}<button class="btn sm del" id="pbdel">${ic('trash')}Remove</button><button class="btn sm" id="pbclr">Clear</button></div>` : ''}
      ${(sets[galSet].files || []).length ? `<div class="pgrid">${sets[galSet].files.filter(f => !+tabs.gstar || ((g.stars || {})[f.id] || 0) >= +tabs.gstar).map(f => `<figure data-ph="${f.id}" class="${f.id === g.cover ? 'cov' : ''}${phSel.ids.has(f.id) ? ' picked' : ''}">${ed ? `<button class="ppk" data-ppick="${esc(f.id)}" aria-pressed="${phSel.ids.has(f.id)}" aria-label="Select ${esc(f.n)}" title="Select">${ic('check')}</button>` : ''}${ed ? `<button class="dots" data-pmenu="${esc(f.id)}" aria-label="More options for ${esc(f.n)}" title="More">⋯</button>` : ''}${fImg(f)}<figcaption>${esc(f.n)}</figcaption>${f.id === g.cover ? '<em>Cover</em>' : ''}${(g.stars || {})[f.id] ? `<i class="tstar">${'★'.repeat(g.stars[f.id])}</i>` : ''}</figure>`).join('') || '<p class="empty">No photos with that many stars yet.</p>'}${upWaiting(g.id, sets[galSet].name).map(([x, i]) => upTileHTML(x, i)).join('')}</div>` : upWaiting(g.id, sets[galSet].name).length ? `<div class="pgrid upgrid">${upWaiting(g.id, sets[galSet].name).map(([x, i]) => upTileHTML(x, i)).join('')}</div>` : '<p class="empty">No photos in this set yet.</p>'}
    </section>`}`;
}
galView.after = () => {
  const g = M.get(arg); if (!g) return;
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = e => { e.stopPropagation(); navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Copied', 'ok'), () => askText('Copy this', b.dataset.copy)); });
  const gda = $('gdlall'); if (gda) gda.onclick = () => galDownloadAll(M.get(g.id), 'gdlall');
  document.querySelectorAll('[data-gset]').forEach(b => b.onclick = () => { galSet = +b.dataset.gset; tabs.gpick = ''; render(); });
  const dfl = $('gdef'); if (dfl) dfl.onclick = async () => { const keys = ['cstyle', 'font', 'theme', 'grid', 'wm', 'wmText', 'wmPos', 'reg', 'regq', 'dl', 'sizes', 'favs', 'fnotes', 'ask', 'shop', 'book', 'slide', 'social', 'creel']; const gdef = {}; keys.forEach(k => { if (g[k] !== undefined && g[k] !== '') gdef[k] = g[k]; }); try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), gdef } }); toast('New galleries will start with these settings', 'ok'); } catch (e) { toast(e.message, 'error'); } };
  const gp = document.querySelector('[data-gpick]'); if (gp) gp.onclick = () => { tabs.gpick = 'y'; render(); };
  document.querySelectorAll('[data-gstar]').forEach(b => b.onclick = () => { tabs.gstar = b.dataset.gstar; render(); });
  document.querySelectorAll('[data-gsz]').forEach(b => b.onclick = () => { tabs.gsz = b.dataset.gsz; render(); });
  const gfn = document.querySelector('[data-gfn]'); if (gfn) gfn.onclick = () => { tabs.gfn = tabs.gfn === 'off' ? '' : 'off'; render(); };
  const gps = $('gpsave'); if (gps) gps.onclick = async () => {
    const name = (await askText('Name this preset (e.g. Wedding, NGO field trip, Graduation):') || '').trim(); if (!name) return;
    const values = {}; PRESET_KEYS.forEach(k => { if (g[k] !== undefined && g[k] !== '') values[k] = g[k]; });
    const list = gPresets().filter(p => p.name.toLowerCase() !== name.toLowerCase()).concat([{ name, values }]);
    try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), gpresets: list } }); toast(`Preset “${name}” saved`, 'ok'); render(); } catch (e) { toast(e.message, 'error'); }
  };
  const gpa = $('gpapply'); if (gpa) gpa.onclick = () => presetPick(p => { M.save('gallery', g.id, { ...p.values }); toast(`“${p.name}” applied`, 'ok'); }, g);
  document.querySelectorAll('[data-seldone]').forEach(b => b.onclick = () => { const g2 = M.get(g.id); M.save('gallery', g.id, { selDone: { ...(g2.selDone || {}), [b.dataset.seldone]: new Date().toISOString() } }); });
  document.querySelectorAll('[data-reopen]').forEach(b => b.onclick = async () => { if (!await ask('Let this client change their selection again?')) return; const g2 = M.get(g.id); M.save('gallery', g.id, { reopen: { ...(g2.reopen || {}), [b.dataset.reopen]: new Date().toISOString() } }); });
  const gpt = document.querySelector('[data-gpt]'); if (gpt) gpt.onclick = () => { tabs.gpick = 'pt'; render(); };
  const gac = document.querySelector('[data-gact]'); if (gac) gac.onclick = () => { tabs.gpick = 'act'; render(); };
  document.querySelectorAll('[data-gaf]').forEach(b => b.onclick = () => { tabs.gaf = b.dataset.gaf; render(); });
  document.querySelectorAll('[data-selmail]').forEach(b => b.onclick = () => selMail(M.get(g.id), b.dataset.selmail));
  const gfc = document.querySelector('[data-gface]'); if (gfc) gfc.onclick = () => { tabs.gpick = 'face'; render(); };
  if ($('gfcb')) faceBox(g);
  $('gqr').onclick = () => qrSheet(g);
  if ($('gthm')) $('gthm').onclick = () => designStudio(g);
  if ($('gpub')) $('gpub').onclick = () => publishSheet(g);
  if ($('gshare')) $('gshare').onclick = () => galShareSheet(M.get(g.id));
  const pc = $('gpcsv'); if (pc) pc.onclick = () => partCSV(g, participants(g));
  document.querySelectorAll('[data-lr]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.lr).then(() => toast('Copied. In Lightroom: Library → Filter → Text → File name contains, then paste', 'ok')));
  document.querySelectorAll('[data-pcsv]').forEach(b => b.onclick = () => { const st = gstat(g), p = (st.fav || {})[b.dataset.pcsv] || {}; const by = new Map(galleryFiles(g).map(f => [f.id, f])); downloadCSV(`${g.title} favourites - ${p.name || 'client'}.csv`, [['File name', 'Set', 'Note'], ...(p.ids || []).filter(id => by.has(id)).map(id => [by.get(id).n, ((g.sets || []).find(s2 => (s2.files || []).some(f => f.id === id)) || {}).name || '', (p.notes || {})[id] || ''])]); });
  if (!can('gallery')) return;
  const sets = () => (M.get(g.id).sets || [{ name: 'Highlights', files: [] }]).map(s => ({ ...s, files: [...(s.files || [])] }));
  const saveSets = (ss, extra = {}) => M.save('gallery', g.id, { sets: ss, ...extra });
  const as = document.querySelector('[data-gaddset]'); if (as) as.onclick = async () => { const n = (await askText('Name of the new set (e.g. Ceremony, Reception, Family)') || '').trim(); if (!n) return; const ss = sets(); ss.push({ name: n, files: [] }); galSet = ss.length - 1; tabs.gpick = ''; saveSets(ss); };
  const cv = $('gcvb'); if (cv && !cv.disabled) cv.onclick = () => coverPicker(arg);
  const rl = $('greel'); if (rl) rl.onclick = () => reelSheet(arg);
  const sd = document.querySelector('[data-gsetd]'); if (sd) sd.onclick = () => setDescSheet(sets(), galSet, saveSets);
  const rn = document.querySelector('[data-grenset]'); if (rn) rn.onclick = async () => { const ss = sets(), n = (await askText('Rename this set', ss[galSet].name) || '').trim(); if (!n) return; ss[galSet].name = n; saveSets(ss); };
  const ds = document.querySelector('[data-gdelset]'); if (ds) ds.onclick = async () => { const ss = sets(); if (ss[galSet].files.length && !await ask(`Delete the set “${ss[galSet].name}”? Its ${ss[galSet].files.length} photos move to “${ss[galSet ? 0 : 1].name}”.`)) return; const [gone] = ss.splice(galSet, 1); ss[0].files.push(...gone.files); galSet = 0; saveSets(ss); };
  if (phSel.g !== g.id) { phSel.g = g.id; phSel.ids.clear(); }
  const togglePh = id => { if (phSel.ids.has(id)) phSel.ids.delete(id); else phSel.ids.add(id); render(); };
  document.querySelectorAll('[data-ph]').forEach(f => f.onclick = () => (phSel.ids.size ? togglePh(f.dataset.ph) : photoViewer(g.id, f.dataset.ph, [...document.querySelectorAll('[data-ph]')].map(x => x.dataset.ph))));
  const gso = $('gsort'); if (gso) gso.onchange = () => sortSet(g.id, galSet, gso.value);
  document.querySelectorAll('[data-ppick]').forEach(b => b.onclick = e => { e.stopPropagation(); togglePh(b.dataset.ppick); });
  const pon = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
  pon('pbclr', () => { phSel.ids.clear(); render(); });
  pon('pbsall', () => { document.querySelectorAll('[data-ppick]').forEach(b => phSel.ids.add(b.dataset.ppick)); render(); });
  pon('pbdl', () => photosDownload(g.id, [...phSel.ids]));
  pon('pbcov', () => { photoCover(g.id, [...phSel.ids][0]); phSel.ids.clear(); });
  document.querySelectorAll('[data-pbst]').forEach(b => b.onclick = () => { const n = +b.dataset.pbst, stars = { ...(M.get(g.id).stars || {}) }; phSel.ids.forEach(id => { if (n) stars[id] = n; else delete stars[id]; }); M.save('gallery', g.id, { stars }); toast(n ? `${'★'.repeat(n)} on ${phSel.ids.size} photo${phSel.ids.size === 1 ? '' : 's'}` : 'Stars cleared', 'ok'); });
  const mv = $('pbmv'); if (mv) mv.onchange = () => { if (mv.value === '') return; const to = +mv.value, ss = sets(), moving = ss[galSet].files.filter(x => phSel.ids.has(x.id)); ss[galSet].files = ss[galSet].files.filter(x => !phSel.ids.has(x.id)); ss[to].files = addSorted(ss[to].files, moving, ss[to].sort); phSel.ids.clear(); saveSets(ss); toast(`Moved ${moving.length} to ${ss[to].name}`, 'ok'); };
  pon('pbdel', async () => {
    const ids = [...phSel.ids], n = ids.length;
    if (!await ask(`Remove ${n} photo${n === 1 ? '' : 's'} from this gallery? ${n === 1 ? 'It goes' : 'They go'} to your Google Drive bin (you can restore them there for 30 days).`)) return;
    const cur = M.get(g.id), ss = sets(); ss.forEach(x => { x.files = x.files.filter(f => !phSel.ids.has(f.id)); });
    phSel.ids.clear(); saveSets(ss, ids.includes(cur.cover) || galleryFiles(cur).some(f => ids.includes(f.id) && f.po === cur.cover) ? { cover: (ss.flatMap(x => x.files).find(x => !x.v) || {}).id || '' } : {});
    const extra = galleryFiles(cur).filter(f => ids.includes(f.id)).flatMap(f => [f.po, f.pv]).filter(Boolean);
    let fail = 0; for (const id of ids) { try { await trashFile(store, id); } catch { fail++; } }
    for (const id of extra) await trashFile(store, id).catch(() => {});
    toast(fail ? `Removed from the gallery. Drive could not bin ${fail} of them.` : `Removed ${n} photo${n === 1 ? '' : 's'}`, fail ? 'error' : 'ok');
  });
  document.querySelectorAll('[data-pmenu]').forEach(d => d.onclick = e => { e.stopPropagation(); photoMenu(d, g.id, d.dataset.pmenu); });
  const inp = $('gfiles'); if (inp) inp.onchange = () => { galUpload(g.id, inp.files); inp.value = ''; };
  const drop = $('gdrop');
  if (drop && driveOn()) {
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('drag'); };
    drop.ondragleave = () => drop.classList.remove('drag');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('drag'); galUpload(g.id, e.dataTransfer.files); };
  }
};
/* ---------- face scanning (gallery photos → fingerprints in studio_faces) ---------- */
const fscan = {};
async function scannedPhotos(gid) {
  const done = new Map();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await store.sb.from('studio_faces').select('photo,n').eq('gallery', gid).range(from, from + 999);
    if (error) throw error;
    for (const r of data) done.set(r.photo, (done.get(r.photo) || 0) + (r.n >= 0 ? 1 : 0));
    if (data.length < 1000) return done;
  }
}
async function faceBox(g) {
  const el = $('gfcb'); if (!el) return;
  const run = fscan[g.id];
  let done;
  try { done = run && run.running ? run.known : await scannedPhotos(g.id); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  if (!$('gfcb')) return;
  const all = photoFiles(g), left = all.filter(f => !done.has(f.id)), faces = [...done.values()].reduce((a, b) => a + b, 0), withF = [...done.values()].filter(Boolean).length;
  el.innerHTML = `<div class="stats mb"><div class="stat"><div class="t"><div><div class="l">Photos scanned</div><div class="v">${all.length - left.length} / ${all.length}</div></div></div></div>
      <div class="stat"><div class="t"><div><div class="l">Faces found</div><div class="v">${faces}</div></div></div><div class="f">in ${withF} photos</div></div></div>
    ${run && run.running ? `<p><b>Scanning ${run.done} of ${run.total}…</b> keep this page open. The first time takes a minute to get ready.</p><div class="upbar"><i style="width:${Math.round(run.done / run.total * 100)}%"></i></div>`
      : left.length ? `<button class="btn pri" id="fscan">🤳 Scan ${left.length} new photo${left.length === 1 ? '' : 's'}</button> <span class="hint">Do this after each upload. A computer is fastest.</span>`
      : all.length ? `<p>${chip('c-green', 'All photos scanned')}</p>` : '<p class="empty">Upload photos first.</p>'}
    ${run && run.err ? `<p class="hint" style="color:var(--red)">${esc(run.err)}</p>` : ''}`;
  const b = $('fscan'); if (b) b.onclick = () => faceScan(g, left, done);
}
async function faceScan(g, files, known) {
  const run = fscan[g.id] = { running: true, done: 0, total: files.length, known, err: '' };
  const stop = e => { e.preventDefault(); e.returnValue = ''; };
  window.addEventListener('beforeunload', stop);
  faceBox(g);
  try {
    const { photoFaces } = await import('./faces.js');
    for (const f of files) {
      let ds = null;
      for (let t = 0; t < 6 && !ds; t++) { try { ds = await photoFaces(t ? await driveBlob(store, f.id) : thumb(f.id, 1280)); } catch (e) { if (t === 5) { run.err = `Could not read ${f.n}: ${e.message}`; break; } await new Promise(r => setTimeout(r, 2000 * 2 ** t)); } }
      if (!ds) continue; // try again on the next scan
      const rows = ds.length ? ds.map((d, n) => ({ gallery: g.id, photo: f.id, n, d: JSON.stringify(d) })) : [{ gallery: g.id, photo: f.id, n: -1 }];
      const { error } = await store.sb.from('studio_faces').upsert(rows, { onConflict: 'gallery,photo,n' });
      if (error) throw error;
      known.set(f.id, ds.length); run.done++;
      if ($('gfcb') && (run.done % 3 === 0 || run.done === run.total)) faceBox(g);
    }
    toast(`Face scan finished: ${run.total} photos`, 'ok');
  } catch (e) { run.err = e.message; toast('Face scan stopped: ' + e.message, 'error'); }
  run.running = false; window.removeEventListener('beforeunload', stop);
  if ($('gfcb')) faceBox(g);
}

async function galUpload(gid, fileList) {
  let files = [...fileList];
  if (!files.length) return;
  if (ups[gid] && ups[gid].running) return toast('Please wait for the current upload to finish.', 'error');
  // Duplicate check: same file name already anywhere in this gallery (or picked twice).
  const have = new Set(galleryFiles(M.get(gid)).map(f => String(f.n).toLowerCase())), seen = new Set();
  const dupes = files.filter(f => { const k = f.name.toLowerCase(), d = have.has(k) || seen.has(k); seen.add(k); return d; });
  const rep = new Map(); // file -> the gallery copies it replaces
  if (dupes.length) {
    const how = await dupeChoice(gid, files, dupes);
    if (!how) return;
    if (how === 'skip') { files = files.filter(f => !dupes.includes(f)); if (!files.length) return toast('Nothing new to add — all of those are already here.'); }
    else if (how === 'both') { // new copies get a free name: Photo_1 (2).jpg
      const used = new Set([...have, ...files.map(f => f.name.toLowerCase())]);
      files = files.map(f => { if (!dupes.includes(f)) return f; const m = f.name.match(/^(.*?)(\.[^.]*)?$/); let n, k = 2; do n = `${m[1]} (${k++})${m[2] || ''}`; while (used.has(n.toLowerCase())); used.add(n.toLowerCase()); return new File([f], n, { type: f.type, lastModified: f.lastModified }); });
    } else { // replace: one copy per name; each takes the place of the gallery photo with that name
      const old = galleryFiles(M.get(gid)), once = new Set();
      files = files.filter(f => { const k = f.name.toLowerCase(); if (once.has(k)) return false; once.add(k); return true; });
      files.forEach(f => { const o = old.filter(x => String(x.n).toLowerCase() === f.name.toLowerCase()); if (o.length) rep.set(f, o); });
    }
  }
  const setName = ((M.get(gid).sets || [])[galSet] || { name: 'Highlights' }).name;
  files = files.filter(upOk);
  if (!files.length) return toast('Those are not photos or videos.', 'error');
  // Pixieset-style: every picked file shows at once as a tile (with a preview), then "Processing", then joins the set.
  const items = files.map((f, i) => ({ f, n: f.name, size: f.size, set: setName, p: 0, st: 'wait', rep: rep.get(f), url: i < 120 && /^image\/(jpe?g|png|webp|gif)$/i.test(f.type) ? URL.createObjectURL(f) : '' }));
  const byFile = new Map(items.map(x => [x.f, x]));
  const bytes = items.reduce((s, x) => s + x.size, 0) || 1;
  const up = ups[gid] = { gid, title: M.get(gid).title || 'Gallery', done: 0, total: files.length, pct: 0, fails: 0, running: true, items, bytes, t0: Date.now(), speed: 0, hist: [] };
  updOpen = true;
  const paint = () => { if (!up.tick) up.tick = setTimeout(() => { up.tick = 0; paintNow(); }, 250); };
  const paintNow = () => {
    const now = Date.now(), sent = up.pct * bytes; up.hist.push([now, sent]); while (up.hist.length > 2 && now - up.hist[0][0] > 4000) up.hist.shift();
    const [t1, b1] = up.hist[0]; if (now - t1 > 500) up.speed = (sent - b1) / ((now - t1) / 1000);
    const bar = $('upbar'), msg = $('upmsg'); if (bar) bar.style.width = Math.round(up.pct * 100) + '%'; if (msg && up.running) msg.textContent = `Uploading ${up.done} of ${up.total}… keep this page open`;
    upTiles(up); updPaint();
  };
  const stop = e => { e.preventDefault(); e.returnValue = ''; };
  window.addEventListener('beforeunload', stop);
  render(); updPaint();
  try {
    let g = M.get(gid);
    if (!g.folder) { const folder = await makeFolder(store, `${g.title || 'Gallery'} (${g.code})`); M.save('gallery', gid, { folder }); g = M.get(gid); }
    let pending = [], timer = null;
    const commit = () => { // add finished photos to the set (a few at a time so other edits are not lost)
      if (!pending.length) return;
      const cur = M.get(gid), ss = (cur.sets && cur.sets.length ? cur.sets : [{ name: setName, files: [] }]).map(s => ({ ...s, files: [...(s.files || [])] }));
      let s = ss.find(x => x.name === setName); if (!s) { s = { name: setName, files: [] }; ss.push(s); }
      const adding = pending.map(r => r.item), swaps = pending.filter(r => r.item && r.item.rep), stars = { ...(cur.stars || {}) }, bin = [];
      let cover = cur.cover;
      s.files = addSorted(s.files, pending.filter(r => !(r.item && r.item.rep)).map(({ item, ...r }) => r), s.sort); pending = [];
      swaps.forEach(({ item, ...r }) => { // the new photo sits where the old one was, keeping its stars and cover
        const olds = new Set(item.rep.map(o => o.id)); let placed = false;
        ss.forEach(x => { const i = x.files.findIndex(f => olds.has(f.id)); if (i >= 0 && !placed) { x.files[i] = r; placed = true; } x.files = x.files.filter(f => !olds.has(f.id)); });
        if (!placed) s.files = addSorted(s.files, [r], s.sort);
        const st = Math.max(0, ...item.rep.map(o => stars[o.id] || 0)); item.rep.forEach(o => delete stars[o.id]); if (st) stars[r.id] = st;
        if (item.rep.some(o => o.id === cover || (o.po && o.po === cover))) cover = r.v ? r.po : r.id;
        bin.push(...item.rep.flatMap(o => [o.id, o.po, o.pv]).filter(Boolean));
      });
      const first = s.files.find(f => !f.v) || s.files.find(f => f.po);
      if (!cover && first) cover = first.v ? first.po : first.id;
      adding.forEach(x => { if (x) { x.st = 'added'; if (x.url) setTimeout(() => URL.revokeObjectURL(x.url), 5000); } });
      M.save('gallery', gid, { sets: ss, ...(swaps.length ? { stars } : {}), ...(cover !== cur.cover ? { cover } : {}) });
      bin.forEach(id => trashFile(store, id).catch(() => {}));
    };
    await uploadMany(store, g.folder, files, (done, total, res, f) => {
      up.done = done;
      const x = byFile.get(f);
      if (res && res.id) { if (x) x.st = 'done'; pending.push({ ...res, item: x }); } else { up.fails++; if (x) { x.st = 'fail'; x.err = (res && res.message) || 'Upload failed'; } }
      clearTimeout(timer); timer = setTimeout(commit, 1200);
      paint();
    }, p => { up.pct = p; paint(); }, { wm: g.wmText || M.biz.name || 'jOsei Media', onFile: (f, p) => { const x = byFile.get(f); if (x && x.st !== 'done' && x.st !== 'fail') { x.p = p; x.st = p >= 1 ? 'proc' : 'up'; } } });
    clearTimeout(timer); commit();
    up.running = false; up.end = Date.now(); updPaint();
    const swapped = items.filter(x => x.rep && x.st === 'added').length, nw = up.total - up.fails - swapped;
    toast((up.fails ? `${up.total - up.fails} files done, ${up.fails} failed. Add the failed ones again.` : [nw && `${nw} file${nw === 1 ? '' : 's'} added`, swapped && `${swapped} replaced`].filter(Boolean).join(', ')) || 'Done', up.fails ? 'error' : 'ok');
  } catch (e) {
    up.running = false; up.end = Date.now(); up.error = e.message; items.forEach(x => { if (x.st !== 'added') x.st = 'fail'; }); toast(e.message, 'error');
  } finally {
    window.removeEventListener('beforeunload', stop);
    items.forEach(x => { if (x.st === 'fail' && x.url) { URL.revokeObjectURL(x.url); x.url = ''; } });
    render(); updPaint();
  }
}
/** Some picked files share a name with photos already here: skip them, replace the old ones, or keep both. */
function dupeChoice(gid, files, dupes) {
  const old = new Map(galleryFiles(M.get(gid)).map(x => [String(x.n).toLowerCase(), x])), urls = [];
  const rows = dupes.slice(0, 6).map(f => { const o = old.get(f.name.toLowerCase()), img = /^image\/(jpe?g|png|webp|gif)$/i.test(f.type);
    const b = img ? URL.createObjectURL(f) : ''; if (b) urls.push(b); return { name: f.name, a: o ? thumb(o.v ? o.po : o.id, 200) : '', b }; });
  const n = dupes.length, fresh = files.length - n, one = n === 1;
  return choose({
    title: one ? 'This photo is already in the gallery' : `${n} photos are already in the gallery`,
    msg: `${one ? 'A file' : 'These files'} with the same name ${one ? 'is' : 'are'} already here (left: in the gallery, right: what you picked).${fresh ? ` The other ${fresh} ${fresh === 1 ? 'file is' : 'files are'} new and will upload either way.` : ''}`,
    rows, more: Math.max(0, n - 6),
    options: [
      { v: 'skip', rec: true, label: one ? 'Skip it' : `Skip these ${n}`, desc: fresh ? `Upload only the ${fresh} new ${fresh === 1 ? 'file' : 'files'}. Nothing in the gallery changes.` : 'Upload nothing. The gallery stays as it is.' },
      { v: 'replace', label: one ? 'Replace the old one' : `Replace the old ${n}`, desc: 'The new file takes the old one\u2019s place, with its stars and cover. The old file goes to your Drive bin (30 days to restore). Client hearts on the old one are not carried over.' },
      { v: 'both', label: 'Keep both', desc: `Upload as a new copy with a number added, e.g. ${(dupes[0].name.match(/^(.*?)(\.[^.]*)?$/) || []).slice(1).map((p, i) => i ? p || '' : p + ' (2)').join('')}` },
    ],
    cancel: 'Cancel upload',
  }).finally(() => urls.forEach(u => setTimeout(() => URL.revokeObjectURL(u), 1000)));
}
/* ---- Upload panel and waiting tiles (like Pixieset: bottom-right card with items, MB and speed) ---- */
const upOk = f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name) || /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm)$/i.test(f.name);
let updOpen = false, updList = false;
const mb = b => (b / 1048576).toFixed(b < 10485760 ? 2 : 1) + ' MB';
const lastUp = () => Object.values(ups).filter(u => u && u.items).sort((a, b) => (b.running - a.running) || (b.t0 - a.t0))[0];
/** Tiles for files still on their way, shown after the set's photos. */
function upTileHTML(x, i) {
  const pct = Math.round(x.p * 100), lab = x.st === 'wait' ? 'Waiting' : x.st === 'up' ? pct + '%' : x.st === 'fail' ? 'Failed' : 'Processing';
  return `<figure class="uptile ${x.st}" data-upi="${i}" title="${esc(x.n)}">${x.url ? `<img src="${x.url}" alt="" decoding="async" loading="lazy">` : `<span class="upnm">${esc(x.n)}</span>`}<div class="upov">${x.st === 'fail' ? '<b>!</b>' : '<i class="upspin"></i>'}<small>${lab}</small></div>${x.st === 'up' ? `<div class="upp"><i style="width:${pct}%"></i></div>` : ''}</figure>`;
}
const upWaiting = (gid, set) => { const u = ups[gid]; return u && u.items ? u.items.map((x, i) => [x, i]).filter(([x]) => x.set === set && x.st !== 'added') : []; };
function upTiles(up) {
  const grid = document.querySelector('#gdrop .pgrid, #gdrop .upgrid'); if (!grid || arg !== up.gid) return;
  up.items.forEach((x, i) => {
    const el = grid.querySelector(`[data-upi="${i}"]`); if (!el) return;
    if (x.st === 'added') return; // stays until the set re-renders with the real photo
    const cls = 'uptile ' + x.st; if (el.className !== cls || x.st === 'up') el.outerHTML = upTileHTML(x, i);
  });
}
function updPaint() {
  let el = $('upd'); const u = lastUp();
  if (!u || !updOpen) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'upd'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  const ok = u.items.filter(x => x.st === 'done' || x.st === 'added').length, left = u.items.filter(x => x.st !== 'done' && x.st !== 'added' && x.st !== 'fail').length;
  const head = u.running
    ? `<span class="updi">${ic('up')}</span><div class="updt"><b>Uploading ${left} item${left === 1 ? '' : 's'}</b><small>${mb(u.pct * u.bytes)} / ${mb(u.bytes)}${u.speed > 0 ? ` · ${(u.speed * 8 / 1e6).toFixed(2)} Mbit/s` : ''}</small></div>`
    : u.fails ? `<span class="updi bad">!</span><div class="updt"><b>${ok} uploaded, ${u.fails} failed</b><small>${esc(u.error || 'Add the failed ones again')}</small></div>`
    : `<span class="updi ok">✓</span><div class="updt"><b>Upload completed</b><small>${ok} item${ok === 1 ? '' : 's'} uploaded</small></div>`;
  el.className = u.running ? 'run' : u.fails ? 'bad' : 'ok';
  el.innerHTML = `<div class="updh">${head}<button class="updb" id="updl" aria-label="${updList ? 'Hide' : 'Show'} the files" aria-expanded="${updList}">${updList ? '⌄' : '⌃'}</button><button class="updb" id="updx" aria-label="Close">×</button></div>
    ${updList ? `<div class="updls"><p class="hint">${esc(u.title)}</p>${u.items.map(x => `<div class="updr ${x.st}"><span>${esc(x.n)}</span><small>${x.st === 'up' ? Math.round(x.p * 100) + '%' : x.st === 'wait' ? 'Waiting' : x.st === 'proc' ? 'Processing' : x.st === 'fail' ? 'Failed' : '✓'}</small></div>`).join('')}</div>` : ''}
    ${u.running ? `<div class="updbar"><i style="width:${Math.round(u.pct * 100)}%"></i></div>` : ''}`;
  $('updl').onclick = () => { updList = !updList; updPaint(); };
  $('updx').onclick = () => { if (u.running) toast('The upload carries on. Keep this page open until it finishes.'); updOpen = false; updPaint(); };
  el.querySelector('.updt').onclick = () => { if (arg !== u.gid || view !== 'gal') go('gal', u.gid); };
}
/** Re-order one set (what clients see too). Photos saved before the app kept dates get them from Google Drive first. */
async function sortSet(gid, si, how) {
  let g = M.get(gid); if (!g) return;
  if (needsDates(how) && (g.sets || []).some(x => (x.files || []).some(f => !f.u))) {
    if (g.folder && driveOn()) {
      toast('Reading photo dates from Google Drive…');
      try {
        const m = await folderDates(store, g.folder); g = M.get(gid);
        const ss = (g.sets || []).map(x => ({ ...x, files: (x.files || []).map(f => { const d = m.get(f.id); return d ? { ...f, u: f.u || d.u, ...(f.t || !d.t ? {} : { t: d.t }) } : f; }) }));
        M.save('gallery', gid, { sets: ss }); g = M.get(gid);
      } catch (e) { toast(e.message, 'error'); }
    } else toast('Older photos have no dates saved. Connect Google Drive to read them; until then they go last.', 'error');
  }
  const ss = (g.sets || []).map(x => ({ ...x, files: [...(x.files || [])] }));
  if (!ss[si]) return;
  ss[si] = { ...ss[si], files: sortFiles(ss[si].files, how), sort: how };
  M.save('gallery', gid, { sets: ss });
  toast(`Sorted: ${sortName(how)}`, 'ok');
}

/** Full-screen photo viewer for the team: arrows, keyboard and swipe; stars, cover and download on the top bar. */
function photoViewer(gid, fid, ids) {
  const g0 = M.get(gid), byId = new Map(galleryFiles(g0).map(f => [f.id, f]));
  const list = (ids && ids.length ? ids : [...byId.keys()]).filter(id => byId.has(id));
  if (!list.length) return;
  let i = Math.max(0, list.indexOf(fid));
  const ov = document.createElement('div'); ov.className = 'gvx'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Photo viewer');
  const last = document.activeElement;
  const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
  const close = () => { document.removeEventListener('keydown', key); ov.remove(); document.body.classList.remove('gvx-on'); if (last && last.focus) last.focus(); };
  const go = d => { if (list.length < 2) return; i = (i + d + list.length) % list.length; draw(); };
  const draw = () => {
    const g = M.get(gid) || g0, f = byId.get(list[i]), st = (g.stars || {})[f.id] || 0, cov = g.cover === f.id || (f.v && f.po && g.cover === f.po), ed = can('gallery');
    ov.innerHTML = `<div class="gvx-top"><button class="gvx-b" data-x aria-label="Close">✕</button><div class="gvx-n"><b>${esc(f.n)}</b><small>${i + 1} of ${list.length}${f.t ? ' · taken ' + esc(when(f.t)) : ''}</small></div>
      <div class="gvx-act">${ed ? `<span class="gvx-st" role="group" aria-label="Team stars">${[1, 2, 3, 4, 5].map(n => `<button class="gvx-s${st >= n ? ' on' : ''}" data-s="${n}" aria-label="${n} star${n > 1 ? 's' : ''}" aria-pressed="${st >= n}">★</button>`).join('')}</span>
      <button class="gvx-b t" data-cov${cov || (f.v && !f.po) ? ' disabled' : ''}>${cov ? 'Cover' : 'Make cover'}</button>` : ''}<button class="gvx-b" data-dl${driveOn() ? '' : ' disabled title="Connect Google Drive first"'} aria-label="Download" title="Download">${ic('up')}</button>${ed ? '<button class="gvx-b" data-more aria-label="More: move to a set, remove" title="More">⋯</button>' : ''}</div></div>
      <div class="gvx-stage">${f.v ? `<iframe src="${videoPlayer(f.id)}" allow="autoplay; fullscreen" allowfullscreen title="${esc(f.n)}"></iframe>` : `<img src="${thumb(f.id, 2000)}" alt="${esc(f.n)}" draggable="false">`}</div>
      ${list.length > 1 ? '<button class="gvx-nav p" data-p aria-label="Previous photo">‹</button><button class="gvx-nav n" data-n aria-label="Next photo">›</button>' : ''}`;
    const q = s => ov.querySelector(s);
    q('[data-x]').onclick = close;
    if (q('[data-p]')) { q('[data-p]').onclick = () => go(-1); q('[data-n]').onclick = () => go(1); }
    ov.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const n = +b.dataset.s, stars = { ...(M.get(gid).stars || {}) }; if (n === (stars[f.id] || 0)) delete stars[f.id]; else stars[f.id] = n; M.save('gallery', gid, { stars }); draw(); });
    if (q('[data-cov]')) q('[data-cov]').onclick = () => { photoCover(gid, f.id); draw(); };
    q('[data-dl]').onclick = () => photosDownload(gid, [f.id]);
    if (q('[data-more]')) q('[data-more]').onclick = () => { close(); photoSheet(gid, f.id); };
    const im = q('.gvx-stage img'); if (im) im.onerror = () => { im.onerror = null; im.src = `https://drive.google.com/thumbnail?id=${f.id}&sz=w2000`; };
    const nx = byId.get(list[(i + 1) % list.length]); if (nx && !nx.v) new Image().src = thumb(nx.id, 2000);
    q('[data-x]').focus();
  };
  let sx = null;
  ov.addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  ov.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
  ov.addEventListener('click', e => { if (e.target === ov || e.target.classList.contains('gvx-stage')) close(); });
  document.addEventListener('keydown', key);
  document.body.appendChild(ov); document.body.classList.add('gvx-on'); draw();
}

function photoSheet(gid, fid) {
  const g = M.get(gid), ss = (g.sets || []).map(s => ({ ...s, files: [...(s.files || [])] }));
  const si = ss.findIndex(s => s.files.some(f => f.id === fid)); if (si < 0) return;
  const f = ss[si].files.find(x => x.id === fid);
  open(`<div class="sh"><h2>${esc(f.n)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="ppv">${f.v ? `<div class="vplay"><iframe src="${videoPlayer(fid)}" allow="autoplay; fullscreen" allowfullscreen title="${esc(f.n)}"></iframe></div>${f.pv ? `<details><summary class="hint">Clients with a balance to pay see this preview</summary><div class="vplay"><iframe src="${videoPlayer(f.pv)}" allow="fullscreen" allowfullscreen loading="lazy" title="Preview"></iframe></div></details>` : '<p class="hint">No preview was made for this video (this device could not read it), so clients with a balance see only a locked card.</p>'}<p class="hint">Drive can take a few minutes after upload before a new video plays.</p>` : tImg(fid, 1200)}</div>
    <div class="row" style="gap:4px;align-items:center;margin:8px 0"><span class="hint">Team stars:</span>${[1, 2, 3, 4, 5].map(n => `<button class="tsb${((g.stars || {})[fid] || 0) >= n ? ' on' : ''}" data-ts="${n}" aria-label="${n} stars">★</button>`).join('')}<button class="more" data-ts="0">Clear</button></div>
    ${ss.length > 1 ? `<label class="fld wide"><span>Set</span><select id="mvs">${ss.map((s, i) => `<option value="${i}"${i === si ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>` : ''}
    <div class="fa"><button class="btn del l" id="prm">${ic('trash')}Remove</button><button class="btn" id="pcv"${g.cover === fid || (f.v && (!f.po || g.cover === f.po)) ? ' disabled' : ''}>Make cover</button><button class="btn pri" data-close>Done</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('pcv').onclick = () => { photoCover(gid, fid); close(); };
    sh.querySelectorAll('[data-ts]').forEach(b => b.onclick = () => { const n = +b.dataset.ts, stars = { ...(M.get(gid).stars || {}) }; if (n) stars[fid] = n; else delete stars[fid]; M.save('gallery', gid, { stars }); sh.querySelectorAll('.tsb').forEach(x => x.classList.toggle('on', +x.dataset.ts <= n)); });
    const mv = $('mvs'); if (mv) mv.onchange = () => { const to = +mv.value; ss[si].files = ss[si].files.filter(x => x.id !== fid); ss[to].files = addSorted(ss[to].files, [f], ss[to].sort); M.save('gallery', gid, { sets: ss }); close(); toast('Moved to ' + ss[to].name, 'ok'); };
    $('prm').onclick = () => { const p = photoRemove(gid, fid); p.then(ok => ok && close()); };
  });
}

/* ==========================================================
   Participants (Kwikpic-style), print orders, price list
   ========================================================== */
const when = iso => (iso ? `${dayLabel(iso.slice(0, 10))} ${new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : '');
const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function downloadCSV(name, rows) {
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv' });
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000);
}
/** Everyone who opened a gallery: registered visitors (name, phone, email) plus browsers that never registered. */
function participants(g) {
  const st = gstat(g), seen = st.seen || {};
  const reg = M.L('visitor').filter(x => x.gallery === g.id);
  const regV = new Set(reg.map(x => x.vid));
  const favOf = vid => ((st.fav || {})[vid] || {}).ids || [];
  const out = reg.map(x => ({ reg: true, name: x.name, phone: x.phone, email: x.email, answer: x.answer, consent: x.consent, first: x.first, last: x.last || (seen[x.vid] || {}).last, visits: num(x.visits) || num((seen[x.vid] || {}).n), imp: num(x.imp) || num((seen[x.vid] || {}).imp), dls: num(x.dls), favs: favOf(x.vid).length || num(x.favs), orders: num(x.orders), verified: x.verified === 'Yes', faces: (seen[x.vid] || {}).face, dev: (seen[x.vid] || {}).dev || '', log: x.log || (seen[x.vid] || {}).log || [], vid: x.vid, id: x.id }));
  Object.entries(seen).filter(([vid]) => !regV.has(vid)).forEach(([vid, p]) => out.push({ reg: false, name: p.name || ((st.fav || {})[vid] || {}).name || '', phone: ((st.fav || {})[vid] || {}).phone || '', email: '', first: p.first, last: p.last, visits: num(p.n), imp: num(p.imp), dls: num(p.dls), favs: favOf(vid).length, orders: 0, faces: p.face, dev: p.dev || '', log: p.log || [], vid }));
  return out.sort((a, b) => String(b.last || '').localeCompare(String(a.last || '')));
}
const partCSV = (g, list) => downloadCSV(`${(g.title || 'gallery').replace(/[^\w ]+/g, '')} participants.csv`, [['Name', 'Phone', 'Email', 'Registered', 'Marketing OK', 'Answer', 'First viewed', 'Last viewed', 'Visits', 'Photo views', 'Downloads', 'Favourites', 'Orders', 'Device', 'Phone checked', 'Selfie matches'],
  ...list.map(p => [p.name || 'Guest', p.phone, p.email, p.reg ? 'Yes' : 'No', p.consent || '', p.answer || '', when(p.first), when(p.last), p.visits, p.imp, p.dls, p.favs, p.orders, p.dev, p.verified ? 'Yes' : '', p.faces ?? ''])]);
function partTable(list) {
  return list.length ? `<div class="tw"><table><thead><tr><th>Who</th><th>Contact</th><th>First viewed</th><th>Last viewed</th><th class="n">Visits</th><th class="n">Photo views</th><th class="n">Downloads</th><th class="n">♥</th></tr></thead><tbody>${list.map(p => `<tr data-row="pt">
    <td><b>${esc(p.name || 'Guest')}</b>${p.reg ? ' ' + chip('c-green', 'Registered') : ''}${p.verified ? ' ' + chip('c-blue', '✔ Phone checked') : ''}${p.faces != null ? ' ' + chip('c-amber', `🤳 in ${p.faces} photos`) : ''}${p.consent === 'Yes' ? ' ' + chip('c-purple', 'Offers OK') : ''}${p.answer ? `<small class="hint" style="display:block">${esc(p.answer)}</small>` : ''}</td>
    <td>${p.phone ? `<a href="${esc(M.wa({ phone: p.phone, wa: p.phone }, ''))}" target="_blank" rel="noopener">${esc(p.phone)}</a>` : ''}${p.email ? `<small style="display:block">${esc(p.email)}</small>` : ''}${p.dev ? `<small class="hint" style="display:block">${esc(p.dev)}</small>` : ''}</td>
    <td>${esc(when(p.first))}</td><td title="${esc((p.log || []).map(when).join('\n'))}">${esc(when(p.last))}</td><td class="n">${p.visits}</td><td class="n">${p.imp}</td><td class="n">${p.dls}</td><td class="n">${p.favs}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="empty">Nobody has opened this gallery yet. Everyone who does shows here, with when they viewed.</p>';
}

function visitorsView() {
  const gals = M.L('gallery'), gid = tabs.vgal || '';
  const list = (gid ? gals.filter(g => g.id === gid) : gals).flatMap(g => participants(g).map(p => ({ ...p, g })));
  const regd = list.filter(p => p.reg), withPhone = list.filter(p => p.phone);
  return `<div class="ph"><div><h1>Participants & leads</h1><p class="sub">Everyone who opened your galleries, when, and what they did</p></div>
    <div class="row"><button class="btn" id="vcsv">${ic('out')}Export to Excel (CSV)</button></div></div>
    <div class="stats mb">
      <div class="stat"><div class="t"><span class="ico i-blue">${ic('users')}</span><div><div class="l">People</div><div class="v">${list.length}</div></div></div><div class="f">${regd.length} registered</div></div>
      <div class="stat"><div class="t"><span class="ico i-green">${ic('phone')}</span><div><div class="l">With a phone number</div><div class="v">${withPhone.length}</div></div></div><div class="f">${list.filter(p => p.consent === 'Yes').length} happy to get offers</div></div>
      <div class="stat"><div class="t"><span class="ico i-gold">${ic('out')}</span><div><div class="l">Downloads</div><div class="v">${sum(list, p => p.dls)}</div></div></div><div class="f">${sum(list, p => p.imp)} photo views</div></div>
    </div>
    <div class="filters"><select id="vgal" aria-label="Gallery"><option value="">All galleries</option>${gals.map(g => `<option value="${g.id}"${g.id === gid ? ' selected' : ''}>${esc(g.title || g.code)}</option>`).join('')}</select><input type="search" data-filter="pt" placeholder="Search names, phones, emails…" aria-label="Search"></div>
    <section class="card">${partTable(list)}</section>`;
}
visitorsView.after = () => {
  $('vgal').onchange = e => { tabs.vgal = e.target.value; render(); };
  $('vcsv').onclick = () => { const gals = M.L('gallery').filter(g => !tabs.vgal || g.id === tabs.vgal); downloadCSV('jOsei gallery participants.csv', [['Gallery', 'Name', 'Phone', 'Email', 'Registered', 'Marketing OK', 'Answer', 'First viewed', 'Last viewed', 'Visits', 'Photo views', 'Downloads', 'Favourites', 'Orders'], ...gals.flatMap(g => participants(g).map(p => [g.title, p.name || 'Guest', p.phone, p.email, p.reg ? 'Yes' : 'No', p.consent || '', p.answer || '', when(p.first), when(p.last), p.visits, p.imp, p.dls, p.favs, p.orders]))]); };
};

/* ---------- phone book (imported Google contacts, searched on demand) ---------- */
const CT_GROUPS = [['', 'All'], ['Clients', 'Clients'], ['Family and Friends', 'Family & friends'], ['Others', 'Others'], ['WhatsApp', 'From WhatsApp']];
let ctRes = { q: null, rows: [], n: {} };
function contactsView() {
  if (A() !== 'admin') return '<p class="empty">Only the admin can open the phone book.</p>';
  const g = tabs.ctg || '';
  return `<div class="ph"><div><h1>Phone book</h1><p class="sub">Your saved phone contacts${ctRes.n[''] ? ` · ${ctRes.n['']} people` : ''}. Only you (admin) can see these.</p></div></div>
    ${tabBar('ctg', CT_GROUPS.map(([v, l]) => [v, l + (ctRes.n[v] != null && v ? ` (${ctRes.n[v]})` : '')]), '')}
    <section class="card"><div class="filters"><input type="search" id="ctq" placeholder="Search name, phone, company, notes…" aria-label="Search contacts" value="${esc(tabs.ctq || '')}"></div>
    <div id="ctl"><p class="empty">Loading…</p></div></section>`;
}
function ctRow(c) {
  const cl = c.client && M.get(c.client);
  return `<div class="li" data-ct="${esc(c.id)}"><div class="av">${initials(c.name)}</div>
    <div class="m"><b>${esc(c.name)}</b><small>${esc([c.phones.join(', '), c.org, c.title, c.email].filter(Boolean).join(' · '))}</small>${c.notes ? `<small style="opacity:.8">${esc(c.notes.slice(0, 140))}</small>` : ''}</div>
    <div class="r row">${(c.labels || []).map(l => chip(l === 'Clients' ? 'c-green' : l === 'Family and Friends' ? 'c-purple' : 'c-grey', l)).join('')}
      ${c.phone ? `<a class="btn sm" href="tel:${esc(c.phone)}" aria-label="Call">${ic('phone')}</a><a class="btn sm wa" href="${M.wa({ phone: c.phone }, '')}" target="_blank" rel="noopener" aria-label="WhatsApp">${ic('wa')}</a>` : ''}
      ${cl ? `<button class="btn sm" data-open="${cl.id}">${esc(cl.code)}</button>` : c.phone ? `<button class="btn sm" data-mkcl="${esc(c.id)}">${ic('plus')}Client</button>` : ''}</div></div>`;
}
async function ctLoad() {
  const box = $('ctl'); if (!box) return;
  const q = (tabs.ctq || '').trim().toLowerCase(), g = tabs.ctg || '', key = q + '|' + g; if (ctRes.q !== key) ctRes.lim = 60;
  if (ctRes.q !== key || ctRes.got !== ctRes.lim) {
    let r = store.sb.from('studio_contacts').select('*').order('name').order('id').limit(ctRes.lim);
    if (q) r = r.ilike('search', `%${q.replace(/[%_]/g, '')}%`);
    if (g) r = r.contains('labels', [g]);
    const { data, error } = await r;
    if (error) { box.innerHTML = `<p class="empty">Could not load the phone book (${esc(error.message)}).</p>`; return; }
    ctRes.q = key; ctRes.got = ctRes.lim; ctRes.rows = data || [];
  }
  if (!ctRes.n['']) {
    await Promise.all(CT_GROUPS.map(async ([v]) => { let r = store.sb.from('studio_contacts').select('id', { count: 'exact', head: true }); if (v) r = r.contains('labels', [v]); const { count } = await r; ctRes.n[v] = count || 0; }));
    if (view === 'contacts') { render(); return; }
  }
  if (!$('ctl')) return;
  $('ctl').innerHTML = ctRes.rows.length ? `<div class="list">${ctRes.rows.map(ctRow).join('')}</div>${ctRes.rows.length >= ctRes.lim ? (ctRes.lim < 1000 ? '<button class="btn" id="ctmore" style="width:100%;margin-top:10px">Show more</button>' : '<p class="sub" style="text-align:center;margin:10px">Showing the first 1,000. Search or pick a group to find the others.</p>') : ''}` : '<p class="empty">Nobody matches that.</p>';
  wire($('ctl'));
  const mo = $('ctmore'); if (mo) mo.onclick = () => { mo.disabled = true; mo.textContent = 'Loading…'; ctRes.lim = Math.min(1000, ctRes.lim < 200 ? 200 : ctRes.lim + 200); ctLoad(); };
  $('ctl').querySelectorAll('[data-mkcl]').forEach(b => b.onclick = async e => {
    e.stopPropagation();
    const c = ctRes.rows.find(x => x.id === b.dataset.mkcl); if (!c) return;
    const id = M.add('client', { name: c.name, phone: c.phone, wa: c.phones[1] || '', email: c.email, org: c.org, notes: c.notes, ctype: 'Individual', source: 'Phone contacts', active: 'Active' });
    c.client = id; await store.sb.from('studio_contacts').update({ client: id }).eq('id', c.id);
    toast(`${c.name} added to Clients`, 'ok'); ctLoad();
  });
}
contactsView.after = () => {
  let t; const i = $('ctq'); if (!i) return;
  i.oninput = () => { clearTimeout(t); t = setTimeout(() => { tabs.ctq = i.value; ctLoad(); }, 250); };
  ctLoad();
};

/* ---------- print & frame orders ---------- */
const ORDER_FLOW = ['New', 'Confirmed', 'Paid', 'Printing', 'Ready', 'Delivered', 'Cancelled'];
const orderCls = s => ({ New: 'c-red', Confirmed: 'c-blue', Paid: 'c-green', Printing: 'c-purple', Ready: 'c-amber', Delivered: 'c-grey', Cancelled: 'c-grey' }[s] || 'c-grey');
function orders() {
  const t = tabs.ord || 'open';
  const all = M.L('order').sort((a, b) => String(b.code).localeCompare(String(a.code)));
  const list = all.filter(o => (t === 'open' ? !['Delivered', 'Cancelled'].includes(o.status) : t === 'all' ? true : o.status === t));
  const owed = sum(all.filter(o => o.status !== 'Cancelled'), o => Math.max(0, num(o.total) - num(o.paid)));
  return `<div class="ph"><div><h1>Print & frame orders</h1><p class="sub">Prints, frames and photobook requests from your galleries, each with the buyer's own details</p></div>
    <div class="row"><a class="btn" href="${publicLink('frames')}" target="_blank" rel="noopener">${ic('link')}Frames page</a><a class="btn" href="${publicLink('photobook')}" target="_blank" rel="noopener">${ic('link')}Photobook maker</a>${A() === 'admin' ? `<button class="btn" data-go="settings" data-arg="store">${ic('set')}Price list</button>` : ''}<button class="btn" id="ocsv">${ic('out')}Export</button></div></div>
    <div class="stats mb">
      <div class="stat"><div class="t"><span class="ico i-red">${ic('bell')}</span><div><div class="l">New</div><div class="v">${all.filter(o => o.status === 'New').length}</div></div></div><div class="f">waiting to be confirmed</div></div>
      <div class="stat"><div class="t"><span class="ico i-purple">${ic('print')}</span><div><div class="l">In progress</div><div class="v">${all.filter(o => ['Confirmed', 'Paid', 'Printing', 'Ready'].includes(o.status)).length}</div></div></div><div class="f">confirmed to ready</div></div>
      ${money() ? `<div class="stat"><div class="t"><span class="ico i-gold">${ic('money')}</span><div><div class="l">Still to collect</div><div class="v">${fmt(owed)}</div></div></div><div class="f">${fmt(sum(all, o => num(o.paid)))} received</div></div>` : ''}
    </div>
    ${tabBar('ord', [['open', 'Open'], ...ORDER_FLOW.map(s => [s, s]), ['all', 'All']], 'open')}
    <section class="card">${filt('ord', 'Search orders…')}${list.length ? `<div class="list">${list.map(o => `<div class="li" data-row="ord" data-order="${o.id}" tabindex="0"><div class="av">${initials(o.name)}</div>
      <div class="m"><b>${esc(o.name)} <small style="font-weight:500;color:var(--mute)">${esc(o.code)}</small></b><small>${esc([o.gtitle, o.book ? `📖 ${o.book.name} · ${(o.book.photos || []).length} photos` : o.frames ? `🖼️ ${o.frames.length === 1 ? `${o.frames[0].name} · ${o.frames[0].size}` : `${o.frames.reduce((n, f) => n + (+f.qty || 1), 0)} frames`}` : o.frame ? `🖼️ ${o.frame.name} · ${o.frame.size}` : o.pbook ? `📖 ${o.pbook.album.name} · ${o.pbook.pages.length} pages` : `${(o.items || []).reduce((n, i) => n + num(i.qty), 0)} item(s)`, o.delivery, o.date && dayLabel(o.date)].filter(Boolean).join(' · '))}</small></div>
      <div class="r">${o.pbook && o.pbook.speed ? chip('c-red', '⚡ ' + o.pbook.speed.name) : ''}${chip(orderCls(o.status), o.status)}${money() ? `<small>${fmt(o.total)}${num(o.paid) ? ' · paid ' + fmt(o.paid) : ''}</small>` : ''}</div></div>`).join('')}</div>` : '<p class="empty">No orders here. Turn on “Sell prints and frames” or “Offer photobooks” in a gallery’s settings.</p>'}</section>`;
}
orders.after = () => {
  document.querySelectorAll('[data-order]').forEach(r => r.onclick = () => orderSheet(r.dataset.order));
  $('ocsv').onclick = () => downloadCSV('jOsei print orders.csv', [['Order', 'Date', 'Status', 'Name', 'Phone', 'Email', 'Gallery', 'Delivery', 'Address', 'Items', 'Total', 'Paid', 'Notes'], ...M.L('order').map(o => [o.code, o.date, o.status, o.name, o.phone, o.email, o.gtitle, o.delivery, o.address, o.book ? `Photobook: ${o.book.name}, ${(o.book.photos || []).length} photos${o.book.text ? `, cover text "${o.book.text}"` : ''} (${(o.book.photos || []).map(p => p.n).join(', ')})` : (o.items || []).map(i => `${i.qty}× ${i.product} (${i.n})`).join('; '), o.total, o.paid, o.notes])]);
};
function orderSheet(id) {
  const o = M.get(id); if (!o) return;
  const wa = M.wa({ phone: o.phone, wa: o.phone }, M.sign(`Hello ${String(o.name || '').split(' ')[0]}, thank you for your ${o.book ? 'photobook request' : o.pbook ? 'photobook' : o.frame || o.frames ? 'frame order' : 'print order'} ${o.code} from "${o.gtitle}". Total ${fmt(o.total)}.${M.biz.momo ? ` You can pay by MoMo to ${M.biz.momo}${M.biz.momoName ? ' (' + M.biz.momoName + ')' : ''}, reference ${o.code}.` : ''}`));
  open(`<div class="sh"><h2>${esc(o.code)} · ${esc(o.name)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">${esc([o.gtitle, o.date && dayLabel(o.date, true), o.delivery, o.address].filter(Boolean).join(' · '))}</p>
    <div class="tabs mb" role="group" aria-label="Status">${ORDER_FLOW.map(s => `<button data-ost="${s}" aria-pressed="${o.status === s}">${s}</button>`).join('')}</div>
    ${o.shirts ? (o.shirts || []).map(shirtView).join('') : ''}    ${o.frame ? frameView(o.frame) : ''}${o.frames ? `${o.track ? `<p class="hint mb">Tracking code <b>${esc(o.track)}</b>${o.ready ? ` · promised ${esc(dayLabel(o.ready.from))} – ${esc(dayLabel(o.ready.to))}` : ''}${o.loc ? ` · ${o.loc.kind === 'delivery' ? 'deliver to' : 'pick up at'} ${esc(o.loc.name)}${o.loc.fee ? ` (+${fmt(o.loc.fee)})` : ''}` : ''}. The client sees the status you set here on Track your order.</p>` : ''}${o.frames.map(frameView).join('')}` : ''}${o.pbook ? pbookView(o) : ''}${o.book ? `<div class="note-card card mb"><b>📖 ${esc(o.book.name)}</b> · ${(o.book.photos || []).length} photos${o.book.over ? ` (${o.book.over} extra)` : ''}${o.book.text ? `<br>Cover text: “${esc(o.book.text)}”` : ''}${o.book.cover ? '<br><small class="hint">The first photo below is the cover they chose.</small>' : ''}</div>
    <div class="pgrid mb">${[...(o.book.cover ? [{ id: o.book.cover, n: (o.book.photos.find(p => p.id === o.book.cover) || {}).n || 'Cover' }] : []), ...(o.book.photos || []).filter(p => p.id !== o.book.cover)].map((p, k) => `<figure>${tImg(p.id, 300)}<figcaption>${k === 0 && o.book.cover ? '★ Cover · ' : ''}${esc(p.n)}</figcaption></figure>`).join('')}</div>` : `<div class="olist">${(o.items || []).map(i => `<div><img loading="lazy" alt="" src="${thumb(i.id, 200)}"><span><b>${esc(i.qty)}× ${esc(i.product)}</b><small>${esc(i.n)}</small></span>${money() ? `<em>${fmt(num(i.price) * num(i.qty))}</em>` : ''}</div>`).join('')}</div>`}
    ${money() ? `<p class="cgtot">${num(o.discount) ? `Subtotal ${fmt(o.subtotal)} · code ${esc(o.coupon || '')} −${fmt(o.discount)} · ` : ''}Total <b>${fmt(o.total)}</b> · paid ${fmt(o.paid || 0)}</p>` : ''}${o.notes ? `<p class="note">${esc(o.notes)}</p>` : ''}
    <p>${esc(o.phone)}${o.email ? ' · ' + esc(o.email) : ''}</p>
    <div class="fa"><button class="btn l" id="ofn">Copy file names</button><a class="btn wa" href="${wa}" target="_blank" rel="noopener">${ic('wa')}WhatsApp</a>${can('order') ? `<button class="btn" id="oed">${ic('edit')}Edit</button>` : ''}<button class="btn pri" data-close>Done</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    sh.querySelectorAll('[data-ost]').forEach(b => b.onclick = () => { if (!can('order')) return; const patch = { status: b.dataset.ost }; if (b.dataset.ost === 'Paid' && num(o.paid) < num(o.total)) patch.paid = o.total; M.save('order', id, patch); close(); toast(`${o.code}: ${b.dataset.ost}`, 'ok'); });
    $('ofn').onclick = () => navigator.clipboard.writeText(o.book ? (o.book.photos || []).map(p => p.n + (p.id === o.book.cover ? ' (cover)' : '')).join('\n') : (o.items || []).map(i => `${i.n} (${i.qty}× ${i.product})`).join('\n')).then(() => toast('File names copied', 'ok'));
    const ed = $('oed'); if (ed) ed.onclick = () => { close(); edit('order', id); };
  });
}

/** A frame order: the client's photo in the frame they chose, cropped the way they placed it. */
/** A photobook made in the client's designer: every page as they laid it out, with links to the photos. */
function pbookView(o) {
  pbFonts();
  const B = o.pbook, a = B.album, src = k => (B.photos[k] ? thumb(B.photos[k].id, 800) : '');
  const P = { title: B.title, sub: B.sub, cs: B.cs && { ...B.cs, k: B.cs.i }, cd: B.cd, cc: B.cc, cx: (B.cx || []).map(x => x && { ...x, k: x.i }), pages: B.pages.map(p => ({ s: p.s.map(s => s && { ...s, k: s.i }) })) };
  const pages = B.pages.map(p => ({ ...p, s: p.s.map(s => s && { ...s, k: s.i }), bg: p.bg ? { ...p.bg, k: p.bg.i } : undefined }));
  const spreads = []; for (let i = 0; i < pages.length; i += 2) spreads.push([i, i + 1]);
  return `<div class="note-card card mb pbov"><b>📖 ${esc(a.name)}</b> · ${a.w} × ${a.h} cm · ${pages.length} pages${B.cover ? ` · ${esc(B.cover.name)} cover` : ''} · ${B.qty || 1} cop${(B.qty || 1) === 1 ? 'y' : 'ies'} · ${B.photos.length} photos${B.help ? '<br><b>They asked us to design or tidy it up.</b>' : ''}
    ${B.sp ? `<br>Spacing: <b>${B.sp.e} cm round the edge, ${B.sp.g} cm between photos</b>` : B.gap && B.gap !== 'classic' ? `<br>Spacing: <b>${B.gap === 'none' ? 'edge to edge' : 'thin lines'}</b>` : ''}
    ${o.track ? `<div class="pbov-p"><span>${o.proof?.ok ? `<b class="ok">✓ Approved${o.proof.ok.name ? ' by ' + esc(o.proof.ok.name) : ''}</b> ${esc(dayLabel(o.proof.ok.at.slice(0, 10)))}` : '<b>Waiting for approval</b>'} · tracking code <b>${esc(o.track)}</b>${o.ready ? ` · promised ${esc(dayLabel(o.ready.from))} – ${esc(dayLabel(o.ready.to))}` : ''}</span>
      <a class="btn sm" href="${publicLink('photobook', 'proof/' + o.track)}" target="_blank" rel="noopener">${ic('link')}Open the book link</a>
      <a class="btn sm" target="_blank" rel="noopener" href="${M.wa({ phone: o.phone, wa: o.phone }, M.sign(`Hello ${String(o.name || '').split(' ')[0]}, here is your photobook to check. Flip through it, pin a note on any spread you want changed, and press Approve when you are happy: ${publicLink('photobook', 'proof/' + o.track)}`))}">${ic('wa')}Send it to them</a></div>
      ${(o.proof?.notes || []).length ? `<ul class="pbov-n">${o.proof.notes.map(n => `<li><b>${n.s === 0 ? 'Cover' : `Spread ${n.s} (pages ${2 * n.s - 1}–${2 * n.s})`}</b> ${esc(n.t)}<small>${esc(n.by || '')} · ${esc(String(n.at).slice(0, 16).replace('T', ' '))}</small></li>`).join('')}</ul>` : ''}` : ''}
    <div class="pbov-s"><figure><span>${coverSpread(P, a, B.cover, src).join('')}</span><figcaption>Cover${B.cd ? ' (back and front)' : ''}</figcaption></figure>${spreads.map(([x, y]) => `<figure><span>${pageHTML(pages[x], a, src, { num: x + 1, gap: bookGap(B, a) })}${pageHTML(pages[y], a, src, { num: y + 1, gap: bookGap(B, a) })}</span><figcaption>${x + 1}–${y + 1}</figcaption></figure>`).join('')}</div>
    ${B.folder ? `<a class="btn sm" href="https://drive.google.com/drive/folders/${encodeURIComponent(B.folder)}" target="_blank" rel="noopener">${ic('out')}Open the photos folder</a>` : ''}
    <p class="hint">Words on pages: ${pages.map((p, i) => (p.t ? `p${i + 1} “${esc(p.t)}”` : '')).filter(Boolean).join(' · ') || 'none'}. Boxes show the part of each photo they chose.</p></div>`;
}

/** A T-shirt in an order: the design or the client's own text and artwork (front and back), sizes and how many. */
function shirtView(x) {
  const side = (s, k) => !s ? '' : `<div class="sov"><b>${k}</b>${s.text ? `<p>Text: “${esc(s.text)}” <span class="sw" style="background:${esc(s.tc || '#151515')}"></span> ${esc(s.font || '')}</p>` : ''}${s.art ? `<a href="https://drive.google.com/file/d/${encodeURIComponent(s.art)}/view" target="_blank" rel="noopener"><img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(s.art)}&sz=w300" alt="artwork" loading="lazy"></a><a class="btn sm" href="https://drive.google.com/uc?export=download&id=${encodeURIComponent(s.art)}" target="_blank" rel="noopener">${ic('out')}Download ${esc(s.an || 'the artwork')}</a>` : ''}${s.ap || s.tp ? `<small class="hint">Placed at ${s.art ? `artwork ${Math.round(s.ap.w)}% wide` : ''}${s.art && s.text ? ', ' : ''}${s.text ? `text ${Math.round(s.tp.w)}% wide` : ''} of the print area</small>` : ''}</div>`;
  const sz = Object.entries(x.sizes || {}).map(([k, n]) => `${k} × ${n}`).join(', ');
  return `<div class="fov"><div><b>👕 ${esc(x.design ? x.design.name : 'Personalised T-shirt')}</b><p>${esc(x.type?.name || '')}${x.colour ? ` · ${esc(x.colour.name)} <span class="sw" style="background:${esc(x.colour.hex)}"></span>` : ''} · <b>${esc(sz)}</b> (${+x.qty || 0} shirts)</p>${x.notes ? `<p>“${esc(x.notes)}”</p>` : ''}
    ${x.design && x.design.pic ? `<img src="${esc(imgSrc(x.design.pic))}" alt="" style="max-width:160px;border-radius:8px">` : ''}<div class="sovs">${side(x.front, 'Front')}${side(x.back, 'Back')}</div></div></div>`;
}
function frameView(f) {
  const size = printSize(f.size, f.orient);
  return `<div class="fov">${framed(f, size, thumb(f.photo, 1200), f.crop || {}, 220)}<div><b>🖼️ ${esc(f.name)}</b><p>${esc(FRAME_STYLES[f.style] || 'Frame')} · ${esc(f.size)} · ${f.orient === 'land' ? 'landscape' : 'portrait'}${+f.qty > 1 ? ` · <b>×${f.qty}</b>` : ''}<br>Photo ${esc(f.n)}${f.px ? ` · ${f.px}×${f.py}px` : ''}<br>Placed at ${Math.round(f.crop?.x ?? 50)}% across, ${Math.round(f.crop?.y ?? 50)}% down${(f.crop?.z || 1) > 1 ? `, zoom ${(+f.crop.z).toFixed(2)}×` : ''}</p>
    <a class="btn sm" href="https://drive.google.com/uc?export=download&id=${encodeURIComponent(f.photo)}" target="_blank" rel="noopener">${ic('out')}Download the original</a> <a class="btn sm" href="https://drive.google.com/file/d/${encodeURIComponent(f.photo)}/view" target="_blank" rel="noopener">Open in Drive</a></div></div>`;
}

/* ---------- QR code for a gallery (print it for events) ---------- */
/* ---------- Watermarks: one studio watermark (Settings) that every gallery uses, unless the gallery picks its own or none ---------- */
const wmLogo = () => (store.settings.system || {}).wmImg || '';
const studioWm = () => (store.settings.system || {}).wm || {};
const wmOptsOf = x => ({ text: x.wmText || M.biz.name || 'jOsei Media', img: wmLogo(), type: x.wmType || 'text', scale: +x.wmScale || 15, op: +x.wmOp || 55, pos: x.wmPos || 'lr', font: x.wmFont || 'sans', color: x.wmColor || 'white' });
const wmPrev = (src, o) => `<div class="wmpv${src ? '' : ' wmpv0'}">${src ? `<img src="${esc(src)}" alt="">` : ''}${o ? wmHTML(o) : ''}</div>`;
function wmControls(x) {
  const w = wmOptsOf(x);
  return `<div class="row" style="gap:6px" role="group" aria-label="Watermark type"><button class="chip${w.type !== 'image' ? ' on' : ''}" data-wt="text">Text</button><button class="chip${w.type === 'image' ? ' on' : ''}" data-wt="image">Logo image</button></div>
    ${w.type === 'image' ? `<div class="row" style="gap:10px;align-items:center;margin:10px 0">${w.img ? `<img class="wmlogo" src="${w.img}" alt="Your watermark logo">` : '<span class="hint">No logo yet.</span>'}<label class="btn sm">${ic('up')}${w.img ? 'Change logo' : 'Upload logo'}<input type="file" id="wmfile" accept="image/png,image/webp,image/jpeg" hidden></label></div><p class="hint">A PNG with a see-through background works best. One logo is shared by all galleries.</p>`
      : `<label class="fld wide" style="margin-top:10px"><span>Watermark text</span><input id="wmtx" value="${esc(x.wmText || '')}" placeholder="${esc(M.biz.name || 'jOsei Media')}" maxlength="60"></label>
    <p class="hint">Font</p><div class="row" style="gap:6px;flex-wrap:wrap" role="group" aria-label="Watermark font">${WM_FONTS.map(([id, n, css]) => `<button class="chip${w.font === id ? ' on' : ''}" data-wf="${id}" aria-pressed="${w.font === id}" style="font-family:${css.replace(/"/g, "'")}">${n}</button>`).join('')}</div>
    <p class="hint" style="margin-top:8px">Colour</p><div class="row" style="gap:6px" role="group" aria-label="Watermark colour">${WM_COLORS.map(([id, n, c]) => `<button class="chip wmcol${w.color === id ? ' on' : ''}" data-wc="${id}" aria-pressed="${w.color === id}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`}
    <label class="fld wide" style="margin-top:8px"><span>Size <b id="wmsv">${w.scale}%</b></span><input type="range" id="wmsc" min="5" max="60" value="${w.scale}"></label>
    <label class="fld wide"><span>Opacity <b id="wmov">${w.op}%</b></span><input type="range" id="wmop" min="10" max="100" value="${w.op}"></label>
    <p class="hint">Position</p><div class="wmgrid" role="group" aria-label="Watermark position">${WM_POS.map(p => `<button class="${w.pos === p ? 'on' : ''}" data-wp="${p}" aria-label="${p}" aria-pressed="${w.pos === p}"><i></i></button>`).join('')}</div>
    <button class="chip${w.pos === 'tile' ? ' on' : ''}" data-wp="tile" style="margin-top:8px">Repeat across the photo</button>`;
}
/** Wire wmControls. get(): the record being edited; save(patch): save and redraw; later(patch): save after a pause; show(opts): redraw only the preview. */
function wireWm(s, { get, save, later, show }) {
  s.querySelectorAll('[data-wt]').forEach(b => b.onclick = () => save({ wmType: b.dataset.wt }));
  s.querySelectorAll('[data-wp]').forEach(b => b.onclick = () => save({ wmPos: b.dataset.wp }));
  s.querySelectorAll('[data-wf]').forEach(b => b.onclick = () => save({ wmFont: b.dataset.wf }));
  s.querySelectorAll('[data-wc]').forEach(b => b.onclick = () => save({ wmColor: b.dataset.wc }));
  let live = {};
  const tx = s.querySelector('#wmtx'); if (tx) tx.oninput = () => { live.wmText = tx.value.trim(); later({ wmText: live.wmText }); show(wmOptsOf({ ...get(), ...live })); };
  [['wmsc', 'wmScale', 'wmsv'], ['wmop', 'wmOp', 'wmov']].forEach(([id, key, lab]) => { const r = s.querySelector('#' + id); if (r) r.oninput = () => { s.querySelector('#' + lab).textContent = r.value + '%'; live[key] = +r.value; show(wmOptsOf({ ...get(), ...live })); later({ [key]: +r.value }); }; });
  const f = s.querySelector('#wmfile'); if (f) f.onchange = async () => {
    const file = f.files[0]; if (!file) return;
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, 600 / bmp.width), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      let url = c.toDataURL('image/png'); if (url.length > 140000) url = c.toDataURL('image/webp', 0.85);
      if (url.length > 140000) return toast('That logo is too detailed. Please use a smaller, simpler PNG.', 'error');
      await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), wmImg: url } });
      save({ wmType: 'image' }); toast('Watermark logo saved', 'ok');
    } catch (e) { toast('Could not read that image: ' + e.message, 'error'); }
  };
}
/** Settings → Gallery watermark: the studio's own watermark, like Pixieset's default watermark. */
function studioWmSheet() {
  const sample = (() => { for (const g of M.L('gallery')) { const f = photoFiles(g)[0]; if (f) return thumb(f.id, 1200); } return ''; })();
  const put = patch => store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), wm: { ...studioWm(), ...patch } } });
  let pend = {}, tmr = null;
  const flush = () => { clearTimeout(tmr); const p = pend; pend = {}; return Object.keys(p).length ? put(p).catch(e => toast(e.message, 'error')) : Promise.resolve(); };
  const later = patch => { Object.assign(pend, patch); clearTimeout(tmr); tmr = setTimeout(flush, 500); };
  const body = () => {
    const w = studioWm(), on = w.on === 'Yes';
    return `<div class="wmset"><div>
      <label class="chk" style="margin-bottom:12px"><input type="checkbox" id="swon"${on ? ' checked' : ''}> Show this watermark on client galleries</label>
      <div class="${on ? '' : 'dsoff'}">${wmControls(w)}
      <label class="chk" style="margin-top:14px"><input type="checkbox" id="swdl"${w.wmDl === 'Yes' ? ' checked' : ''}> Also add it to web-size downloads <small class="hint">(original and high-resolution files stay clean)</small></label></div>
      <p class="hint" style="margin-top:12px">Every gallery uses this, unless you choose “This gallery’s own” or “None” in that gallery’s Design → Watermark.</p></div>
      <div id="swpv">${wmPrev(sample, on ? wmOptsOf(w) : null)}</div></div>`;
  };
  const paint = () => { const b = $('swbody'); if (!b) return; b.innerHTML = body(); wire(b); };
  const save = patch => flush().then(() => put(patch)).then(paint, e => toast(e.message, 'error'));
  function wire(b) {
    b.querySelector('#swon').onchange = e => save({ on: e.target.checked ? 'Yes' : 'No' });
    b.querySelector('#swdl').onchange = e => save({ wmDl: e.target.checked ? 'Yes' : 'No' });
    wireWm(b, { get: studioWm, save, later, show: o => { b.querySelector('#swpv').innerHTML = wmPrev(sample, o); } });
  }
  open(`<div class="sh"><h2>Gallery watermark</h2><button class="x" data-close aria-label="Close">×</button></div><div id="swbody"></div>`, s => {
    s.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { flush(); close(); if (view === 'settings') render(); });
    paint();
  });
}

/* ---------- Design studio (Pixieset-style): looks, cover, typography, colour, grid and watermark, with a live preview ---------- */
let dsnSec = 'looks', dsnDev = 'desk';
function designStudio(g0) {
  loadThemeFonts();
  const ph = samplePhotos(g0), gid = g0.id;
  const G = () => M.get(gid) || g0;
  const title = () => G().title || 'Your gallery', date = () => (G().date ? dayLabel(G().date) : undefined);
  const look = () => { const g = G(); return { cstyle: g.cstyle || 'center', font: g.font || 'sans', theme: g.theme || 'light', grid: g.grid || 'justified' }; };
  const wmOpts = () => { const g = G(); return g.wm === 'Yes' ? wmOptsOf(g) : g.wm !== 'No' && studioWm().on === 'Yes' ? wmOptsOf(studioWm()) : null; };
  const SECS = [['looks', 'Looks', 'star'], ['cover', 'Cover', 'gallery'], ['type', 'Typography', 'edit'], ['colour', 'Colour', 'tag'], ['grid', 'Grid', 'copy'], ['wm', 'Watermark', 'pin']];
  const mini = (v, label, attr, on) => `<button class="dsc${on ? ' on' : ''}" ${attr} aria-pressed="${on}">${themeMock({ ...look(), ...v }, ph, title(), date())}<span>${esc(label)}</span></button>`;
  const options = () => {
    const L = look(), g = G();
    if (dsnSec === 'looks') { const cur = GTHEMES.find(t => t[2] === L.cstyle && t[3] === L.font && t[4] === L.theme && t[5] === L.grid); return `<p class="hint">A look sets the cover, lettering, colours and grid in one tap.</p><div class="dsg">${GTHEMES.map(t => mini({ cstyle: t[2], font: t[3], theme: t[4], grid: t[5] }, t[1], `data-th="${t[0]}"`, !!cur && cur[0] === t[0])).join('')}</div>`; }
    if (dsnSec === 'cover') return `<p class="hint">Where the title sits on the cover photo.</p><div class="dsg">${GCOVERS.map(([id, name]) => mini({ cstyle: id }, name.replace(/ \(.*\)$/, ''), `data-k="cstyle" data-v="${id}"`, L.cstyle === id)).join('')}</div>
      <p class="hint" style="margin-top:12px">Cover photo focus (which part stays in view on phones)</p><div class="row" style="gap:6px;flex-wrap:wrap">${[['center', 'Middle'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']].map(([id, n]) => `<button class="chip${(g.focus || 'center') === id ? ' on' : ''}" data-k="focus" data-v="${id}">${n}</button>`).join('')}</div>`;
    if (dsnSec === 'type') return `<div class="dsf">${GFONTS.map(([id, name]) => `<button class="dsft${L.font === id ? ' on' : ''}" data-k="font" data-v="${id}" aria-pressed="${L.font === id}"><b style="font-family:${FONT_FACE[id] || 'inherit'}">${esc(title())}</b><small>${esc(name)}</small></button>`).join('')}</div>`;
    if (dsnSec === 'colour') return `<div class="dsk">${GCOLORS.map(([id, name]) => { const [bg, fg, ac] = TCOL[id] || TCOL.light; return `<button class="dskc${L.theme === id ? ' on' : ''}" data-k="theme" data-v="${id}" aria-pressed="${L.theme === id}"><i style="background:${bg};color:${fg};border-color:${ac || fg}">Aa<em style="background:${ac || fg}"></em></i><span>${esc(name)}</span></button>`; }).join('')}</div>`;
    if (dsnSec === 'grid') return `<div class="dsg">${GGRIDS.map(([id, name]) => mini({ grid: id }, name, `data-k="grid" data-v="${id}"`, L.grid === id)).join('')}</div>`;
    const src = g.wm === 'Yes' ? 'own' : g.wm === 'No' ? 'none' : 'studio', sw = studioWm();
    return `<p class="hint">Watermark on this gallery's photos <small>(full-size downloads stay clean)</small></p>
      <div class="row" style="gap:6px;flex-wrap:wrap" role="group" aria-label="Watermark for this gallery">${[['studio', 'Studio watermark'], ['own', 'This gallery’s own'], ['none', 'None']].map(([v, l]) => `<button class="chip${src === v ? ' on' : ''}" data-wsrc="${v}" aria-pressed="${src === v}">${l}</button>`).join('')}</div>
      ${src === 'studio' ? `<p class="hint" style="margin-top:10px">${sw.on === 'Yes' ? 'Uses the studio watermark from Settings → Gallery watermark.' : 'The studio watermark is off. Turn it on in Settings → Gallery watermark, or choose “This gallery’s own”.'}</p>` : src === 'own' ? `<div style="margin-top:12px">${wmControls(g)}</div>` : ''}`;
  };
  const preview = () => {
    if (dsnSec === 'wm') { const p = ph[1] || ph[0]; return wmPrev(p && p.src, wmOpts()); }
    return themeMock(look(), ph, title(), date());
  };
  const paint = () => {
    const sh = $('sheet'); if (!sh || !sh.querySelector('.dsn')) return;
    sh.querySelectorAll('[data-sec]').forEach(b => b.setAttribute('aria-current', b.dataset.sec === dsnSec ? 'page' : 'false'));
    sh.querySelector('.dsno').innerHTML = options(); sh.querySelector('.dsnv').innerHTML = preview();
    sh.querySelector('.dsnpv').className = 'dsnpv ' + dsnDev; sh.querySelectorAll('[data-dev]').forEach(b => b.classList.toggle('on', b.dataset.dev === dsnDev));
    wire(sh);
  };
  const save = (patch, quiet) => { M.save('gallery', gid, patch); if (!quiet) paint(); else sh().querySelector('.dsnv').innerHTML = preview(); };
  const sh = () => $('sheet');
  let tmr = null, pend = {}; const later = patch => { Object.assign(pend, patch); clearTimeout(tmr); tmr = setTimeout(() => { const p = pend; pend = {}; M.save('gallery', gid, p); }, 400); };
  function wire(s) {
    s.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { const t = GTHEMES.find(x => x[0] === b.dataset.th); save({ cstyle: t[2], font: t[3], theme: t[4], grid: t[5] }); });
    s.querySelectorAll('[data-k]').forEach(b => b.onclick = () => save({ [b.dataset.k]: b.dataset.v }));
    s.querySelectorAll('[data-wsrc]').forEach(b => b.onclick = () => save({ wm: { studio: '', own: 'Yes', none: 'No' }[b.dataset.wsrc] }));
    wireWm(s, { get: G, save, later, show: o => { s.querySelector('.dsnv').innerHTML = wmPrev((ph[1] || ph[0] || {}).src, o); } });
  }
  open(`<div class="sh"><h2>Design · ${esc(title())}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="dsn">
      <nav class="dsnm" aria-label="Design sections">${SECS.map(([id, n, i]) => `<button data-sec="${id}">${ic(i)}${n}</button>`).join('')}</nav>
      <div class="dsno"></div>
      <div class="dsnpv ${dsnDev}"><div class="row dsndv"><button class="chip" data-dev="desk" aria-label="Computer view">🖥 Computer</button><button class="chip" data-dev="phone" aria-label="Phone view">📱 Phone</button><a class="btn sm" href="${galPreview(G())}" target="_blank" rel="noopener">${ic('eye')}Open the real gallery</a></div><div class="dsnv"></div></div>
    </div>
    <p class="hint" style="margin-top:10px">Changes save as you go. The preview uses this gallery's photos${galleryFiles(G()).length ? '' : ' (stand-in photos until you upload)'}.</p>`, s => {
    s.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    s.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { dsnSec = b.dataset.sec; paint(); });
    s.querySelectorAll('[data-dev]').forEach(b => b.onclick = () => { dsnDev = b.dataset.dev; paint(); });
    paint();
  });
}

const qrSheet = g => linkQR(galLink(g), g.title, 'Scan to see and download your photos');
/** A printable QR poster for any public link (gallery, booking page, gift vouchers, forms, mini sessions…). */
async function linkQR(url, title, sub) {
  const svgQR = await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: '#1b2a4a', light: '#ffffff' } });
  open(`<div class="sh"><h2>QR code: ${esc(title)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="qrcard" id="qrc"><img src="./letterhead.png" alt=""><div class="qr">${svgQR}</div><b>${esc(title)}</b><small>${esc(sub || 'Scan with your phone camera')}</small></div>
    <p class="hint">Print it on a card or show it at the event. Guests scan it with their phone camera.</p>
    <div class="fa"><button class="btn" id="qrd">Download image</button><button class="btn pri" id="qrp">${ic('print')}Print</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('qrd').onclick = async () => { const u = await QRCode.toDataURL(url, { width: 1200, margin: 2, color: { dark: '#1b2a4a' } }); const a = document.createElement('a'); a.href = u; a.download = `${title || 'link'} QR.png`; a.click(); };
    $('qrp').onclick = () => { const w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print.', 'error'); w.document.write(`<html><head><title>${esc(title)}</title><style>body{font-family:Poppins,sans-serif;text-align:center;padding:40px}img{max-width:320px}.qr svg{width:300px;height:300px}b{display:block;font-size:22px;margin-top:10px}</style></head><body>${$('qrc').innerHTML}<script>onload=()=>print()<\/script></body></html>`); w.document.close(); };
  });
}

/* ---------- price list for prints and frames (Settings) ---------- */
/** T-shirts: the blank shirts, colours, sizes, the back-print price and the ready-made designs (the #shirts page). */
function shirtSheet() {
  const st = store.settings.store || {};
  // nothing saved yet: start with real lines to edit (not grey hints, which save as empty)
  const fresh = !(st.shirtTypes || []).length;
  const ex = fresh ? { types: 'Jersey Texture | 45 | 300 GSM: soft, lightweight cotton-blend jersey for everyday prints\nUltra Cotton | 50 | 650 GSM: denser cotton that holds its shape wash after wash', cols: 'White | #ffffff\nBlack | #151515\nGreen | #2f6b3e\nOrange | #e8742c\nGrey | #9a9a9a', back: 6, days: '3-5' } : null;
  open(`<div class="sh"><h2>T-shirts</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">What the T-shirts page sells. Clients pick a ready-made design or put their own name, logo or artwork on a shirt. <a href="${publicLink('shirts')}" target="_blank" rel="noopener">Open the page</a></p>
    ${fresh ? '<p class="hint mb"><b>Filled in with examples to start you off.</b> Change the names and prices to yours, then press Save.</p>' : ''}
    <form class="form"><label class="fld wide"><span>Shirt types</span><textarea id="sht" rows="3" placeholder="Jersey Texture | 45 | 300 GSM: soft, lightweight cotton-blend jersey for everyday prints&#10;Ultra Cotton | 50 | 650 GSM: denser cotton that holds its shape wash after wash">${esc(ex ? ex.types : shirtTypesText(st.shirtTypes))}</textarea><small class="hint">One per line: <b>name | price per shirt | what it is like</b>.</small></label>
    <label class="fld wide"><span>Colours</span><textarea id="shc" rows="3" placeholder="White | #ffffff&#10;Black | #151515&#10;Green | #2f6b3e&#10;Orange | #e8742c&#10;Grey | #9a9a9a">${esc(ex && !(st.shirtColours || []).length ? ex.cols : shirtColoursText(st.shirtColours))}</textarea><small class="hint">One per line: <b>name | colour code</b>.</small></label>
    <label class="fld"><span>Sizes</span><input id="shs" value="${esc((st.shirtSizes || ['S', 'M', 'L', 'XL', '2XL', '3XL']).join(', '))}" placeholder="S, M, L, XL, 2XL, 3XL"></label>
    <label class="fld"><span>Printing the back too adds (per shirt)</span><input id="shb" type="number" min="0" value="${esc(st.shirtBack ?? (ex ? ex.back : ''))}" placeholder="6"></label>
    <label class="fld"><span>Ready in (working days)</span><input id="shd" value="${esc(st.shirtDays || (ex ? ex.days : ''))}" placeholder="3-5"></label>
    <label class="fld wide"><span>Ready-made designs</span><textarea id="shd2" rows="6" placeholder="Gye Nyame Print | Culture | 0 | https://drive.google.com/file/d/…/view | A bold golden Adinkra symbol on black&#10;Saved by Grace | Christian Inspired | 0 | https://… | ">${esc(shirtsText(st.shirts))}</textarea><small class="hint">One per line: <b>name | category | extra price (on top of the shirt) | picture link (Google Drive or any photo link) | short description</b>.</small></label>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="shsv">Save</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('shsv').onclick = async e => {
      e.preventDefault();
      const next = { ...st, shirtTypes: parseShirtTypes($('sht').value), shirtColours: parseShirtColours($('shc').value), shirtSizes: parseSizes($('shs').value), shirtBack: Math.max(0, num($('shb').value)), shirtDays: $('shd').value.trim().slice(0, 30), shirts: parseShirts($('shd2').value) };
      if (!next.shirtTypes.length) { toast('Add at least one shirt type, like: Jersey Texture | 45 | soft cotton (name | price | what it is like)', 'error'); $('sht').focus(); return; }
      try { await store.saveSettings({ ...store.settings, store: next }); close(); toast(`Saved: ${next.shirtTypes.length} shirt type${next.shirtTypes.length === 1 ? '' : 's'}, ${next.shirtColours.length} colours, ${next.shirts.length} design${next.shirts.length === 1 ? '' : 's'}`, 'ok'); } catch (err) { toast(err.message || 'Could not save', 'error'); }
    };
  });
}
function storeSheet() {
  const P = (store.settings.store && store.settings.store.products) || [];
  const txt = P.map(p => [p.name, p.price, p.desc].filter(x => x !== undefined && x !== '').join(' | ')).join('\n');
  open(`<div class="sh"><h2>Prints, frames & photobooks</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">One product per line: <b>name | price | short description</b>. These show in galleries where “Sell prints and frames” is on.</p>
    <form class="form"><label class="fld wide"><span>Prints and frames</span><textarea id="pl" rows="8" placeholder="4×6 print | 10 | Glossy photo paper&#10;8×10 print | 25&#10;A4 frame | 150 | Black or white wooden frame&#10;A3 canvas | 350 | Ready to hang">${esc(txt)}</textarea></label>
    <label class="fld wide"><span>Photobooks</span><textarea id="bkl" rows="5" placeholder="Classic 8×8 photobook | 600 | 30 | 15 | Hard cover, 20 pages&#10;Mini 6×6 album | 250 | 20 | | Soft cover">${esc(booksText((store.settings.store || {}).books))}</textarea><small class="hint">One book per line: <b>name | price | photos included | price per extra photo | description</b>. Leave the extra price empty to stop clients going over. Shown in galleries where “Offer photobooks” is on; clients pick the photos from their favourites.</small></label>
    <label class="fld wide"><span>Photobook maker: books</span><textarea id="pbl" rows="4" placeholder="A4 Landscape | 30x21 | 650 | 20 | 40 | Hard cover, matte pages&#10;12×12 Square | 30x30 | 900 | 20 | 50&#10;Standard 10×13 | 33x25 | 800 | 20 | 45">${esc(albumsText((store.settings.store || {}).albums))}</textarea><small class="hint">One book per line: <b>name | page size in cm (width x height) | price | pages included | price for each 2 more pages | description</b>. Clients design these on the Photobook maker page.</small></label>
    <label class="fld wide"><span>Photobook maker: covers</span><textarea id="pcl" rows="4" placeholder="Photo cover | photo | | 0&#10;Brown leather | leather | #6b3f22 | 150&#10;Black suede | suede | #1d1d1f | 120&#10;Wine suede | suede | #6d1023 | 120&#10;Blue lux | lux | #14306b | 200 | out">${esc(coversText((store.settings.store || {}).covers))}</textarea><small class="hint">One cover per line: <b>name | photo, leather, suede, lux or linen | colour (like #6b3f22) | extra price | out</b> (write “out” when it is out of stock).</small></label>
    <label class="fld wide"><span>Photobook maker: book cases (optional)</span><textarea id="pkl" rows="2" placeholder="Regular book case | 45 | A black slide-in case&#10;Customised book case | 95 | Your choice of material and design printed on it">${esc(casesText((store.settings.store || {}).cases))}</textarea><small class="hint">One case per line: <b>name | price | short description</b>. Clients can add one when they order.</small></label>
    <label class="fld wide"><span>Photobook maker: faster turnaround (optional)</span><textarea id="psl" rows="2" placeholder="Express | 2 | 250 | Ready in 48 hours (working days)&#10;Super express | 1 | x2 | Ready in 24 hours">${esc(speedsText((store.settings.store || {}).speeds))}</textarea><small class="hint">One per line: <b>name | working days | extra | short description</b>. The extra is an amount on top of each book (250), or <b>x2</b> for double the book price. Standard stays as your usual days.</small></label>
    <label class="fld wide"><span>Photobooks page: before you order (optional)</span><textarea id="ptm" rows="3" placeholder="Full payment is needed before we start printing.&#10;Send your photos grouped and in the order you want them.">${esc((store.settings.store || {}).pbTerms || '')}</textarea><small class="hint">One point per line. Shown on the Photobooks page so clients know your terms.</small></label>
    <label class="fld wide"><span>Photobooks page: questions and answers (optional)</span><textarea id="pfq" rows="3" placeholder="Can I make changes after ordering? | Yes, until we start printing. WhatsApp us as soon as you can.">${esc((store.settings.store || {}).pbFaq || '')}</textarea><small class="hint">One per line: <b>question | answer</b>. Yours are shown first, then the usual ones.</small></label>
    <label class="fld wide"><span>Frames & canvas (the Frames page)</span><textarea id="frl" rows="6" placeholder="Classic black | frame | black | 5x7 A5: 86, 8x12 A4: 151, 12x16 A3: 242, 24x36: 857 | Solid wood, glass front&#10;Gallery white | mat | white | 8x12 A4: 200, 12x16 A3: 320 | White frame with a mount&#10;Gold ornate | frame | gold | 8x12 A4: 220, 16x20 A2: 480&#10;Canvas wrap | canvas | white | 12x16 A3: 190, 16x20 A2: 280, 24x36: 599 | Texture finish, no glare">${esc(framesText((store.settings.store || {}).frames))}</textarea><small class="hint">One frame per line: <b>name | style | colour | sizes | description</b>. Style: frame, mat (with a white mount), float, canvas or mount. Colour: black, white, gold, silver, walnut, oak or a colour code like #7c1d1d. Sizes in inches, each with its price: <b>8x12 A4: 151, 12x16 A3: 242</b>. Clients see them at <a href="${publicLink('frames')}" target="_blank" rel="noopener">your Frames page</a>, upload a photo to see it framed, and order.</small></label></form>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="pls">Save</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('pls').onclick = async () => {
      const products = $('pl').value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0] && num(x[1]) > 0).map(([name, price, desc], i) => ({ id: 'p' + (i + 1) + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10), name, price: num(price), desc: desc || '' }));
      const books = parseBooks($('bkl').value), frames = parseFrames($('frl').value), albums = parseAlbums($('pbl').value), covers = parseCovers($('pcl').value), cases = parseCases($('pkl').value), speeds = parseSpeeds($('psl').value);
      try { await store.saveSettings({ ...store.settings, store: { ...(store.settings.store || {}), products, books, frames, albums, covers, cases, speeds, pbTerms: $('ptm').value.trim().slice(0, 3000), pbFaq: $('pfq').value.trim().slice(0, 6000) } }); close(); toast(`Saved: ${products.length} print products, ${books.length} photobook${books.length === 1 ? '' : 's'}, ${frames.length} frame${frames.length === 1 ? '' : 's'}, ${albums.length} designer book${albums.length === 1 ? '' : 's'}`, 'ok'); } catch (e) { toast(e.message, 'error'); }
    };
  });
}

/* ---------- reviews (Pixo-style) ---------- */
function reviews() {
  const rs = M.L('review').sort((a, b) => String(b.date || b._at).localeCompare(String(a.date || a._at)) || num(b.seq) - num(a.seq));
  const shown = rs.filter(r => r.show !== 'No'), avg = rs.length ? sum(rs, r => Math.min(5, num(r.rating))) / rs.length : 0;
  const revd = new Set(rs.map(r => r.job));
  const ask = M.L('job').filter(j => ['Delivered', 'Closed'].includes(j.status) && !revd.has(j.id)).slice(0, 8);
  const projects = cid => M.L('job').filter(j => { const b = M.booking(j.booking); return b && b.client === cid; }).length;
  const since = cid => { const c = M.client(cid); return c && c.added ? `${MN[+c.added.slice(5, 7) - 1].slice(0, 3)} ${c.added.slice(0, 4)}` : ''; };
  return `<div class="ph"><div><h1>Reviews</h1><p class="sub">What clients say. Shown reviews appear on your public portfolio.</p></div>
      <div class="row"><a class="btn" href="${publicLink('portfolio')}" target="_blank" rel="noopener">${ic('link')}Portfolio</a>${can('review', true) ? `<button class="btn pri" data-new="review">${ic('plus')}Add review</button>` : ''}</div></div>
    <div class="stats"><div class="stat"><div class="t"><span class="ico i-gold">${ic('star')}</span><div><div class="l">Average rating</div><div class="v">${avg ? avg.toFixed(1) : '—'} ${starsHTML(avg)}</div></div></div><div class="f">${rs.length} review${rs.length === 1 ? '' : 's'}<em>${rs.length - shown.length} hidden from the portfolio</em></div></div></div>
    ${ask.length ? `<div class="mb">${card('Ask for a review', `<div class="list">${ask.map(j => { const b = M.booking(j.booking), c = M.clientOf(b); const wa = c ? M.wa(c, M.reviewAsk(j)) : ''; return `<div class="li"><div class="av">${initials(c && c.name)}</div><div class="m"><b>${esc(c ? c.name : j.code)}</b><small>${esc([j.code, b && b.service, j.status].filter(Boolean).join(' · '))}</small></div><div class="r"><span class="row">${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">Ask on WhatsApp</a>` : ''}<button class="btn sm" data-copy="${esc(publicLink('review', j.id))}">Copy link</button></span></div></div>`; }).join('')}</div>`, '<small>delivered jobs with no review yet</small>')}</div>` : ''}
    <div class="row mb"><span class="hint">Portfolio look:</span><div class="seg" role="group" aria-label="Review style">${RV_THEMES.map(([k, l]) => `<button data-rvt="${k}" aria-pressed="${rvTheme() === k}"${A() === 'admin' ? '' : ' disabled'}>${l}</button>`).join('')}</div></div>
    ${rs.length ? `<div class="${['pixo', 'dark'].includes(rvTheme()) ? 'rvs rvs-' + rvTheme() + ' rvdark' : 'grid g2'}">${rs.map((r, i) => `<div class="rwrap">${reviewCard({ ...r, photo: r.photo || galCoverFor(r), projects: r.client ? projects(r.client) : num(r.projects), since: r.client ? since(r.client) : r.since || '' }, i, rvTheme())}
      <div class="row" style="padding:0 16px 14px">${chip(r.show === 'No' ? 'c-grey' : 'c-green', r.show === 'No' ? 'Hidden' : 'Shown')}${can('review') ? `<button class="btn sm" data-set="${r.id}|show|${r.show === 'No' ? 'Yes' : 'No'}">${r.show === 'No' ? 'Show' : 'Hide'}</button><button class="btn sm" data-edit="${r.id}">Edit</button>` : ''}<button class="btn sm" data-rvd="${r.id}">🎨 Share designs</button></div></div>`).join('')}</div>`
      : `<div class="card"><p class="empty">No reviews yet. Send the review link when a job is delivered.</p></div>`}`;
}
const rvTheme = () => (M.biz.rvTheme || 'pixo');
/* "Share your review": the review on the client's gallery photo, in 12 designs (1080×1080) */
async function rvDesigns(id) {
  const r = M.get(id); if (!r) return;
  const gal = M.L('gallery').find(x => (r.gallery && x.id === r.gallery) || (r.job && x.job === r.job));
  const photo = r.photo || (gal && gal.cover) || '';
  // More pictures to design with: the rest of the client's gallery (cover first).
  const pool = [photo, ...(gal ? galleryFiles(gal).map(f => f.id) : [])].filter((v, i, a) => v && a.indexOf(v) === i);
  open(`<div class="sh"><h2>Share this review</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">${esc(r.name || 'Client')} · ${'★'.repeat(Math.round(num(r.rating) || 5))}. Ready-made pictures for Instagram, Facebook and WhatsApp Status${photo ? ', using their gallery photos' : '. Tip: link the review to a gallery to use its photos'}.</p>
    <div class="rvtg" id="rvtg"><p class="empty">Making the designs…</p></div>
    <div class="fa">${pool.length > 1 ? '<button class="btn" id="rvmore" disabled>✨ Make more designs</button>' : ''}<button class="btn pri" data-close>Done</button></div>`, sh => { sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close); });
  try {
    const { RV_TEMPLATES, drawReview, loadPhoto } = await import('./rvtemplates.js');
    const data = { name: r.name, rating: r.rating, text: r.text, biz: M.biz.name || 'jOsei Media Hub' };
    let n = 0, next = 1;
    const add = async (tid, label, img) => {
      const c = await drawReview(tid, img, data);
      const box = $('rvtg'); if (!box) return false;
      n++;
      const fig = document.createElement('figure'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', label + ' review design');
      fig.appendChild(c);
      fig.insertAdjacentHTML('beforeend', `<figcaption><span>${esc(label)}</span><button class="btn sm" data-a="dl" aria-label="Download ${esc(label)}">${ic('out')}</button>${navigator.canShare ? `<button class="btn sm" data-a="sh" aria-label="Share ${esc(label)}">${ic('link')}</button>` : ''}</figcaption>`);
      const file = () => new Promise(res => c.toBlob(b => res(new File([b], `review-${(r.name || 'client').replace(/[^\w]+/g, '-')}-${tid}-${n}.png`, { type: 'image/png' })), 'image/png'));
      fig.querySelector('[data-a=dl]').onclick = async () => { const f = await file(); const u = URL.createObjectURL(f); const a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20000); };
      const shb = fig.querySelector('[data-a=sh]'); if (shb) shb.onclick = async () => { const f = await file(); if (navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: `${r.name}: ${r.text || ''}`.slice(0, 280) }).catch(() => {}); else toast('Sharing pictures is not supported here. Use download.', 'error'); };
      box.appendChild(fig);
      return true;
    };
    // a batch = every design with the next photo, in a shuffled order so each batch looks different
    const batch = async (count) => {
      const more = $('rvmore'); if (more) more.disabled = true;
      const img = await loadPhoto(pool[next % pool.length]); next++;
      const order = RV_TEMPLATES.slice().sort(() => Math.random() - 0.5).slice(0, count);
      for (const [tid, label] of order) if (!(await add(tid, label, img))) return;
      if ($('rvmore')) $('rvmore').disabled = false;
    };
    const first = await loadPhoto(pool[0]);
    if ($('rvtg')) $('rvtg').innerHTML = '';
    for (const [tid, label] of RV_TEMPLATES) if (!(await add(tid, label, first))) return;
    if (pool.length > 1) { await batch(4); if ($('rvmore')) $('rvmore').onclick = () => batch(12); }
  } catch (e) { const box = $('rvtg'); if (box) box.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}
const galCoverFor = r => { const g = M.L('gallery').find(x => (r.gallery && x.id === r.gallery) || (r.job && x.job === r.job)); return g ? g.cover || '' : ''; };
reviews.after2 = () => document.querySelectorAll('[data-rvt]').forEach(b => b.onclick = async () => { try { await store.saveSettings({ ...store.settings, business: { ...M.biz, rvTheme: b.dataset.rvt } }); toast('Portfolio review style saved', 'ok'); render(); } catch (e) { toast(e.message, 'error'); } });
reviews.after = () => { reviews.after2(); document.querySelectorAll('[data-rvd]').forEach(b => b.onclick = () => rvDesigns(b.dataset.rvd)); document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Review link copied', 'ok'))); };

/* ==========================================================
   Reports
   ========================================================== */
/* Cost of doing business (like CloudSpot's calculator): what each shoot really costs, and the lowest price that pays you. */
function codbSheet() {
  const t = today(), from = addDays(t, -365), exp = M.L('expense').filter(e => e.date >= from && e.date <= t), pays = M.L('payment').filter(p => p.date >= from && p.date <= t);
  const jobs = M.L('job').filter(j => { const b = M.booking(j.booking); return b && b.sdate >= from && b.sdate <= t && j.status !== 'Cancelled'; });
  const avgSale = jobs.length ? Math.round(sum(pays, p => num(p.amount)) / jobs.length) : 0;
  const c = { costs: Math.round(sum(exp, e => num(e.amount)) / 12), pay: 3000, tax: 10, shoots: Math.round(jobs.length / 12) || 4, hours: 8, per: 150, ...((store.settings.system || {}).codb || {}) };
  const F = (k, l, h) => `<label class="fld"><span>${l}</span><input name="${k}" type="number" min="0" step="any" value="${esc(c[k])}" inputmode="decimal">${h ? `<small class="hint">${h}</small>` : ''}</label>`;
  open(`<div class="sh"><h2>Price calculator</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Find the lowest price for one shoot that covers your costs and pays you. Filled in from the last 12 months; change any number.</p>
    <form class="form" id="cdf">${F('costs', 'Business costs per month (GH₵)', 'Rent, data, electricity, software, gear payments, marketing. Your expenses average this.')}
      ${F('pay', 'What you want to take home per month (GH₵)')}${F('tax', 'Tax and savings (% of price)')}
      ${F('shoots', 'Shoots per month', `You did about ${Math.round(jobs.length / 12 * 10) / 10} a month this year.`)}${F('hours', 'Hours per shoot', 'Meeting, travel, shooting, editing, delivery.')}${F('per', 'Cost of each shoot (GH₵)', 'Transport, assistant, prints, album.')}
      <div class="wide card cdout" id="cdo"></div>
      <div class="fa"><button type="button" class="btn" data-close>Close</button><button class="btn pri">Save these numbers</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('cdf'), v = k => Math.max(0, +f.elements[k].value || 0);
    const paint = () => {
      const n = Math.max(1, v('shoots')), base = (v('costs') + v('pay')) / n + v('per'), price = Math.ceil(base / (1 - Math.min(90, v('tax')) / 100) / 10) * 10, hr = v('hours') ? price / v('hours') : 0;
      const gap = avgSale ? avgSale - price : 0;
      $('cdo').innerHTML = `<div class="stats"><div class="stat"><div class="t"><div><div class="l">Lowest price per shoot</div><div class="v">${fmt(price)}</div></div></div><div class="f">About ${fmt(Math.round(hr))} an hour of your time</div></div>
        <div class="stat"><div class="t"><div><div class="l">Your average sale</div><div class="v">${avgSale ? fmt(avgSale) : '–'}</div></div></div><div class="f">${!avgSale ? 'No shoots in the last 12 months' : gap >= 0 ? `${fmt(gap)} above what you need ✓` : `<b style="color:var(--red)">${fmt(-gap)} below what you need</b>`}</div></div></div>
        <p class="hint" style="margin:8px 0 0">${fmt(Math.round(v('costs') / n))} costs + ${fmt(Math.round(v('pay') / n))} your pay + ${fmt(v('per'))} shoot costs, then ${v('tax')}% for tax and savings. To earn ${fmt(v('pay'))} a month at your average sale you need ${avgSale ? Math.ceil((v('costs') + v('pay')) / Math.max(1, avgSale * (1 - v('tax') / 100) - v('per'))) : '–'} shoots a month.</p>`;
    };
    f.oninput = paint; paint();
    f.onsubmit = async e => { e.preventDefault(); const codb = Object.fromEntries(['costs', 'pay', 'tax', 'shoots', 'hours', 'per'].map(k => [k, v(k)])); try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), codb } }); toast('Saved', 'ok'); } catch (er) { toast(er.message, 'error'); } };
  });
}
reports.after = () => { const b = $('codbb'); if (b) b.onclick = codbSheet; const a = $('acctb'); if (a) a.onclick = acctSheet; };
function reports() {
  if (!money()) return noAccess();
  const t = today(), y = +(tabs.yr || t.slice(0, 4));
  const data = { payments: M.L('payment'), expenses: M.L('expense'), bookings: M.L('booking'), clients: M.L('client') };
  const mm = monthByMonth(y, data), max = Math.max(1, ...mm.map(x => Math.max(x.rev, x.exp)));
  const yr = totals(`${y}-01-01`, `${y}-12-31`, data.payments, data.expenses), mo = totals(t.slice(0, 7) + '-01', t.slice(0, 7) + '-31', data.payments, data.expenses);
  const byCat = {}; data.expenses.filter(e => String(e.date).startsWith(y)).forEach(e => byCat[e.cat || 'Other'] = (byCat[e.cat || 'Other'] || 0) + num(e.amount));
  const bySvc = {}; data.payments.filter(p => String(p.date).startsWith(y)).forEach(p => { const b = M.booking(p.booking); const k = (b && b.service) || 'Other'; bySvc[k] = (bySvc[k] || 0) + num(p.amount); });
  const bySrc = {}; data.bookings.filter(b => String(b.edate).startsWith(y)).forEach(b => { bySrc[b.source || 'Not recorded'] = (bySrc[b.source || 'Not recorded'] || 0) + 1; });
  const top = data.clients.map(c => ({ c, s: M.stats(c, t) })).filter(x => x.s.spent > 0).sort((a, b) => b.s.spent - a.s.spent).slice(0, 8);
  const enq = sum(mm, x => x.enquiries), won = sum(mm, x => x.won);
  const kv = o => Object.keys(o).length ? `<dl class="kv">${Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${typeof v === 'number' && v > 50 ? fmt(v) : v}</dd>`).join('')}</dl>` : '<p class="empty">Nothing yet.</p>';
  return `<div class="ph"><div><h1>Reports</h1><p class="sub">Money in, money out, and where the work comes from</p></div><div class="row"><button class="btn sm" data-go="breport">${ic('chart')}Business report</button><button class="btn sm" id="acctb">${ic('money')}Accountant export</button><button class="btn sm" id="codbb">${ic('chart')}Price calculator</button><button class="btn sm" data-tab="yr:${y - 1}">‹ ${y - 1}</button><b>${y}</b><button class="btn sm" data-tab="yr:${y + 1}">${y + 1} ›</button></div></div>
    <div class="stats">
      <div class="stat"><div class="t"><span class="ico i-green">${ic('money')}</span><div><div class="l">Money in ${y}</div><div class="v">${fmt(yr.rev)}</div></div></div><div class="f">This month<em>${fmt(mo.rev)}</em></div></div>
      <div class="stat"><div class="t"><span class="ico i-red">${ic('out')}</span><div><div class="l">Spent ${y}</div><div class="v">${fmt(yr.exp)}</div></div></div><div class="f">This month<em>${fmt(mo.exp)}</em></div></div>
      <div class="stat"><div class="t"><span class="ico i-purple">${ic('chart')}</span><div><div class="l">Profit ${y}</div><div class="v">${fmt(yr.profit)}</div></div></div><div class="f">This month<em class="${mo.profit < 0 ? 'bad' : 'good'}">${fmt(mo.profit)}</em></div></div>
      <div class="stat"><div class="t"><span class="ico i-gold">${ic('book')}</span><div><div class="l">Enquiries won</div><div class="v">${enq ? Math.round(won / enq * 100) : 0}%</div></div></div><div class="f">${won} of ${enq} enquiries<em></em></div></div>
    </div>
    <section class="card mb"><h2>Month by month</h2><div class="bars" role="img" aria-label="Money in and spent per month">${mm.map(x => `<div title="${MN[x.month - 1]}: in ${fmt(x.rev)}, out ${fmt(x.exp)}"><i style="height:${x.rev / max * 100}%"></i><i class="e" style="height:${x.exp / max * 100}%"></i></div>`).join('')}</div>
      <div class="bl">${MN.map(n => `<span>${n.slice(0, 3)}</span>`).join('')}</div><div class="leg"><span><i style="background:var(--brand)"></i>Money in</span><span><i style="background:var(--gold)"></i>Spent</span></div>
      <div class="tw" style="margin-top:12px"><table><thead><tr><th>Month</th><th class="n">In</th><th class="n">Out</th><th class="n">Profit</th><th class="n">Enquiries</th><th class="n">Won</th><th class="n">New clients</th></tr></thead><tbody>
      ${mm.map(x => `<tr style="cursor:auto"><td>${MN[x.month - 1]}</td><td class="n">${fmt(x.rev)}</td><td class="n">${fmt(x.exp)}</td><td class="n">${fmt(x.profit)}</td><td class="n">${x.enquiries}</td><td class="n">${x.won}</td><td class="n">${x.newClients}</td></tr>`).join('')}</tbody></table></div></section>
    <div class="grid g3 mb">${card('Income by service', kv(bySvc))}${card('Spending by category', kv(byCat))}${card('Where enquiries came from', kv(bySrc))}</div>
    ${card('Top clients (all time)', top.length ? `<div class="list">${top.map(({ c, s }) => `<button class="li" data-open="${c.id}"><div class="av">${initials(c.name)}</div><div class="m"><b>${esc(c.name)}</b><small>${s.jobs} jobs · ${esc(s.tier)}</small></div><div class="r"><b>${fmt(s.spent)}</b></div></button>`).join('')}</div>` : '<p class="empty">No payments yet.</p>')}`;
}

/* ==========================================================
   Team, rates, settings, more
   ========================================================== */
const teamLink = () => location.origin + location.pathname + '#staff';
const LV = { edit: ['Can change', 'c-green'], view: ['View only', 'c-blue'], none: ['Hidden', 'c-grey'] };
const amSuper = () => !!(store.me && store.me.srole === 'Super Administrator');
const roleLabel = s => s.srole || ({ admin: 'Admin', secretary: 'Secretary', staff: 'Staff' }[s.access] + ' (no role yet)');
const customised = s => { const r = roleOf(s.srole); return !!(r && r[1] !== 'admin' && PERM_AREAS.some(([k]) => (s.perms || {})[k] && (s.perms || {})[k] !== r[2][k])); };
function team() {
  const admin = A() === 'admin';
  return `<div class="ph"><div><h1>Team</h1><p class="sub">Who can sign in, their role, and what they can see and change</p></div>${admin ? `<button class="btn pri" id="addst">${ic('plus')}Team member</button>` : ''}</div>
    <section class="card mb"><div class="list">${store.staff.map(s => `<div class="li"><div class="av">${initials(s.name)}</div><div class="m"><b>${esc(s.name)}</b><small>${esc([s.code, s.role, s.phone, s.email].filter(Boolean).join(' · '))}</small></div>
      <div class="r">${chip(s.access === 'admin' ? 'c-purple' : s.access === 'secretary' ? 'c-blue' : 'c-grey', roleLabel(s))}${customised(s) ? chip('c-amber', 'custom') : ''}${!s.active ? chip('c-grey', 'inactive') : s.user_id ? '<small style="color:var(--green)">Can sign in</small>' : '<small>No login yet</small>'}
      ${admin ? `<span class="row"><button class="btn sm" data-st="${s.id}">Edit</button>${!s.user_id && s.active ? `<button class="btn sm pri" data-login="${s.id}">Create login</button>` : ''}</span>` : ''}</div></div>`).join('')}</div></section>
    ${admin ? card('Team sign-in link', `<p class="sub" style="margin:0 0 8px">Send this to your team. It is not shown anywhere on your public website: visitors only ever see the website.</p><div class="row" style="gap:8px;flex-wrap:wrap"><input readonly value="${esc(teamLink())}" style="flex:1;min-width:220px" aria-label="Team sign-in link"><button class="btn" id="tlcopy">${ic('copy')}Copy</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Sign in to jOsei Studio here: ' + teamLink())}">${ic('wa')}WhatsApp</a></div>`) : ''}
    ${card('Roles', `<p class="sub mb">Each person gets a role, which sets what they can see and change. An administrator can adjust it for one person (Edit → Permissions). Everyone always sees their own tasks, notifications and duty roster.</p>
      <div class="tw"><table class="ptbl"><thead><tr><th>Role</th>${PERM_AREAS.map(([k, l]) => `<th title="${esc(l)}">${esc(l.split(/[,:]/)[0])}</th>`).join('')}</tr></thead><tbody>
      ${STAFF_ROLES.map(([n, , p, d]) => `<tr><td><b>${esc(n)}</b><small>${esc(d)}</small></td>${PERM_AREAS.map(([k]) => `<td><i class="pdot ${p[k]}" title="${LV[p[k]][0]}"></i></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="leg" style="margin-top:6px"><span><i class="pdot edit"></i>Can change</span><span><i class="pdot view"></i>View only</span><span><i class="pdot none"></i>Hidden</span></div>`)}`;
}
team.after = () => {
  const a = $('addst'); if (a) a.onclick = () => staffSheet(null);
  const tl = $('tlcopy'); if (tl) tl.onclick = () => navigator.clipboard.writeText(teamLink()).then(() => toast('Link copied', 'ok'), () => toast(teamLink()));
  document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => staffSheet(store.staff.find(s => s.id === b.dataset.st)));
  document.querySelectorAll('[data-login]').forEach(b => b.onclick = () => loginSheet(store.staff.find(s => s.id === b.dataset.login)));
};
function staffSheet(s) {
  const L = M.lists, F = [['name', 'Full name', 'text', { req: 1 }], ['code', 'Staff ID', 'text', { def: 'ST-' + String(store.staff.length + 1).padStart(2, '0') }], ['role', 'Job title', 'list:Staff Roles', { hint: 'Shown on the team list, e.g. Creative Director' }],
    ['phone', 'Phone', 'tel'], ['email', 'Email', 'email'], ['resp', 'Responsibilities', 'area', { wide: 1 }], ['active', 'Active', 'select', { options: [['true', 'Active'], ['false', 'Inactive']], def: 'true' }]];
  const v = s ? { ...s, active: String(s.active) } : {};
  const lockedSuper = s && s.srole === 'Super Administrator' && !amSuper();
  if (lockedSuper) return toast('Only a Super Administrator can change a Super Administrator.', 'error');
  let role = s ? s.srole || '' : 'Freelancer', perms = { ...((s && s.perms) || {}) };
  const roleOpts = STAFF_ROLES.filter(r => r[0] !== 'Super Administrator' || amSuper());
  const grid = () => {
    const r = roleOf(role);
    if (!r) return `<p class="hint">No role yet: the old access level applies (${esc((s && s.access) || 'staff')}). Tick one or more roles to set exactly what they can see and change.</p>`;
    if (r[1] === 'admin') return `<p class="hint">${esc(r[0])}: everything, including the team and settings.</p>`;
    return `<div class="list">${PERM_AREAS.map(([k, l]) => { const cur = perms[k] || r[2][k]; return `<div class="li"><div class="m"><b>${esc(l)}</b>${cur !== r[2][k] ? '<small style="color:var(--amber, #b7791f)">changed from the role</small>' : ''}</div>
      <div class="seg" role="group" style="min-width:290px">${['none', 'view', 'edit'].map(x => `<button type="button" data-pa="${k}:${x}" aria-pressed="${cur === x}">${LV[x][0]}</button>`).join('')}</div></div>`; }).join('')}</div>
      <button type="button" class="btn sm" id="preset" style="margin-top:8px">Reset to what ${roleNames(r[0]).length > 1 ? 'these roles allow' : 'the ' + esc(r[0]) + ' role allows'}</button>`;
  };
  open(`<div class="sh"><h2>${s ? 'Edit ' + esc(s.name) : 'New team member'}</h2>${s && A() === 'admin' ? `<button class="btn sm" id="sthist" style="margin-left:auto;margin-right:8px">${ic('eye')}History</button>` : ''}<button class="x" data-close aria-label="Close">×</button></div>
    <form class="form" id="sf">${F.map(f => field(f, v[f[0]], { lists: L, staffNames: [] })).join('')}</form>
    <section class="card mb" style="margin-top:12px"><h2>Role and permissions</h2>
      <div class="fld"><span>Roles <small>(tick all that apply)</small></span><div class="rolepick" id="srole">${roleOpts.map(r => `<label><input type="checkbox" value="${esc(r[0])}"${roleNames(role).includes(r[0]) ? ' checked' : ''}> ${esc(r[0])}</label>`).join('')}</div></div>
      <p class="hint" id="rdesc" style="margin:6px 0 10px"></p><div id="pgrid"></div></section>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="ss">Save</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const sh2 = $('sthist'); if (sh2) sh2.onclick = () => auditSheet(String(s.id), s.name, 'staff');
    const paint = () => {
      const r = roleOf(role); $('rdesc').textContent = r ? r[3] : '';
      $('pgrid').innerHTML = grid();
      sh.querySelectorAll('[data-pa]').forEach(b => b.onclick = () => { const [k, x] = b.dataset.pa.split(':'); perms[k] = x; paint(); });
      const rs = $('preset'); if (rs) rs.onclick = () => { perms = {}; paint(); };
    };
    $('srole').onchange = e => {
      let names = [...sh.querySelectorAll('#srole input:checked')].map(x => x.value);
      // a Super Administrator has everything already: that role stands alone
      if (e.target.value === 'Super Administrator' && e.target.checked) names = ['Super Administrator'];
      else names = names.filter(n => n !== 'Super Administrator');
      sh.querySelectorAll('#srole input').forEach(x => { x.checked = names.includes(x.value); });
      role = STAFF_ROLES.map(r => r[0]).filter(n => names.includes(n)).join(', '); perms = {}; paint();
    };
    paint();
    $('ss').onclick = async () => {
      const d = readForm($('sf'), F); if (!d.name) return toast('Name is needed', 'error');
      d.active = d.active !== 'false';
      if (s) d.id = s.id;
      const r = roleOf(role);
      d.srole = r ? r[0] : null;
      d.access = r ? r[1] : (s ? s.access : 'staff');
      d.perms = r ? Object.fromEntries(PERM_AREAS.map(([k]) => [k, r[1] === 'admin' ? 'edit' : perms[k] || r[2][k]])) : {};
      if (s && s.user_id === store.user.id && d.access !== 'admin') return toast("You can't remove your own admin access.", 'error');
      try { await store.saveStaff(d); close(); toast('Saved', 'ok'); } catch (e) { toast(/Super Administrator/.test(e.message) ? e.message : e.message, 'error'); }
    };
  });
}

/* ---------- audit log: who changed what, and when (written by the database itself) ---------- */
const ACT = { add: ['Added', 'c-green'], edit: ['Changed', 'c-blue'], delete: ['Deleted', 'c-red'], restore: ['Restored', 'c-purple'], erase: ['Erased for good', 'c-red'] };
const fieldLabel = (kind, k) => { if (k.startsWith('system.')) return 'Settings: ' + k.slice(7); const f = (FORMS[kind] || []).find(x => x[0] === k); return f ? f[1] : k; };
const auditVal = v => v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v).slice(0, 160) : String(v).slice(0, 160);
const recTitle = a => { if (a.tbl === 'staff') { const p = store.staff.find(x => String(x.id) === a.row_id); return p ? p.name : 'Team member'; } if (a.tbl === 'settings') return 'Settings'; const r = M.get(a.row_id); return r ? [r.code, r.name || r.title || r.task || (r.client && M.get(r.client) ? M.get(r.client).name : '')].filter(Boolean).join(' ') : a.row_id; };
const kindLabel = a => a.tbl === 'staff' ? 'Team' : a.tbl === 'settings' ? 'Settings' : (KINDS[a.kind] ? KINDS[a.kind][2] : a.kind);
const auditLi = (a, showRec = true) => {
  const ch = Object.entries(a.changes || {}).filter(([k]) => !['code'].includes(k) || a.action !== 'add');
  const lines = a.action === 'add' ? ch.filter(([, [, b]]) => b !== '' && b !== null).slice(0, 6).map(([k, [, b]]) => `<li><b>${esc(fieldLabel(a.kind, k))}</b>: ${esc(auditVal(b))}</li>`)
    : ch.slice(0, 12).map(([k, [o, n]]) => `<li><b>${esc(fieldLabel(a.kind, k))}</b>: ${esc(auditVal(o))} → ${esc(auditVal(n))}</li>`);
  return `<div class="li aud"><div class="m"><div class="row" style="gap:6px;flex-wrap:wrap">${chip(ACT[a.action] ? ACT[a.action][1] : 'c-grey', ACT[a.action] ? ACT[a.action][0] : a.action)}${showRec ? `<b ${a.tbl === 'rows' && M.get(a.row_id) ? `data-open="${esc(a.row_id)}" style="cursor:pointer;text-decoration:underline"` : ''}>${esc(kindLabel(a))}: ${esc(recTitle(a))}</b>` : ''}</div>
    <small>${esc(a.who || '')} · ${esc(new Date(a.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</small>
    ${lines.length ? `<ul class="audl">${lines.join('')}${ch.length > lines.length ? `<li class="hint">and ${ch.length - lines.length} more</li>` : ''}</ul>` : ''}</div></div>`;
};
async function auditFetch(f = {}) {
  let q = store.sb.from('studio_audit').select('*').order('at', { ascending: false }).limit(f.limit || 200);
  if (f.row) q = q.eq('row_id', f.row);
  if (f.who) q = q.eq('who', f.who);
  if (f.kind) q = f.kind === 'staff' || f.kind === 'settings' ? q.eq('tbl', f.kind) : q.eq('kind', f.kind);
  if (f.act) q = q.eq('action', f.act);
  if (f.from) q = q.gte('at', f.from + 'T00:00:00Z');
  if (f.to) q = q.lte('at', f.to + 'T23:59:59Z');
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}
function auditView() {
  const f = tabs.aud || {};
  const kinds = [['', 'Everything'], ['staff', 'Team'], ['settings', 'Settings'], ...Object.entries(KINDS).filter(([k]) => k !== 'notif').map(([k, v]) => [k, v[2]])];
  return `<div class="ph"><div><h1>Audit log</h1><p class="sub">Who did what, what changed, and when. Kept for two years; nobody can change it.</p></div></div>
    <section class="card mb"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">
      <label class="fld"><span>Person</span><select id="auw"><option value="">Everyone</option>${[...store.staff.map(s => s.name), 'Website / automatic'].map(n => `<option${f.who === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="fld"><span>What</span><select id="auk">${kinds.map(([k, l]) => `<option value="${k}"${(f.kind || '') === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label class="fld"><span>Action</span><select id="aua"><option value="">Any</option>${Object.entries(ACT).map(([k, [l]]) => `<option value="${k}"${f.act === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="fld"><span>From</span><input type="date" id="auf" value="${esc(f.from || '')}"></label>
      <label class="fld"><span>To</span><input type="date" id="aut" value="${esc(f.to || '')}"></label>
    </div></section>
    <section class="card"><div class="list" id="aul"><p class="empty">Loading…</p></div></section>`;
}
auditView.after = async () => {
  const f = tabs.aud || {};
  const set = (k, v) => { tabs.aud = { ...(tabs.aud || {}), [k]: v }; render(); };
  [['auw', 'who'], ['auk', 'kind'], ['aua', 'act'], ['auf', 'from'], ['aut', 'to']].forEach(([id, k]) => { $(id).onchange = e => set(k, e.target.value); });
  const el = $('aul');
  try {
    const list = await auditFetch(f);
    if (!$('aul')) return;
    el.innerHTML = list.length ? list.map(a => auditLi(a)).join('') + (list.length >= 200 ? '<p class="hint" style="padding:8px">Showing the latest 200. Narrow it down with the filters above.</p>' : '') : '<p class="empty">Nothing recorded for this choice yet. Changes made from now on show here.</p>';
    wire(el);
  } catch (e) { el.innerHTML = `<p class="empty">${esc(/permission|denied|policy/i.test(e.message) ? 'Your role cannot see the audit log.' : e.message)}</p>`; }
};
/** One record's history, from its edit form. */
async function auditSheet(id, title, tbl) {
  open(`<div class="sh"><h2>History: ${esc(title || '')}</h2><button class="x" data-close aria-label="Close">×</button></div><div class="list" id="ahl"><p class="empty">Loading…</p></div>`, async sh => {
    wire(sh);
    try {
      const list = await auditFetch({ row: id, limit: 100 });
      const el = $('ahl'); if (!el) return;
      el.innerHTML = list.length ? list.map(a => auditLi(a, false)).join('') : `<p class="empty">No changes recorded yet. ${tbl === 'staff' ? '' : 'The log started with phase 7, so older changes are not in it.'}</p>`;
    } catch (e) { const el = $('ahl'); if (el) el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  });
}

function loginSheet(s) {
  open(`<div class="sh"><h2>Create a login for ${esc(s.name)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">They sign in with this email and password, then can change the password under Settings. Pick a temporary password and tell them in person or by phone.</p>
    <form class="form" id="lf"><label class="fld wide"><span>Email</span><input name="email" type="email" value="${esc(s.email || '')}" autocomplete="off"></label>
    <label class="fld wide"><span>Temporary password (8+ characters)</span><input name="pw" type="text" autocomplete="new-password"></label></form>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="lc">Create login</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('lc').onclick = async () => {
      const f = $('lf'), em = f.email.value.trim(), pw = f.pw.value;
      if (!em || pw.length < 8) return toast('Enter an email and a password of 8+ characters.', 'error');
      $('lc').disabled = true;
      try { await store.createLogin(s.id, em, pw); close(); toast(`${s.name} can now sign in.`, 'ok'); } catch (e) { $('lc').disabled = false; toast(e.message, 'error'); }
    };
  });
}

function rates() {
  const rows = M.L('rate').sort((a, b) => (a.cat + a.name).localeCompare(b.cat + b.name));
  const by = {}; rows.forEach(r => (by[r.cat || 'Other'] = by[r.cat || 'Other'] || []).push(r));
  return `<div class="ph"><div><button class="more" data-go="settings">← Settings</button><h1>Rates & packages</h1><p class="sub">The price list used for quotes and invoices</p></div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="rsend">${ic('wa')}Send a rate card</button><button class="btn" id="rprice">🧮 Price a job</button>${money() && can('booking', true) ? `<button class="btn" data-askjob>✨ Ask about a job</button>` : ''}${can('rate', true) ? `<button class="btn pri" data-new="rate">${ic('plus')}Package</button>` : ''}</div></div>
    ${can('rate', true) && missing(rows).length ? `<div class="card mb" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:200px"><b>jOsei rate cards</b><br><small class="hint">${missing(rows).length} prices from your rate cards (weddings, baptisms, events, funerals, parties, drone, printing, design, frames) are not in this list yet. Add them so you can change any price here.</small></div><button class="btn pri" id="rload">Add the rate cards</button></div>` : ''}
    ${filt('rt', 'Search packages…')}<div class="grid g2">${Object.entries(by).map(([k, rs]) => card(esc(k), `<div class="list">${rs.map(r => `<button class="li" data-open="${r.id}" data-row="rt"><div class="m"><b>${esc(r.name)}</b>${r.ctype ? ` <span class="chip c-grey">${esc(r.ctype)} only</span>` : ''}<small>${esc(String(r.incl || '').replace(/\n/g, ' · '))}</small></div><div class="r"><b>${fmt(r.price)}</b><small>${esc(r.unit || '')}</small></div></button>`).join('')}</div>`)).join('')}</div>`;
}

rates.after = () => {
  const ctx = { M, open, close, toast };
  const a = $('rsend'); if (a) a.onclick = () => sendSheet(ctx);
  const b = $('rprice'); if (b) b.onclick = () => priceSheet(ctx);
  const l = $('rload'); if (l) l.onclick = () => importCards(M, toast, { ...ctx, after: render });
};
function settings() {
  const admin = A() === 'admin', biz = M.biz, S = M.S, theme = localStorage.getItem(THEME) || 'light';
  const BF = [['name', 'Business name', 'text', { def: 'jOsei Media Hub' }], ['tin', 'TIN'], ['phones', 'Phones (footer)'], ['email', 'Email (footer)', 'email'], ['address', 'Address (footer)', 'text', { wide: 1 }],
    ['services', 'Services line (footer)', 'text', { wide: 1 }], ['site', 'Portfolio / Pixo link', 'url', { wide: 1 }],
    ['whatsapp', 'WhatsApp number for clients', 'tel'], ['intro', 'Portfolio introduction', 'area', { wide: 1 }], ['pdf', 'Portfolio PDF link (shows a Download PDF button)', 'url', { wide: 1 }], ['notifyPhone', 'Text me on this number when a client sends a selection or pays (needs SMS set up)', 'tel'],
    ['instagram', 'Instagram link (portfolio footer)', 'url'], ['facebook', 'Facebook link', 'url'], ['tiktok', 'TikTok link', 'url'], ['youtube', 'YouTube link', 'url'],
    ['hours', 'Opening hours (portfolio footer)', 'text', { ph: 'Mon–Sat, 8am–6pm' }], ['replyTime', 'We reply within (portfolio)', 'text', { ph: '24 hours' }],
    ['frameNote', 'Frames and photobooks: delivery and turnaround', 'text', { wide: 1, ph: 'Ready in 2–3 working days. Pick up in Bolga or we deliver.' }],
    ['frameDays', 'Frames: working days until ready (e.g. 2-3)', 'text', { ph: '2-3' }],
    ['pbDays', 'Photobooks: working days until ready (e.g. 5-7)', 'text', { ph: '5-7' }],
    ['frameLocs', 'Frames checkout: pick-up points and delivery areas, one per line (“Pickup: name | fee” or “Delivery: area | fee”)', 'area', { wide: 1, ph: 'Pickup: Studio, GNA Building, Bolgatanga | 0\nDelivery: Bolgatanga town | 20\nDelivery: Navrongo | 40' }],
    ['momo', 'MoMo number'], ['momoName', 'MoMo name'], ['momoReg', 'MoMo registered name'], ['bank', 'Bank'], ['acctName', 'Account name'], ['acctNo', 'Account number'], ['branch', 'Branch'], ['signName', 'Signature name'], ['signTitle', 'Signature title']];
  const SF = [['depositPct', 'Usual deposit %', 'pct'], ['turnaround', 'Delivery days after shoot', 'num'], ['express48', 'Express 48h charge (GH₵)', 'money'], ['express24', 'Express 24h charge (GH₵)', 'money'], ['dueSoon', '"Due soon" means within (days)', 'num'], ['quoteDays', 'Quote links stay open for (days)', 'num'], ['maxPerDay', 'Shoots per day before the booking page says “fully booked” (0 = off)', 'num'], ['bookFrom', 'Booking page: first start time (hour, e.g. 8)', 'num'], ['bookTo', 'Booking page: last start time (hour, e.g. 17)', 'num'], ['slotMins', 'Booking page: minutes between start times', 'num'],
    ['specialDays', 'Show special days within (days)', 'num'], ['notContacted', '"Not contacted" after (days)', 'num'], ['vipAt', 'VIP after spending (GH₵)', 'money'], ['countryCode', 'Country code', 'text'], ['tips', 'Offer a tip when clients pay the balance online', 'yesno', { def: 'Yes' }], ['signOff', 'Message sign-off', 'text', { wide: 1 }]];
  return `<div class="ph"><div><h1>Settings</h1><p class="sub">Signed in as ${esc(store.email)} · ${esc(A())}</p></div></div>
    <div class="grid g2 mb">
      ${heroPicsCard()}
      ${card('Colour theme', `<p class="sub" style="margin:0 0 10px">Pick a look for the app. Each person's choice is saved on their own phone or computer. “Classic” is the plain look from before.</p>${skinButtons()}`)}
      ${card('Look', `<div class="seg" role="group" aria-label="Theme">${[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match phone']].map(([v, l]) => `<button data-theme-set="${v}" aria-pressed="${theme === v}">${l}</button>`).join('')}</div>`)}
      ${card('Your account', `<div class="row"><button class="btn" id="cpw">Change password</button><button class="btn" id="rsy">Reload all data</button><button class="btn del" id="so3">Sign out</button></div>`)}
    </div>
    <div class="quick mb"><button data-go="rates"><span class="ico i-purple">${ic('inv')}</span>Rates & packages</button><button data-go="team"><span class="ico i-blue">${ic('team')}</span>Team</button><button id="bklink"><span class="ico i-gold">${ic('link')}</span>Online booking link</button>${admin ? `<button id="stl"><span class="ico i-red">${ic('print')}</span>Prints, frames & photobooks</button><button id="shl"><span class="ico i-blue">${ic('print')}</span>T-shirts</button><a href="${publicLink('frames')}" target="_blank" rel="noopener"><span class="ico i-gold">${ic('link')}</span>Frames page</a><a href="${publicLink('photobook')}" target="_blank" rel="noopener"><span class="ico i-purple">${ic('link')}</span>Photobook maker</a>` : ''}${admin ? `<button id="ctt"><span class="ico i-purple">${ic('edit')}</span>Contract templates</button><button id="qnt"><span class="ico i-blue">${ic('task')}</span>Questionnaires</button><button data-go="coupons"><span class="ico i-gold">${ic('gift')}</span>Coupons</button><button id="msgs"><span class="ico i-green">${ic('wa')}</span>Message templates</button><button id="lists"><span class="ico i-navy">${ic('set')}</span>Drop-down lists</button><button id="cfb"><span class="ico i-gold">${ic('edit')}</span>Custom fields</button>` : ''}</div>
    ${admin ? `<section class="card mb"><h2>Business details <small>printed on quotations, invoices and receipts</small></h2><form class="form" id="bf">${BF.map(f => field(f, biz[f[0]], ctx())).join('')}</form><div class="fa"><button class="btn pri" id="bs">Save business details</button></div></section>
    <section class="card mb"><h2>Studio numbers</h2><form class="form" id="nf">${SF.map(f => field(f, S[f[0]], ctx())).join('')}</form><div class="fa"><button class="btn pri" id="ns">Save numbers</button></div></section>
    <section class="card mb" id="drv"><h2>Google Drive for galleries <small>photos are stored in your Drive</small></h2><div id="drvb"><p class="empty">Checking Google Drive…</p></div></section>
    <section class="card mb"><h2>Gallery watermark <small>your logo or name on client photos</small></h2><div class="row" style="align-items:center;gap:10px"><span class="hint" style="flex:1;margin:0">${studioWm().on === 'Yes' ? `On · ${studioWm().wmType === 'image' ? 'your logo' : 'text'}${studioWm().wmDl === 'Yes' ? ' · also on web-size downloads' : ''}` : 'Off'}</span><button class="btn" id="swm">${ic('edit')}Edit watermark</button></div></section>
    <section class="card mb" id="smsc"><h2>SMS codes for galleries <small>check visitors' phone numbers</small></h2><div id="smsb"><p class="empty">Checking…</p></div></section>
    <section class="card mb" id="wac"><h2>WhatsApp Business <small>chats, templates, automatic messages</small></h2><div id="wab"><p class="empty">Checking…</p></div></section>
    <section class="card mb" id="intc"><h2>Integrations <small>email, phone notifications, WhatsApp, Drive, SMS</small></h2><div id="intb"><p class="empty">Checking…</p></div></section>
    <section class="card mb" id="ntfc"><h2>Notifications and summaries <small>morning and Monday summaries, reminders</small></h2><div id="ntfb"></div></section>
    <section class="card mb" id="wlc"><h2>Website visitors and leads <small>privacy, and follow-up reminders</small></h2><div id="wlb"></div></section>
    <section class="card mb" id="galac"><h2>Gallery alerts <small>what clients do in their galleries</small></h2><div id="galab"></div></section>
    <section class="card mb" id="autoc"><h2>Automatic reminders <small>sent by SMS every morning at 8</small></h2><div id="autob"></div></section>
    <section class="card mb" id="payc"><h2>Online payments <small>clients pay by MoMo or card (Paystack)</small></h2><div id="payb"><p class="empty">Checking…</p></div></section>` : ''}`;
}
settings.after = () => {
  if ($('cfb')) $('cfb').onclick = customSheet;
  if ($('drv')) driveCard();
  if ($('swm')) $('swm').onclick = studioWmSheet;
  if ($('smsc')) smsCard();
  if ($('payc')) payCard();
  if ($('autoc')) autoCard();
  if ($('galac')) galAlertCard();
  if ($('wlc')) webLeadCard();
  if ($('ntfc')) notifyCard();
  if ($('intc')) integrationsCard();
  if ($('wac')) waCard();
  const stl = $('stl'); if (stl) stl.onclick = storeSheet;
  const shl = $('shl'); if (shl) shl.onclick = shirtSheet;
  const ctt = $('ctt'); if (ctt) ctt.onclick = contractTplSheet;
  const qnt = $('qnt'); if (qnt) qnt.onclick = () => questTplSheet(0);
  if (arg === 'store' && stl) { arg = ''; storeSheet(); }
  const BF = ['name', 'tin', 'phones', 'email', 'address', 'services', 'site', 'whatsapp', 'intro', 'pdf', 'notifyPhone', 'instagram', 'facebook', 'tiktok', 'youtube', 'hours', 'replyTime', 'frameNote', 'frameDays', 'pbDays', 'frameLocs', 'momo', 'momoName', 'momoReg', 'bank', 'acctName', 'acctNo', 'branch', 'signName', 'signTitle'].map(k => [k]);
  const SF = [['depositPct', '', 'pct'], ['turnaround', '', 'num'], ['express48', '', 'money'], ['express24', '', 'money'], ['dueSoon', '', 'num'], ['specialDays', '', 'num'], ['notContacted', '', 'num'], ['vipAt', '', 'money'], ['countryCode'], ['tips'], ['signOff']];
  document.querySelectorAll('[data-theme-set]').forEach(b => b.onclick = () => { localStorage.setItem(THEME, b.dataset.themeSet); applyTheme(); render(); });
  wireSkins($('main')); wireHeroPics();
  $('cpw').onclick = passwordSheet; $('rsy').onclick = () => { store.resync(); toast('Reloading…'); }; $('so3').onclick = signOut;
  $('bklink').onclick = () => { const u = location.origin + location.pathname + '#book'; navigator.clipboard.writeText(u).then(() => toast('Booking link copied: ' + u, 'ok'), () => askText('Booking link', u)); };
  const save = async (patch, msg) => { try { await store.saveSettings({ ...store.settings, ...patch }); toast(msg, 'ok'); } catch (e) { toast(e.message, 'error'); } };
  const bs = $('bs'); if (bs) bs.onclick = () => save({ business: readForm($('bf'), BF) }, 'Business details saved');
  const ns = $('ns'); if (ns) ns.onclick = () => { const d = readForm($('nf'), SF); Object.keys(d).forEach(k => d[k] === '' && delete d[k]); save({ system: { ...(store.settings.system || {}), ...d } }, 'Numbers saved'); };
  const ms = $('msgs'); if (ms) ms.onclick = () => {
    const m = M.messages;
    open(`<div class="sh"><h2>Message templates</h2><button class="x" data-close aria-label="Close">×</button></div><p class="sub mb">{name} becomes the client's preferred first name. The sign-off is added at the end.</p>
      <form class="form" id="mf">${Object.keys(m).map(k => `<label class="fld wide"><span>${esc(k)}</span><textarea name="${esc(k)}" rows="3">${esc(m[k].text)}</textarea></label>`).join('')}</form>
      <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="msv">Save</button></div>`, sh => {
      sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
      $('msv').onclick = () => { const f = $('mf'), out = {}; Object.keys(m).forEach(k => out[k] = { ...m[k], text: f.elements[k].value }); save({ messages: out }, 'Templates saved'); close(); };
    });
  };
  const ls = $('lists'); if (ls) ls.onclick = () => {
    const L = M.lists;
    open(`<div class="sh"><h2>Drop-down lists</h2><button class="x" data-close aria-label="Close">×</button></div><p class="sub mb">One item per line. Statuses drive the automatic rules, so rename those with care.</p>
      <form class="form" id="lf2">${Object.keys(L).map(k => `<label class="fld"><span>${esc(k)}</span><textarea name="${esc(k)}" rows="5">${esc(L[k].join('\n'))}</textarea></label>`).join('')}</form>
      <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="lsv">Save</button></div>`, sh => {
      sh.closest('#sheet').classList.add('wide');
      sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
      $('lsv').onclick = () => { const f = $('lf2'), out = {}; Object.keys(L).forEach(k => out[k] = f.elements[k].value.split('\n').map(s => s.trim()).filter(Boolean)); save({ lists: out }, 'Lists saved'); close(); };
      return () => sh.closest('#sheet').classList.remove('wide');
    });
  };
};
function galAlertCard() {
  const el = $('galab'); if (!el) return;
  const pr = (store.settings.system || {}).galAlerts || {}, mode = pr.mode || 'instant', types = pr.types || {}, adm = A() === 'admin';
  el.innerHTML = `<p class="sub mb">Alerts go to the bell of you and the secretary. A finished selection always alerts straight away, to the job's editor too, and makes an editing task.</p>
    <div class="seg mb" role="group" aria-label="When">${[['instant', 'Straight away'], ['hourly', 'Every hour'], ['daily', 'Once a day'], ['off', 'Off']].map(([v, l]) => `<button data-gam="${v}" aria-pressed="${mode === v}"${adm ? '' : ' disabled'}>${l}</button>`).join('')}</div>
    <div class="list">${GAL_ACTS.filter(a => a[0] !== 'selsent').map(([t, l, d]) => `<label class="li" style="cursor:pointer"><input type="checkbox" data-gat="${t}"${(types[t] === undefined ? d : types[t]) ? ' checked' : ''} style="width:auto"${adm && mode !== 'off' ? '' : ' disabled'}><div class="m"><b>${esc(l)}</b></div></label>`).join('')}</div>
    <p class="hint" style="margin-top:8px">Every hour or once a day: one summary in the bell, made when the app is open. Email and phone notifications come with the next upgrade.</p>`;
  const save = async patch => { try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), galAlerts: { ...pr, ...patch } } }); toast('Saved', 'ok'); galAlertCard(); } catch (e) { toast(e.message, 'error'); } };
  el.querySelectorAll('[data-gam]').forEach(b => b.onclick = () => save({ mode: b.dataset.gam }));
  el.querySelectorAll('[data-gat]').forEach(cb => cb.onchange = () => save({ types: { ...types, [cb.dataset.gat]: cb.checked } }));
}
function autoCard() {
  const el = $('autob'); if (!el) return;
  const a = (store.settings.system || {}).auto || {};
  const K = [['pay', 'Payments due', 'Two days before an instalment is due, on the day, and once if it is late (with the online pay link). Uses the payment plan on each booking.'], ['quote', 'Quotes not answered', 'Three days after you send a quote link, if the client has not accepted it.'], ['gallery', 'Galleries about to close', 'Three days before a gallery link stops working.'], ['sel', 'Photo selection deadline', 'Two days before the “choose by” date, if nothing was sent yet.'],
    ['cart', 'Unpaid print, frame and photobook orders', 'The day after an order is placed and 3 days after, if it is still not paid, with a link to pay by MoMo or card. Needs online payment switched on.'],
    ['questA', 'Questionnaire not answered', '7 and 3 days before the shoot, if the client has not filled in the questionnaire you sent.'],
    ['shoot', 'Shoot reminder', 'The day before the shoot, with the time and place from the booking.'],
    ['thanks', 'Thank-you after the shoot', 'The day after the shoot: a short thank-you, and that the photos are coming.'],
    ['review', 'Ask for a review', 'A week after the job is marked Delivered, with the review link (only if they have not reviewed yet).'],
    ['greet', 'Birthday, anniversary and special-day wishes', 'On the day, to clients who said Yes to greetings: their birthday, wedding anniversary, and the dates under Important dates (children, wife, husband…).'],
    ['bmonth', 'Birthday-month shoot offer', 'On the 1st of the month, to clients whose birthday falls that month and who said Yes to offers.'],
    ['greetImp', 'Also send wishes to “Only important messages” clients', 'Birthday and anniversary wishes only. Offers and promos never go to them.']];
  const t7 = today(), willGreet = specialDays(M.L('client'), M.L('date'), t7, 7).filter(x => x.client.updates === 'Yes' || (a.greetImp && x.client.updates === 'Important only'));
  const log = M.L('remlog').sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, 12);
  el.innerHTML = `<p class="sub mb">Each reminder goes to the client's phone once. They need SMS set up (Arkesel, above).</p>
    <div class="list">${K.map(([k, l, h]) => `<label class="li" style="cursor:pointer"><input type="checkbox" data-auto="${k}"${a[k] ? ' checked' : ''} style="width:auto"${A() === 'admin' ? '' : ' disabled'}><div class="m"><b>${l}</b><small style="white-space:normal">${h}</small></div></label>`).join('')}</div>
    <p class="hint" style="margin-top:10px">${a.greet ? `Next 7 days: <b>${willGreet.length}</b> wish${willGreet.length === 1 ? '' : 'es'} will go out${willGreet.length ? ` (${esc(willGreet.slice(0, 4).map(x => `${x.client.nick || x.client.name} · ${x.occasion}`).join(', '))}${willGreet.length > 4 ? '…' : ''})` : ''}.` : 'Wishes are off.'} ${A() === 'admin' ? '<button class="more" id="greeted">Edit the wishes and the birthday-month offer</button>' : ''}</p>
    ${log.length ? `<h3 class="sub" style="margin:14px 0 6px">Recently sent</h3><div class="list">${log.map(r => `<div class="li"><div class="m"><b>${esc(r.what || '')}</b><small>${esc(dayLabel(String(r.at).slice(0, 10)))} · ${esc(r.to || '')}${r.error ? ` · <span style="color:var(--red)">${esc(r.error)}</span>` : ''}</small></div></div>`).join('')}</div>` : ''}`;
  const ge = $('greeted'); if (ge) ge.onclick = greetSheet;
  el.querySelectorAll('[data-auto]').forEach(cb => cb.onchange = async () => {
    const auto = { ...((store.settings.system || {}).auto || {}), [cb.dataset.auto]: cb.checked };
    try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), auto } }); toast(cb.checked ? 'Turned on' : 'Turned off', 'ok'); } catch (e) { toast(e.message, 'error'); cb.checked = !cb.checked; }
  });
}
/* Edit the day-of wishes and the birthday-month offer (saved in settings.system.greet / bmOffer). */
function greetSheet() {
  const cur = { ...GREET, ...((store.settings.system || {}).greet || {}) }, L = { bmonth: 'Birthday-month offer (1st of the month)' };
  open(`<div class="sh"><h2>Wishes and birthday-month offer</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Use <b>{name}</b> for what they like to be called, <b>{who}</b> for the person (e.g. your wife Amanda), <b>{studio}</b> for your business name, <b>{offer}</b> and <b>{phone}</b> in the offer. Keep each under about 300 letters (2 SMS). Avoid emoji: they make each SMS cost more.</p>
    <form class="form" id="grf"><label class="fld wide"><span>Offer line used in the birthday-month message</span><input name="bmOffer" value="${esc((store.settings.system || {}).bmOffer || '')}" placeholder="e.g. Get 15% off any birthday shoot booked this month."></label>
    ${Object.keys(GREET).map(k => `<label class="fld wide"><span>${esc(L[k] || k)} <small class="hint" data-len="${esc(k)}"></small></span><textarea name="g:${esc(k)}" rows="3">${esc(cur[k])}</textarea></label>`).join('')}
    <div class="fa"><button type="button" class="btn l" id="grdef">Use the original wording</button><button class="btn pri">Save</button></div></form>`, s => {
    s.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('grf'), len = () => f.querySelectorAll('textarea').forEach(t => { const h = f.querySelector(`[data-len="${CSS.escape(t.name.slice(2))}"]`); if (h) h.textContent = `${t.value.length} letters`; });
    f.oninput = len; len();
    $('grdef').onclick = () => { Object.keys(GREET).forEach(k => { f.elements['g:' + k].value = GREET[k]; }); len(); };
    f.onsubmit = async e => {
      e.preventDefault();
      const greet = {}; Object.keys(GREET).forEach(k => { const v = f.elements['g:' + k].value.trim(); if (v && v !== GREET[k]) greet[k] = v; });
      try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), greet, bmOffer: f.elements.bmOffer.value.trim() } }); close(); toast('Wishes saved', 'ok'); } catch (er) { toast(er.message, 'error'); }
    };
  });
}

clients.after = () => { const p = $('promob'); if (p) p.onclick = promoSheet; };
/* Group promo by SMS to clients who said Yes to offers (the server checks consent again). */
function promoSheet() {
  const yes = M.L('client').filter(c => c.updates === 'Yes' && c.active !== 'Inactive' && (c.wa || c.phone));
  const services = [...new Set(yes.flatMap(c => String(c.wants || '').split(',').map(x => x.trim()).filter(Boolean)))].sort();
  const towns = [...new Set(yes.map(c => String(c.loc || '').trim()).filter(Boolean).map(x => x.replace(/^bolgatanga$/i, 'Bolga')))].sort();
  const MN3 = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  open(`<div class="sh"><h2>Send a promo by SMS</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Only clients who said <b>Yes</b> to offers can get promos (${yes.length} now). Each person gets this promo once.</p>
    <form class="form" id="prf">
      <label class="fld"><span>Interested in</span><select name="svc"><option value="">Any service</option>${services.map(s => `<option>${esc(s)}</option>`).join('')}</select></label>
      <label class="fld"><span>Town</span><select name="town"><option value="">Anywhere</option>${towns.map(s => `<option>${esc(s)}</option>`).join('')}</select></label>
      <label class="fld"><span>Birthday in</span><select name="mon"><option value="">Any month</option>${MN3.map((m, i) => `<option value="${String(i + 1).padStart(2, '0')}">${m}</option>`).join('')}</select></label>
      <label class="fld wide"><span>Message <small class="hint" id="prl"></small></span><textarea name="text" rows="4" required placeholder="Hello {name}, this December {studio} has 20% off family portraits. Call or WhatsApp 024… to book.">${esc((store.settings.system || {}).lastPromo || '')}</textarea></label>
      <p class="hint wide">{name} becomes what they like to be called. Avoid emoji (they make each SMS cost more).</p>
      <div class="wide" id="prp"></div>
      <div class="fa"><button type="button" class="btn l" id="prt">Send a test to me</button><button class="btn pri" id="prs">Send</button></div></form>`, s => {
    s.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('prf');
    const pick = () => yes.filter(c => (!f.elements.svc.value || String(c.wants || '').includes(f.elements.svc.value)) && (!f.elements.town.value || String(c.loc || '').replace(/^bolgatanga$/i, 'Bolga').trim() === f.elements.town.value) && (!f.elements.mon.value || String(c.bday || '').slice(5, 7) === f.elements.mon.value));
    const paint = () => {
      const l = pick(), t = f.elements.text.value, ex = t.replace(/\{name\}/g, 'Aunty Sandra').replace(/\{studio\}/g, M.biz.name || 'jOsei Media Hub'), parts = ex.length <= 160 ? 1 : Math.ceil(ex.length / 153);
      $('prl').textContent = `${ex.length} letters · ${parts} SMS each`;
      $('prp').innerHTML = `<p style="margin:0 0 6px"><b>${l.length}</b> ${l.length === 1 ? 'person' : 'people'} · about <b>${l.length * parts}</b> SMS credits</p><p class="hint" style="margin:0">${esc(l.slice(0, 8).map(c => c.nick || c.name).join(', '))}${l.length > 8 ? '…' : ''}</p>`;
      $('prs').textContent = `Send to ${l.length}`; $('prs').disabled = !l.length;
    };
    f.oninput = paint; f.onchange = paint; paint();
    $('prt').onclick = async () => {
      const to = await askText('Send a test SMS to which number?', M.biz.notifyPhone || M.biz.whatsapp || ''); if (!to) return;
      try { await promoSend(store, { text: f.elements.text.value, camp: 'test' + Date.now().toString(36), test: to }); toast('Test sent', 'ok'); } catch (e) { toast(e.message, 'error'); }
    };
    f.onsubmit = async e => {
      e.preventDefault();
      const l = pick(), text = f.elements.text.value.trim(); if (!l.length || text.length < 10) return;
      if (!await ask(`Send this SMS to ${l.length} ${l.length === 1 ? 'person' : 'people'}? This uses your Arkesel credit and cannot be undone.`)) return;
      const camp = 'p' + Date.now().toString(36), btn = $('prs'); btn.disabled = true;
      let sent = 0, failed = 0, skipped = 0;
      try {
        for (let i = 0; i < l.length; i += 100) {
          btn.textContent = `Sending ${Math.min(i + 100, l.length)} of ${l.length}…`;
          const r = await promoSend(store, { text, camp, ids: l.slice(i, i + 100).map(c => c.id) });
          sent += r.sent; failed += r.failed; skipped += r.skipped;
        }
        store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), lastPromo: text } }).catch(() => {});
        close(); toast(`Promo sent to ${sent}${failed ? `, ${failed} failed` : ''}${skipped ? `, ${skipped} skipped` : ''}`, failed ? 'error' : 'ok');
      } catch (er) { btn.disabled = false; paint(); toast(er.message, 'error'); }
    };
  });
}
/* ---------- Marketing campaigns (like Pixieset's email campaigns, sent by WhatsApp, SMS or email) ---------- */
const CAMP_TPL = [
  { id: 'open', icon: '📅', name: 'Bookings open', head: 'Bookings are open!', body: 'Hello {name}, our calendar for the new season is open. Weddings, birthdays, family portraits and events: pick your date before it is taken.', btn: 'Book a date', link: 'book' },
  { id: 'mini', icon: '📸', name: 'Mini sessions', head: 'Mini sessions this month', body: 'Hello {name}, {studio} is running short mini sessions: 20 minutes, 10 edited photos, one special price. Spaces are few.', btn: 'Reserve a spot', link: 'book' },
  { id: 'sale', icon: '🎁', name: 'Holiday sale', head: 'Holiday offer from {studio}', body: 'Hello {name}, this festive season enjoy a special discount on family portraits and photobooks. Make memories with the people you love.', btn: 'See the offer', link: 'book' },
  { id: 'review', icon: '⭐', name: 'Ask for a review', head: 'How did we do?', body: 'Hello {name}, thank you for choosing {studio}. A short review helps other families find us. It takes one minute.', btn: 'Leave a review', link: 'review' },
  { id: 'thanks', icon: '🙏', name: 'Thank you', head: 'Thank you!', body: 'Hello {name}, thank you for trusting {studio} with your special moments this year. We are grateful and hope to see you again soon.', btn: 'See our work', link: 'portfolio' },
  { id: 'refer', icon: '🤝', name: 'Refer a friend', head: 'Know someone getting married?', body: 'Hello {name}, if a friend or family member needs a photographer, send them our way. Mention your name when they book and you both get a gift.', btn: 'Share our page', link: 'portfolio' },
  { id: 'book', icon: '📖', name: 'Photobooks', head: 'Turn your photos into a book', body: 'Hello {name}, your best photos deserve more than a phone. Our printed photobooks make a gift that lasts for generations.', btn: 'Design a photobook', link: 'photobook' },
  { id: 'xmas', icon: '🎄', name: 'Christmas photoshoot', head: 'Christmas memories with {studio}', body: 'Hello {name}, Christmas is almost here! 🎄 Book a family or couple photoshoot and keep this season forever. Dates before Christmas go fast.', btn: 'Book your shoot', link: 'book' },
  { id: 'val', icon: '❤️', name: "Valentine's Day", head: "Valentine's photoshoot", body: "Hello {name}, celebrate love this Valentine's with a couple photoshoot at {studio}. A beautiful gift for the one you love. ❤️", btn: 'Book a date', link: 'book' },
  { id: 'mum', icon: '💐', name: "Mother's Day", head: "A gift for Mum", body: "Hello {name}, Mother's Day is coming. Give Mum something she will keep: a portrait session or a framed photo of the family. 💐", btn: 'See our frames', link: 'frames' },
  { id: 'dad', icon: '👔', name: "Father's Day", head: "Celebrate Dad", body: "Hello {name}, show Dad some love this Father's Day with a father-and-children photoshoot or a framed family portrait.", btn: 'Book a session', link: 'book' },
  { id: 'grad', icon: '🎓', name: 'Graduation', head: 'Graduation photos', body: 'Hello {name}, congratulations to all our graduates! 🎓 Book your graduation photoshoot and celebrate this milestone in style.', btn: 'Book your graduation shoot', link: 'book' },
  { id: 'btu', icon: '🏫', name: 'BTU matriculation', head: 'Matriculation photos', body: 'Hello {name}, welcome to Bolgatanga Technical University! Capture your matriculation day with professional photos from {studio}.', btn: 'Book now', link: 'book' },
  { id: 'wed', icon: '💍', name: 'Wedding season', head: 'Wedding season is here', body: 'Hello {name}, planning a wedding this season? We cover engagement, white wedding and thanksgiving with photos, video and drone. See our packages and secure your date early.', btn: 'See the packages', link: 'prices' },
  { id: 'bday', icon: '🎂', name: 'Birthday shoots', head: 'Birthday photoshoots', body: 'Hello {name}, make your next birthday unforgettable with a birthday photoshoot at {studio}: kids, teens and adults. 🎉', btn: 'Book a birthday shoot', link: 'book' },
  { id: 'fam', icon: '👨‍👩‍👧', name: 'Family photoshoot', head: 'Family portraits', body: 'Hello {name}, when was your last family photo? Gather everyone for a family session at the studio or outdoors.', btn: 'Book a family shoot', link: 'book' },
  { id: 'frames', icon: '🖼️', name: 'Frames and photobooks', head: 'Your photos on the wall', body: 'Hello {name}, turn your favourite photos into beautiful wall frames or a photobook. We have several sizes available. 🖼️', btn: 'See the frames', link: 'frames' },
  { id: 'corp', icon: '🏢', name: 'Corporate photography', head: 'Coverage for your organisation', body: 'Good day {name}. {studio} covers conferences, workshops, launches, staff headshots and documentaries. We would be glad to support your next programme.', btn: 'See our work', link: 'portfolio' },
  { id: 'setup', icon: '✨', name: 'New studio backgrounds', head: 'New looks at the studio', body: 'Hello {name}, we have new backgrounds and set-ups at the studio! Come and try them for your next portraits.', btn: 'Book a session', link: 'book' },
  { id: 'back', icon: '🤗', name: 'Returning customers', head: 'We would love to see you again', body: 'Hello {name}, thank you for choosing {studio} before. Whenever you need photos or video again, we are here for you. Ask us about something special for returning clients.', btn: 'Book again', link: 'book' },
  { id: 'blank', icon: '✏️', name: 'Blank', head: '', body: 'Hello {name}, ', btn: '', link: '' },
];
const CAMP_LINKS = [['', 'No button'], ['book', 'Booking page'], ['prices', 'Rates and packages'], ['review', 'Leave a review'], ['portfolio', 'Portfolio'], ['photobook', 'Photobooks'], ['shirts', 'T-shirts'], ['frames', 'Frames'], ['url', 'Another link…']];
const CAMP_CH = { wa: ['WhatsApp', 'wa'], sms: ['SMS', 'phone'], email: ['Email', 'link'] };
const campLink = x => x.link === 'url' ? String(x.url || '').trim() : x.link ? publicLink(x.link) : '';
const callName = p => String(p.nick || '').trim() || String(p.name || '').trim().split(/\s+/)[0] || 'there';
const campFill = (s, p) => String(s || '').replace(/\{name\}/g, callName(p)).replace(/\{studio\}/g, M.biz.name || 'jOsei Media Hub');
const campText = (x, p) => campMessage({ ...x, linkUrl: campLink(x) }, p, M.biz.name || 'jOsei Media Hub');
const CAMP_MEDIA = [['See the flyer', 'Flyer'], ['See the photos', 'Photos'], ['Watch the video', 'Video'], ['Our rate card (PDF)', 'Rate card PDF'], ['See it here', 'Other']];
/** Clients left out of a campaign and why (consent, Do Not Contact, STOP, no number, offer limit). */
function campSkips(x) {
  const lim = SEQ().maxPromo30, ago = new Date(Date.now() - 30 * 864e5).toISOString(), offers = offerDates({ campaigns: M.L('campaign').filter(k => k.id !== x.id), fuq: M.L('fuq') });
  const convs = M.L('waconv'), convOf = c => { const n = waNumOf(c.wa || c.phone || ''); return convs.find(w => w.client === c.id || (n && waNumOf(w.phone || String(w.id).replace(/^wc-/, '')) === n)); };
  return c => campCheck(c, { conv: convOf(c), offers30: (offers.get(c.id) || []).filter(a => a >= ago).length, max: lim, chan: x.chan || 'wa' });
}
/* Everyone who said Yes to offers: clients, and gallery participants who ticked "keep me updated". */
function campPeople(x) {
  const a = x.aud || {}, digits = p => String(p || '').replace(/\D/g, '').slice(-9), seen = new Set(), out = [];
  const why = campSkips(x), cats = a.cat ? new Map(crmList().map(r => [r.c.id, r.x.cat])) : null; x._out = {};
  if (a.who !== 'parts') for (const c of M.L('client')) {
    if (c.updates !== 'Yes' || c.active === 'Inactive') continue;
    if (cats && cats.get(c.id) !== a.cat) continue;
    const w = why(c); if (w && !(x.sent || []).includes(c.id)) { x._out[w] = (x._out[w] || 0) + 1; continue; }
    if (a.svc && !String(c.wants || '').includes(a.svc)) continue;
    if (a.town && String(c.loc || '').replace(/^bolgatanga$/i, 'Bolga').trim() !== a.town) continue;
    if (a.mon && String(c.bday || '').slice(5, 7) !== a.mon) continue;
    const ph = c.wa || c.phone; if (ph) seen.add(digits(ph));
    out.push({ id: c.id, kind: 'client', name: c.name, nick: c.nick, phone: ph || '', email: c.email || '' });
  }
  if (a.who !== 'clients' && !a.svc && !a.town && !a.mon && !a.cat) for (const v of M.L('visitor')) {
    if (v.consent !== 'Yes' || !(v.phone || v.email)) continue;
    const d = digits(v.phone); if (d && seen.has(d)) continue; if (d) seen.add(d);
    out.push({ id: v.id, kind: 'visitor', name: v.name, phone: v.phone || '', email: v.email || '' });
  }
  return out.filter(p => x.chan === 'email' ? /@/.test(p.email) : x.chan === 'sms' ? p.kind === 'client' && p.phone : p.phone);
}

function campaigns() {
  if (!money()) return noAccess();
  const all = M.L('campaign').filter(x => !x.chats).sort((a, b) => String(b.at || b._at || '').localeCompare(String(a.at || a._at || '')));
  const st = x => x.status === 'Sent' ? ['c-green', 'Sent'] : x.status === 'Sending' ? ['c-blue', 'Sending'] : x.status === 'Scheduled' ? ['c-purple', 'Scheduled ' + dayLabel(String(x.when).slice(0, 10)) + ' ' + String(x.when).slice(11, 16)] : x.status === 'Queued' ? ['c-blue', 'In Scheduled Messages'] : ['c-grey', 'Draft'];
  const D = { fuq: M.L('fuq'), clients: M.L('client'), bookings: M.L('booking'), payments: M.L('payment') };
  const res = x => { const r = campStats(x, D); return r.sent ? `${r.sent} sent · ${r.replied} replied · ${r.booked} booked${r.revenue || r.cost ? ` · ${fmt(r.revenue)} received${r.cost ? `, cost ${fmt(r.cost)}` : ''}` : ''}` : ''; };
  const reach = M.L('client').filter(c => c.updates === 'Yes' && c.active !== 'Inactive').length + M.L('visitor').filter(v => v.consent === 'Yes').length;
  return `<div class="ph"><div><h1>Campaign Manager</h1><p class="sub">Send offers and news to everyone who said Yes to updates (${reach} people) by WhatsApp, SMS or email</p></div>
    <div class="row">${can('campaign', true) ? `<button class="btn" id="cmwish">🎄 Special wishes</button><button class="btn pri" id="cmnew">${ic('plus')}New campaign</button>` : ''}</div></div>
    ${linkCard()}
    ${all.length ? `<section class="card"><div class="list">${all.map(x => { const [cl, s] = st(x), ch = CAMP_CH[x.chan] || CAMP_CH.wa, n = (x.sent || []).length;
      return `<button class="li" data-cm="${x.id}"><span class="actv">${ic(ch[1])}</span><div class="m"><b>${esc(x.name || x.head || 'Untitled campaign')}</b><small>${esc([ch[0], (CAMP_TPL.find(t => t.id === x.tpl) || {}).name || (x.wish && 'Special wishes'), x.at && dayLabel(String(x.at).slice(0, 10))].filter(Boolean).join(' · '))}</small>${res(x) ? `<small class="sub">${esc(res(x))}</small>` : ''}</div><span class="r">${n ? `<small class="sub">${n} sent${x.failN ? ` · ${x.failN} failed` : ''}</small> ` : ''}${chip(cl, s)}</span></button>`; }).join('')}</div></section>`
    : `<div class="card"><p class="empty">No campaigns yet. Tap “New campaign”, pick a template, edit the words, then send it to your clients and participants who said Yes to offers.</p></div>`}`;
}
campaigns.after = () => {
  const n = $('cmnew'); if (n) n.onclick = campPick; const w = $('cmwish'); if (w) w.onclick = wishSheet; linkWire();
  document.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => campEdit(b.dataset.cm));
};
/* Link in bio (like CloudSpot's social site): one page for the Instagram/TikTok bio, with views and taps counted. */
const linkCfg = () => (store.settings.system || {}).links || {};
const linkItems = () => { const L = linkCfg(); return Array.isArray(L.items) && L.items.length ? L.items : LINK_DEFAULTS.map(x => ({ ...x, on: true })); };
function linkCard() {
  const st = M.get('lstat') || {}, mon = today().slice(0, 7), base = location.origin + location.pathname + '#links';
  const views = (st.views || {})[mon] || 0, clicks = (st.mclicks || {})[mon] || {}, tot = Object.values(clicks).reduce((a, b) => a + b, 0);
  const src = Object.entries(st.src || {}).sort((a, b) => b[1] - a[1]), names = Object.fromEntries([...LINK_SOURCES, ['direct', 'Direct / other']]);
  const top = linkItems().map(x => [x.t, clicks[x.id] || 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return `<section class="card mb lkcard"><h2>${ic('link')}Link in bio <small>one page for your Instagram, TikTok and WhatsApp</small><button class="more" id="lkedit">Edit</button></h2>
    <div class="row mb" style="gap:8px;flex-wrap:wrap"><a class="btn sm" href="${base}" target="_blank" rel="noopener">${ic('eye')}Open</a>${LINK_SOURCES.map(([k, l]) => `<button class="btn sm" data-lkcopy="${base}/${k}">Copy for ${esc(l)}</button>`).join('')}</div>
    <div class="stats"><div class="stat"><div class="t"><div><div class="l">Views this month</div><div class="v">${views}</div></div></div></div>
    <div class="stat"><div class="t"><div><div class="l">Taps this month</div><div class="v">${tot}</div></div></div><div class="f">${views ? Math.round(tot / views * 100) + '% of visitors tapped a button' : 'No visits yet'}</div></div></div>
    ${top.length || src.length ? `<div class="grid g2" style="margin-top:10px">${top.length ? `<div><h3 class="sub">Most tapped</h3>${top.map(([t, n]) => `<p style="margin:2px 0">${esc(t)} <b>${n}</b></p>`).join('')}</div>` : ''}${src.length ? `<div><h3 class="sub">Where visitors came from (all time)</h3>${src.slice(0, 6).map(([k, n]) => `<p style="margin:2px 0">${esc(names[k] || k)} <b>${n}</b></p>`).join('')}</div>` : ''}</div>` : ''}
    <p class="hint">Put the Instagram link in your Instagram bio, the TikTok one in TikTok, and so on, to see which brings the most people.</p></section>`;
}
function linkWire() {
  document.querySelectorAll('[data-lkcopy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.lkcopy).then(() => toast('Copied: ' + b.dataset.lkcopy, 'ok'), () => askText('Copy this link', b.dataset.lkcopy)));
  const e = $('lkedit'); if (e) e.onclick = linkSheet;
}
function linkSheet() {
  const L = linkCfg(); let items = linkItems().map(x => ({ ...x }));
  const row = (x, i) => `<div class="li lkrow" data-i="${i}"><input type="checkbox" data-on${x.on !== false ? ' checked' : ''} style="width:auto" aria-label="Show"><input data-ic value="${esc(x.ic || '')}" maxlength="4" style="width:46px;text-align:center" aria-label="Emoji"><input data-t value="${esc(x.t)}" maxlength="60" aria-label="Button words"><input data-u value="${esc(x.u)}" maxlength="400" aria-label="Goes to" placeholder="https://…"><button type="button" class="more" data-up aria-label="Move up">↑</button>${x.custom ? '<button type="button" class="more" data-del aria-label="Remove">✕</button>' : ''}</div>`;
  open(`<div class="sh"><h2>Edit your link in bio</h2><button class="x" data-close aria-label="Close">×</button></div>
    <form class="form" id="lkf"><label class="fld wide"><span>Line under your name</span><input name="tag" maxlength="120" value="${esc(L.tag || '')}" placeholder="e.g. Wedding, portrait and event photography · Bolgatanga"></label>
    <label class="fld wide"><span>About you</span><textarea name="about" rows="3" maxlength="400" placeholder="A short hello to new visitors.">${esc(L.about || '')}</textarea></label>
    <label class="fld wide"><span>Top photo (optional)</span><select name="cover"><option value="">The newest gallery shown on your portfolio</option>${M.L('gallery').filter(g => g.cover && g.pub !== 'No').map(g => `<option value="${esc(g.cover)}"${L.cover === g.cover ? ' selected' : ''}>${esc(g.title || g.code)}</option>`).join('')}</select></label>
    <div class="wide"><span class="hint">Buttons, in order. “Goes to” can be book, portfolio, photobook, frames, shirts, wa, ig, tt, fb, yt, email, or a full https:// link. Instagram and the others use the accounts in Settings → Business.</span><div class="list" id="lkl" style="margin-top:6px"></div><button type="button" class="btn sm" id="lkadd" style="margin-top:6px">${ic('plus')}Add a button</button></div>
    <div class="fa"><button type="button" class="btn" data-close>Cancel</button><button class="btn pri">Save</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('lkf'), list = $('lkl');
    const pull = () => list.querySelectorAll('.lkrow').forEach(r => { const x = items[+r.dataset.i]; x.on = r.querySelector('[data-on]').checked; x.ic = r.querySelector('[data-ic]').value.trim(); x.t = r.querySelector('[data-t]').value.trim(); x.u = r.querySelector('[data-u]').value.trim(); });
    const paint = () => {
      list.innerHTML = items.map(row).join('');
      list.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { pull(); const i = +b.closest('.lkrow').dataset.i; if (i) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; paint(); } });
      list.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { pull(); items.splice(+b.closest('.lkrow').dataset.i, 1); paint(); });
    };
    paint();
    $('lkadd').onclick = () => { pull(); items.push({ id: 'c' + Date.now().toString(36), t: '', u: 'https://', ic: '🔗', on: true, custom: true }); paint(); };
    f.onsubmit = async e => {
      e.preventDefault(); pull();
      const bad = items.find(x => x.on && x.t && !LINK_DEFAULTS.some(d => d.u === x.u) && !/^https:\/\/\S+$/i.test(x.u)); if (bad) return toast(`“${bad.t}” needs a link starting with https://`, 'error');
      const links = { tag: f.elements.tag.value.trim(), about: f.elements.about.value.trim(), cover: f.elements.cover.value, items: items.filter(x => x.t) };
      try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), links } }); close(); toast('Saved', 'ok'); render(); } catch (er) { toast(er.message, 'error'); }
    };
  });
}
const waOneNote = n => `WhatsApp goes one by one, about ${n > 80 ? '80 a day, so the rest go on the next days' : `${Math.max(1, Math.ceil(n * 1.1))} minutes in all`}.${waLive ? '' : ' It waits until your WhatsApp is linked.'}`;
/** One message for everybody through WhatsApp's own Broadcast lists: the app prepares the people and the words, George presses send once per list on the phone. */
function bcSheet(text = '') {
  const lists = broadcastLists(campPeople({ chan: 'wa', stop: false, aud: { who: 'clients' } })), n = lists.reduce((t, l) => t + l.length, 0), tag = i => `jOsei${lists.length > 1 ? i + 1 : ''}`;
  open(`<div class="sh"><h2>📢 Broadcast list</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Send once and everybody gets it in their own chat. Set the list up one time on your phone, then use it again for every wish.</p>
    ${n ? `<ol class="steps"><li><b>Save the people on your phone</b> (first time only). Open this page on the phone, tap the file and choose Contacts.<div class="row" style="gap:6px;margin:6px 0">${lists.map((l, i) => `<button class="btn sm" data-bcf="${i}">⬇️ ${lists.length > 1 ? `List ${i + 1}: ` : ''}${l.length} contacts</button>`).join('')}</div></li>
      <li><b>Make the list:</b> WhatsApp → menu → New broadcast. Search <b>${tag(0)}</b>${lists.length > 1 ? ` for list 1, <b>${tag(1)}</b> for list 2 and so on` : ''} and tick everyone.</li>
      <li><b>Send once:</b> copy the message, paste it in the broadcast list and press send.<label class="fld" style="margin-top:6px"><span>Message (the same for everyone)</span><textarea id="bct" rows="4" maxlength="900">${esc(bcText(text))}</textarea></label><button class="btn pri" id="bcc" style="margin-top:6px">Copy the message</button></li></ol>
    <p class="hint">Only clients who said Yes to updates are in the file (${n}). A list holds 256 people. WhatsApp delivers a broadcast only to people who have saved your number.</p>` : '<p class="empty">No client has said Yes to updates yet.</p>'}`, sh => {
    wire(sh);
    sh.querySelectorAll('[data-bcf]').forEach(b => b.onclick = () => { const i = +b.dataset.bcf, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contactCards(lists[i], tag(i))], { type: 'text/vcard' })); a.download = `${tag(i)} broadcast.vcf`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); });
    const c = $('bcc'); if (c) c.onclick = () => navigator.clipboard.writeText($('bct').value).then(() => toast('Copied. Paste it in your broadcast list', 'ok')).catch(() => { $('bct').select(); toast('Press and hold to copy', 'error'); });
  });
}
const bcText = t => String(t || '').replace(/,?\s*\{name\}/g, '').replace(/\{studio\}/g, M.biz.name || 'jOsei Media Hub').trim();
/** Special wishes: the year's special days with a ready message, sent now or planned ahead (whoever has agreed to messages by that day). */
function wishSheet() {
  const list = nextWishes(today()), plans = M.L('campaign'), planned = w => plans.find(x => x.wish === w.id && x.wishDay === w.date && x.status !== 'Draft');
  let chan = waLinked ? 'wa' : 'sms', people = campPeople({ chan, stop: false, aud: { who: 'clients' } });
  const txt = b => campMessage({ body: b, stop: false }, { nick: 'Emmanuel' }, M.biz.name || 'jOsei Media Hub');
  const adm = A() === 'admin';
  open(`<div class="sh"><h2>🎄 Special wishes</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Kind words only, no selling. They go to clients who said Yes to updates (${people.length} today); on each day, anyone who has said Yes by then is included.</p>
    ${adm ? `<div class="row mb" style="gap:6px"><span class="hint">Send by</span><label class="chip cmch"><input type="radio" name="wsch" value="wa"${chan === 'wa' ? ' checked' : ''}> WhatsApp, one by one</label><label class="chip cmch"><input type="radio" name="wsch" value="sms"${chan === 'sms' ? ' checked' : ''}> SMS</label><button class="btn sm" id="wsbc">📢 Broadcast list</button></div>` : ''}
    <div class="list" id="wsl">${list.map(w => { const p = planned(w), now = w.date === today(); return `<div class="li wish" style="cursor:auto" data-w="${w.id}">
      ${p || now || !adm ? '' : `<input type="checkbox" data-wt aria-label="Plan ${esc(w.name)}" style="width:auto">`}<span style="font-size:24px">${w.icon}</span>
      <div class="m"><b>${esc(w.name)}</b> ${now ? chip('c-green', 'Today') : ''}${p ? chip('c-purple', p.status === 'Scheduled' ? 'Planned' : p.status) : ''}
        <div class="row" style="gap:6px;align-items:center;margin:4px 0">${now ? `<small class="sub">${esc(dayLabel(w.date))}</small>` : `<input type="date" data-wd value="${w.date}" min="${addDays(today(), 1)}" style="width:auto"${p ? ' disabled' : ''}>`}${w.moon ? '<small class="sub">expected day: check it when the moon is seen</small>' : ''}</div>
        <textarea rows="3" data-wb maxlength="600" style="width:100%"${p ? ' disabled' : ''}>${esc(p ? p.body : w.body)}</textarea><small class="hint" data-wc></small></div>
      <button class="btn sm${now ? ' pri' : ''}" data-wo>${p ? 'Open' : now ? 'Send today' : 'Open'}</button></div>`; }).join('')}</div>
    ${adm ? `<p class="hint">Tick the days to plan. They go from about 9 am. <span id="wsnote"></span> Cancel any of them in Campaign Manager before its day.</p>
    <div class="fa"><button class="btn" data-close>Close</button><button class="btn pri" id="wsplan" disabled>Plan the ticked days</button></div>` : ''}`, sh => {
    wire(sh);
    const rowsOf = () => [...sh.querySelectorAll('.wish')].map(el => ({ el, w: list.find(x => x.id === el.dataset.w), on: !!(el.querySelector('[data-wt]') || {}).checked, body: el.querySelector('[data-wb]').value.trim(), date: (el.querySelector('[data-wd]') || {}).value || today() }));
    const paint = () => { const rs = rowsOf(); const pick = sh.querySelector('[name=wsch]:checked'); if (pick && pick.value !== chan) { chan = pick.value; people = campPeople({ chan, stop: false, aud: { who: 'clients' } }); }
      rs.forEach(r => { const n = smsParts(txt(r.body)); r.el.querySelector('[data-wc]').textContent = chan === 'wa' ? `${people.length} clients, each in their own chat` : `${n} SMS each · about ${n * people.length} SMS credits`; });
      const nt = $('wsnote'); if (nt) nt.textContent = chan === 'wa' ? waOneNote(people.length) : 'SMS uses your Arkesel credit, so keep enough credit there.'; const n = rs.filter(r => r.on).length, b = $('wsplan'); if (b) { b.disabled = !n; b.textContent = n ? `Plan ${n} day${n === 1 ? '' : 's'}` : 'Plan the ticked days'; } };
    sh.addEventListener('input', paint); paint();
    const make = (r, x) => M.add('campaign', { name: `${r.w.name} wishes ${r.date.slice(0, 4)}`, wish: r.w.id, wishDay: r.w.date, head: '', body: r.body, btn: '', link: '', chan, ...(chan === 'wa' ? { direct: true } : {}), stop: false, aud: { who: 'clients' }, sent: [], ...x });
    const bc = $('wsbc'); if (bc) bc.onclick = () => { const r = rowsOf()[0]; close(); setTimeout(() => bcSheet(r ? r.body : ''), 200); };
    sh.querySelectorAll('[data-wo]').forEach(b => b.onclick = async () => { const r = rowsOf().find(x => x.el.contains(b)), p = planned(r.w);
      if (!p && adm && chan === 'wa' && r.w.date === today()) {
        if (!r.body || !people.length) return toast(people.length ? 'The message is empty' : 'Nobody has said Yes to updates yet', 'error');
        if (!await ask(`Send ${r.w.name} wishes on WhatsApp to ${people.length} clients, each in their own chat? ${waOneNote(people.length)}`, 'Send')) return;
        make(r, { status: 'Scheduled', when: new Date().toISOString(), ids: people.map(x => x.id), linkUrl: '', by: store.me ? store.me.name : '' }); toast('On its way, one by one', 'ok'); close(); return render();
      }
      const id = p ? p.id : make(r, { status: 'Draft' }); close(); setTimeout(() => campEdit(id), 200); });
    const go = $('wsplan'); if (go) go.onclick = async () => {
      const rs = rowsOf().filter(r => r.on); if (!rs.length) return;
      if (rs.some(r => !r.body || !(r.date > today()))) return toast('Each day needs a message and a date after today', 'error');
      const cost = rs.reduce((t, r) => t + smsParts(txt(r.body)), 0) * people.length;
      if (!await ask(`Plan ${rs.map(r => `${r.w.name} (${dayLabel(r.date)})`).join(', ')}? They go out by themselves on those days, to clients who said Yes to updates (${people.length} today). ${chan === 'wa' ? 'Each gets their own WhatsApp message. ' + waOneNote(people.length) : `By SMS, about ${cost} SMS credits.`}`, 'Plan them')) return;
      rs.forEach(r => make(r, { status: 'Scheduled', when: r.date + 'T09:00:00.000Z', everyone: true, ids: [], linkUrl: '', by: store.me ? store.me.name : '' }));
      toast(`${rs.length} planned`, 'ok'); close(); render();
    };
  });
}
function campPick() {
  open(`<div class="sh"><h2>New campaign</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Pick a template. You can change every word before sending.</p>
    <div class="cmtpl">${CAMP_TPL.map(t => `<button data-t="${t.id}"><span>${t.icon}</span><b>${esc(t.name)}</b><small>${esc(campFill(t.head || 'Start from an empty message', {}))}</small></button>`).join('')}</div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    sh.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
      const t = CAMP_TPL.find(x => x.id === b.dataset.t);
      const id = M.add('campaign', { name: t.id === 'blank' ? 'New campaign' : t.name, tpl: t.id, head: t.head, body: t.body, btn: t.btn, link: t.link, chan: 'wa', aud: { who: 'both' }, status: 'Draft', sent: [] });
      close(); setTimeout(() => campEdit(id), 200);
    });
  });
}
function campEdit(id) {
  const x0 = M.get(id); if (!x0) return;
  const yes = M.L('client').filter(c => c.updates === 'Yes');
  const services = [...new Set(yes.flatMap(c => String(c.wants || '').split(',').map(s => s.trim()).filter(Boolean)))].sort();
  const towns = [...new Set(yes.map(c => String(c.loc || '').trim()).filter(Boolean).map(s => s.replace(/^bolgatanga$/i, 'Bolga')))].sort();
  const MNS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const a = x0.aud || {}, sent = x0.status === 'Sent', opt = (v, l, cur) => `<option value="${esc(v)}"${String(cur || '') === v ? ' selected' : ''}>${esc(l)}</option>`;
  open(`<div class="sh"><h2>${esc(x0.name || 'Campaign')} ${chip(sent ? 'c-green' : 'c-grey', sent ? 'Sent' : x0.status || 'Draft')}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <div class="cmed"><form class="form" id="cmf">
      <label class="fld wide"><span>Campaign name (only your team sees it)</span><input name="name" value="${esc(x0.name || '')}" maxlength="80"></label>
      <div class="wide"><span class="hint">Send by</span><div class="row" style="gap:6px;margin-top:4px">${Object.entries(CAMP_CH).map(([k, [l]]) => `<label class="chip cmch"><input type="radio" name="chan" value="${k}"${(x0.chan || 'wa') === k ? ' checked' : ''}> ${l}</label>`).join('')}</div></div>
      <label class="fld wide"><span>Heading</span><input name="head" value="${esc(x0.head || '')}" maxlength="90" placeholder="e.g. Bookings are open!"></label>
      <label class="fld wide"><span>Message <small class="hint" id="cml"></small></span><textarea name="body" rows="6" maxlength="900">${esc(x0.body || '')}</textarea></label>
      <p class="hint wide">{name} becomes what each person likes to be called; {studio} becomes ${esc(M.biz.name || 'your studio name')}.</p>
      <label class="fld"><span>Button links to</span><select name="link">${CAMP_LINKS.map(([v, l]) => opt(v, l, x0.link)).join('')}</select></label>
      <label class="fld"><span>Button words</span><input name="btn" value="${esc(x0.btn || '')}" maxlength="40" placeholder="e.g. Book a date"></label>
      <label class="fld wide" id="cmurl"${x0.link === 'url' ? '' : ' hidden'}><span>Link</span><input name="url" type="url" value="${esc(x0.url || '')}" placeholder="https://"></label>
      <label class="fld"><span>Flyer, photos, video or PDF</span><select name="mediaLabel">${CAMP_MEDIA.map(([v, l]) => opt(v, l, x0.mediaLabel || 'See the flyer')).join('')}</select></label>
      <label class="fld"><span>Its link (Google Drive, YouTube…)</span><input name="media" type="url" value="${esc(x0.media || '')}" placeholder="https://"></label>
      <label class="chk wide"><input type="checkbox" name="stop"${x0.stop !== false ? ' checked' : ''}> End with “Reply STOP if you would rather not get these messages.”</label>
      <h3 class="wide" style="margin:8px 0 0">Who gets it</h3>
      <label class="fld"><span>People</span><select name="who">${opt('both', 'Clients and gallery participants', a.who || 'both')}${opt('clients', 'Clients only', a.who)}${opt('parts', 'Gallery participants only', a.who)}</select></label>
      <label class="fld"><span>Interested in</span><select name="svc"><option value="">Any service</option>${services.map(s => opt(s, s, a.svc)).join('')}</select></label>
      <label class="fld"><span>Town</span><select name="town"><option value="">Anywhere</option>${towns.map(s => opt(s, s, a.town)).join('')}</select></label>
      <label class="fld"><span>Birthday in</span><select name="mon"><option value="">Any month</option>${MNS.map((m, i) => opt(String(i + 1).padStart(2, '0'), m, a.mon)).join('')}</select></label>
      <label class="fld"><span>Kind of contact</span><select name="cat"><option value="">Any</option>${[...CRM_CATS.map(k => [k[0], k[1] + ' ' + k[2]]), ...crmCustom().map(k => [k.name, (k.emoji || '🏷️') + ' ' + k.name])].map(([v, l]) => opt(v, l, a.cat)).join('')}</select></label>
      <label class="fld"><span>What it cost (flyer, ads, SMS), GH₵</span><input name="cost" type="number" min="0" value="${esc(x0.cost || '')}" placeholder="0"></label>
      <h3 class="wide" style="margin:8px 0 0">Send later</h3>
      <label class="fld"><span>Date and time</span><input name="when" type="datetime-local" value="${esc(x0.status === 'Scheduled' ? String(x0.when || '').slice(0, 16) : '')}" min="${new Date().toISOString().slice(0, 16)}"></label>
      <p class="hint wide" style="margin:0">Clients only. WhatsApp messages go to Scheduled Messages at that time and follow your sending mode, hours, limits and test mode. SMS goes out by itself, within your hours for offers. ${x0.status === 'Scheduled' ? '<b>Scheduled.</b> <button type="button" class="btn sm" id="cmunsch">Cancel the schedule</button>' : ''}</p>
      <div class="wide" id="cmwho"></div>
      <div class="fa"><button type="button" class="btn del" id="cmdel">${ic('trash')}Delete</button><button type="button" class="btn" id="cmdup">Duplicate</button><button type="button" class="btn" data-close>Close</button><button type="button" class="btn pri" id="cmgo">Send</button></div>
    </form>
    <aside class="cmpv"><span class="hint">What people get</span><div class="cmphone"><div class="cmbub" id="cmbub"></div></div></aside></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const f = $('cmf'), E = f.elements;
    const read = () => ({ name: E.name.value.trim(), chan: (f.querySelector('[name=chan]:checked') || {}).value || 'wa', head: E.head.value.trim(), body: E.body.value.trim(), link: E.link.value, btn: E.btn.value.trim(), url: E.url.value.trim(), media: E.media.value.trim(), mediaLabel: E.mediaLabel.value, stop: E.stop.checked, cost: Math.max(0, +E.cost.value || 0), aud: { who: E.who.value, svc: E.svc.value, town: E.town.value, mon: E.mon.value, cat: E.cat.value } });
    let tm = 0;
    const paint = () => {
      const x = { ...M.get(id), ...read() }, ppl = campPeople(x), left = ppl.filter(p => !(x.sent || []).includes(p.id)), t = campText(x, { nick: 'Ama' });
      $('cmurl').hidden = x.link !== 'url';
      const parts = smsParts(t) || 1;
      $('cml').textContent = x.chan === 'sms' ? `${t.length} letters · ${parts} SMS each` : `${t.length} letters`;
      const l = campLink(x), bub = esc(campText({ ...x, link: '' }, { nick: 'Ama' })).replace(/^(.+)$/m, '<b>$1</b>');
      $('cmbub').innerHTML = `${bub}${l ? `<a class="cmbtn">${esc(campFill(x.btn || 'Open', { nick: 'Ama' }))}</a><small>${esc(l)}</small>` : ''}`;
      const filt = x.aud.svc || x.aud.town || x.aud.mon || x.aud.cat, outs = Object.entries(x._out || {});
      $('cmwho').innerHTML = `<p style="margin:0 0 4px"><b>${ppl.length}</b> ${ppl.length === 1 ? 'person' : 'people'}${(x.sent || []).length ? ` · <b>${left.length}</b> not sent yet` : ''}${x.chan === 'sms' ? ` · about <b>${left.length * parts}</b> SMS credits` : ''}</p>
        <p class="hint" style="margin:0">${esc(ppl.slice(0, 8).map(p => p.nick || p.name || p.phone).join(', '))}${ppl.length > 8 ? '…' : ''}</p>
        ${outs.length ? `<p class="hint" style="margin:4px 0 0">Left out to protect them: ${esc(outs.map(([w, n]) => `${n} (${w.toLowerCase()})`).join(', '))}</p>` : ''}
        ${x.chan === 'sms' && x.aud.who !== 'clients' ? '<p class="hint" style="margin:4px 0 0">SMS goes to clients only. Use WhatsApp to reach gallery participants too.</p>' : ''}${filt && x.aud.who !== 'clients' ? '<p class="hint" style="margin:4px 0 0">Service, town and birthday filters only pick clients.</p>' : ''}${x.chan === 'email' ? '<p class="hint" style="margin:4px 0 0">Email opens your mail app with everyone in BCC, so no one sees the others’ addresses.</p>' : ''}`;
      const when = E.when.value;
      $('cmgo').textContent = when ? (x.chan === 'email' ? 'E-mail cannot be scheduled' : x.chan === 'sms' && A() !== 'admin' ? 'Only George can schedule SMS' : `Schedule for ${left.filter(p => p.kind === 'client').length}`) : left.length ? `Send to ${left.length}` : 'Everyone has it'; $('cmgo').disabled = !left.length || !x.body || (when && (x.chan === 'email' || (x.chan === 'sms' && A() !== 'admin')));
      clearTimeout(tm); tm = setTimeout(() => M.save('campaign', id, read()), 500);
    };
    f.oninput = paint; f.onchange = paint; paint();
    $('cmdel').onclick = async () => { if (!await ask('Move this campaign to the recycle bin?')) return; M.remove(id); close(); render(); };
    $('cmdup').onclick = () => { const { id: _i, code: _c, _at, ...x } = { ...M.get(id), ...read() }; const nid = M.add('campaign', { ...x, name: (x.name || 'Campaign') + ' (copy)', status: 'Draft', sent: [], failN: 0, at: '' }); close(); setTimeout(() => campEdit(nid), 200); };
    $('cmgo').onclick = async () => {
      clearTimeout(tm); M.save('campaign', id, read());
      const when = E.when.value;
      if (!when) return campSend(id);
      const x = M.get(id), ids = campPeople(x).filter(p => p.kind === 'client' && !(x.sent || []).includes(p.id)).map(p => p.id), at = new Date(when);
      if (!(at > new Date())) return toast('Pick a time in the future', 'error');
      if (!await ask(`Schedule “${x.name}” for ${ids.length} ${ids.length === 1 ? 'client' : 'clients'} on ${at.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}? ${x.chan === 'sms' ? 'They go out by SMS by themselves then, and use your Arkesel credit.' : 'They go to Scheduled Messages then.'}`, 'Schedule')) return;
      M.save('campaign', id, { status: 'Scheduled', when: at.toISOString(), ids, everyone: false, linkUrl: campLink(x), by: store.me ? store.me.name : '' }); toast('Scheduled', 'ok'); close(); render();
    };
    const un = $('cmunsch'); if (un) un.onclick = () => { M.save('campaign', id, { status: 'Draft', when: '', ids: [], everyone: false }); toast('Schedule cancelled', 'ok'); close(); render(); };
  });
}
/* Sending: WhatsApp one tap per person, SMS through Arkesel (server checks consent and sends each person once), email via the mail app in BCC batches. */
async function campSend(id) {
  const x = M.get(id), ppl = campPeople(x), done = new Set(x.sent || []), left = ppl.filter(p => !done.has(p.id));
  const mark = ids => { const s = new Set([...(M.get(id).sent || []), ...ids]), now = new Date().toISOString(), sa = { ...(M.get(id).sentAt || {}) }; ids.forEach(k => { if (!sa[k]) sa[k] = now; }); M.save('campaign', id, { sentAt: sa, sent: [...s], status: ppl.every(p => s.has(p.id)) ? 'Sent' : 'Sending', at: new Date().toISOString() }); };
  if (x.chan === 'sms') {
    if (!await ask(`Send this SMS to ${left.length} ${left.length === 1 ? 'client' : 'clients'}? This uses your Arkesel credit and cannot be undone.`)) return;
    const camp = 'c' + String(id).replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 23);
    (async () => {
      let sent = 0, failed = 0, skipped = 0; toast('Sending…');
      try {
        for (let i = 0; i < left.length; i += 100) {
          const r = await promoSend(store, { text: campText(x, { nick: '{name}' }), camp, ids: left.slice(i, i + 100).map(p => p.id) });
          sent += r.sent; failed += r.failed; skipped += r.skipped;
          mark(left.slice(i, i + 100).map(p => p.id));
        }
        M.save('campaign', id, { failN: (M.get(id).failN || 0) + failed });
        close(); render(); toast(`Sent to ${sent}${failed ? `, ${failed} failed` : ''}${skipped ? `, ${skipped} skipped` : ''}`, failed ? 'error' : 'ok');
      } catch (e) { toast(e.message, 'error'); }
    })();
    return;
  }
  if (x.chan === 'email') {
    const groups = []; for (let i = 0; i < left.length; i += 40) groups.push(left.slice(i, i + 40));
    const subj = campFill(x.head || x.name, {}), body = campText(x, { nick: 'there' });
    open(`<div class="sh"><h2>Send by email</h2><button class="x" data-close aria-label="Close">×</button></div>
      <p class="sub">Each button opens your mail app with up to 40 people in BCC. Emails say “Hello there” because one email goes to many people.</p>
      <div class="list">${groups.map((g, i) => `<div class="li"><div class="m"><b>Group ${i + 1}</b><small>${g.length} people</small></div><a class="btn sm pri" data-eg="${i}" href="mailto:?bcc=${encodeURIComponent(g.map(p => p.email).join(','))}&subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}">Open email</a></div>`).join('')}</div>
      <div class="fa"><button class="btn" data-close>Done</button></div>`, sh => {
      sh.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { close(); render(); });
      sh.querySelectorAll('[data-eg]').forEach(b => b.addEventListener('click', () => { mark(groups[+b.dataset.eg].map(p => p.id)); b.textContent = 'Opened ✓'; b.classList.remove('pri'); }));
    });
    return;
  }
  open(`<div class="sh"><h2>Send on WhatsApp</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Tap each person: WhatsApp opens with their message ready, you press send there. Ticked people are remembered, so you can stop and continue later.</p>
    <p class="hint" id="cmwl"></p>
    <div class="list cmq">${ppl.map(p => `<div class="li${done.has(p.id) ? ' cmdone' : ''}" id="cq-${p.id}"><div class="m"><b>${esc(p.name || 'Guest')}</b><small>${esc(p.phone)}${p.kind === 'visitor' ? ' · gallery participant' : ''}</small></div><a class="btn sm wa" target="_blank" rel="noopener" data-wq="${p.id}" href="${esc(M.wa({ phone: p.phone }, campText(x, p)))}">${ic('wa')}${done.has(p.id) ? 'Again' : 'WhatsApp'}</a></div>`).join('')}</div>
    <div class="fa"><button class="btn" data-close>Done</button></div>`, sh => {
    const cnt = () => { const s = new Set(M.get(id).sent || []); $('cmwl').textContent = `${ppl.filter(p => s.has(p.id)).length} of ${ppl.length} sent`; };
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { close(); render(); });
    sh.querySelectorAll('[data-wq]').forEach(b => b.addEventListener('click', () => { mark([b.dataset.wq]); $('cq-' + b.dataset.wq).classList.add('cmdone'); b.lastChild.textContent = 'Again'; cnt(); }));
    cnt();
  });
}
async function payCard() {
  const el = $('payb'); if (!el) return;
  let st; try { st = (await driveStatus(store)).pay || {}; } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  const hook = (getConfig() || {}).url + '/functions/v1/studio-public';
  el.innerHTML = `${st.on ? `<p>${chip(st.live ? 'c-green' : 'c-amber', st.live ? 'On (live)' : 'On (TEST mode, no real money)')} Clients see a “Pay now · MoMo or card” button on quotes, payment links, locked galleries, print orders and photos for sale. Each payment is recorded on the booking by itself.</p>` : `<ol class="steps">
      <li>Open a business account at <a href="https://paystack.com/gh" target="_blank" rel="noopener">Paystack Ghana</a> and finish the verification (they pay out to your bank or MoMo).</li>
      <li>In Paystack go to <b>Settings → API Keys & Webhooks</b>. Copy the <b>Secret key</b> and paste it below (here in the app, never in a chat). Start with the <b>test</b> key if you want to try it first.</li></ol>`}
    <p class="hint">In Paystack, set the <b>Webhook URL</b> to <code style="user-select:all">${esc(hook)}</code> so payments are saved even if a client closes the page.</p>
    <form class="form" id="payf"><label class="fld wide"><span>Paystack secret key ${st.on ? '<small class="hint">(saved; paste again only to change it)</small>' : ''}</span><input name="key" type="password" autocomplete="off" placeholder="sk_live_…"></label></form>
    <div class="fa">${st.on ? '<button class="btn del" id="payoff">Turn off</button>' : ''}<button class="btn pri" id="paysv">Save</button></div>`;
  $('paysv').onclick = async () => {
    const b = $('paysv'); b.disabled = true;
    try { const r = await paySave(store, $('payf').key.value.trim()); toast(r.live ? 'Saved. Online payments are on.' : 'Saved in TEST mode.', 'ok'); payCard(); }
    catch (e) { toast(e.message, 'error'); b.disabled = false; }
  };
  const off = $('payoff'); if (off) off.onclick = async () => { if (!await ask('Turn off online payments? The Pay buttons disappear.')) return; await payOff(store); payCard(); };
}
async function smsCard() {
  const el = $('smsb'); if (!el) return;
  let st; try { st = (await driveStatus(store)).sms || {}; } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  el.innerHTML = `${st.on ? `<p>${chip('c-green', 'On')} Codes are sent from <b>${esc(st.sender)}</b>. Turn on “Check their phone with an SMS code” in a gallery's settings.</p>` : `<ol class="steps">
      <li>Open an account at <a href="https://sms.arkesel.com" target="_blank" rel="noopener">Arkesel</a> (Ghana SMS) and buy a small SMS bundle.</li>
      <li>Under <b>Sender IDs</b> register a sender name such as <b>JOseiMedia</b> (up to 11 letters) and wait for approval.</li>
      <li>Under <b>SMS API</b> create an API key. Paste it below (here in the app, never in a chat), add the sender name, and send a test to your phone.</li></ol>`}
    <form class="form" id="smsf"><label class="fld"><span>Sender name</span><input name="snd" maxlength="11" value="${esc(st.sender || '')}" placeholder="JOseiMedia"></label>
      <label class="fld"><span>Arkesel API key ${st.on ? '<small class="hint">(saved; type again only to change it)</small>' : ''}</span><input name="key" type="password" autocomplete="off"></label>
      <label class="fld"><span>Send a test SMS to (optional)</span><input name="tst" type="tel" placeholder="024 123 4567"></label></form>
    <div class="fa">${st.on ? '<button class="btn del" id="smsoff">Turn off</button>' : ''}<button class="btn pri" id="smssv">Save</button></div>`;
  $('smssv').onclick = async () => {
    const f = $('smsf'), b = $('smssv'); b.disabled = true;
    try { await smsSave(store, f.key.value.trim(), f.snd.value.trim(), f.tst.value.trim()); toast(f.tst.value.trim() ? 'Saved, and the test SMS was sent.' : 'Saved.', 'ok'); smsCard(); }
    catch (e) { toast(e.message, 'error'); b.disabled = false; }
  };
  const off = $('smsoff'); if (off) off.onclick = async () => { if (!await ask('Turn off SMS codes? Galleries that need them will stop sending codes.')) return; await smsOff(store); smsCard(); };
}

/* ---------- contract templates and questionnaire builder (Settings) ---------- */
function contractTplSheet() {
  const T = M.contractTemplates.map(t => ({ ...t }));
  let cur = 0;
  open(`<div class="sh"><h2>Contract templates</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">These fill in from the booking: {client} {business} {service} {package} {package_line} {date} {location} {code} {total} {deposit} {balance} {today}. Have a lawyer check your wording once.</p>
    <div class="row mb"><select id="ctsel" style="width:auto"></select><button class="btn sm" id="ctnew">${ic('plus')}New template</button><button class="btn sm del" id="ctrm">Remove</button></div>
    <form class="form" id="ctf"><label class="fld wide"><span>Template name</span><input name="name"></label><label class="fld wide"><span>Text</span><textarea name="body" rows="18"></textarea></label></form>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="ctsv">Save templates</button></div>`, sh => {
    sh.closest('#sheet').classList.add('wide');
    sh.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
    const f = $('ctf'), sel = $('ctsel');
    const keep = () => { if (T[cur]) { T[cur].name = f.name.value.trim() || 'Contract'; T[cur].body = f.body.value.replace(/\r/g, ''); } };
    const show = () => { sel.innerHTML = T.map((t, i) => `<option value="${i}"${i === cur ? ' selected' : ''}>${esc(t.name)}</option>`).join(''); f.name.value = T[cur] ? T[cur].name : ''; f.body.value = T[cur] ? T[cur].body : ''; };
    sel.onchange = () => { keep(); cur = +sel.value; show(); };
    $('ctnew').onclick = () => { keep(); T.push({ id: 'ct-' + Date.now().toString(36), name: 'New contract', body: 'This agreement is between {business} and {client} for {service} on {date}.\n\n' }); cur = T.length - 1; show(); };
    $('ctrm').onclick = async () => { if (T.length < 2) return toast('Keep at least one template.', 'error'); if (!await ask('Remove this template? Contracts already made keep their text.')) return; T.splice(cur, 1); cur = 0; show(); };
    $('ctsv').onclick = async () => { keep(); try { await store.saveSettings({ ...store.settings, contracts: T }); close(); toast('Contract templates saved', 'ok'); } catch (e) { toast(e.message, 'error'); } };
    show();
    return () => sh.closest('#sheet').classList.remove('wide');
  });
}
const QTYPES = [['text', 'Short answer'], ['long', 'Paragraph'], ['date', 'Date'], ['choice', 'Pick one'], ['multi', 'Tick any'], ['yesno', 'Yes / No'], ['phone', 'Phone'], ['email', 'Email']];
function questTplSheet(start) {
  const Q = M.questionnaires.map(q => ({ ...q, fields: q.fields.map(f => ({ ...f })) }));
  let cur = Math.min(start || 0, Q.length - 1);
  open(`<div class="sh"><h2>Questionnaires</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub mb">Build the forms you send clients before a shoot. Send one from a job; the answers come back to that job.</p>
    <div class="row mb"><select id="qsel" style="width:auto"></select><button class="btn sm" id="qnew">${ic('plus')}New questionnaire</button><button class="btn sm del" id="qrm">Remove</button></div>
    <form class="form" id="qtf"><label class="fld wide"><span>Name</span><input name="name"></label><label class="fld wide"><span>Short introduction for the client</span><textarea name="intro" rows="2"></textarea></label></form>
    <div id="qfl"></div><button class="btn sm" id="qadd" style="margin-top:8px">${ic('plus')}Add a question</button>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="qsv">Save questionnaires</button></div>`, sh => {
    sh.closest('#sheet').classList.add('wide');
    sh.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
    const f = $('qtf'), sel = $('qsel');
    const keep = () => {
      const q = Q[cur]; if (!q) return;
      q.name = f.name.value.trim() || 'Questionnaire'; q.intro = f.intro.value.trim();
      sh.querySelectorAll('[data-qi]').forEach(row => { const x = q.fields[+row.dataset.qi]; x.q = row.querySelector('[name=q]').value.trim(); x.type = row.querySelector('[name=t]').value; x.opts = row.querySelector('[name=o]').value.trim(); x.req = row.querySelector('[name=r]').checked; });
    };
    const drawQ = () => {
      const q = Q[cur];
      $('qfl').innerHTML = q.fields.map((x, i) => `<div class="card" data-qi="${i}" style="padding:10px;margin-top:8px"><div class="form"><label class="fld wide"><span>Question ${i + 1}</span><input name="q" value="${esc(x.q)}"></label>
        <label class="fld"><span>Answer type</span><select name="t">${QTYPES.map(([v, l]) => `<option value="${v}"${(x.type || 'text') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="fld"><span>Choices (comma separated)</span><input name="o" value="${esc(x.opts || '')}" placeholder="Only for Pick one / Tick any"></label>
        <label class="fld" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="r" style="width:auto"${x.req ? ' checked' : ''}> Must be answered</label>
        <div class="row" style="justify-content:flex-end"><button type="button" class="btn sm" data-mv="${i}|-1" aria-label="Move up">↑</button><button type="button" class="btn sm" data-mv="${i}|1" aria-label="Move down">↓</button><button type="button" class="btn sm del" data-del="${i}">Remove</button></div></div></div>`).join('') || '<p class="empty">No questions yet.</p>';
      sh.querySelectorAll('[data-mv]').forEach(x => x.onclick = () => { keep(); const [i, d] = x.dataset.mv.split('|').map(Number), j = i + d; if (j < 0 || j >= q.fields.length) return; [q.fields[i], q.fields[j]] = [q.fields[j], q.fields[i]]; drawQ(); });
      sh.querySelectorAll('[data-del]').forEach(x => x.onclick = () => { keep(); q.fields.splice(+x.dataset.del, 1); drawQ(); });
    };
    const show = () => { sel.innerHTML = Q.map((q, i) => `<option value="${i}"${i === cur ? ' selected' : ''}>${esc(q.name)}</option>`).join(''); f.name.value = Q[cur].name; f.intro.value = Q[cur].intro || ''; drawQ(); };
    sel.onchange = () => { keep(); cur = +sel.value; show(); };
    $('qnew').onclick = () => { keep(); Q.push({ id: 'qn-' + Date.now().toString(36), name: 'New questionnaire', intro: '', fields: [{ q: 'Your full name', type: 'text', req: true }] }); cur = Q.length - 1; show(); };
    $('qrm').onclick = async () => { if (Q.length < 2) return toast('Keep at least one questionnaire.', 'error'); if (!await ask('Remove this questionnaire? Ones already sent keep working.')) return; Q.splice(cur, 1); cur = 0; show(); };
    $('qadd').onclick = () => { keep(); Q[cur].fields.push({ q: '', type: 'text', req: false }); drawQ(); };
    $('qsv').onclick = async () => {
      keep();
      Q.forEach(q => { q.fields = q.fields.filter(x => x.q); });
      if (Q.some(q => !q.fields.length)) return toast('Each questionnaire needs at least one question.', 'error');
      try { await store.saveSettings({ ...store.settings, forms: Q }); close(); toast('Questionnaires saved', 'ok'); } catch (e) { toast(e.message, 'error'); }
    };
    show();
    return () => sh.closest('#sheet').classList.remove('wide');
  });
}

async function driveCard() {
  const el = $('drvb'); if (!el) return;
  let st;
  try { st = await driveStatus(store); } catch (e) { el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  if (!$('drvb')) return;
  const origin = location.origin;
  el.innerHTML = st.connected
    ? `<p>${chip('c-green', 'Connected')} Uploads go to <b>${esc(st.email || 'your Google Drive')}</b>, folder <b>jOsei Studio Galleries</b>${st.root ? ` · <a href="${folderUrl(st.root)}" target="_blank" rel="noopener">open it</a>` : ''}.</p>
       ${st.calendar ? `<p style="margin-top:8px">${chip('c-green', 'Calendar on')} Bookings that are Awaiting Deposit, Confirmed, Rescheduled or Completed appear on your Google Calendar by themselves. <button class="more" id="calall">Put all upcoming bookings on it now</button></p>`
         : `<div class="next" style="margin-top:8px"><b>Add Google Calendar</b> (bookings appear on your phone's calendar): in Google Cloud turn on the <a href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" target="_blank" rel="noopener">Google Calendar API</a>, add the scope <code>…/auth/calendar.events</code> under Data access, then press <b>Connect again</b> and allow Calendar.</div>`}
       <div class="row" style="margin-top:10px"><button class="btn" id="dcon">Connect again</button><button class="btn del" id="ddis">Disconnect</button></div>`
    : `<ol class="steps">
        <li>Open <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">Google Cloud</a> with your Google account and make a project called <b>jOsei Studio</b>.</li>
        <li>Turn on the <a href="https://console.cloud.google.com/apis/library/drive.googleapis.com" target="_blank" rel="noopener">Google Drive API</a>.</li>
        <li>Open <a href="https://console.cloud.google.com/auth/overview" target="_blank" rel="noopener">Google Auth Platform</a> → Get started. App name <b>jOsei Studio</b>, your email, audience <b>External</b>. Then under <b>Audience</b> press <b>Publish app</b> (so access does not end after 7 days).</li>
        <li>Under <b>Data access</b> add the scope <code>…/auth/drive.file</code>.</li>
        <li>Under <b>Clients</b> → Create client → <b>Web application</b>. Authorised JavaScript origins: <code>${esc(origin)}</code>. No redirect URI needed.</li>
        <li>Copy the <b>Client ID</b> and <b>Client secret</b> into the boxes below (here in the app, never in a chat), save, then press Connect.</li></ol>
      <form class="form" id="dcf"><label class="fld wide"><span>Client ID</span><input name="cid" autocomplete="off" value="${esc(st.clientId || '')}" placeholder="….apps.googleusercontent.com"></label>
        <label class="fld wide"><span>Client secret ${st.configured ? '<small class="hint">(saved; type again only to change it)</small>' : ''}</span><input name="sec" type="password" autocomplete="off"></label></form>
      <div class="fa"><button class="btn" id="dsv">Save</button><button class="btn pri" id="dcon"${st.configured ? '' : ' disabled'}>Connect Google Drive</button></div>`;
  loadGIS().catch(() => {});
  const ca = $('calall'); if (ca) ca.onclick = async () => {
    const t = today(), l = M.L('booking').filter(b => ['Awaiting Deposit', 'Confirmed', 'Rescheduled'].includes(b.status) && b.sdate >= t);
    ca.disabled = true; let n = 0;
    for (const b of l) { try { await calSync(store, calInfo(b)); n++; ca.textContent = `Adding… ${n} of ${l.length}`; } catch (e) { toast(e.message, 'error'); break; } }
    toast(`${n} booking${n === 1 ? '' : 's'} on your calendar`, 'ok'); ca.textContent = 'Done';
  };
  const con = $('dcon'); if (con) con.onclick = async () => {
    con.disabled = true;
    try { const r = await driveConnect(store, st.clientId || ($('dcf') && $('dcf').cid.value.trim())); await store.resync(); toast('Google Drive connected: ' + (r.email || ''), 'ok'); render(); }
    catch (e) { toast(e.message, 'error'); con.disabled = false; }
  };
  const sv = $('dsv'); if (sv) sv.onclick = async () => {
    const f = $('dcf'), cid = f.cid.value.trim(), sec = f.sec.value.trim();
    if (!/\.apps\.googleusercontent\.com$/.test(cid)) return toast('The Client ID ends with .apps.googleusercontent.com', 'error');
    if (!sec && !st.configured) return toast('Paste the client secret too.', 'error');
    try { await driveConfig(store, cid, sec || undefined); toast('Saved. Now press Connect Google Drive.', 'ok'); driveCard(); } catch (e) { toast(e.message, 'error'); }
  };
  const dis = $('ddis'); if (dis) dis.onclick = async () => {
    if (!await ask('Disconnect Google Drive? Galleries keep working for clients, but nobody can upload until you connect again.')) return;
    try { await driveDisconnect(store); await store.resync(); toast('Disconnected'); render(); } catch (e) { toast(e.message, 'error'); }
  };
}
function passwordSheet() {
  open(`<div class="sh"><h2>Set a new password</h2><button class="x" data-close aria-label="Close">×</button></div>
    <form class="form" id="pf"><label class="fld wide"><span>New password (8+ characters)</span><input name="pw" type="password" autocomplete="new-password"></label></form>
    <div class="fa"><button class="btn pri" id="pws">Save password</button></div>`, sh => {
    $('pws').onclick = async () => { const pw = $('pf').pw.value; if (pw.length < 8) return toast('Use 8 or more characters.', 'error'); try { await store.setPassword(pw); close(); toast('Password changed', 'ok'); } catch (e) { toast(e.message, 'error'); } };
  });
}
function more() {
  const items = NAV.filter(navOK).filter(n => n[0][0] !== '#').filter(n => !['home', 'bookings', 'work'].includes(n[0])).concat([['dates', 'Important dates', 'gift'], ['appts', 'Appointments', 'clock']]);
  const cols = ['i-purple', 'i-blue', 'i-green', 'i-gold', 'i-red', 'i-navy'];
  return `<div class="ph"><h1>More</h1></div><div class="quick">${items.map((n, i) => `<button data-go="${n[0]}"><span class="ico ${cols[i % cols.length]}">${ic(n[2])}</span>${n[1]}</button>`).join('')}</div>`;
}

/* ==========================================================
   CRM & Follow-Ups → All Contacts: every client and imported contact with a category, a 0–100 opportunity score
   and the reasons; duplicates and merging; importing CSV, Excel, phone contact cards and exported WhatsApp chats.
   ========================================================== */
const CRM_S = () => ({ ...CRM_DEF, ...((M.S.crm) || {}) });
const crmCustom = () => (CRM_S().cats || []).filter(x => x && x.name);
let crmMemo = { v: -1, t: '', list: [] };
/** Every contact with its category and score (worked out once per change of the data). */
function crmList() {
  const t = today();
  if (crmMemo.v === store.ver && crmMemo.t === t) return crmMemo.list;
  const bk = new Map(); M.L('booking').forEach(b => { const a = bk.get(b.client) || []; a.push(b); bk.set(b.client, a); });
  const conv = new Map(); M.L('waconv').forEach(w => { if (w.client) conv.set(w.client, w); const n = waNumOf(w.phone || String(w.id).replace(/^wc-/, '')); if (n) conv.set('n' + n, w); });
  const S = CRM_S();
  const list = M.L('client').map(c => {
    const bks = bk.get(c.id) || [], st = M.stats(c, t);
    const owedNow = bks.filter(b => LIVE.includes(b.status) && okDate(b.sdate) && b.sdate <= t).reduce((s, b) => s + Math.max(0, M.money(b).balance), 0);
    const w = conv.get(c.id) || conv.get('n' + waNumOf(c.wa || c.phone)) || null;
    const x = crmOf(c, { bks, st, owedNow, conv: w, today: t, S });
    x.est = x.open ? bks.filter(b => EARLY.includes(b.status)).reduce((s, b) => s + M.money(b).total, 0) : 0;
    return { c, x, st, owedNow };
  });
  crmMemo = { v: store.ver, t, list };
  return list;
}
const crmBadge = k => { const [, e, l] = crmCat(k, crmCustom()); return `<span class="crmb" title="${esc(l)}">${e} ${esc(l)}</span>`; };
const scoreCls = s => s >= 80 ? 'c-red' : s >= 60 ? 'c-amber' : s >= 40 ? 'c-blue' : 'c-grey';
const agoTxt = d => d == null ? 'no contact on record' : d <= 0 ? 'in touch today' : d === 1 ? 'last contact yesterday' : `last contact ${d} days ago`;
function crmView() {
  const all = crmList(), cf = tabs.crmc ?? 'all', q = (tabs.crmq || '').toLowerCase(), so = tabs.crms || 'score';
  const cnt = k => all.filter(r => r.x.cat === k).length;
  const cats = [...CRM_CATS.map(x => x[0]), ...crmCustom().map(x => x.name), ''];
  let list = all.filter(r => (cf === 'all' || r.x.cat === cf) && (!q || `${r.c.name} ${r.c.phone} ${r.c.wa || ''} ${r.c.email || ''} ${r.c.org || ''} ${r.c.code}`.toLowerCase().includes(q)));
  const by = { score: (a, b) => b.x.score - a.x.score || String(b.x.lastAt).localeCompare(String(a.x.lastAt)), recent: (a, b) => String(b.x.lastAt).localeCompare(String(a.x.lastAt)), silent: (a, b) => String(a.x.lastAt || '0').localeCompare(String(b.x.lastAt || '0')), name: (a, b) => String(a.c.name).localeCompare(String(b.c.name)) };
  list = list.sort(by[so] || by.score);
  const shown = list.slice(0, tabs.crmn || 150), dups = crmDupList().length, ed = can('client');
  const hot = all.filter(r => ['hot', 'pending', 'warm'].includes(r.x.cat)).length;
  return `<div class="ph"><div><h1>All Contacts</h1><p class="sub">${all.length} contacts · ${hot} hot, pending or warm${money() ? ` · open quotes worth ${fmt(all.reduce((s, r) => s + r.x.est, 0))}` : ''}</p></div>
    <div class="row" style="flex-wrap:wrap">${ed ? `<button class="btn" id="crmimp">${ic('up')}Import</button><button class="btn" id="crmdup">${ic('users')}Duplicates${dups ? ` <span class="cnt">${dups}</span>` : ''}</button>` : ''}<button class="btn" id="crmexp">${ic('out')}Excel</button>${A() === 'admin' ? `<button class="btn" id="crmset">${ic('set')}</button>` : ''}${can('client', true) ? `<button class="btn pri" data-new="client">${ic('plus')}Contact</button>` : ''}</div></div>
    <div class="crmchips"><button data-crmc="all"${cf === 'all' ? ' aria-pressed="true"' : ''}>All <b>${all.length}</b></button>${cats.map(k => { const [, e, l] = crmCat(k, crmCustom()), n = cnt(k); return n || cf === k || CRM_CATS.some(c => c[0] === k) ? `<button data-crmc="${esc(k)}"${cf === k ? ' aria-pressed="true"' : ''}${n ? '' : ' class="zero"'}>${e} ${esc(l)} <b>${n}</b></button>` : ''; }).join('')}</div>
    <div class="row mb" style="gap:6px;flex-wrap:wrap"><input type="search" id="crmq" placeholder="Search name, phone, email, company…" value="${esc(tabs.crmq || '')}" style="max-width:280px">
      <select id="crms" style="width:auto">${[['score', 'Highest score first'], ['recent', 'Most recent contact'], ['silent', 'Longest silent'], ['name', 'Name A–Z']].map(([v, l]) => `<option value="${v}"${v === so ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
    ${cf !== 'all' ? `<p class="hint" style="margin-top:0">${esc(crmCat(cf, crmCustom())[3])}</p>` : ''}
    <section class="card">${shown.length ? `<div class="list">${shown.map(({ c, x }) => `<button class="li" data-crm="${c.id}"><span class="crme">${crmCat(x.cat, crmCustom())[1]}</span><div class="m"><b>${esc(c.name || c.phone || 'No name')}${x.manual ? ' <small class="sub">(set by hand)</small>' : ''}</b>
      <small>${esc([c.phone || c.email, crmCat(x.cat, crmCustom())[2], agoTxt(x.days)].filter(Boolean).join(' · '))}</small>${x.why[0] ? `<small>${esc(x.why[0])}</small>` : ''}</div>
      <span class="score ${scoreCls(x.score)}" title="${esc(x.band)}">${x.score}</span></button>`).join('')}</div>
      ${list.length > shown.length ? `<button class="btn" id="crmmore" style="margin-top:10px">Show ${Math.min(150, list.length - shown.length)} more (${list.length - shown.length} left)</button>` : ''}`
      : `<p class="empty">${all.length ? 'No contacts match.' : 'No contacts yet. Add clients, or tap Import to bring in a contact list or an exported WhatsApp chat.'}</p>`}</section>
    <p class="hint">Categories and scores are worked out from bookings, payments, quotations, lead stages and what clients wrote on WhatsApp (live chats once WhatsApp is connected, and chats you import). Score: ${SCORE_RULES.map(([, l, p]) => `${l.toLowerCase()} +${p}`).join(', ')}; points drop the longer there is no contact. Tap a contact to set a category by hand, see the reasons or record their consent.</p>`;
}
crmView.after = () => {
  document.querySelectorAll('[data-crmc]').forEach(b => b.onclick = () => { tabs.crmc = b.dataset.crmc; tabs.crmn = 0; render(); });
  const q = $('crmq'); if (q) q.onchange = () => { tabs.crmq = q.value; tabs.crmn = 0; render(); };
  const s = $('crms'); if (s) s.onchange = () => { tabs.crms = s.value; render(); };
  const mo = $('crmmore'); if (mo) mo.onclick = () => { tabs.crmn = (tabs.crmn || 150) + 150; render(); };
  document.querySelectorAll('[data-crm]').forEach(b => b.onclick = () => crmSheet(b.dataset.crm));
  const im = $('crmimp'); if (im) im.onclick = importSheet;
  const du = $('crmdup'); if (du) du.onclick = dupSheet;
  const ex = $('crmexp'); if (ex) ex.onclick = crmExport;
  const se = $('crmset'); if (se) se.onclick = crmSetSheet;
  document.querySelectorAll('[data-new]').forEach(b => b.onclick = () => edit(b.dataset.new));
};
function crmExport() {
  const m = money(), rows = crmList().sort((a, b) => b.x.score - a.x.score);
  const head = ['Code', 'Name', 'Phone', 'WhatsApp', 'Email', 'Company', 'Category', 'Score', 'Priority', 'Last contact', 'Messages agreed to', ...(m ? ['Spent (GH₵)', 'Owes (GH₵)', 'Open quotes (GH₵)'] : [])];
  downloadXlsx([{ name: 'Contacts', bold: [0], widths: [10, 26, 16, 16, 26, 22, 20, 8, 20, 14, 22, 12, 12, 14], rows: [head, ...rows.map(({ c, x, st, owedNow }) => [c.code, c.name || '', c.phone || '', c.wa || '', c.email || '', c.org || '', crmCat(x.cat, crmCustom())[2], x.score, x.band, x.lastAt || '', c.updates || 'Not asked yet', ...(m ? [Math.round(st.spent || 0), Math.round(owedNow), Math.round(x.est)] : [])])] }], `jOsei contacts ${today()}.xlsx`);
}

/* ---------- one contact ---------- */
function crmSheet(id) {
  const r = crmList().find(x => x.c.id === id); if (!r) return;
  const { c, x } = r, ed = can('client'), cus = crmCustom();
  const wa = !x.dnc && M.wa(c, `Hello ${firstName(c)}, `);
  const cons = (c.consents || []).slice().reverse();
  const opts = [['', `Automatic: ${crmCat(x.auto, cus)[1]} ${crmCat(x.auto, cus)[2]}`], ...CRM_CATS.map(k => [k[0], `${k[1]} ${k[2]}`]), ...cus.map(k => [k.name, `${k.emoji || '🏷️'} ${k.name}`])];
  open(`<div class="sh"><h2>${esc(c.name || c.phone || 'Contact')}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">${esc([c.code, c.phone, c.email, c.org].filter(Boolean).join(' · '))}</p>
    <div class="row mb" style="flex-wrap:wrap;gap:6px"><button class="btn sm" id="cropen">${ic('users')}Client page</button>${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">${ic('wa')}WhatsApp</a>` : ''}${c.phone && !x.dnc ? `<a class="btn sm" href="tel:${esc(c.phone)}">${ic('phone')}Call</a>` : ''}</div>
    ${x.dnc ? '<p class="warnbox">🚫 Do not contact: they declined messages or wrote STOP. No offers or follow-ups go to them.</p>' : ''}
    <div class="crmtop"><div><span class="score big ${scoreCls(x.score)}">${x.score}</span><small>${esc(x.band)}</small></div><div>${crmBadge(x.cat)}${x.also.filter(k => k !== x.cat).map(crmBadge).join('')}<small class="sub" style="display:block;margin-top:4px">${esc(agoTxt(x.days))}${x.lastAt ? ' (' + esc(dayLabel(x.lastAt)) + ')' : ''}</small></div></div>
    <h3 class="mt">Why this score</h3><div class="list">${x.parts.length ? x.parts.map(([l, p]) => `<div class="li" style="cursor:auto"><div class="m"><b>${esc(l)}</b></div><b class="${p < 0 ? 'neg' : 'pos'}">${p > 0 ? '+' : ''}${p}</b></div>`).join('') : '<p class="empty">Nothing yet: no enquiry, quote, booking or message on record.</p>'}</div>
    ${x.why.length ? `<h3 class="mt">From their messages and records</h3><ul class="crmwhy">${x.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul><p class="hint">These come from what they actually wrote or from your records, not from guesses.</p>` : ''}
    ${ed ? `<form class="form" id="crf"><label class="fld wide"><span>Category</span><select name="cat">${opts.map(([v, l]) => `<option value="${esc(v)}"${(c.cat || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select><small class="hint">Leave it on Automatic to let the app keep it up to date.</small></label>
      <label class="fld"><span>Messages they agreed to</span><select name="updates">${[['', 'Not asked yet'], ['Yes', 'Yes: greetings, offers and updates'], ['Important only', 'Only important messages'], ['No', 'No messages']].map(([v, l]) => `<option value="${v}"${(c.updates || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="fld"><span>Do not contact</span><select name="dnc"><option value="">No</option><option value="Yes"${c.dnc === 'Yes' ? ' selected' : ''}>Yes: never message them</option></select></label>
      <label class="fld wide"><span>How they told you (for the consent record)</span><input name="how" placeholder="e.g. Said yes on WhatsApp, ticked the box on the booking form"></label>
      <div class="fa"><button class="btn pri">Save</button></div></form>` : ''}
    <h3 class="mt">Consent record</h3>${cons.length ? `<div class="list">${cons.map(k => `<div class="li" style="cursor:auto"><div class="m"><b>${esc(k.what === 'dnc' ? (k.v === 'Yes' ? 'Do not contact' : 'Contact allowed again') : 'Messages: ' + (k.v || 'Not asked yet'))}</b><small>${esc([dayLabel(String(k.at).slice(0, 10)), k.by, k.how].filter(Boolean).join(' · '))}</small></div></div>`).join('')}</div>` : `<p class="empty">No consent recorded yet${c.updates ? ` (their record says: ${esc(c.updates)})` : ''}.</p>`}
    ${aiPanel(c)}
    ${c.chat ? `<h3 class="mt">Imported WhatsApp chat</h3><p class="sub">${c.chat.n} messages, ${esc(dayLabel(String(c.chat.first).slice(0, 10)))} to ${esc(dayLabel(String(c.chat.last).slice(0, 10)))}${c.chat.file ? ' · ' + esc(c.chat.file) : ''}</p><button class="btn sm" id="crchat">Read the chat</button>` : ''}
    ${(c.merged || []).length ? `<h3 class="mt">Merged records</h3><p class="sub">${c.merged.map(m => esc(`${m.code} ${m.name}`.trim() + ' on ' + dayLabel(String(m.at).slice(0, 10)))).join('<br>')}</p>` : ''}`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('cropen').onclick = () => { close(); go('client', c.id); };
    aiWire(sh, c, () => { close(); crmSheet(id); });
    const ch = $('crchat'); if (ch) ch.onclick = () => chatSheet(c);
    const f = $('crf'); if (f) f.onsubmit = e => {
      e.preventDefault();
      const at = new Date().toISOString(), by = (store.me ? store.me.name : ''), how = f.how.value.trim(), add = [];
      if ((c.updates || '') !== f.updates.value) add.push({ at, by, what: 'updates', v: f.updates.value, how });
      if ((c.dnc || '') !== f.dnc.value) add.push({ at, by, what: 'dnc', v: f.dnc.value, how });
      M.save('client', c.id, { cat: f.cat.value, updates: f.updates.value, dnc: f.dnc.value, ...(f.dnc.value === 'Yes' ? { fuOff: 'Yes' } : {}), ...(add.length ? { consents: [...(c.consents || []), ...add] } : {}) });
      toast('Saved', 'ok'); close(); render();
    };
  });
}
function chatSheet(c) {
  const msgs = (c.chat && c.chat.msgs) || [];
  open(`<div class="sh"><h2>Chat with ${esc(c.name || '')}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Imported from WhatsApp${msgs.length < c.chat.n ? ` · the last ${msgs.length} of ${c.chat.n} messages are kept` : ''}</p>
    <div class="wachat" style="max-height:60vh;overflow:auto">${msgs.map(m => `<div class="wb ${m.from === 'us' ? 'out' : 'in'}"><div>${esc(m.t)}</div><small>${esc(String(m.at).slice(0, 16).replace('T', ' '))}</small></div>`).join('')}</div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const w = sh.querySelector('.wachat'); if (w) w.scrollTop = w.scrollHeight;
  });
}

/* ---------- settings: when a lead counts as cold, a client as dormant or VIP, and your own categories ---------- */
function crmSetSheet() {
  const S = CRM_S(); let cats = crmCustom().map(x => ({ ...x }));
  const paint = () => `<div class="sh"><h2>Contact categories</h2><button class="x" data-close aria-label="Close">×</button></div>
    <form class="form" id="csf">
      <label class="fld"><span>A lead turns cold after (days without contact)</span><input name="coldDays" type="number" min="1" value="${S.coldDays}"></label>
      <label class="fld"><span>A past client is dormant after (days)</span><input name="dormantDays" type="number" min="30" value="${S.dormantDays}"></label>
      <label class="fld"><span>VIP: spent at least (GH₵)</span><input name="vipSpend" type="number" min="0" value="${S.vipSpend}"></label>
      <label class="fld"><span>VIP: and at least (jobs)</span><input name="vipJobs" type="number" min="1" value="${S.vipJobs}"></label>
      <label class="fld"><span>Loyal: at least (jobs)</span><input name="loyalJobs" type="number" min="2" value="${S.loyalJobs}"></label>
      <label class="fld"><span>Hot lead: score of at least</span><input name="hotScore" type="number" min="1" max="100" value="${S.hotScore}"></label>
      <div class="wide"><b>Your own categories</b><p class="hint">For groups you set by hand, e.g. “Church partners” or “Wedding planners”.</p>
        ${cats.map((k, i) => `<div class="row" style="gap:6px;margin-top:6px"><input data-ce="${i}" value="${esc(k.emoji || '🏷️')}" style="width:56px" maxlength="4" aria-label="Emoji"><input data-cn="${i}" value="${esc(k.name)}" maxlength="40" aria-label="Name"><button type="button" class="btn sm" data-cr="${i}" aria-label="Remove">${ic('trash')}</button></div>`).join('')}
        <button type="button" class="btn sm" id="csadd" style="margin-top:8px">${ic('plus')}Add a category</button></div>
      <div class="fa"><button class="btn pri">Save</button></div></form>`;
  const keep = sh => sh.querySelectorAll('[data-cn]').forEach(n => { const i = +n.dataset.cn; cats[i] = { ...cats[i], name: n.value.trim(), emoji: sh.querySelector(`[data-ce="${i}"]`).value.trim() }; });
  open(paint(), function wire(sh) {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('csadd').onclick = () => { keep(sh); cats.push({ name: '', emoji: '🏷️' }); sh.innerHTML = paint(); wire(sh); };
    sh.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => { keep(sh); cats.splice(+b.dataset.cr, 1); sh.innerHTML = paint(); wire(sh); });
    $('csf').onsubmit = async e => {
      e.preventDefault(); keep(sh); const f = e.target, n = k => Math.max(0, +f[k].value || CRM_DEF[k]);
      const crm = { coldDays: n('coldDays'), dormantDays: n('dormantDays'), vipSpend: n('vipSpend'), vipJobs: n('vipJobs'), loyalJobs: n('loyalJobs'), hotScore: n('hotScore'), cats: cats.filter(k => k.name && !CRM_CATS.some(x => x[2] === k.name)) };
      try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), crm } }); crmMemo.v = -1; toast('Saved', 'ok'); close(); render(); } catch (er) { toast(er.message, 'error'); }
    };
  });
}

/* ---------- duplicates ---------- */
const crmDupList = () => crmDupes(M.L('client')).filter(g => g.list.some(a => g.list.some(b => a !== b && !(a.notDup || []).includes(b.id))));
function dupSheet() {
  const groups = crmDupList();
  const nb = c => M.L('booking').filter(b => b.client === c.id).length;
  open(`<div class="sh"><h2>Possible duplicates</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">${groups.length ? `${groups.length} group${groups.length === 1 ? '' : 's'} found. Pick the record to keep: the others move into it (bookings, payments, galleries, chats and history all follow) and go to the Recycle bin.` : 'No duplicates found.'}</p>
    ${groups.map((g, gi) => `<section class="card" style="margin-top:10px"><b>${esc(g.why)}</b><div class="list" style="margin-top:6px">${g.list.map((c, i) => `<label class="li"><input type="radio" name="k${gi}" value="${c.id}"${i === 0 ? ' checked' : ''} style="width:auto"><div class="m"><b>${esc(c.name || 'No name')} <small class="sub">${esc(c.code)}</small></b><small>${esc([c.phone, c.wa, c.email, c.org, `${nb(c)} booking${nb(c) === 1 ? '' : 's'}`, c.added && 'added ' + dayLabel(c.added)].filter(Boolean).join(' · '))}</small></div></label>`).join('')}</div>
      <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm pri" data-merge="${gi}">Merge into the chosen one</button><button class="btn sm" data-notdup="${gi}">Not the same people</button></div></section>`).join('')}`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    sh.querySelectorAll('[data-merge]').forEach(b => b.onclick = () => {
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to merge'; return; }
      const g = groups[+b.dataset.merge], keepId = sh.querySelector(`[name=k${b.dataset.merge}]:checked`).value;
      const n = crmMergeAll(keepId, g.list.filter(c => c.id !== keepId).map(c => c.id));
      toast(`Merged. ${n} linked record${n === 1 ? '' : 's'} moved across.`, 'ok'); close(); render(); setTimeout(() => { if (crmDupList().length) dupSheet(); }, 200);
    });
    sh.querySelectorAll('[data-notdup]').forEach(b => b.onclick = () => {
      const g = groups[+b.dataset.notdup];
      g.list.forEach(c => M.save('client', c.id, { notDup: [...new Set([...(c.notDup || []), ...g.list.filter(o => o.id !== c.id).map(o => o.id)])] }));
      toast('Noted: they will not be suggested again.', 'ok'); close(); dupSheet();
    });
  });
}
/** Move every record that points at the dropped contacts over to the kept one, then send the dropped ones to the Recycle bin. */
function crmMergeAll(keepId, dropIds) {
  let moved = 0;
  for (const dropId of dropIds) {
    const keep = M.get(keepId), drop = M.get(dropId); if (!keep || !drop) continue;
    for (const kind of Object.keys(KINDS)) {
      if (kind === 'client') continue;
      for (const r of M.L(kind)) {
        const patch = {}; for (const [k, v] of Object.entries(r)) if (v === dropId && k !== 'id') patch[k] = keepId;
        if (Object.keys(patch).length) { M.save(kind, r.id, patch); moved++; }
      }
    }
    M.save('client', keepId, crmMerge(keep, drop));
    M.remove(dropId);
  }
  crmMemo.v = -1;
  return moved;
}

/* ---------- import: contact lists and exported WhatsApp chats ---------- */
function importSheet() {
  open(`<div class="sh"><h2>Import contacts</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">Bring in contacts or chat history from a file. Nothing is read from your phone or WhatsApp by itself.</p>
    <div class="list"><div class="li" style="cursor:auto"><div class="m"><b>Contact list</b><small>CSV or Excel (.xlsx) with names and phone numbers, e.g. exported from Google Contacts or a spreadsheet</small></div></div>
      <div class="li" style="cursor:auto"><div class="m"><b>Phone contacts</b><small>A .vcf file: on Android, Contacts → Export; on iPhone, share contacts, or export from iCloud.com</small></div></div>
      <div class="li" style="cursor:auto"><div class="m"><b>A WhatsApp chat</b><small>In WhatsApp, open the chat → ⋮ More → Export chat → Without media. Pick the .txt (or .zip) here. One chat at a time.</small></div></div></div>
    <label class="btn pri" style="margin-top:12px">${ic('up')}Choose a file<input type="file" id="impf" accept=".csv,.txt,.xlsx,.vcf,.zip,text/csv,text/plain,text/vcard" hidden></label>
    <p class="hint">Imported people are not sent anything. Their consent stays “Not asked yet” until they agree to messages.</p>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('impf').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      const name = file.name.toLowerCase();
      try {
        if (name.endsWith('.xls')) return toast('Save it as .xlsx or .csv first (File → Save as).', 'error');
        if (name.endsWith('.xlsx')) return mapSheet(parseXlsx(new Uint8Array(await file.arrayBuffer())), file.name);
        if (name.endsWith('.vcf')) return previewImport(parseVcf(await file.text()), file.name);
        if (name.endsWith('.zip')) { const z = chatFromZip(await file.arrayBuffer()); if (!z) return toast('No chat found in that .zip', 'error'); return chatImport(z.text, file.name); }
        const text = await file.text();
        if (name.endsWith('.txt') || parseWaChat(text).msgs.length > 2) return chatImport(text, file.name);
        return mapSheet(parseCsv(text), file.name);
      } catch (er) { toast('Could not read that file: ' + er.message, 'error'); }
    };
  });
}
function mapSheet(rows, fname) {
  if (!rows.length) return toast('That file is empty.', 'error');
  let head = hasHead(rows), map = guessCols(head ? rows[0] : []);
  const width = Math.max(...rows.slice(0, 50).map(r => r.length));
  if (!head || !map.includes('phone')) { // no headings: phone numbers and emails give the columns away
    map = Array.from({ length: width }, (_, i) => map[i] || (rows.slice(+head, 20).some(r => /^[+\d][\d\s()-]{7,}$/.test(r[i] || '')) ? 'phone' : rows.slice(+head, 20).some(r => /@/.test(r[i] || '')) ? 'email' : ''));
    if (!map.includes('name')) { const i = map.findIndex(k => !k); if (i >= 0) map[i] = 'name'; }
    const ph = map.indexOf('phone'); if (ph >= 0) map = map.map((k, i) => k === 'phone' && i !== ph ? 'phone2' : k);
  }
  const extra = [['first', 'First name'], ['last', 'Last name']];
  const paint = () => `<div class="sh"><h2>Which column is which?</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">${esc(fname)} · ${rows.length - (head ? 1 : 0)} rows</p>
    <label class="chk"><input type="checkbox" id="mhead"${head ? ' checked' : ''}> The first row is headings</label>
    <div class="list" style="margin-top:8px">${Array.from({ length: width }, (_, i) => `<div class="li" style="cursor:auto"><div class="m"><b>${esc(head ? rows[0][i] || `Column ${i + 1}` : `Column ${i + 1}`)}</b><small>${esc(rows.slice(head ? 1 : 0, 4).map(r => r[i]).filter(Boolean).join(' · ').slice(0, 90))}</small></div>
      <select data-mc="${i}" style="width:auto">${[...COLS.slice(0, -1), ...extra, COLS[COLS.length - 1]].map(([k, l]) => `<option value="${k}"${(map[i] || '') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`).join('')}</div>
    <div class="fa"><button class="btn pri" id="mnext">Next</button></div>`;
  open(paint(), function wire(sh) {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('mhead').onchange = e => { head = e.target.checked; sh.innerHTML = paint(); wire(sh); };
    sh.querySelectorAll('[data-mc]').forEach(s => s.onchange = () => { map[+s.dataset.mc] = s.value; });
    $('mnext').onclick = () => { if (!map.some(k => ['name', 'phone', 'email', 'first'].includes(k))) return toast('Pick at least the name or phone column', 'error'); previewImport(rowsToContacts(rows.slice(head ? 1 : 0), map), fname); };
  });
}
/** Who is new and who is already here (same phone or email). */
function previewImport(list, fname) {
  const clients = M.L('client'), byEmail = new Map(clients.filter(c => c.email).map(c => [String(c.email).toLowerCase(), c]));
  const seen = new Set(), rows = [];
  for (const p of list) {
    const key = phoneKey(p.phone) || String(p.email || '').toLowerCase() || p.name; if (!key || seen.has(key)) continue; seen.add(key);
    rows.push({ p, ex: findByPhone(clients, p.phone) || (p.phone2 && findByPhone(clients, p.phone2)) || (p.email && byEmail.get(String(p.email).toLowerCase())) || null });
  }
  const nNew = rows.filter(r => !r.ex).length, nOld = rows.length - nNew;
  open(`<div class="sh"><h2>Ready to import</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">${esc(fname)}: ${rows.length} contact${rows.length === 1 ? '' : 's'} · <b>${nNew} new</b> · ${nOld} already in the app${list.length > rows.length ? ` · ${list.length - rows.length} repeated in the file` : ''}</p>
    <form class="form" id="ipf"><label class="fld"><span>Where they came from</span><input name="source" value="Imported contacts"></label>
      <label class="fld"><span>Contacts already in the app</span><select name="old"><option value="fill">Fill in details they are missing</option><option value="skip">Leave them as they are</option></select></label>
      <div class="wide"><div class="list" style="max-height:38vh;overflow:auto">${rows.slice(0, 200).map(({ p, ex }) => `<div class="li" style="cursor:auto"><div class="m"><b>${esc(p.name || p.phone || p.email)}</b><small>${esc([p.phone, p.email, p.org, p.bday && 'birthday ' + p.bday].filter(Boolean).join(' · '))}</small></div><span class="chip ${ex ? 'c-grey' : 'c-green'}">${ex ? 'Already here: ' + esc(ex.code) : 'New'}</span></div>`).join('')}</div>${rows.length > 200 ? `<p class="hint">…and ${rows.length - 200} more</p>` : ''}</div>
      <div class="fa"><button class="btn pri">Import${nNew ? ` ${nNew} new` : ''}${nOld ? ` and check ${nOld} already here` : ''}</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('ipf').onsubmit = e => {
      e.preventDefault(); const f = e.target, t = today(), source = f.source.value.trim() || 'Imported contacts'; let added = 0, filled = 0;
      for (const { p, ex } of rows) {
        const d = { name: p.name || p.phone || p.email, phone: p.phone || p.phone2 || '', ...(p.phone2 && p.phone ? { wa: '' } : {}), email: p.email || '', org: p.org || '', bday: p.bday || '', loc: p.loc || '', notes: [p.notes, p.phone2 && p.phone ? 'Other phone: ' + p.phone2 : ''].filter(Boolean).join('\n') };
        if (ex) { if (f.old.value === 'fill') { const patch = {}; for (const [k, v] of Object.entries(d)) if (v && !ex[k] && k !== 'name') patch[k] = v; if (Object.keys(patch).length) { M.save('client', ex.id, patch); filled++; } } continue; }
        M.add('client', { ...Object.fromEntries(Object.entries(d).filter(([, v]) => v)), source: p.source || source, imported: t, active: 'Active' }); added++;
      }
      crmMemo.v = -1; toast(`${added} added${filled ? `, ${filled} updated` : ''}.`, 'ok'); close(); go('crm');
    };
  });
}
/** An exported WhatsApp chat: who the client is, which contact it belongs to, then what they asked for. */
function chatImport(text, fname) {
  const { senders, msgs } = parseWaChat(text);
  if (!msgs.length) return toast('No messages found. Export the chat from WhatsApp (Export chat → Without media) and pick that file.', 'error');
  const mine = new Set([M.biz.name, ...store.staff.map(s => s.name), 'You', 'jOsei Media Hub', 'jOsei Media'].filter(Boolean).map(s => String(s).toLowerCase()));
  let who = (senders.find(([n]) => !mine.has(n.toLowerCase()) && ![...mine].some(m => n.toLowerCase().startsWith(m.split(' ')[0]))) || senders[0])[0];
  const fromName = String(fname).replace(/^WhatsApp Chat (with|-) /i, '').replace(/\.(txt|zip)$/i, '').trim();
  const guess = () => findByPhone(M.L('client'), who) || M.L('client').find(c => [c.name, c.nick].some(n => n && String(n).toLowerCase() === who.toLowerCase())) || null;
  const paint = () => { const g = guess(); return `<div class="sh"><h2>Import a WhatsApp chat</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">${esc(fname)} · ${msgs.length} messages, ${esc(dayLabel(msgs[0].at.slice(0, 10)))} to ${esc(dayLabel(msgs[msgs.length - 1].at.slice(0, 10)))}</p>
    <form class="form" id="chf"><div class="wide"><b>Who is the client?</b>${senders.slice(0, 6).map(([n, k]) => `<label class="chk" style="display:flex;margin-top:4px"><input type="radio" name="who" value="${esc(n)}"${n === who ? ' checked' : ''}> ${esc(n)} <small class="sub">(${k} messages)</small></label>`).join('')}</div>
      <label class="fld wide"><span>Add it to</span><select name="to"><option value="new">A new contact</option>${M.L('client').sort((a, b) => String(a.name).localeCompare(String(b.name))).map(c => `<option value="${c.id}"${g && g.id === c.id ? ' selected' : ''}>${esc(c.name)} · ${esc(c.phone || c.code)}</option>`).join('')}</select>${g ? '<small class="hint">Matched by name or number. Change it if that is wrong.</small>' : ''}</label>
      <label class="fld"><span>Name (new contact)</span><input name="name" value="${esc(/^[+\d\s()-]+$/.test(who) ? fromName : who)}"></label>
      <label class="fld"><span>Phone (new contact)</span><input name="phone" type="tel" value="${esc(/^[+\d\s()-]{8,}$/.test(who) ? who : '')}"></label>
      <div class="fa"><button class="btn pri">Import the chat</button></div></form>`; };
  open(paint(), function wire(sh) {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    sh.querySelectorAll('[name=who]').forEach(r => r.onchange = () => { who = r.value; sh.innerHTML = paint(); wire(sh); });
    $('chf').onsubmit = e => {
      e.preventDefault(); const f = e.target;
      const list = msgs.map(m => ({ at: m.at, from: m.who === who ? 'them' : 'us', t: m.t.slice(0, 1500) }));
      const sig = chatSignals(list), theirs = list.filter(m => m.from === 'them');
      let id = f.to.value;
      if (id === 'new') { if (!f.name.value.trim()) return toast('Type their name', 'error'); id = M.add('client', { name: f.name.value.trim(), phone: f.phone.value.trim(), source: 'WhatsApp (imported chat)', imported: today(), active: 'Active' }); }
      const c = M.get(id), old = c.chat && c.chat.msgs ? c.chat.msgs : [];
      const keys = new Set(old.map(m => m.at + m.t)), all = [...old, ...list.filter(m => !keys.has(m.at + m.t))].sort((a, b) => a.at.localeCompare(b.at));
      const s2 = { ...(c.sig || {}) }; for (const [k, v] of Object.entries(sig)) if (!s2[k] || v > s2[k]) s2[k] = v;
      const lastIn = theirs.length ? theirs[theirs.length - 1].at : '';
      M.save('client', id, { chat: { n: all.length, first: all[0].at, last: all[all.length - 1].at, file: fname, msgs: all.slice(-400) }, sig: s2, ...(lastIn && (!c.lastIn || lastIn > c.lastIn) ? { lastIn } : {}) });
      crmMemo.v = -1;
      const found = Object.keys(sig).filter(k => k !== 'replied').map(k => (CHAT_SIGNALS.find(s => s[0] === k) || [])[1]).filter(Boolean);
      toast(`Chat added to ${c.name}.${found.length ? ' Found: ' + found.join(', ').toLowerCase() + '.' : ''}`, 'ok'); close(); go('crm'); setTimeout(() => crmSheet(id), 300);
    };
  });
}

/* ==========================================================
   CRM & Follow-Ups → Follow-Up Centre: who to contact today and why, what it could be worth, quick actions on every
   person, and follow-ups handed to the team (with an alert to the office when one is missed).
   ========================================================== */
const fuOffice = () => A() !== 'staff' || can('client');
function fuData() {
  const t = today(), list = crmList();
  const fus = M.L('followup'), convs = M.L('waconv');
  const done = M.L('booking').filter(b => b.status === 'Completed' && okDate(b.sdate) && daysBetween(b.sdate, t) <= 365).map(b => M.money(b).total).filter(v => v > 0);
  const avgJob = done.length ? done.reduce((a, b) => a + b, 0) / done.length : 1500;
  const items = fuToday(list, { followups: fus, convs, today: t });
  const S = fuStats(list, { followups: fus, convs, bookings: M.L('booking'), payments: M.L('payment'), today: t, avgJob });
  return { t, list, items, S, avgJob };
}
/** Dashboard line: today's follow-ups at a glance. */
function fuHomeCard() {
  if (!areaOK('fuc')) return '';
  if (A() === 'admin') return fuGreetCard();
  const { items, S } = fuData(), me = store.me ? store.me.name : '';
  const mine = fuOffice() ? items : items.filter(i => i.who === me);
  if (!mine.length && !S.overdue) return '';
  return `<button class="crmline mb" data-go="fuc"><span class="crme">📞</span><span><b>${mine.length} ${mine.length === 1 ? 'person' : 'people'} to contact today</b>${S.overdue ? ` · <span style="color:var(--red)">${S.overdue} overdue</span>` : ''}${money() && fuOffice() && S.estimate ? ` · about ${fmt(S.estimate)} in possible bookings` : ''}<small>${esc(mine.slice(0, 3).map(i => `${i.c.name}: ${i.label.toLowerCase()}`).join(' · '))} → Follow-Up Centre</small></span></button>`;
}
function fuCentre() {
  const { items, S, list, t } = fuData(), me = store.me ? store.me.name : '', off = fuOffice(), m = money() && off;
  const tab = tabs.fuc || 'today';
  const mine = off ? items : items.filter(i => i.who === me);
  const fil = tabs.fuk || '';
  const shown = mine.filter(i => !fil || i.kind === fil);
  const T = (v, l, go, cls = '') => `<button class="gl${cls ? ' ' + cls : ''}"${go ? ` data-fgo="${go}"` : ''}><b>${v}</b><small>${l}</small></button>`;
  const tiles = off ? `<div class="glance fugl">${[
    T(S.potential, 'potential customers', 'crm:'), T(S.newEnq, 'new enquiries (7 days)', 'k:new'), T(S.hot, '🔥 hot leads', 'crm:hot'), T(S.warm, '🟠 warm leads', 'crm:warm'),
    T(mine.length, 'to contact today', 'k:'), T(S.overdue, 'overdue follow-ups', 'k:fu', S.overdue ? 'bad' : ''), T(S.unanswered, 'unanswered WhatsApp', 'go:whatsapp', S.unanswered ? 'bad' : ''),
    T(S.awaitingQuote, 'waiting for a quotation', 'go:leads'), T(S.quotesWaiting, 'quotations awaiting a reply', 'crm:pending'), T(S.dormant, '⚪ dormant customers', 'crm:dormant'),
    T(S.occasions, 'birthdays & anniversaries (30 days)', 'tab:dates'), T(S.repeat, 'possible repeat bookings', 'tab:repeat'),
    ...(m ? [T(fmt(S.owed), `outstanding (${S.owing} client${S.owing === 1 ? '' : 's'})`, 'crm:owing'), T(fmt(S.estimate), 'estimated potential revenue', 'est'), T(fmt(S.recovered), `recovered by follow-ups (${fmt(S.recoveredMonth)} this month)`, 'rec', 'good')] : []),
  ].join('')}</div>` : '';
  const kinds = [...new Set(mine.map(i => i.kind))];
  const body = tab === 'assign' ? fuAssignList() : tab === 'dates' ? fuDatesList(list, t) : tab === 'repeat' ? fuRepeatList(list, t) : `
    ${kinds.length > 1 ? `<div class="crmchips"><button data-fuk=""${!fil ? ' aria-pressed="true"' : ''}>All <b>${mine.length}</b></button>${FU_KINDS.filter(k => kinds.includes(k[0])).map(k => `<button data-fuk="${k[0]}"${fil === k[0] ? ' aria-pressed="true"' : ''}>${esc(k[1])} <b>${mine.filter(i => i.kind === k[0]).length}</b></button>`).join('')}</div>` : ''}
    <section class="card">${shown.length ? `<div class="list">${shown.map(fuRow).join('')}</div>` : `<p class="empty">${off ? 'Nobody needs a follow-up right now. 🎉' : 'No follow-ups assigned to you today.'}</p>`}</section>`;
  return `<div class="ph"><div><h1>Follow-Up Centre</h1><p class="sub">${mine.length} ${mine.length === 1 ? 'person' : 'people'} to contact today${S.overdue && off ? ` · ${S.overdue} overdue` : ''}</p></div>
    <div class="row">${mine.length ? `<button class="btn pri" data-fuwalk>▶ Start today's follow-ups</button>` : ''}${off ? `<button class="btn" data-go="crm">${ic('users')}All Contacts</button>` : ''}</div></div>
    ${tiles}
    ${tabBar('fuc', [['today', `Today (${mine.length})`], ['assign', 'Staff assignments'], ['dates', 'Birthdays & anniversaries'], ['repeat', 'Repeat bookings']], 'today')}
    ${body}
    ${off && tab === 'today' ? `<p class="hint">The list is worked out each time you open it: follow-ups due, unanswered WhatsApp chats, new enquiries, hot leads, quotations with no reply, warm leads, unpaid balances after an event, special days of people who agreed to greetings, and a few dormant clients a day. People marked Do Not Contact or snoozed are left out. ${m ? `Estimated revenue = open quotations (${fmt(S.estQuotes)}) + leads without a quote × your average job (${fmt(Math.round(fuData().avgJob))}) × their score. Recovered revenue is real money: payments on bookings made within 60 days after a follow-up, or marked as converted.` : ''}</p>` : ''}`;
}
function fuRow(i) {
  const { c, x } = i, wa = M.wa(c, fuMsg(i, 'friendly'));
  return `<div class="li fuli" style="cursor:auto"><span class="crme">${crmCat(x.cat, crmCustom())[1]}</span><div class="m"><b>${esc(c.name || c.phone || 'No name')} <span class="chip ${i.prio <= 1 ? 'c-red' : i.prio <= 4 ? 'c-amber' : 'c-blue'}">${esc(i.label)}</span>${i.who ? ` <span class="chip c-purple">${esc(i.who)}</span>` : ''}</b>
    <small>${esc(i.why)}</small>${i.more.length ? `<small class="sub">Also: ${esc(i.more.join(' · '))}</small>` : ''}<small class="funext">→ Next: ${esc(i.action)}</small>
    <div class="row" style="gap:5px;flex-wrap:wrap;margin-top:6px">${wa ? `<a class="btn sm wa" href="${wa}" target="_blank" rel="noopener">${ic('wa')}WhatsApp</a>` : ''}${c.phone ? `<a class="btn sm" href="tel:${esc(c.phone)}">${ic('phone')}Call</a>` : ''}<button class="btn sm" data-fmsg="${c.id}">${ic('edit')}Message</button><button class="btn sm" data-fdone="${c.id}">${ic('check')}${i.fu ? 'Done' : 'Contacted'}</button><button class="btn sm" data-fmore="${c.id}" aria-label="More actions">${ic('more')}More</button></div></div>
    <span class="score ${scoreCls(x.score)}" title="${esc(x.band)}">${x.score}</span></div>`;
}
fuCentre.after = () => {
  document.querySelectorAll('[data-fgo]').forEach(b => b.onclick = () => {
    const [k, v] = b.dataset.fgo.split(':');
    if (k === 'crm') { tabs.crmc = v || 'all'; go('crm'); } else if (k === 'go') go(v); else if (k === 'tab') { tabs.fuc = v; render(); } else if (k === 'k') { tabs.fuc = 'today'; tabs.fuk = v; render(); }
    else if (k === 'est') { const { S } = fuData(); tell(`Estimated potential revenue: ${fmt(S.estimate)}\n\n• Open quotations: ${fmt(S.estQuotes)}\n• Leads without a quote: ${fmt(S.estLeads)} (your average job × each lead's score)\n\nThis is an estimate, not money in hand.`); }
    else if (k === 'rec') { const { S } = fuData(); tell(`Recovered through follow-ups: ${fmt(S.recovered)} received (${fmt(S.recoveredMonth)} this month) on ${S.recoveredBookings} booking${S.recoveredBookings === 1 ? '' : 's'}.\n\nThese are real payments on bookings made within 60 days after a follow-up was done, or marked “Converted”.`); }
  });
  document.querySelectorAll('[data-fuk]').forEach(b => b.onclick = () => { tabs.fuk = b.dataset.fuk; render(); });
  const item = id => fuData().items.find(i => i.id === id) || (() => { const r = crmList().find(x => x.c.id === id); return r ? { id, c: r.c, x: r.x, kind: 'warm', label: 'Follow-up', why: r.x.why[0] || '', action: '', prio: 9, more: [] } : null; })();
  document.querySelectorAll('[data-fmsg]').forEach(b => b.onclick = () => msgSheet(item(b.dataset.fmsg)));
  document.querySelectorAll('[data-fdone]').forEach(b => b.onclick = () => fuContacted(item(b.dataset.fdone)));
  document.querySelectorAll('[data-fmore]').forEach(b => b.onclick = () => fuMore(item(b.dataset.fmore)));
  document.querySelectorAll('[data-fua]').forEach(b => b.onclick = () => edit('followup', b.dataset.fua));
  document.querySelectorAll('[data-crm]').forEach(b => b.onclick = () => crmSheet(b.dataset.crm));
};
/** "Contacted" today: the contact date moves on (so they leave today's list) and a due follow-up is closed. */
function fuMark(i) {
  const t = today();
  M.save('client', i.c.id, { lastc: t, snooze: '' });
  if (i.fu) M.save('followup', i.fu.id, { status: 'Done', outcome: [i.fu.outcome, `Contacted ${t}`].filter(Boolean).join(' · ') });
  crmMemo.v = -1;
}
function fuContacted(i) {
  if (!i) return;
  fuMark(i); toast(`${i.c.name}: marked as contacted today.`, 'ok'); render();
}
async function fuMore(i) {
  if (!i) return;
  const { c, x } = i, ed = can('client');
  const conv = M.L('waconv').find(w => w.client === c.id || (waNumOf(w.phone || '') && waNumOf(w.phone) === waNumOf(c.wa || c.phone)));
  const opts = [
    ['sched', 'Schedule a follow-up', 'Pick a date and a reason'], ['quote', 'Send a quotation', 'Open their enquiry, or start a quote'], ['port', 'Send the portfolio', 'WhatsApp them a link to your work'],
    ['conv', 'View the conversation', conv ? 'Open the WhatsApp chat' : c.chat ? 'Read the imported chat' : 'No chat on record yet'], ['book', 'Create a booking', 'New booking for them'],
    ...(fuOffice() ? [['assign', 'Assign to a team member', 'With the reason, a summary and a suggested message']] : []),
    ['snooze', 'Snooze', 'Hide them from today’s list for a while'], ['won', 'Mark as converted', 'They booked: counts towards recovered revenue'], ['lost', 'Mark as lost', 'They will not book this time'],
    ['dnc', 'Do not contact', 'Never message them again (recorded with the date)'], ['card', 'Contact details and score', 'Category, reasons and consent'],
  ].filter(o => ed || ['conv', 'card', 'port'].includes(o[0]));
  const v = await choose({ title: c.name, msg: i.why, options: opts.map(([v, label, desc]) => ({ v, label, desc })) });
  if (!v) return;
  if (v === 'sched') return fuSchedSheet(c);
  if (v === 'assign') return fuAssignSheet(i);
  if (v === 'card') return crmSheet(c.id);
  if (v === 'book') return edit('booking', null, { client: c.id });
  if (v === 'quote') { const b = M.L('booking').filter(b => b.client === c.id && EARLY.includes(b.status)).sort((a, b) => String(b.edate).localeCompare(String(a.edate)))[0]; return b ? go('booking', b.id) : edit('booking', null, { client: c.id, status: 'New Enquiry' }); }
  if (v === 'port') { const link = publicLink('services'); const u = M.wa(c, M.sign(`Hello ${firstName(c)}, here are some of our recent photos and videos: ${link}\n\nTell me what you are planning and I will suggest the right package. 😊`)); if (u) window.open(u, '_blank', 'noopener'); return; }
  if (v === 'conv') { if (conv) return go('whatsapp', conv.id); if (c.chat) return chatSheet(c); return tell('There is no WhatsApp chat for them yet. Once WhatsApp is connected their messages appear here; you can also import an exported chat in All Contacts → Import.'); }
  if (v === 'snooze') {
    const d = await choose({ title: `Snooze ${c.name}`, options: [[1, 'Until tomorrow'], [3, 'For 3 days'], [7, 'For a week'], [14, 'For 2 weeks'], [30, 'For a month']].map(([v, label]) => ({ v, label })) });
    if (!d) return; M.save('client', c.id, { snooze: addDays(today(), d) }); crmMemo.v = -1; toast(`Snoozed until ${dayLabel(addDays(today(), d))}`, 'ok'); return render();
  }
  if (v === 'won') {
    const bks = M.L('booking').filter(b => b.client === c.id && !['Cancelled', 'Lost'].includes(b.status)).sort((a, b) => String(b.edate).localeCompare(String(a.edate)));
    const pick = bks.length ? await choose({ title: 'Which booking did they make?', msg: 'Payments on it count as revenue recovered through follow-ups.', options: [...bks.slice(0, 5).map(b => ({ v: b.id, label: `${b.code} · ${b.service || 'Booking'}`, desc: [b.sdate && dayLabel(b.sdate), b.status].filter(Boolean).join(' · ') })), { v: 'new', label: 'Not in the app yet', desc: 'Create the booking now' }] }) : 'new';
    if (!pick) return;
    if (pick === 'new') { M.save('client', c.id, { won: { at: new Date().toISOString(), by: store.me ? store.me.name : '' }, stage: 'Booking Confirmed' }); return edit('booking', null, { client: c.id, status: 'Confirmed' }); }
    M.save('client', c.id, { won: { at: new Date().toISOString(), by: store.me ? store.me.name : '', booking: pick }, stage: 'Booking Confirmed' });
    const pb = M.booking(pick); if (pb && EARLY.includes(pb.status)) { M.save('booking', pb.id, { status: 'Confirmed' }); toast(`${pb.code} is now Confirmed`, 'ok'); }
    M.L('followup').filter(f => f.client === c.id && !['Done', 'Cancelled'].includes(f.status)).forEach(f => M.save('followup', f.id, { status: 'Done', outcome: [f.outcome, 'Converted: they booked'].filter(Boolean).join(' · ') }));
    crmMemo.v = -1; toast(`${c.name}: converted 🎉`, 'ok'); return render();
  }
  if (v === 'lost') {
    const why = await askText('Why did they not book? (helps the reports later)', ''); if (why === null) return;
    M.save('client', c.id, { stage: 'Lost Lead', lostWhy: why, lostAt: new Date().toISOString() });
    M.L('followup').filter(f => f.client === c.id && !['Done', 'Cancelled'].includes(f.status)).forEach(f => M.save('followup', f.id, { status: 'Cancelled', outcome: [f.outcome, 'Lost' + (why ? ': ' + why : '')].filter(Boolean).join(' · ') }));
    crmMemo.v = -1; toast(`${c.name}: marked as lost`, 'ok'); return render();
  }
  if (v === 'dnc') {
    if (!await ask(`Never contact ${c.name} again? Offers, follow-ups and greetings stop for them.`, 'Do not contact')) return;
    M.save('client', c.id, { dnc: 'Yes', fuOff: 'Yes', consents: [...(c.consents || []), { at: new Date().toISOString(), by: store.me ? store.me.name : '', what: 'dnc', v: 'Yes', how: 'Follow-Up Centre' }] });
    M.L('followup').filter(f => f.client === c.id && !['Done', 'Cancelled'].includes(f.status)).forEach(f => M.save('followup', f.id, { status: 'Cancelled', outcome: [f.outcome, 'Do not contact'].filter(Boolean).join(' · ') }));
    crmMemo.v = -1; toast('Recorded: do not contact', 'ok'); return render();
  }
}
function fuSchedSheet(c, pre = {}) {
  const reasons = [...new Set(['Lead follow-up', ...(M.lists['Follow-up Reasons'] || [])])];
  open(`<div class="sh"><h2>Follow up ${esc(c.name)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <form class="form" id="fsf"><label class="fld"><span>When</span><input name="due" type="date" value="${pre.due || addDays(today(), 3)}" min="${today()}" required></label>
      <label class="fld"><span>Reason</span><input name="reason" list="fsr" value="${esc(pre.reason || reasons[0])}" required><datalist id="fsr">${reasons.map(r => `<option value="${esc(r)}">`).join('')}</datalist></label>
      <label class="fld"><span>Who does it</span><select name="who"><option value="">Anyone in the office</option>${M.staffNames().map(n => `<option${n === pre.who ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="fld wide"><span>Note</span><input name="outcome" value="${esc(pre.outcome || '')}" placeholder="e.g. Asked to call back after payday"></label>
      <div class="fa"><button class="btn pri">Save the follow-up</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('fsf').onsubmit = e => {
      e.preventDefault(); const f = e.target;
      M.add('followup', { client: c.id, due: f.due.value, reason: f.reason.value.trim(), who: f.who.value, status: 'Open', outcome: f.outcome.value.trim() });
      if (f.who.value && f.who.value !== (store.me && store.me.name)) M.notify([{ to: f.who.value, title: `Follow up ${c.name} on ${dayLabel(f.due.value)}`, body: f.reason.value.trim() }], c.id, 'lead');
      crmMemo.v = -1; toast('Follow-up saved', 'ok'); close(); render();
    };
  });
}

/* ---------- messages from your own templates (AI writing comes with the AI assistant) ---------- */
const MSG_STYLES = [['friendly', 'Friendly'], ['professional', 'Professional'], ['casual', 'Casual'], ['persuasive', 'Persuasive'], ['appreciative', 'Appreciative'], ['short', 'Short and direct'], ['formal', 'Formal (corporate)']];
function fuMsg(i, style = 'friendly') {
  const c = i.c, n = firstName(c) || c.name || '', biz = M.biz.name || 'jOsei Media Hub', me = (store.me && store.me.name) || 'George';
  const h = new Date().getHours(), tod = h < 12 ? 'good morning' : h < 17 ? 'good afternoon' : 'good evening';
  const what = c.interest || 'photography and video';
  const core = {
    fu: `I'm following up on ${c.interest ? 'your enquiry about ' + String(c.interest).toLowerCase() : 'our last conversation'}.`,
    wa: `Thank you for your message, and sorry for the wait.`,
    new: `Thank you for reaching out to ${biz}${c.interest ? ' about ' + String(c.interest).toLowerCase() : ''}! I'd be glad to help.`,
    hot: `I'm following up on ${c.interest ? 'your ' + String(c.interest).toLowerCase() : 'your booking'}${okDate(c.edate) ? ' on ' + dayLabel(c.edate) : ''}. Would you like me to secure the date for you?`,
    quote: `I'm checking that you received our quotation. Please let me know if you'd like any changes to the package.`,
    warm: `I'm following up on your recent enquiry about our ${what} packages. Please let me know if you need any clarification or help choosing a suitable package.`,
    owing: `Thank you again for choosing ${biz}. This is a gentle reminder about the balance on your booking. Please let me know if you have any questions.`,
    occasion: `${(i.why || '').toLowerCase().includes('anniversary') ? 'Your anniversary' : 'Your special day'} is coming up soon! 🎉 Would you like us to help you capture some beautiful memories this year?`,
    dormant: `It's been a while! I just wanted to check up on you and let you know that we're available whenever you need photography or video coverage.`,
  }[i.kind] || `I hope you're doing well.`;
  const S = {
    friendly: `Hello ${n}, ${tod}! I hope you're doing well. ${core} 😊`,
    professional: `Hello ${n}, ${tod}. I hope you're doing well. ${core}`,
    casual: `Hi ${n}! ${core}`,
    persuasive: `Hello ${n}, ${tod}! ${core} Our calendar is filling up quickly, so it's best to confirm early.`,
    appreciative: `Hello ${n}, ${tod}! Thank you for your interest in ${biz}, we really appreciate it. ${core}`,
    short: `Hi ${n}, ${core}`,
    formal: `Good ${tod.split(' ')[1]} ${c.name}. I trust you are doing well. I am reaching out on behalf of ${biz}. ${core} We would be delighted to work with ${c.org || 'you'}.`,
  }[style];
  return M.sign(`${S}${['dormant', 'new'].includes(i.kind) && style !== 'formal' ? `\n\n${me}, ${biz}` : ''}`);
}
function msgSheet(i, pre = null) {
  if (!i) return;
  let style = 'friendly', txt = pre;
  const paint = () => `<div class="sh"><h2>Message for ${esc(i.c.name)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <p class="sub">${esc(i.label)}: ${esc(i.why)}</p>
    <div class="crmchips">${MSG_STYLES.map(([k, l]) => `<button data-sty="${k}"${k === style ? ' aria-pressed="true"' : ''}>${l}</button>`).join('')}</div>
    <textarea id="fmt" rows="7" style="width:100%">${esc(txt ?? fuMsg(i, style))}</textarea>
    <p class="hint">${txt !== null ? 'Written by the assistant from their chat and history: read it before you send it.' : 'A suggestion from your own wording.'} Change anything before you send it. ${i.x && i.x.dnc ? '<b>This person asked not to be contacted.</b>' : ''}</p>
    <div class="fa">${aiOK() ? '<button class="btn" id="fmai">✨ Write with AI</button>' : ''}<button class="btn" id="fmc">${ic('copy')}Copy</button>${i.x && !i.x.dnc ? `<button class="btn pri wa" id="fms">${ic('wa')}Send on WhatsApp</button>` : ''}</div>`;
  open(paint(), function wire(sh) {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    sh.querySelectorAll('[data-sty]').forEach(b => b.onclick = () => { style = b.dataset.sty; txt = null; sh.innerHTML = paint(); wire(sh); });
    const ai = $('fmai'); if (ai) ai.onclick = async () => { ai.disabled = true; ai.textContent = 'Writing…'; try { txt = await aiWrite(i.c, style, `${i.label}: ${i.why}${i.action ? '. Next step: ' + i.action : ''}`); sh.innerHTML = paint(); wire(sh); } catch (e) { toast(e.message, 'error'); ai.disabled = false; ai.textContent = '✨ Write with AI'; } };
    $('fmc').onclick = async () => { try { await navigator.clipboard.writeText($('fmt').value); toast('Copied', 'ok'); } catch { toast('Copy did not work: select the text and copy it', 'error'); } };
    const s = $('fms'); if (s) s.onclick = () => { const u = M.wa(i.c, $('fmt').value); if (!u) return toast('They have no phone number', 'error'); window.open(u, '_blank', 'noopener'); M.save('client', i.c.id, { lastc: today() }); crmMemo.v = -1; close(); render(); };
  });
}

/* ==========================================================
   CRM & Follow-Ups → the assistant (CRM phase 4): reads one client's chat and record (confirmed facts kept apart from its
   suggestions), writes follow-up messages in the seven styles from their real history and the saved price list, and the
   "Start today's follow-ups" walk-through. Only the office (admin, secretary) can ask the assistant; phone numbers and
   e-mail addresses are taken out before anything is sent.
   ========================================================== */
const aiOK = () => ['admin', 'secretary'].includes(A());
async function aiFn(body) {
  const { data, error } = await store.sb.functions.invoke('studio-ai', { body });
  if (error) { let m = ''; try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch { /* keep */ } throw new Error(m || 'The assistant could not be reached right now. Check the connection and try again.'); }
  return data;
}
/** Their imported chat and their WhatsApp Business messages, together. */
async function aiMsgs(c) {
  const out = ((c.chat && c.chat.msgs) || []).map(m => ({ at: m.at, from: m.from, t: m.t }));
  const n = waNumOf(c.wa || c.phone || ''), conv = M.L('waconv').find(w => w.client === c.id || (n && waNumOf(w.phone || String(w.id).replace(/^wc-/, '')) === n));
  if (conv) { try { (await waMsgs(conv.id)).forEach(m => { if (m.body) out.push({ at: m.at, from: m.dir === 'out' ? 'us' : 'them', t: m.body }); }); } catch { /* the imported chat is enough */ } }
  return out;
}
async function aiText(c) {
  const r = crmList().find(x => x.c.id === c.id);
  return aiContext({
    c, cat: r ? crmCat(r.x.cat, crmCustom())[2] : '', today: today(), me: SEQ().me || (store.me && store.me.name) || 'George', biz: M.biz.name || 'jOsei Media Hub',
    bks: M.L('booking').filter(b => b.client === c.id).sort((a, b) => String(b.sdate || b.edate || '').localeCompare(String(a.sdate || a.edate || ''))),
    money: money() ? b => M.money(b) : null, fus: M.L('followup').filter(f => f.client === c.id).sort((a, b) => String(a.due || '').localeCompare(String(b.due || ''))), msgs: await aiMsgs(c),
  });
}
const aiUse = r => (r && r.usage ? ` (about $${aiCost(r.usage).toFixed(2)})` : '');
async function aiRead(c) {
  const r = await aiFn({ action: 'crm', text: await aiText(c) });
  M.save('client', c.id, { ai: { ...r.read, at: new Date().toISOString(), by: store.me ? store.me.name : '' } });
  toast(`Read${aiUse(r)}`, 'ok');
  return r.read;
}
async function aiWrite(c, style, purpose, extra = '') {
  const r = await aiFn({ action: 'write', text: await aiText(c), style, purpose, ask: extra });
  toast(`Written${aiUse(r)}`, 'ok');
  return M.sign(r.message || '');
}
const AI_FACTS = [['service', 'Service'], ['last_contact', 'Last contact'], ['price_discussed', 'Price or package discussed'], ['event_date', 'Event date'], ['quotation', 'Quotation'], ['booking', 'Booking']];
/** The assistant's reading of one client: confirmed (with the words it comes from) and suggested, shown apart. */
function aiPanel(c) {
  if (!aiOK()) return '';
  const a = c.ai;
  if (!a) return `<h3 class="mt">✨ Assistant</h3><p class="hint">The assistant reads their chat and your records: what they asked about, what they said, why they may not have booked, the next step, when to follow up and a message. Phone numbers and e-mail addresses are taken out first.</p><button class="btn" id="aird">✨ Read the conversation</button>`;
  const facts = AI_FACTS.filter(([k]) => a[k] && a[k].value), items = allItems(M.L('rate'));
  const pk = (a.packages || []).map(p => ({ p, i: items.find(x => x.key === p.key) })).filter(x => x.i);
  return `<h3 class="mt">✨ Assistant</h3>${a.summary ? `<p>${esc(a.summary)}</p>` : ''}
    ${a.we_did_not_reply ? '<p class="warnbox">💬 Their last message has not been answered yet.</p>' : ''}
    <div class="aibox"><b class="aih">✔ Confirmed from the chat and your records</b>${facts.length || (a.statements || []).length ? `<div class="list">${facts.map(([k, l]) => `<div class="li" style="cursor:auto"><div class="m"><b>${esc(l)}: ${esc(k.includes('date') || k === 'last_contact' ? dayLabel(a[k].value) : a[k].value)}</b><small class="sub">“${esc(a[k].evidence)}”</small></div></div>`).join('')}
      ${(a.statements || []).map(s => `<div class="li" style="cursor:auto"><div class="m"><b>${esc(statementLabel(s.kind))}</b><small class="sub">“${esc(s.quote)}”</small></div></div>`).join('')}</div>` : '<p class="empty">Nothing in the chat or records could be confirmed.</p>'}</div>
    <div class="aibox sug"><b class="aih">💡 The assistant suggests</b>
      ${(a.reasons || []).length ? `<p><small class="sub">Possible reasons they have not booked:</small><br>${a.reasons.map(x => '• ' + esc(x)).join('<br>')}</p>` : ''}
      ${a.next_action ? `<p><b>Next:</b> ${esc(a.next_action)}</p>` : ''}
      ${a.follow_up_date ? `<p><b>Follow up:</b> ${esc(dayLabel(a.follow_up_date))}${a.follow_up_why ? ' · ' + esc(a.follow_up_why) : ''} ${can('followup', true) ? '<button class="btn sm" id="aisch">Schedule it</button>' : ''}</p>` : ''}
      ${pk.length ? `<p><small class="sub">From your price list:</small><br>${pk.map(({ p, i }) => `• ${esc(i.name)} – ${money() ? fmt(i.price) + (i.unit ? ' ' + esc(i.unit) : '') : ''}${p.why ? ` <small class="sub">(${esc(p.why)})</small>` : ''}`).join('<br>')}</p>` : ''}
      ${a.message ? `<p class="sqtxt">${esc(a.message)}</p>` : ''}
      <div class="row" style="gap:6px;flex-wrap:wrap">${a.message ? '<button class="btn sm pri" id="aiuse">Use this message</button>' : ''}${money() && can('booking', true) ? '<button class="btn sm" id="aiprice">Price it with the job assistant</button>' : ''}<button class="btn sm" id="aird">↻ Read again</button></div>
      <small class="sub">Read ${esc(dayLabel(String(a.at).slice(0, 10)))}${a.by ? ' by ' + esc(a.by) : ''}. Suggestions are ideas, not facts: check them before acting.</small></div>`;
}
function aiWire(sh, c, again) {
  const rd = sh.querySelector('#aird'); if (rd) rd.onclick = async () => { rd.disabled = true; rd.textContent = 'Reading… (10 to 30 seconds)'; try { await aiRead(c); again(); } catch (e) { toast(e.message, 'error'); rd.disabled = false; rd.textContent = '✨ Read the conversation'; } };
  const cur = () => M.client(c.id) || c;
  const sc = sh.querySelector('#aisch'); if (sc) sc.onclick = () => { const a = cur().ai; fuSchedSheet(cur(), { due: a.follow_up_date, reason: 'Lead follow-up', outcome: a.next_action }); };
  const us = sh.querySelector('#aiuse'); if (us) us.onclick = () => { const r = crmList().find(x => x.c.id === c.id); msgSheet({ c: cur(), x: r && r.x, kind: 'warm', label: 'Follow-up', why: cur().ai.next_action || '' }, M.sign(cur().ai.message)); };
  const pr = sh.querySelector('#aiprice'); if (pr) pr.onclick = async () => { const ms = (await aiMsgs(cur())).filter(m => m.from === 'them').slice(-12).map(m => m.t).join('\n'); close(); askJob({ text: ms || cur().interest || '' }); };
}

/** "Start today's follow-ups": one person at a time, with a message ready to check and send. */
function fuWalk(list) {
  if (!list.length) return toast('Nobody to contact today 🎉', 'ok');
  let k = 0, style = 'friendly', txt = null, sent = 0, skipped = 0;
  const paint = () => {
    if (k >= list.length) return `<div class="sh"><h2>All done 🎉</h2><button class="x" data-close aria-label="Close">×</button></div><p>You went through ${list.length} ${list.length === 1 ? 'person' : 'people'}: ${sent} contacted, ${skipped} skipped.</p><div class="fa"><button class="btn pri" data-close>Close</button></div>`;
    const i = list[k], c = M.client(i.c.id) || i.c;
    return `<div class="sh"><h2>${esc(c.name || c.phone || 'Contact')}</h2><button class="x" data-close aria-label="Close">×</button></div>
      <p class="sub">${k + 1} of ${list.length} · <span class="chip ${i.prio <= 1 ? 'c-red' : i.prio <= 4 ? 'c-amber' : 'c-blue'}">${esc(i.label)}</span> ${esc(i.why)}</p>
      ${i.more && i.more.length ? `<p class="sub">Also: ${esc(i.more.join(' · '))}</p>` : ''}${i.action ? `<p class="funext">→ Next: ${esc(i.action)}</p>` : ''}
      ${c.ai && c.ai.summary ? `<p class="hint">✨ ${esc(c.ai.summary)}</p>` : ''}
      <div class="crmchips">${MSG_STYLES.map(([s, l]) => `<button data-wsty="${s}"${s === style ? ' aria-pressed="true"' : ''}>${l}</button>`).join('')}</div>
      <textarea id="fwt" rows="7" style="width:100%">${esc(txt ?? fuMsg({ ...i, c }, style))}</textarea>
      <p class="hint">${txt !== null ? 'Written by the assistant: read it before you send it.' : 'From your own wording.'} Change anything you like.</p>
      <div class="row" style="gap:6px;flex-wrap:wrap">${aiOK() ? '<button class="btn" id="fwai">✨ Write with AI</button>' : ''}${c.phone || c.wa ? `<button class="btn pri wa" id="fwsend">${ic('wa')}Send on WhatsApp</button>` : ''}<button class="btn" id="fwdone">${ic('check')}Contacted</button><button class="btn" id="fwsnz">Snooze 3 days</button><button class="btn" id="fwskip">Skip</button>${k ? '<button class="btn" id="fwback">← Back</button>' : ''}</div>`;
  };
  const next = () => { k++; style = 'friendly'; txt = null; };
  open(paint(), function wire(sh) {
    const again = () => { sh.innerHTML = paint(); wire(sh); };
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { close(); render(); });
    if (k >= list.length) return;
    const i = list[k], c = M.client(i.c.id) || i.c, $w = q => sh.querySelector(q);
    sh.querySelectorAll('[data-wsty]').forEach(b => b.onclick = () => { style = b.dataset.wsty; txt = null; again(); });
    const ai = $w('#fwai'); if (ai) ai.onclick = async () => { ai.disabled = true; ai.textContent = 'Writing…'; try { txt = await aiWrite(c, style, `${i.label}: ${i.why}${i.action ? '. Next step: ' + i.action : ''}`); again(); } catch (e) { toast(e.message, 'error'); ai.disabled = false; ai.textContent = '✨ Write with AI'; } };
    const se = $w('#fwsend'); if (se) se.onclick = () => { const u = M.wa(c, $w('#fwt').value); if (!u) return toast('They have no phone number', 'error'); window.open(u, '_blank', 'noopener'); fuMark(i); sent++; next(); again(); };
    $w('#fwdone').onclick = () => { fuMark(i); sent++; next(); again(); };
    $w('#fwsnz').onclick = () => { M.save('client', c.id, { snooze: addDays(today(), 3) }); crmMemo.v = -1; skipped++; next(); again(); };
    $w('#fwskip').onclick = () => { skipped++; next(); again(); };
    const bk = $w('#fwback'); if (bk) bk.onclick = () => { k--; style = 'friendly'; txt = null; again(); };
  });
}
/** The morning greeting on the dashboard (spec section 7), with the same figures as the 8 am report. */
function fuGreetCard() {
  const { items, S, list } = fuData();
  const h = new Date().getHours(), R = morningReport(list, { items, S, bookings: M.L('booking'), name: String((store.me && store.me.name) || 'George').split(' ')[0], withMoney: money() });
  if (!R.lines.length) return '';
  return `<section class="card fugreet mb"><h3>${esc(R.greeting.replace('Good morning', h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'))}</h3><p class="sub">Here are today's business opportunities for ${esc(M.biz.name || 'jOsei Media Hub')}.</p>
    <ul class="crmwhy">${R.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${R.figures.length ? `<p>${R.figures.map(([l, v]) => `<b>${esc(l)}: ${fmt(v)}</b>`).join('<br>')}</p>` : ''}
    <div class="row" style="gap:6px;flex-wrap:wrap">${items.length ? `<button class="btn pri" data-fuwalk>▶ Start today's follow-ups</button>` : ''}<button class="btn" data-go="fuc">Follow-Up Centre</button></div></section>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fuwalk]'); if (!b) return; const { items } = fuData(), me = store.me ? store.me.name : ''; fuWalk(fuOffice() ? items : items.filter(i => i.who === me)); });

/* ---------- CRM & Follow-Ups → Revenue Recovery (spec section 14): real money from follow-ups, kept apart from estimates ---------- */
function recovNow() {
  const r = tabs.rr || { k: 'month' }, [from, to, label] = periodOf(r.k, today(), r.from, r.to);
  const R = recoveryReport({ from, to }, { list: crmList(), bookings: M.L('booking'), payments: M.L('payment'), followups: M.L('followup'), fuq: M.L('fuq'), campaigns: M.L('campaign'), today: today() });
  return { r, from, to, label, R };
}
function recovView() {
  if (!money()) return noAccess();
  const { r, from, to, label, R } = recovNow(), est = fuData().S;
  const T = (v, l, cls = '') => `<div class="gl${cls ? ' ' + cls : ''}"><b>${v}</b><small>${l}</small></div>`;
  const tbl = (head, rows) => rows.length ? `<div class="tw"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr style="cursor:auto">${row.map(c => `<td>${esc(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="empty">Nothing in this period yet.</p>';
  return `<div class="ph"><div><h1>Revenue Recovery</h1><p class="sub">${esc(label)}: ${esc(dayLabel(from))}${from !== to ? ' to ' + esc(dayLabel(to)) : ''}</p></div><div class="row"><button class="btn" id="rrxl">${ic('inv')}Excel</button></div></div>
    <section class="card mb"><div class="seg" role="group" style="flex-wrap:wrap">${PERIODS.map(([k, l]) => `<button data-rrk="${k}" aria-pressed="${r.k === k}">${l}</button>`).join('')}</div>
      ${r.k === 'custom' ? `<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><label class="fld"><span>From</span><input type="date" id="rrf" value="${esc(from)}"></label><label class="fld"><span>To</span><input type="date" id="rrt" value="${esc(to)}"></label></div>` : ''}</section>
    <div class="glance fugl mb">${[T(R.contacted, 'customers contacted'), T(R.sent, 'messages sent'), T(R.responses, 'customers replied'), T(R.quotes, 'quotations sent'), T(R.secured, 'bookings secured', R.secured ? 'good' : ''),
      T(R.lostRecovered, 'lost opportunities won back'), T(R.repeat, 'repeat bookings'), T(R.conversion + '%', 'of contacted customers booked'), T(fmt(R.revenue), 'received from recovered bookings', 'good'), T(fmt(est.estimate), 'estimated potential (today, not money in hand)')].join('')}</div>
    <div class="grid g2 mb">
      ${card('Where the bookings came from', tbl(['Source', 'Bookings', 'Received'], R.bySource.map(g => [g.name, g.bookings, fmt(g.revenue)])))}
      ${card('Team follow-up performance', tbl(['Person', 'Assigned', 'Done', 'Missed', 'Bookings', 'Received'], R.staff.map(g => [g.name, g.assigned, g.done, g.missed, g.bookings, fmt(g.revenue)])))}
      ${card('Messages that worked best', tbl(['Message', 'Sent', 'Replies', 'Bookings', 'Received'], R.messages.slice(0, 15).map(g => [g.name, g.sent, g.replies, g.bookings, fmt(g.revenue)])))}
      ${card('Most profitable kinds of customer', tbl(['Kind', 'Received in the period'], R.categories.map(g => [crmCat(g.cat, crmCustom())[1] + ' ' + crmCat(g.cat, crmCustom())[2], fmt(g.revenue)])))}
      ${card('Campaign costs and returns (all time)', tbl(['Campaign', 'Sent', 'Replied', 'Booked', 'Received', 'Cost', 'Return'], R.campaigns.map(g => [g.name, g.sent, g.replied, g.booked, fmt(g.revenue), fmt(g.cost), fmt(g.ret)])))}
      ${card('Recovered bookings', tbl(['Booking', 'Client', 'Made', 'Came from', 'Paid so far'], R.bookings.map(b => [b.code + (b.service ? ' ' + b.service : ''), b.client, dayLabel(b.made), b.from + (b.who ? ' (' + b.who + ')' : ''), fmt(b.paid)])))}
    </div>
    <p class="hint">Real money only: payments received in the period on bookings made within 60 days after a team follow-up, a scheduled message or a campaign, or marked “Converted”. The estimate is shown apart and is never added in. Replies count when they wrote after being contacted. Delivery ticks appear in the WhatsApp inbox once WhatsApp Business is connected.</p>`;
}
recovView.after = () => {
  document.querySelectorAll('[data-rrk]').forEach(b => b.onclick = () => { tabs.rr = { ...(tabs.rr || {}), k: b.dataset.rrk }; render(); });
  const f = $('rrf'), t = $('rrt');
  if (f) f.onchange = () => { tabs.rr = { ...tabs.rr, from: f.value }; render(); };
  if (t) t.onchange = () => { tabs.rr = { ...tabs.rr, to: t.value }; render(); };
  $('rrxl').onclick = () => {
    const { from, to, label, R } = recovNow();
    const sum = [[`Revenue recovery: ${label}`], [`${from} to ${to}`], [], ['Customers contacted', R.contacted], ['Messages sent', R.sent], ['Customers replied', R.responses], ['Quotations sent', R.quotes], ['Bookings secured', R.secured], ['Lost opportunities won back', R.lostRecovered], ['Repeat bookings', R.repeat], ['Conversion rate %', R.conversion], ['Received from recovered bookings (GH₵)', R.revenue]];
    downloadXlsx([{ name: 'Summary', rows: sum, bold: [0], widths: [40, 16] },
      { name: 'Bookings', rows: [['Booking', 'Client', 'Service', 'Made', 'Came from', 'Who', 'Paid so far'], ...R.bookings.map(b => [b.code, b.client, b.service, b.made, b.from, b.who, b.paid])], bold: [0], widths: [12, 24, 24, 12, 30, 14, 12] },
      { name: 'Team', rows: [['Person', 'Assigned', 'Done', 'Missed', 'Bookings', 'Received'], ...R.staff.map(g => [g.name, g.assigned, g.done, g.missed, g.bookings, g.revenue])], bold: [0], widths: [20, 10, 10, 10, 10, 12] },
      { name: 'Messages', rows: [['Message', 'Sent', 'Replies', 'Bookings', 'Received'], ...R.messages.map(g => [g.name, g.sent, g.replies, g.bookings, g.revenue])], bold: [0], widths: [44, 10, 10, 10, 12] },
      { name: 'Campaigns', rows: [['Campaign', 'Sent', 'Replied', 'Booked', 'Received', 'Cost', 'Return'], ...R.campaigns.map(g => [g.name, g.sent, g.replied, g.booked, g.revenue, g.cost, g.ret])], bold: [0], widths: [30, 8, 8, 8, 12, 10, 10] }],
      `jOsei revenue recovery ${from}${from !== to ? ' to ' + to : ''}`);
  };
};

/* ---------- handing a follow-up to someone on the team ---------- */
function fuAssignSheet(i) {
  const c = i.c, chat = (c.chat && c.chat.msgs) || [];
  const summary = [...(i.x ? i.x.why : []), chat.length ? `Last message from them: “${String((chat.filter(m => m.from === 'them').pop() || {}).t || '').slice(0, 160)}”` : '', c.notes ? 'Notes: ' + String(c.notes).slice(0, 200) : ''].filter(Boolean).join('\n');
  open(`<div class="sh"><h2>Assign ${esc(c.name)}</h2><button class="x" data-close aria-label="Close">×</button></div>
    <form class="form" id="faf"><label class="fld"><span>Assign to</span><select name="who" required><option value="">Choose…</option>${M.staffNames().map(n => `<option>${esc(n)}</option>`).join('')}</select></label>
      <label class="fld"><span>Deadline</span><input name="due" type="date" value="${addDays(today(), 1)}" min="${today()}" required></label>
      <label class="fld wide"><span>Reason for the follow-up</span><input name="reason" value="${esc(i.label + (i.why ? ': ' + i.why : ''))}" required></label>
      <label class="fld wide"><span>What has happened so far</span><textarea name="summary" rows="3">${esc(summary)}</textarea></label>
      <label class="fld wide"><span>Suggested message</span><textarea name="msg" rows="4">${esc(fuMsg(i, 'friendly'))}</textarea></label>
      <label class="fld wide"><span>What we hope for</span><input name="expect" value="${esc({ quote: 'They confirm the quotation or tell us what to change', hot: 'They pay the deposit and the date is secured', owing: 'They pay the balance or agree a date', warm: 'They ask for a quotation', new: 'They get an answer and ask for a quote' }[i.kind] || 'They reply and we agree the next step')}"></label>
      <div class="fa"><button class="btn pri">Assign</button></div></form>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    $('faf').onsubmit = e => {
      e.preventDefault(); const f = e.target;
      const id = M.add('followup', { client: c.id, who: f.who.value, due: f.due.value, reason: f.reason.value.trim().slice(0, 200), summary: f.summary.value.trim(), msg: f.msg.value.trim(), expect: f.expect.value.trim(), status: 'Open', by: store.me ? store.me.name : '' });
      M.notify([{ to: f.who.value, title: `Follow up ${c.name} by ${dayLabel(f.due.value)}`, body: f.reason.value.trim() }], id, 'lead');
      crmMemo.v = -1; toast(`Assigned to ${f.who.value}`, 'ok'); close(); render();
    };
  });
}
function fuAssignList() {
  const me = store.me ? store.me.name : '', t = today();
  const all = M.L('followup').filter(f => f.who && (fuOffice() || f.who === me)).sort((a, b) => String(a.due).localeCompare(String(b.due)));
  const open = all.filter(f => !['Done', 'Cancelled', 'No Response'].includes(f.status)), shut = all.filter(f => !open.includes(f)).reverse().slice(0, 30);
  const li = f => { const c = M.client(f.client) || {}; const late = okDate(f.due) && f.due < t && open.includes(f);
    return `<button class="li" data-fua="${f.id}"><div class="m"><b>${esc(c.name || 'Client')} <span class="chip c-purple">${esc(f.who)}</span>${late ? ' <span class="chip c-red">Missed</span>' : ''}</b><small>${esc(f.reason || '')}</small><small>${esc([`due ${dayLabel(f.due)}`, f.status, f.response && 'Reply: ' + f.response, f.next && 'Next: ' + f.next].filter(Boolean).join(' · '))}</small></div></button>`; };
  return `<section class="card"><h3>Open (${open.length})</h3>${open.length ? `<div class="list">${open.map(li).join('')}</div>` : '<p class="empty">No open assignments.</p>'}</section>
    ${shut.length ? `<section class="card"><h3>Finished</h3><div class="list">${shut.map(li).join('')}</div></section>` : ''}
    <p class="hint">Tap one to record the client's response, the next action and the status. The person assigned is notified straight away; if the deadline passes and it is still open, they and the office are told the next morning.</p>`;
}
function fuDatesList(list, t) {
  const rows = list.filter(r => !r.x.dnc).flatMap(r => occasionsOf(r.c, t, 30).map(o => ({ r, o }))).sort((a, b) => a.o.date.localeCompare(b.o.date));
  return `<section class="card">${rows.length ? `<div class="list">${rows.map(({ r, o }) => `<button class="li" data-crm="${r.c.id}"><span class="crme">${o.k === 'wed' || o.k === 'coann' ? '💍' : '🎂'}</span><div class="m"><b>${esc(r.c.name)}</b><small>${esc(o.label)} · ${esc(dayLabel(o.date))} (${o.in === 0 ? 'today' : o.in === 1 ? 'tomorrow' : 'in ' + o.in + ' days'})${r.c.updates === 'Yes' ? '' : ' · has not agreed to greetings yet'}</small></div></button>`).join('')}</div>` : '<p class="empty">No birthdays or anniversaries in the next 30 days. Add them on client records.</p>'}</section>
    <p class="hint">Only people who agreed to greetings and offers appear on today's list (7 days before). Reminders 30, 14 and 7 days before come with the automatic sequences.</p>`;
}
function fuRepeatList(list, t) {
  const rows = list.filter(r => !r.x.dnc && !r.x.open && ['existing', 'loyal', 'vip', 'dormant'].includes(r.x.cat) && r.st.lastJob && daysBetween(r.st.lastJob, t) >= 90 && !M.L('booking').some(b => b.client === r.c.id && okDate(b.sdate) && b.sdate >= t && !['Cancelled', 'Lost'].includes(b.status)))
    .sort((a, b) => (b.st.spent || 0) - (a.st.spent || 0));
  return `<section class="card">${rows.length ? `<div class="list">${rows.map(r => { const last = M.L('booking').filter(b => b.client === r.c.id && b.sdate === r.st.lastJob)[0];
    return `<button class="li" data-crm="${r.c.id}"><span class="crme">${crmCat(r.x.cat, crmCustom())[1]}</span><div class="m"><b>${esc(r.c.name)}</b><small>${esc([last && (last.service || last.etype), 'last job ' + dayLabel(r.st.lastJob), `${r.st.jobs} job${r.st.jobs === 1 ? '' : 's'}`, money() ? 'spent ' + fmt(r.st.spent) : ''].filter(Boolean).join(' · '))}</small></div><span class="score ${scoreCls(r.x.score)}">${r.x.score}</span></button>`; }).join('')}</div>` : '<p class="empty">No past clients due for another booking yet.</p>'}</section>
    <p class="hint">Past clients whose last job was over 3 months ago and who have nothing booked. Matching offers (wedding → anniversary shoot, maternity → newborn…) come with the automatic sequences.</p>`;
}

/* ==========================================================
   CRM & Follow-Ups → Scheduled Messages and Automation Settings: the follow-up sequences A–D and special-day
   reminders, queued by the server every 15 minutes inside the sending hours, approved here (Semi-automatic, the default),
   sent by hand (Manual) or sent on their own (Fully automatic). Test mode sends nothing.
   ========================================================== */
const SEQ = () => ({ ...SEQ_DEF, ...(M.S.seq || {}), on: { ...SEQ_DEF.on, ...((M.S.seq || {}).on || {}) } });
const MODES = [['manual', 'Manual', 'The app finds who to contact and writes the message. You send each one yourself on WhatsApp.'], ['semi', 'Semi-automatic', 'The app prepares the messages. You check and approve them one by one or in batches; approved ones are sent for you.'], ['auto', 'Fully automatic', 'Messages go out on their own, inside your sending hours and limits, to people who allow them.']];
const QSTATE = { pending: ['c-amber', 'Waiting for approval'], approved: ['c-blue', 'Approved: going out'], sent: ['c-green', 'Sent'], test: ['c-purple', 'Test: not sent'], skipped: ['c-grey', 'Skipped'], failed: ['c-red', 'Failed'] };
const saveSeq = async patch => { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), seq: { ...(M.S.seq || {}), ...patch } } }); };
function seqQueue() {
  const S = SEQ(), tab = tabs.sqt || 'pending', all = M.L('fuq').sort((a, b) => String(b.made || '').localeCompare(String(a.made || '')));
  const by = st => all.filter(q => (st === 'done' ? ['sent', 'test', 'skipped', 'failed'].includes(q.state) : q.state === st));
  const list = by(tab), ed = can('client') && A() !== 'staff';
  const m = MODES.find(x => x[0] === S.mode) || MODES[1];
  const li = q => { const c = M.client(q.client) || {}; const [cl, lab] = QSTATE[q.state] || ['c-grey', q.state];
    return `<div class="li sqli" style="cursor:auto">${tab === 'pending' && ed && S.mode !== 'manual' ? `<input type="checkbox" data-sqc="${q.id}" aria-label="Select" style="width:auto">` : ''}<div class="m"><b>${esc(c.name || q.who || 'Client')} <span class="chip ${cl}">${esc(lab)}</span>${q.promo ? ' <span class="chip c-grey">Offer</span>' : ''}</b>
      <small>${esc(q.label || '')}${q.why ? ' · ' + esc(q.why) : ''}</small>
      <p class="sqtxt">${esc(q.text || '')}</p>${q.note ? `<small class="sub">${esc(q.note)}${q.via ? ' · ' + esc(q.via) : ''}</small>` : q.via ? `<small class="sub">${esc(q.via)}</small>` : ''}
      <small class="sub">${esc([q.made && 'Prepared ' + dayLabel(String(q.made).slice(0, 10)), q.at && q.state !== 'pending' && dayLabel(String(q.at).slice(0, 10)), q.by && 'by ' + q.by].filter(Boolean).join(' · '))}</small>
      ${ed && ['pending', 'approved', 'failed'].includes(q.state) ? `<div class="row" style="gap:5px;flex-wrap:wrap;margin-top:6px">
        ${S.mode !== 'manual' && q.state !== 'approved' ? `<button class="btn sm pri" data-sqok="${q.id}">${ic('check')}Approve</button>` : ''}
        <button class="btn sm wa" data-sqwa="${q.id}">${ic('wa')}Send myself</button><button class="btn sm" data-sqed="${q.id}">${ic('edit')}Edit</button><button class="btn sm" data-sqno="${q.id}">Skip</button></div>` : ''}</div></div>`; };
  return `<div class="ph"><div><h1>Scheduled Messages</h1><p class="sub">${esc(m[1])} mode${S.test ? ' · <b>test mode: nothing is sent</b>' : ''} · ${by('pending').length} waiting for approval</p></div>
    <div class="row">${A() === 'admin' ? `<button class="btn" data-go="seqset">${ic('set')}Automation settings</button>` : ''}${ed ? `<button class="btn" id="sqrun">${ic('clock')}Check now</button>` : ''}</div></div>
    ${S.test ? `<div class="warnbox" style="background:var(--purpleL);color:var(--purple)">🧪 Test mode is on: approved messages are marked “Test: not sent” and nobody receives anything. Turn it off in Automation settings when you are happy with the messages.</div>` : ''}
    ${tabBar('sqt', [['pending', `Waiting (${by('pending').length})`], ['approved', `Approved (${by('approved').length})`], ['done', 'Sent and skipped']], 'pending')}
    ${tab === 'pending' && ed && S.mode !== 'manual' && list.length ? `<div class="row mb" style="gap:6px"><button class="btn sm" id="sqall">Select all</button><button class="btn sm pri" id="sqbatch">${ic('check')}Approve selected</button><button class="btn sm" id="sqskip">Skip selected</button></div>` : ''}
    <section class="card">${list.length ? `<div class="list">${list.slice(0, 200).map(li).join('')}</div>` : `<p class="empty">${tab === 'pending' ? 'Nothing waiting. New messages are prepared every 15 minutes between ' + esc(S.from) + ' and ' + esc(S.to) + '.' : 'Nothing here yet.'}</p>`}</section>
    <p class="hint">Each person is in one sequence at a time: a quote waiting (B), a new enquiry (A), after an event (C) or gone quiet (D), plus special-day reminders. Offers only go to people who agreed to offers; nobody gets more than ${S.maxPer7} automatic messages a week or ${S.maxPromo30} offers a month; offers pause when someone has written in the last ${S.pauseDays} days; and messages stop when they reply, book, pay, write STOP or are marked Do Not Contact. ${waLive ? '' : 'WhatsApp is not connected yet: “Send myself” opens WhatsApp on this device; approved messages wait until it is connected.'}</p>`;
}
seqQueue.after = () => {
  const me = store.me ? store.me.name : '', now = () => new Date().toISOString();
  const set = (id, patch) => { const q = M.get(id); if (q) M.save('fuq', id, { ...patch, by: me, at: now() }); };
  document.querySelectorAll('[data-sqok]').forEach(b => b.onclick = () => { set(b.dataset.sqok, { state: 'approved', note: '' }); toast('Approved', 'ok'); render(); });
  document.querySelectorAll('[data-sqno]').forEach(b => b.onclick = () => { set(b.dataset.sqno, { state: 'skipped', note: 'Skipped by ' + me }); render(); });
  document.querySelectorAll('[data-sqwa]').forEach(b => b.onclick = () => {
    const q = M.get(b.dataset.sqwa), c = M.client(q.client); const u = c && M.wa(c, q.text); if (!u) return toast('They have no phone number', 'error');
    window.open(u, '_blank', 'noopener'); set(q.id, { state: 'sent', via: 'Sent by hand on WhatsApp', note: '' }); M.save('client', c.id, { lastc: today() }); crmMemo.v = -1; render();
  });
  document.querySelectorAll('[data-sqed]').forEach(b => b.onclick = async () => { const q = M.get(b.dataset.sqed); const t = await askText('Change the message', q.text); if (t === null || !t.trim()) return; M.save('fuq', q.id, { text: t.trim(), edited: me }); render(); });
  const picked = () => [...document.querySelectorAll('[data-sqc]:checked')].map(x => x.dataset.sqc);
  const al = $('sqall'); if (al) al.onclick = () => document.querySelectorAll('[data-sqc]').forEach(x => { x.checked = true; });
  const ba = $('sqbatch'); if (ba) ba.onclick = () => { const l = picked(); if (!l.length) return toast('Tick the messages first', 'error'); l.forEach(id => set(id, { state: 'approved', note: '' })); toast(`${l.length} approved`, 'ok'); render(); };
  const sk = $('sqskip'); if (sk) sk.onclick = () => { const l = picked(); if (!l.length) return toast('Tick the messages first', 'error'); l.forEach(id => set(id, { state: 'skipped', note: 'Skipped by ' + me })); render(); };
  const rn = $('sqrun'); if (rn) rn.onclick = async () => { rn.disabled = true; try {
    const r = await publicApi({ a: 'seqnow', tok: await token() });
    toast(r.made ? `${r.made} new message${r.made === 1 ? '' : 's'} prepared` : 'Nothing new is due right now', 'ok');
    await store.sync(); render();
  } catch (er) { toast(er.message, 'error'); } rn.disabled = false; };
};
function seqSettings() {
  if (A() !== 'admin') return noAccess();
  const S = SEQ(), auto = (M.S.auto || {});
  const stepRows = k => SEQS[k].steps.map(([d, label, promo], i) => { const v = seqDays(S, k)[i];
    return `<div class="li" style="cursor:auto"><div class="m"><b>${esc(label)}${promo ? ' <span class="chip c-grey">Offer</span>' : ''}</b></div>${d === 'delivery' ? '<small class="sub">after delivery</small>' : `<label class="row" style="gap:6px;align-items:center"><input type="number" min="0" max="1500" data-sd="${k}:${i}" value="${v}" style="width:80px"><small class="sub">${k === 'O' ? 'days before' : k === 'D' ? 'days quiet' : 'days after'}</small></label>`}</div>`; }).join('');
  const overlap = { A: '', B: auto.quote ? 'Your older “quotes not answered” reminder is also on: the sequence waits if it messaged them in the last 3 days.' : '', C: [auto.thanks && 'the thank-you message', auto.review && 'the review request'].filter(Boolean).length ? `Already covered by your older automatic ${[auto.thanks && 'thank-you message', auto.review && 'review request'].filter(Boolean).join(' and ')}: those steps are skipped.` : '', D: '', O: auto.bmonth ? 'Your birthday-month offer is on: the 30-day reminder is skipped.' : '' };
  return `<div class="ph"><div><button class="more" data-go="seqq">← Scheduled Messages</button><h1>Automation Settings</h1><p class="sub">Follow-up sequences, sending rules and customer protection</p></div></div>
    <section class="card"><h3>How messages go out</h3><div class="askop" style="display:grid;gap:8px">${MODES.map(([k, l, d]) => `<label class="li${S.mode === k ? ' sel' : ''}" style="cursor:pointer"><input type="radio" name="sqmode" value="${k}"${S.mode === k ? ' checked' : ''} style="width:auto"><div class="m"><b>${l}${k === 'semi' ? ' <span class="chip c-blue">Recommended</span>' : ''}</b><small>${d}</small></div></label>`).join('')}</div>
      <label class="chk" style="margin-top:10px;display:flex;gap:8px"><input type="checkbox" id="sqtest"${S.test ? ' checked' : ''}> <span><b>Test mode</b>: prepare and approve messages, but send nothing</span></label>
      ${!waLive ? '<p class="hint">WhatsApp Business is not connected yet, so nothing can go out automatically. Until then use “Send myself”, which opens WhatsApp on your phone. Connect it in Settings → WhatsApp Business, and pick a message template for “Follow-up sequences (CRM)” there for messages outside the 24-hour window.</p>' : ''}</section>
    <section class="card"><h3>Customer protection</h3><form class="form" id="sqpf">
      <label class="fld"><span>Most automatic messages per person per week</span><input name="maxPer7" type="number" min="1" max="7" value="${S.maxPer7}"></label>
      <label class="fld"><span>Most offers per person per month</span><input name="maxPromo30" type="number" min="0" max="10" value="${S.maxPromo30}"></label>
      <label class="fld"><span>Messages only between</span><span class="row" style="gap:6px"><input name="from" type="time" value="${S.from}"><input name="to" type="time" value="${S.to}"></span></label>
      <label class="fld"><span>Offers only between</span><span class="row" style="gap:6px"><input name="promoFrom" type="time" value="${S.promoFrom}"><input name="promoTo" type="time" value="${S.promoTo}"></span></label>
      <label class="fld"><span>Pause offers after someone writes (days)</span><input name="pauseDays" type="number" min="0" max="60" value="${S.pauseDays}"></label>
      <label class="fld"><span>Sign messages as</span><input name="me" value="${esc(S.me || 'George')}"></label>
      <label class="fld wide"><span>Portfolio link for “share samples”</span><input name="link" type="url" value="${esc(S.link || publicLink('services'))}"></label>
      <label class="chk wide"><input type="checkbox" name="sensitive"${S.sensitive ? ' checked' : ''}> Never send offers about funerals, burials and memorials</label>
      <label class="chk wide"><input type="checkbox" name="sms"${S.sms ? ' checked' : ''}> Send by SMS when WhatsApp cannot (costs SMS credit)</label>
      <div class="fa"><button class="btn pri">Save</button></div></form>
      <p class="hint">Always on: nothing goes to people marked Do Not Contact, who chose “No messages” or wrote STOP; offers only go to people who agreed to offers; enquiry and quote messages stop when they reply, book or their event date passes; nobody is messaged while a team member is following them up or was contacted in the last 2 days; one sequence at a time per person.</p></section>
    <section class="card"><h3>Morning opportunity report</h3><label class="chk" style="display:flex;gap:8px"><input type="checkbox" id="sqrep"${S.report !== false ? ' checked' : ''}> <span>Send me the day's follow-ups and opportunities every morning at <input type="time" id="sqrat" value="${esc(S.reportAt || '08:00')}" style="width:auto"></span></label><p class="hint">Goes to administrators as a notification, with the same figures as the Follow-Up Centre. The dashboard shows it all day.</p></section>
    ${Object.keys(SEQS).map(k => `<section class="card"><div class="row" style="justify-content:space-between;align-items:center"><h3>${k === 'O' ? '' : k + '. '}${esc(SEQS[k].name)}</h3><label class="chk"><input type="checkbox" data-son="${k}"${S.on[k] ? ' checked' : ''}> On</label></div>
      <div class="list">${stepRows(k)}</div>${overlap[k] ? `<p class="hint">${esc(overlap[k])}</p>` : ''}</section>`).join('')}
    <section class="card"><h3>What to suggest next (photography recovery)</h3><div class="list">${RECOVERY.map(([, next, label]) => `<div class="li" style="cursor:auto"><div class="m"><b>${esc(label)}</b><small>→ ${esc(next)}</small></div></div>`).join('')}</div><p class="hint">Used in the after-event and dormant messages.</p></section>
    <div class="fa"><button class="btn pri" id="sqsave">Save the sequences</button></div>`;
}
seqSettings.after = () => {
  document.querySelectorAll('[name=sqmode]').forEach(r => r.onchange = async () => { await saveSeq({ mode: r.value }); toast(`${MODES.find(m => m[0] === r.value)[1]} mode`, 'ok'); render(); });
  const rp = $('sqrep'), ra = $('sqrat'); if (rp) rp.onchange = ra.onchange = async () => { await saveSeq({ report: rp.checked, reportAt: ra.value || '08:00' }); toast('Saved', 'ok'); };
  const te = $('sqtest'); if (te) te.onchange = async () => { await saveSeq({ test: te.checked }); toast(te.checked ? 'Test mode on: nothing is sent' : 'Test mode off: approved messages will be sent', 'ok'); render(); };
  const f = $('sqpf'); if (f) f.onsubmit = async e => {
    e.preventDefault(); const n = (k, lo, hi) => Math.min(hi, Math.max(lo, +f[k].value || SEQ_DEF[k]));
    await saveSeq({ maxPer7: n('maxPer7', 1, 7), maxPromo30: Math.min(10, Math.max(0, +f.maxPromo30.value)), from: f.from.value || '08:00', to: f.to.value || '20:00', promoFrom: f.promoFrom.value || '09:00', promoTo: f.promoTo.value || '19:00', pauseDays: Math.max(0, +f.pauseDays.value || 0), me: f.me.value.trim(), link: f.link.value.trim(), sensitive: f.sensitive.checked, sms: f.sms.checked });
    toast('Saved', 'ok'); render();
  };
  const sv = $('sqsave'); if (sv) sv.onclick = async () => {
    const on = {}, days = {};
    document.querySelectorAll('[data-son]').forEach(x => { on[x.dataset.son] = x.checked; });
    document.querySelectorAll('[data-sd]').forEach(x => { const [k, i] = x.dataset.sd.split(':'); (days[k] = days[k] || [])[+i] = Math.max(0, +x.value || 0); });
    await saveSeq({ on, days }); toast('Sequences saved', 'ok'); render();
  };
};

/* ---------- Custom fields: the studio's own extra questions on clients and bookings ---------- */
const CF_TYPES = [['text', 'Short text'], ['area', 'Long text'], ['date', 'Date'], ['num', 'Number'], ['money', 'Amount (GH₵)'], ['yesno', 'Yes / No'], ['select', 'Choice from a list']];
const cfList = kind => ((M.S.custom || {})[kind] || []).filter(x => x && x.k && x.l);
function customFields(kind) {
  const l = cfList(kind); if (!l.length) return [];
  return [['_cf', 'More details', 'sect'], ...l.map(x => ['x_' + x.k, x.l, x.t || 'text', { options: x.t === 'select' ? String(x.o || '').split(',').map(s => s.trim()).filter(Boolean) : undefined, wide: x.t === 'area' ? 1 : 0 }])];
}
const formFields = kind => [...FORMS[kind], ...customFields(kind)];
const dataFields = kind => formFields(kind).filter(f => f[2] !== 'sect');
function customShow(kind, rec, D) {
  return cfList(kind).map(x => { let v = rec['x_' + x.k]; if (v === '' || v == null) return ''; if (x.t === 'date') v = dayLabel(v); if (x.t === 'money') v = fmt(v); return D(x.l, String(v)); }).join('');
}
function customSheet() {
  const cur = M.S.custom || {}, rows = { client: [...(cur.client || [])], booking: [...(cur.booking || [])] };
  const row = (kind, x, i) => `<div class="cfrow" data-kind="${kind}" data-i="${i}"><input data-cf="l" value="${esc(x.l || '')}" placeholder="Question / label, e.g. Instagram handle"><select data-cf="t">${CF_TYPES.map(([v, l]) => `<option value="${v}"${(x.t || 'text') === v ? ' selected' : ''}>${l}</option>`).join('')}</select><input data-cf="o" value="${esc(x.o || '')}" placeholder="Choices, comma separated"${x.t === 'select' ? '' : ' hidden'}><button type="button" class="btn sm" data-cfdel aria-label="Remove">×</button></div>`;
  const body = () => ['client', 'booking'].map(kind => `<h3 style="margin:12px 0 6px">${kind === 'client' ? 'Clients' : 'Bookings'}</h3><div>${rows[kind].map((x, i) => row(kind, x, i)).join('') || '<p class="hint">None yet.</p>'}</div><button type="button" class="btn sm" data-cfadd="${kind}">${ic('plus')}Add a field</button>`).join('');
  open(`<div class="sh"><h2>Custom fields</h2><button class="x" data-close aria-label="Close">×</button></div><p class="sub">Your own extra details, shown under “More details” on the client and booking forms and pages. E.g. Instagram handle, dress colour, number of guests, church, how they want photos delivered.</p><div id="cfbody">${body()}</div>
    <div class="fa"><button class="btn" data-close>Cancel</button><button class="btn pri" id="cfsave">Save</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const read = () => sh.querySelectorAll('.cfrow').forEach(r => { const x = rows[r.dataset.kind][+r.dataset.i]; x.l = r.querySelector('[data-cf=l]').value.trim(); x.t = r.querySelector('[data-cf=t]').value; x.o = r.querySelector('[data-cf=o]').value.trim(); });
    const wire = () => {
      sh.querySelectorAll('[data-cfadd]').forEach(b => b.onclick = () => { read(); rows[b.dataset.cfadd].push({ k: Math.random().toString(36).slice(2, 8), l: '', t: 'text' }); $('cfbody').innerHTML = body(); wire(); });
      sh.querySelectorAll('[data-cfdel]').forEach(b => b.onclick = async () => { read(); const r = b.closest('.cfrow'); if (!await ask('Remove this field? Answers already saved stay in the records but are no longer shown.')) return; rows[r.dataset.kind].splice(+r.dataset.i, 1); $('cfbody').innerHTML = body(); wire(); });
      sh.querySelectorAll('[data-cf=t]').forEach(s => s.onchange = () => { s.parentElement.querySelector('[data-cf=o]').hidden = s.value !== 'select'; });
    };
    wire();
    $('cfsave').onclick = async () => {
      read(); const clean = k => rows[k].filter(x => x.l).map(x => ({ k: x.k || Math.random().toString(36).slice(2, 8), l: x.l.slice(0, 60), t: x.t, ...(x.t === 'select' ? { o: x.o } : {}) }));
      try { await store.saveSettings({ ...store.settings, system: { ...(store.settings.system || {}), custom: { client: clean('client'), booking: clean('booking') } } }); toast('Saved', 'ok'); close(); render(); } catch (er) { toast(er.message, 'error'); }
    };
  });
}

/* ---------- Accountant export: every cedi in and out for a period ---------- */
function acctSheet() {
  const y = new Date().getFullYear(), m = today().slice(0, 7), first = m + '-01';
  const prevM = (() => { const d = new Date(first + 'T12:00'); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 7); })();
  const q = Math.floor((new Date().getMonth()) / 3), qStart = `${y}-${String(q * 3 + 1).padStart(2, '0')}-01`;
  const lastDay = ym => { const [a, b] = ym.split('-').map(Number); return new Date(Date.UTC(a, b, 0)).toISOString().slice(0, 10); };
  const presets = [['This month', first, today()], ['Last month', prevM + '-01', lastDay(prevM)], ['This quarter', qStart, today()], ['This year', `${y}-01-01`, today()], ['Last year', `${y - 1}-01-01`, `${y - 1}-12-31`]];
  open(`<div class="sh"><h2>Accountant export</h2><button class="x" data-close aria-label="Close">×</button></div><p class="sub">Every payment, expense and refund for a period, ready for your accountant or GRA filing.</p>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${presets.map(([l, a, b]) => `<button class="btn sm" data-ap="${a}|${b}">${l}</button>`).join('')}</div>
    <div class="form"><label class="fld"><span>From</span><input type="date" id="acf" value="${first}"></label><label class="fld"><span>To</span><input type="date" id="act" value="${today()}"></label></div>
    <div id="acsum" class="acsum"></div>
    <div class="fa"><button class="btn" id="acprint">${ic('print')}Print summary</button><button class="btn" id="acsumcsv">Summary CSV</button><button class="btn pri" id="accsv">Download all entries (CSV)</button></div>`, sh => {
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const data = () => {
      const a = $('acf').value, b = $('act').value, inR = d => d && d >= a && d <= b;
      const who = bid => { const bk = bid && M.booking(bid), c = bk && M.clientOf(bk); return { code: bk ? bk.code : '', name: c ? c.name : '', svc: bk ? bk.service || '' : '' }; };
      const pays = M.L('payment').filter(p => inR(p.date)).map(p => { const w = who(p.booking); return [p.date, 'Income', p.code, w.name, p.tip ? 'Tip' : w.svc || (p.gift ? 'Gift voucher' : p.kitty ? 'Group contribution' : 'Payment'), w.code, p.method || '', p.ref || '', num(p.amount), '']; });
      const exps = M.L('expense').filter(e => inR(e.date)).map(e => [e.date, 'Expense', e.code, e.paidto || '', [e.cat, e.desc].filter(Boolean).join(': '), e.ref || '', e.method || '', e.receipt ? `Receipt: ${e.receipt}` : '', '', num(e.amount)]);
      const refs = M.L('refund').filter(r => inR(r.date) && num(r.cash) > 0).map(r => { const w = who(r.booking); return [r.date, 'Refund', r.code, w.name, r.reason || 'Refund', w.code, r.method || '', r.ref || '', '', num(r.cash)]; });
      const rows = [...pays, ...exps, ...refs].sort((x, z) => String(x[0]).localeCompare(String(z[0])));
      const tin = pays.reduce((s, r) => s + r[8], 0), tex = exps.reduce((s, r) => s + r[9], 0), tref = refs.reduce((s, r) => s + r[9], 0);
      const by = (arr, i, j) => { const mm = new Map(); arr.forEach(r => mm.set(r[i] || 'Not set', (mm.get(r[i] || 'Not set') || 0) + r[j])); return [...mm].sort((p, q2) => q2[1] - p[1]); };
      const cats = (() => { const mm = new Map(); M.L('expense').filter(e => inR(e.date)).forEach(e => mm.set(e.cat || 'Other', (mm.get(e.cat || 'Other') || 0) + num(e.amount))); return [...mm].sort((p, q2) => q2[1] - p[1]); })();
      return { a, b, rows, pays, exps, refs, tin, tex, tref, net: tin - tex - tref, inBy: by(pays, 6, 8), cats };
    };
    const show = () => { const d = data(); $('acsum').innerHTML = `<dl class="kv"><dt>Money in (${d.pays.length} payments)</dt><dd>${fmt(d.tin)}</dd><dt>Expenses (${d.exps.length})</dt><dd>${fmt(d.tex)}</dd><dt>Refunds (${d.refs.length})</dt><dd>${fmt(d.tref)}</dd><dt><b>Net</b></dt><dd class="big">${fmt(d.net)}</dd></dl>
      <div class="sogrid" style="margin:10px 0 0"><div><b>Money in by method</b>${d.inBy.map(([k, v]) => `<div class="row" style="justify-content:space-between"><span>${esc(k)}</span><span>${fmt(v)}</span></div>`).join('') || '<p class="hint">None</p>'}</div><div><b>Expenses by category</b>${d.cats.map(([k, v]) => `<div class="row" style="justify-content:space-between"><span>${esc(k)}</span><span>${fmt(v)}</span></div>`).join('') || '<p class="hint">None</p>'}</div></div>`; };
    sh.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => { const [a, z] = b.dataset.ap.split('|'); $('acf').value = a; $('act').value = z; show(); });
    $('acf').onchange = show; $('act').onchange = show; show();
    const nm = d => `${(M.biz.name || 'jOsei Media Hub').replace(/[^\w ]+/g, '')} ${d.a} to ${d.b}`;
    $('accsv').onclick = () => { const d = data(); downloadCSV(`${nm(d)} - all entries.csv`, [['Date', 'Type', 'Number', 'Client / paid to', 'Description', 'Booking', 'Method', 'Reference / note', 'Money in (GH₵)', 'Money out (GH₵)'], ...d.rows, [], ['', '', '', '', 'Totals', '', '', '', d.tin, d.tex + d.tref], ['', '', '', '', 'Net', '', '', '', d.net, '']]); };
    $('acsumcsv').onclick = () => { const d = data(); downloadCSV(`${nm(d)} - summary.csv`, [['Summary', `${d.a} to ${d.b}`], ['Money in', d.tin], ['Expenses', d.tex], ['Refunds', d.tref], ['Net', d.net], [], ['Money in by method', ''], ...d.inBy, [], ['Expenses by category', ''], ...d.cats]); };
    $('acprint').onclick = () => { const d = data(), w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print.', 'error');
      w.document.write(`<title>${esc(nm(d))}</title><style>body{font:14px system-ui;margin:30px;color:#222}h1{font-size:20px}table{border-collapse:collapse;width:100%;margin:10px 0}td,th{border-bottom:1px solid #ddd;padding:5px;text-align:left}td.n,th.n{text-align:right}</style><h1>${esc(M.biz.name || 'jOsei Media Hub')}: income and expenses</h1><p>${esc(dayLabel(d.a))} to ${esc(dayLabel(d.b))}</p>
        <table><tr><td>Money in</td><td class="n">${fmt(d.tin)}</td></tr><tr><td>Expenses</td><td class="n">${fmt(d.tex)}</td></tr><tr><td>Refunds</td><td class="n">${fmt(d.tref)}</td></tr><tr><th>Net</th><th class="n">${fmt(d.net)}</th></tr></table>
        <h3>Expenses by category</h3><table>${d.cats.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${fmt(v)}</td></tr>`).join('')}</table>
        <h3>All entries</h3><table><tr><th>Date</th><th>Type</th><th>No.</th><th>Who</th><th>Description</th><th>Method</th><th class="n">In</th><th class="n">Out</th></tr>${d.rows.map(r => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${esc(r[2] || '')}</td><td>${esc(r[3])}</td><td>${esc(r[4])}</td><td>${esc(r[6])}</td><td class="n">${r[8] === '' ? '' : fmt(r[8])}</td><td class="n">${r[9] === '' ? '' : fmt(r[9])}</td></tr>`).join('')}</table><script>print()<\/script>`); w.document.close(); };
  });
}
/* ==========================================================
   The editor (any record) with the quick-booking extras
   ========================================================== */
function edit(kind, id, preset = {}, after) {
  if (kind === 'checkout' && !id) return moveOut({ items: preset.equip ? [preset.equip] : [] });
  if (!FORMS[kind]) return;
  const rec = id ? M.get(id) : null, isNew = !rec;
  if (!can(kind, isNew) && !(rec && canRead(A(), kind, PM()))) return toast("Your role can't do that.", 'error');
  const ro = !can(kind, isNew);
  const v = { ...(rec || {}), ...preset };
  if (isNew && kind === 'payment' && !v.date) v.date = today();
  if (isNew && kind === 'expense' && !v.date) v.date = today();
  if (isNew && kind === 'checkout' && !v.out) v.out = today();
  if (isNew && kind === 'followup' && !v.due) v.due = today();
  if (isNew && kind === 'appt' && !v.date) v.date = today();
  if (isNew && kind === 'booking' && !v.staff && A() === 'staff') v.staff = store.me.name;
  if (isNew && kind === 'task' && !v.who && A() === 'staff') v.who = store.me.name;
  const fields = formFields(kind).map(f => f[2] === 'pick' ? [f[0], f[1], f[2], { ...f[3], items: M.pickItems(f[3].items) }] : f);
  const c = { ...ctx(), readOnly: ro };
  const newClient = kind === 'booking' && isNew && !v.client;
  const NC = [['c_name', 'Client name', 'text', { req: 1 }], ['c_phone', 'Phone', 'tel', { req: 1 }], ['c_ctype', 'Client type', 'list:Client Types', { def: 'Individual' }], ['c_org', 'Company / organisation'], ['c_bday', 'Birthday (optional)', 'date']];
  const withDep = kind === 'booking' && isNew && money();
  const DP = [['d_amount', 'Deposit received now (GH₵)', 'money', { hint: 'Leave empty if nothing was paid yet' }], ['d_method', 'Method', 'list:Payment Methods', { def: 'MoMo' }], ['d_ref', 'Reference / MoMo ID']];
  const title = `${isNew ? 'New' : ro ? '' : 'Edit'} ${KINDS[kind][2].toLowerCase()}${rec && rec.code ? ' ' + rec.code : ''}`.trim();
  const cap = title[0].toUpperCase() + title.slice(1);
  open(`<div class="sh"><h2>${esc(cap)}</h2>${rec && areaOK('audit') && (A() === 'admin' || permLevel(store.me, 'audit')) ? `<button class="btn sm" id="ehist" style="margin-left:auto;margin-right:8px">${ic('eye')}History</button>` : ''}<button class="x" data-close aria-label="Close">×</button></div>
    ${newClient ? `<div class="seg mb" role="group" aria-label="Client"><button type="button" data-cm="old" aria-pressed="true">Existing client</button><button type="button" data-cm="new" aria-pressed="false">New client</button></div>` : ''}
    <form class="form" id="ef" novalidate>
      ${newClient ? `<div class="form" id="ncf" hidden style="grid-column:1/-1">${NC.map(f => field(f, preset['_c' + f[0].slice(2)] || undefined, c)).join('')}<p class="hint" id="pmatch" style="grid-column:1/-1"></p></div>` : ''}
      ${fields.map(f => field(f, v[f[0]], c)).join('')}
      ${kind === 'booking' && money() ? '<div class="calc" id="calc"></div>' : ''}
      ${withDep ? `<div class="sect">Payment</div>${DP.map(f => field(f, '', c)).join('')}` : ''}
      ${kind === 'checkout' ? '<p class="hint" id="clash" style="grid-column:1/-1"></p>' : ''}
    </form>
    <div class="fa">${rec && ['admin', 'secretary'].includes(A()) ? `<button class="btn del l" id="del">Delete</button>` : ''}${kind === 'rate' && rec && rec.key && !rec.ctype && !ro ? `<button class="btn l" id="rtype" title="Give Corporate, NGO, church… clients their own price for this">Price for a client type</button>` : ''}${rec && rec._at ? `<span class="hint l" style="align-self:center">Changed ${ago(rec._at)}${rec._by ? ' by ' + esc(store.who(rec._by)) : ''}</span>` : ''}
      <button class="btn" data-close>Cancel</button>${ro ? '' : `<button class="btn pri" id="sv">Save</button>`}</div>`, sh => {
    const eh = $('ehist'); if (eh) eh.onclick = () => auditSheet(id, cap);
    sh.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    const form = $('ef');
    let mode = 'old';
    const calc = () => {
      const el = $('calc'); if (!el) return;
      const d = readForm(form, FORMS.booking), m = bookingMoney(d, { rates: M.L('rate'), payments: [], S: M.S });
      const cpx = bookingCoupon(d);
      el.innerHTML = `Total <b>${fmt(cpx && cpx.ok && !num(d.discount) ? m.total - cpx.off : m.total)}</b> · deposit ${Math.round(m.depp * 100)}% = <b>${fmt(cpx && cpx.ok && !num(d.discount) ? (m.total - cpx.off) * m.depp : m.depReq)}</b>${m.pprice && !String(d.pprice) ? ` · package ${fmt(m.pprice)} from the rate list` : ''}${cpx ? ` · code: <b>${esc(cpx.ok ? cpx.msg + ' (−' + fmt(cpx.off) + ')' : cpx.msg)}</b>` : ''}`;
    };
    wirePicks(sh, k => (fields.find(f => f[0] === k) || [])[3].items, (k, x) => {
      if (kind === 'booking' && k === 'package') { const r = M.L('rate').find(r2 => r2.name === x.id); if (r && !form.service.value) { const s = M.lists.Services.find(s2 => r.cat.toLowerCase().includes(s2.toLowerCase().split(' ')[0])); if (s) form.service.value = s; } }
      if (kind === 'payment' && k === 'booking' && !form.amount.value) { const b = M.booking(x.id); if (b) { const m = M.money(b); form.amount.value = Math.max(0, m.balance) || ''; } }
      if (kind === 'gallery' && k === 'job') { const j = M.job(x.id), b = j && M.booking(j.booking), cl = b && M.clientOf(b); if (cl && !form.client.value) { form.client.value = cl.id; form.querySelector('[data-pick=client] input[type=search]').value = cl.name; } if (cl && !form.title.value) form.title.value = cl.name; if (b && b.sdate && !form.date.value) form.date.value = b.sdate; }
      calc();
    });
    if (newClient) {
      sh.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => {
        mode = b.dataset.cm; sh.querySelectorAll('[data-cm]').forEach(x => x.setAttribute('aria-pressed', x === b));
        $('ncf').hidden = mode !== 'new'; form.querySelector('[data-f=client]').hidden = mode === 'new';
      });
      form.c_phone.oninput = () => { const hit = findByPhone(M.L('client'), form.c_phone.value); $('pmatch').innerHTML = hit ? `That number belongs to <b>${esc(hit.name)}</b> (${esc(hit.code)}). The booking will go to them.` : ''; };
      if (preset._cname) { sh.querySelector('[data-cm="new"]').click(); form.c_phone.oninput(); }
    }
    form.addEventListener('input', calc); calc();
    if (kind === 'checkout') {
      const chk = () => { const d = readForm(form, FORMS.checkout); const cl = d.equip ? clashes({ ...d, id: id || '__new' }, M.L('checkout')) : []; const e = M.get(d.equip); $('clash').innerHTML = (cl.length ? `⚠️ Already booked: ${cl.map(x => `${esc(x.who || '')} ${esc(dayLabel(x.out))} → ${esc(dayLabel(x.due))}`).join('; ')}. ` : '') + (d.use === 'Rental to Client' && e ? `Rental charge: <b>${fmt(rentalCharge(d, e))}</b>` : ''); };
      form.addEventListener('input', chk); form.addEventListener('change', chk); sh.addEventListener('click', () => setTimeout(chk, 50)); chk();
    }
    const rty = $('rtype'); if (rty) rty.onclick = () => { close(); const k2 = { key: rec.key, card: rec.card || '' }; edit('rate', null, { cat: rec.cat, name: rec.name, price: rec.price, unit: rec.unit, incl: rec.incl, active: 'Yes', ctype: 'Corporate' }, id2 => { M.save('rate', id2, k2); toast('Saved. Jobs for that kind of client now use this price.', 'ok'); }); };
    const del = $('del'); if (del) del.onclick = async () => { if (!await ask(kind === 'gallery' ? 'Delete this gallery? The client link stops working and its photos go to your Google Drive bin (you can restore them there for 30 days).' : `Delete this ${KINDS[kind][2].toLowerCase()}? It disappears for everyone.`)) return; M.remove(id); close(); toast('Deleted'); if (kind === 'gallery' && rec.folder) trashFile(store, rec.folder).catch(() => {}); if (['booking', 'client', 'job'].includes(kind) && arg === id) go(kind === 'job' ? 'work' : kind + 's'); if (kind === 'gallery') go('gallery'); };
    const sv = $('sv'); if (sv) sv.onclick = async () => {
      const d = readForm(form, dataFields(kind));
      let clientId = d.client;
      if (newClient && mode === 'new') {
        const nc = { name: form.c_name.value.trim(), phone: form.c_phone.value.trim(), ctype: form.c_ctype.value, org: form.c_org.value.trim(), bday: form.c_bday.value };
        if (!nc.name || !nc.phone) return toast('Client name and phone are needed.', 'error');
        const hit = findByPhone(M.L('client'), nc.phone);
        clientId = hit ? hit.id : M.add('client', { ...nc, source: d.source || '', active: 'Active', pref: 'WhatsApp' });
        d.client = clientId;
      }
      const miss = dataFields(kind).filter(f => f[3] && f[3].req && (d[f[0]] === '' || d[f[0]] === undefined)).map(f => f[1]);
      if (miss.length) return toast('Please fill in: ' + miss.join(', '), 'error');
      if (kind === 'booking' && money()) {
        d.coupon = couponKey(d.coupon);
        if (d.coupon && d.coupon !== (rec && rec.coupon)) {
          const r = bookingCoupon(d);
          if (!r.ok) return toast(r.msg, 'error');
          if (!num(d.discount)) d.discount = r.off;
          const cp = findCoupon(M.L('coupon'), d.coupon); M.save('coupon', cp.id, { uses: num(cp.uses) + 1 });
        }
      }
      if (kind === 'client' && isNew) { const hit = findByPhone(M.L('client'), d.phone); if (hit && !await ask(`${hit.name} (${hit.code}) already has this number. Add another client anyway?`)) return; }
      if (kind === 'rate' && rec && rec.key && !rec.ctype && d.ctype) return toast('This is the price for everyone. Leave “Only for” empty here and use “Price for a client type” to add a separate price.', 'error');
      let newId;
      if (isNew) newId = M.add(kind, d); else M.save(kind, id, d);
      if (kind === 'gallery' && !isNew && rec.folder && d.title && d.title !== rec.title) renameFolder(store, rec.folder, `${d.title} (${rec.code})`).catch(() => {});
      if (withDep && num(form.d_amount.value) > 0) M.add('payment', { booking: newId, amount: num(form.d_amount.value), method: form.d_method.value, ref: form.d_ref.value.trim(), recv: store.me.name, date: today() });
      close(); toast(isNew ? `${KINDS[kind][2]} added` : 'Saved', 'ok');
      if (after) after(newId || id);
      else if (isNew && kind === 'booking') go('booking', newId);
      else if (isNew && kind === 'client' && view !== 'client') go('client', newId);
      else if (isNew && kind === 'gallery') go('gal', newId);
    };
  });
}

/** Check the code typed on a booking against its total before any discount. */
function bookingCoupon(d) {
  if (!couponKey(d.coupon)) return null;
  const before = bookingMoney({ ...d, discount: 0 }, { rates: M.L('rate'), payments: [], S: M.S }).total;
  return couponCheck(findCoupon(M.L('coupon'), d.coupon), { amount: before, where: 'booking', today: today() });
}

/* ---------- start ---------- */
if (PUBLIC_RE.test(location.hash) || /[?&]reference=/.test(location.search)) publicPage($('app'));
else boot();
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // When a new version is published, check for it every 30 minutes (and when the app comes back to the front),
  // then reload into it, except while photos are uploading.
  navigator.serviceWorker.register('./sw.js').then(reg => {
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  });
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }
    const reload = () => (Object.values(ups).some(u => u.running) ? setTimeout(reload, 5000) : location.reload());
    reload();
  });
}
