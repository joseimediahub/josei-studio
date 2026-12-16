// Gear on the move and memory cards: what state each item is in, what clashes with what,
// checking a job's gear back in (partly, with missing or damaged items), and each memory card's
// journey from shoot to verified backup, with formatting blocked until the files are safe.
import { okDate, addDays, nextCode, equipStatus, checkoutState } from './logic.js';

/* ---------- equipment ---------- */
/**
 * Damaged or missing, from the item's last check-in: missing until it is marked found,
 * damaged until a repair is logged after that day or the office marks it fine.
 */
export function gearFlag(id, checkouts, maints = []) {
  const last = checkouts.filter(c => c.equip === id && (c.returned === 'Yes' || c.lost === 'Yes')).sort((a, b) => String(b.retat || b.retdate || b.out).localeCompare(String(a.retat || a.retdate || a.out)))[0];
  if (!last) return null;
  if (last.lost === 'Yes') return { flag: 'missing', co: last };
  if (last.damaged === 'Yes' && !maints.some(m => m.equip === id && String(m.date) >= String(last.retdate || ''))) return { flag: 'damaged', co: last };
  return null;
}
/** Equipment status with the studio's extra states: Reserved, Damaged, Missing, Retired. */
export function gearState(e, checkouts, today, maints = []) {
  if (e.life === 'Retired') return { state: 'retired', label: 'Retired', free: false };
  const fl = gearFlag(e.id, checkouts, maints);
  if (e.life === 'Missing' || (fl && fl.flag === 'missing')) return { state: 'missing', label: 'Missing', free: false, co: fl && fl.co, with: fl && fl.co && fl.co.who };
  if (fl && fl.flag === 'damaged' && !maints.some(m => m.equip === e.id && m.status !== 'Done')) return { state: 'repair', label: 'Damaged', free: false, co: fl.co };
  const s = equipStatus(e, checkouts, today, maints);
  if (s.state === 'repair') return { ...s, label: s.fix ? 'Under maintenance' : e.cond === 'Damaged' || e.cond === 'Needs Repair' ? 'Damaged' : e.cond };
  if (s.state === 'out') return { ...s, label: 'Checked out' };
  if (s.state === 'overdue') return { ...s, label: 'Overdue' };
  if (s.next && okDate(s.next.out) && s.next.out <= addDays(today, 2)) return { ...s, state: 'reserved', label: 'Reserved', with: s.next.who };
  return { ...s, label: 'Available' };
}
export const GEAR_CLS = { free: 'c-green', reserved: 'c-blue', out: 'c-amber', overdue: 'c-red', repair: 'c-red', missing: 'c-red', retired: 'c-grey' };

/** Why each item cannot go out between `out` and `due`: { equipId: reason }. Empty when all are free. */
export function gearConflicts(ids, out, due, { equipment = [], checkouts = [], maints = [], skipMove = '' } = {}) {
  const res = {}, end = okDate(due) ? due : out;
  for (const id of ids) {
    const e = equipment.find(x => x.id === id);
    if (!e) continue;
    if (e.life === 'Retired') { res[id] = 'retired'; continue; }
    const fl = gearFlag(id, checkouts, maints);
    if (e.life === 'Missing' || (fl && fl.flag === 'missing')) { res[id] = 'missing'; continue; }
    if (fl && fl.flag === 'damaged') { res[id] = 'damaged on its last job (log a repair or mark it fine)'; continue; }
    if (['Needs Repair', 'Out of Service', 'Damaged'].includes(e.cond)) { res[id] = 'condition: ' + e.cond; continue; }
    const fix = maints.find(m => m.equip === id && m.status !== 'Done' && (!okDate(m.back) || m.back >= out));
    if (fix) { res[id] = 'in maintenance' + (fix.back ? ' until ' + fix.back : ''); continue; }
    const hit = checkouts.find(o => o.equip === id && o.returned !== 'Yes' && o.lost !== 'Yes' && (!skipMove || o.move !== skipMove) && okDate(o.out)
      && o.out <= end && (okDate(o.due) && o.due >= o.out ? o.due : '9999-12-31') >= out);
    if (hit) res[id] = `taken by ${hit.who || 'someone'}${hit.ref ? ' for ' + hit.ref : ''}, ${hit.out}${hit.due ? ' to ' + hit.due : ''}`;
  }
  return res;
}

