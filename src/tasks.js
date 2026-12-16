// Tasks for the team: who is on a task, where it stands (overdue is worked out, never saved),
// the start/pause timer, the steps a task goes through, and who gets told when something changes.
import { okDate, todayISO } from './logic.js';

export const TASK_FLOW = ['Assigned', 'Acknowledged', 'In Progress', 'Paused', 'Awaiting Approval', 'Needs Correction', 'Completed', 'Cancelled'];
// words used before this upgrade, read as the new ones
const OLD = { 'Not Started': 'Assigned', Waiting: 'Paused', Delivered: 'Completed' };
export const tStatus = x => OLD[x && x.status] || (x && x.status) || 'Assigned';
export const taskDone = x => ['Completed', 'Cancelled'].includes(tStatus(x));
export const taskLabel = x => (x && (x.title || x.task)) || 'Task';

/** Everyone on the task: the lead first, then the others, no repeats. */
export const people = x => [...new Set([x && x.who, ...((x && Array.isArray(x.team)) ? x.team : [])].filter(Boolean))];
export const isMine = (x, name) => !!name && people(x).includes(name);

/** Local time as 'YYYY-MM-DDTHH:MM' (the studio runs on Accra time, GMT all year). */
export const localNow = (d = new Date()) => `${todayISO()}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export function isOverdue(x, now = localNow()) {
  if (taskDone(x) || !okDate(x.due)) return false;
  const day = now.slice(0, 10);
  if (x.due < day) return true;
  return x.due === day && !!x.dtime && String(x.dtime).slice(0, 5) < now.slice(11, 16);
}
/** What to show: the saved status, or Overdue when the due time has passed. */
export const shownStatus = (x, now) => (isOverdue(x, now) ? 'Overdue' : tStatus(x));
export const TASK_CLS = { Assigned: 'c-blue', Acknowledged: 'c-blue', 'In Progress': 'c-purple', Paused: 'c-amber', 'Awaiting Approval': 'c-amber', 'Needs Correction': 'c-red', Completed: 'c-green', Cancelled: 'c-grey', Overdue: 'c-red' };

/* ---------- time worked ---------- */
export function worked(x, nowMs = Date.now()) {
  const t = (x && x.timer) || {};
  return Math.max(0, Math.round((+t.secs || 0) + (t.from ? (nowMs - Date.parse(t.from)) / 1000 : 0)));
}
export const hm = secs => { const m = Math.round(secs / 60), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
const stopTimer = (x, nowIso) => ({ from: '', secs: worked(x, Date.parse(nowIso)) });

/* ---------- steps ---------- */
/** Which buttons a person gets on a task. office = admin or secretary. */
export function taskActions(x, name, office) {
  const s = tStatus(x), mine = isMine(x, name), out = [];
  if (s === 'Completed' || s === 'Cancelled') return office ? ['reopen'] : [];
  if (mine) {
    if (s === 'Assigned') out.push('ack');
    if (['Assigned', 'Acknowledged', 'Needs Correction'].includes(s)) out.push('start');
    if (s === 'Paused') out.push('resume');
    if (s === 'In Progress') out.push('pause');
    if (['In Progress', 'Paused', 'Acknowledged', 'Needs Correction'].includes(s)) out.push(x.approve === 'Yes' ? 'submit' : 'complete');
  }
  if (office) {
    if (s === 'Awaiting Approval') out.push('approve', 'correct');
    else if (!mine || x.approve !== 'Yes') { if (!out.includes('complete')) out.push('complete'); }
    out.push('cancel');
  }
  return out;
}
export const ACT_LABEL = { ack: 'Got it', start: 'Start', resume: 'Resume', pause: 'Pause', submit: 'Send for approval', complete: 'Mark complete', approve: 'Approve', correct: 'Ask for corrections', cancel: 'Cancel task', reopen: 'Reopen' };

/** The change a step makes to a task. now = ISO time; note = the corrections asked for. */
export function taskAct(x, act, { by = '', now = new Date().toISOString(), note = '' } = {}) {
  const day = now.slice(0, 10), log = [...(x.log || [])], p = {};
  const say = text => log.push({ at: now, by, text });
  if (act === 'ack') { p.status = 'Acknowledged'; p.ack = { ...(x.ack || {}), [by]: now }; say('Acknowledged'); }
  if (act === 'start' || act === 'resume') { p.status = 'In Progress'; p.timer = { secs: worked(x, Date.parse(now)), from: now }; if (!x.started) p.started = day; if (x.ack && !x.ack[by] && by) p.ack = { ...x.ack, [by]: now }; say(act === 'start' ? 'Started' : 'Carried on'); }
  if (act === 'pause') { p.status = 'Paused'; p.timer = stopTimer(x, now); say('Paused'); }
  if (act === 'submit') { p.status = 'Awaiting Approval'; p.timer = stopTimer(x, now); p.progress = 100; p.sent = now; say('Sent for approval'); }
  if (act === 'complete' || act === 'approve') { p.status = 'Completed'; p.timer = stopTimer(x, now); p.progress = 100; p.done = day; if (act === 'approve') p.okby = by; say(act === 'approve' ? 'Approved' : 'Completed'); }
  if (act === 'correct') { p.status = 'Needs Correction'; p.fix = note; say('Corrections asked' + (note ? ': ' + note : '')); }
  if (act === 'cancel') { p.status = 'Cancelled'; p.timer = stopTimer(x, now); say('Cancelled'); }
  if (act === 'reopen') { p.status = 'Assigned'; p.done = ''; say('Reopened'); }
  p.log = log;
  return p;
}
export function addComment(x, { by, text, now = new Date().toISOString() }) {
  return { comments: [...(x.comments || []), { at: now, by, text: String(text).trim() }] };
}

/* ---------- who gets told ---------- */
const STEP_NEWS = {
  Acknowledged: (l, by) => [`${by} has seen: ${l}`],
  'In Progress': (l, by) => [`${by} started: ${l}`],
  Paused: (l, by) => [`${by} paused: ${l}`],
  'Awaiting Approval': l => [`Ready for approval: ${l}`],
  'Needs Correction': (l, by, x) => [`Corrections needed: ${l}`, x.fix || ''],
  Completed: (l, by) => [`Done: ${l}`, by ? `Marked complete by ${by}` : ''],
  Cancelled: (l, by) => [`Cancelled: ${l}`, by ? `By ${by}` : ''],
  Assigned: (l, by) => [`Reopened: ${l}`, by ? `By ${by}` : ''],
};
/**
 * The notifications a change to a task should send: [{to, title, body}].
 * prev = the task before (null when new), by = who made the change, office = admin and secretary names.
 */
export function taskNotices(prev, x, by, office = []) {
  const out = [], l = taskLabel(x), now = people(x), before = prev ? people(prev) : [];
  const send = (names, title, body = '') => [...new Set(names)].filter(n => n && n !== by).forEach(to => out.push({ to, title, body }));
  const dueTxt = okDate(x.due) ? `Due ${new Date(x.due + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}${x.dtime ? ' ' + String(x.dtime).slice(0, 5) : ''}` : '';
  const added = now.filter(n => !before.includes(n));
  send(added, `New task for you: ${l}`, [by && `From ${by}`, dueTxt, x.prio && x.prio !== 'Normal' ? x.prio + ' priority' : ''].filter(Boolean).join(' · '));
  if (prev) {
    send(before.filter(n => !now.includes(n)), `Taken off a task: ${l}`, by ? `Changed by ${by}` : '');
    const stay = now.filter(n => before.includes(n));
    if ((prev.due || '') !== (x.due || '') || (prev.dtime || '') !== (x.dtime || '')) send(stay, `New due date: ${l}`, dueTxt || 'No due date now');
    if (tStatus(prev) !== tStatus(x) && STEP_NEWS[tStatus(x)]) {
      const [title, body = ''] = STEP_NEWS[tStatus(x)](l, by, x);
      const to = [...now, x.by, ...(tStatus(x) === 'Awaiting Approval' ? office : [])];
      send(to, title, body);
    }
    const old = (prev.comments || []).length;
    (x.comments || []).slice(old).forEach(c => send([...now, x.by].filter(n => n !== c.by), `${c.by || 'Someone'} commented on ${l}`, c.text));
  }
  return out;
}