/* ---------- a job's gear (a movement) ---------- */
export const moveRows = (mv, checkouts) => checkouts.filter(c => c.move === mv.id);
/** Where a movement stands from its items: Out, Overdue, Partly returned, Returned (missing items count as settled). */
export function moveState(mv, rows, today) {
  if (!rows.length) return 'Empty';
  const back = rows.filter(r => r.returned === 'Yes' || r.lost === 'Yes').length;
  if (back === rows.length) return rows.some(r => r.lost === 'Yes') ? 'Closed with missing items' : 'Returned';
  const late = rows.some(r => r.returned !== 'Yes' && r.lost !== 'Yes' && checkoutState(r, today) === 'Overdue');
  if (late) return 'Overdue';
  if (back) return 'Partly returned';
  return okDate(mv.out) && mv.out > today ? 'Reserved' : 'Out';
}
export const MOVE_CLS = { Out: 'c-amber', Overdue: 'c-red', 'Partly returned': 'c-purple', Returned: 'c-green', 'Closed with missing items': 'c-red', Reserved: 'c-blue', Empty: 'c-grey' };

/** One line of the check-in checklist → the change to that item's check-out row. how: returned | damaged | missing | out */
export function checkinPatch(how, { cond = '', note = '', photo = '', by = '', recv = '', at = new Date().toISOString() } = {}) {
  if (how === 'out') return null;
  const base = { retby: by, recv, retat: at, retnote: note, retphoto: photo };
  if (how === 'missing') return { ...base, lost: 'Yes', returned: 'No', retcond: '' };
  return { ...base, returned: 'Yes', retdate: at.slice(0, 10), retcond: how === 'damaged' ? (cond && cond !== 'Good' && cond !== 'Excellent' ? cond : 'Needs Repair') : (cond || 'Good'), damaged: how === 'damaged' ? 'Yes' : '' };
}

/* ---------- memory cards ---------- */
export const CARD_TYPES = [['SD', 'SD-'], ['microSD', 'MICROSD-'], ['CFexpress', 'CFEXPRESS-'], ['CFast', 'CFAST-'], ['XQD', 'XQD-'], ['SSD', 'SSD-'], ['Other', 'CARD-']];
export const cardCode = (type, cards) => nextCode(cards, (CARD_TYPES.find(t => t[0] === type) || CARD_TYPES[6])[1], 3);
export const CARD_FLOW = ['Available', 'Assigned to Event', 'In Use', 'Returned with Files', 'Awaiting Transfer', 'Files Transferred', 'Backup Completed', 'Backup Verified', 'Approved for Formatting', 'Formatted and Available'];
export const cStatus = c => (c && c.status) || 'Available';
export const cardFree = c => ['Available', 'Formatted and Available'].includes(cStatus(c));
/** Files on the card that are not yet safe: anything between the shoot and a verified backup. */
export const holdsUnsafeFiles = c => ['In Use', 'Returned with Files', 'Awaiting Transfer', 'Files Transferred', 'Backup Completed'].includes(cStatus(c));
export const CARD_CLS = { Available: 'c-green', 'Formatted and Available': 'c-green', 'Assigned to Event': 'c-blue', 'In Use': 'c-purple', 'Returned with Files': 'c-red', 'Awaiting Transfer': 'c-red', 'Files Transferred': 'c-amber', 'Backup Completed': 'c-amber', 'Backup Verified': 'c-blue', 'Approved for Formatting': 'c-blue', Lost: 'c-red', Damaged: 'c-red', Retired: 'c-grey' };

/** What the current use is missing before the card may be formatted ([] = safe to format). */
export function formatBlockers(u = {}) {
  const out = [];
  if (!u.primary) out.push('where the files were copied to (main storage)');
  if (!u.backup) out.push('a second backup location');
  if (u.primary && u.backup && String(u.primary).trim().toLowerCase() === String(u.backup).trim().toLowerCase()) out.push('a backup in a different place from the main copy');
  if (!u.verBy) out.push('someone checking that the backup opens and the file count matches');
  return out;
}

/** The next step for a card: { act, label, to, fields } or null. office = admin or secretary (formatting approval). */
export function cardNext(c) {
  const s = cStatus(c);
  const step = {
    Available: ['assign', 'Assign to an event', 'Assigned to Event'],
    'Formatted and Available': ['assign', 'Assign to an event', 'Assigned to Event'],
    'Assigned to Event': ['use', 'Mark in use (shooting)', 'In Use'],
    'In Use': ['back', 'Returned with files', 'Returned with Files'],
    'Returned with Files': ['queue', 'Hand over for transfer', 'Awaiting Transfer'],
    'Awaiting Transfer': ['xfer', 'Files transferred', 'Files Transferred'],
    'Files Transferred': ['backup', 'Backup completed', 'Backup Completed'],
    'Backup Completed': ['verify', 'Backup verified', 'Backup Verified'],
    'Backup Verified': ['approve', 'Approve formatting', 'Approved for Formatting'],
    'Approved for Formatting': ['format', 'Formatted (card is empty again)', 'Formatted and Available'],
  }[s];
  return step ? { act: step[0], label: step[1], to: step[2] } : null;
}

/**
 * Move a card on one step. d = what the step records; by = who; now = ISO time.
 * Returns { patch } or { error } (formatting is refused until the backup is verified and approved).
 */
export function cardAct(c, act, d = {}, { by = '', now = new Date().toISOString(), office = false } = {}) {
  const u = { ...(c.use || {}) }, log = [...(c.log || [])], at = now;
  const say = text => log.push({ at, by, text });
  let to = '';
  if (act === 'assign') { Object.assign(u, { event: d.event || '', job: d.job || '', client: d.client || '', edate: d.edate || '', camera: d.camera || '', who: d.who || '', content: d.content || '', start: at }); to = 'Assigned to Event'; say(`Assigned to ${u.event || 'an event'}${u.who ? ' for ' + u.who : ''}`); }
  else if (act === 'use') { to = 'In Use'; say('In use'); }
  else if (act === 'back') { Object.assign(u, { files: d.files ?? u.files ?? '', range: d.range || u.range || '', backAt: at }); to = 'Returned with Files'; say(`Returned with files${u.files ? ' (' + u.files + ')' : ''}`); }
  else if (act === 'queue') { u.xferBy = d.xferBy || u.xferBy || by; to = 'Awaiting Transfer'; say(`Handed to ${u.xferBy} for transfer`); }
  else if (act === 'xfer') { if (!d.primary) return { error: 'Say where the files were copied to.' }; Object.assign(u, { primary: d.primary, xferAt: d.xferAt || at, xferBy: d.xferBy || u.xferBy || by }); to = 'Files Transferred'; say(`Files copied to ${u.primary}`); }
  else if (act === 'backup') { if (!d.backup) return { error: 'Say where the backup copy is.' }; u.backup = d.backup; u.backupAt = at; to = 'Backup Completed'; say(`Backup made on ${u.backup}`); }
  else if (act === 'verify') {
    if (!d.checked) return { error: 'Open the backup and check the files before ticking it as verified.' };
    if (!u.primary || !u.backup) return { error: 'Record the main copy and the backup first.' };
    Object.assign(u, { verBy: by, verAt: at, verFiles: d.files ?? '' }); to = 'Backup Verified'; say(`Backup checked${d.files !== undefined && d.files !== '' ? ' (' + d.files + ' files)' : ''}`);
  }
  else if (act === 'approve') {
    if (!office) return { error: 'Only the admin or secretary can approve formatting.' };
    const b = formatBlockers(u); if (b.length) return { error: 'Not safe to format yet. Still needed: ' + b.join('; ') + '.' };
    Object.assign(u, { okBy: by, okAt: at }); to = 'Approved for Formatting'; say('Formatting approved');
  }
  else if (act === 'format') {
    if (cStatus(c) !== 'Approved for Formatting' || !u.okBy) return { error: 'This card has not been approved for formatting.' };
    const b = formatBlockers(u); if (b.length) return { error: 'Not safe to format: ' + b.join('; ') + '.' };
    Object.assign(u, { fmtBy: by, fmtAt: at });
    say('Formatted');
    return { patch: { status: 'Formatted and Available', use: {}, history: [...(c.history || []), u], log, uses: (+c.uses || 0) + 1 } };
  }
  else if (act === 'lost' || act === 'damaged') { to = act === 'lost' ? 'Lost' : 'Damaged'; say(to + (d.note ? ': ' + d.note : '')); }
  else return { error: 'Unknown step' };
  return { patch: { status: to, use: u, log } };
}

/** Find cards by event, client, date, card ID, person, camera, file name/range or storage place, in current and past uses. */
export function cardSearch(cards, q, nameOf = () => '') {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return [];
  const out = [];
  for (const c of cards) {
    const uses = [...(c.history || []).map((u, i) => ({ u, past: true, i })), ...(c.use && Object.keys(c.use).length ? [{ u: c.use, past: false }] : [])];
    const own = [c.code, c.brand, c.type, c.capacity, c.label].join(' ').toLowerCase();
    let hitUse = false;
    for (const x of uses) {
      const u = x.u, hay = [u.event, u.client, nameOf(u.client), u.edate, u.who, u.camera, nameOf(u.camera), u.content, u.range, u.primary, u.backup, u.xferBy, u.verBy, u.fmtBy, u.files].join(' ').toLowerCase();
      if (hay.includes(s) || own.includes(s)) { out.push({ c, u, past: x.past }); hitUse = true; }
    }
    if (!hitUse && own.includes(s)) out.push({ c, u: c.use || {}, past: false });
  }
  return out.sort((a, b) => String(b.u.edate || b.u.start || '').localeCompare(String(a.u.edate || a.u.start || '')));
}
