import { describe, it, expect } from 'vitest';
import { tStatus, taskDone, people, isMine, isOverdue, shownStatus, worked, taskActions, taskAct, addComment, taskNotices } from '../src/tasks.js';

const T = (o = {}) => ({ id: 't1', task: 'Photo Editing', title: 'Edit the Mensah wedding', who: 'Ama', team: ['Kofi'], by: 'George', due: '2026-12-20', ...o });

describe('task status', () => {
  it('reads the old words as the new ones', () => {
    expect(tStatus({ status: 'Not Started' })).toBe('Assigned');
    expect(tStatus({ status: 'Delivered' })).toBe('Completed');
    expect(taskDone({ status: 'Delivered' })).toBe(true);
    expect(tStatus({})).toBe('Assigned');
  });
  it('lists everyone on a task once', () => {
    expect(people(T({ team: ['Kofi', 'Ama'] }))).toEqual(['Ama', 'Kofi']);
    expect(isMine(T(), 'Kofi')).toBe(true);
    expect(isMine(T(), 'Esi')).toBe(false);
  });
  it('is overdue after the due day, or after the due time on the day', () => {
    expect(isOverdue(T({ due: '2026-12-15' }), '2026-12-16T09:00')).toBe(true);
    expect(isOverdue(T({ due: '2026-12-16' }), '2026-12-16T09:00')).toBe(false);
    expect(isOverdue(T({ due: '2026-12-16', dtime: '08:30' }), '2026-12-16T09:00')).toBe(true);
    expect(isOverdue(T({ due: '2026-12-15', status: 'Completed' }), '2026-12-16T09:00')).toBe(false);
    expect(shownStatus(T({ due: '2026-12-15', status: 'In Progress' }), '2026-12-16T09:00')).toBe('Overdue');
  });
});

describe('task steps', () => {
  it('times the work across a pause', () => {
    let x = T();
    x = { ...x, ...taskAct(x, 'start', { by: 'Ama', now: '2026-12-16T09:00:00Z' }) };
    expect(x.status).toBe('In Progress'); expect(x.started).toBe('2026-12-16');
    x = { ...x, ...taskAct(x, 'pause', { by: 'Ama', now: '2026-12-16T10:30:00Z' }) };
    expect(worked(x)).toBe(5400);
    x = { ...x, ...taskAct(x, 'resume', { by: 'Ama', now: '2026-12-16T11:00:00Z' }) };
    expect(worked(x, Date.parse('2026-12-16T11:30:00Z'))).toBe(7200);
    x = { ...x, ...taskAct(x, 'complete', { by: 'Ama', now: '2026-12-16T12:00:00Z' }) };
    expect(x.status).toBe('Completed'); expect(worked(x)).toBe(9000); expect(x.progress).toBe(100);
    expect(x.log.map(l => l.text)).toEqual(['Started', 'Paused', 'Carried on', 'Completed']);
  });
  it('sends a task needing approval to the office, who approve or ask for corrections', () => {
    const x = T({ approve: 'Yes', status: 'In Progress' });
    expect(taskActions(x, 'Ama', false)).toContain('submit');
    expect(taskActions(x, 'Ama', false)).not.toContain('complete');
    const sent = { ...x, ...taskAct(x, 'submit', { by: 'Ama' }) };
    expect(taskActions(sent, 'George', true)).toEqual(expect.arrayContaining(['approve', 'correct']));
    expect(taskActions(sent, 'Ama', false)).toEqual([]);
    const back = { ...sent, ...taskAct(sent, 'correct', { by: 'George', note: 'Brighten photo 12' }) };
    expect(back.status).toBe('Needs Correction'); expect(back.fix).toBe('Brighten photo 12');
  });
  it('gives no buttons to someone not on the task', () => {
    expect(taskActions(T(), 'Esi', false)).toEqual([]);
  });
});

describe('who is told', () => {
  it('tells everyone given a new task except the person who gave it', () => {
    const n = taskNotices(null, T({ who: 'George', team: ['Ama'] }), 'George');
    expect(n.map(x => x.to)).toEqual(['Ama']);
    expect(n[0].title).toMatch(/New task for you/);
  });
  it('tells the old and new person when a task is moved', () => {
    const n = taskNotices(T({ team: [] }), T({ who: 'Esi', team: [] }), 'George');
    expect(n.find(x => x.to === 'Esi').title).toMatch(/New task/);
    expect(n.find(x => x.to === 'Ama').title).toMatch(/Taken off/);
  });
  it('tells whoever gave the task, and the office, when it is ready for approval', () => {
    const prev = T({ status: 'In Progress' });
    const n = taskNotices(prev, { ...prev, status: 'Awaiting Approval' }, 'Ama', ['George', 'Abena']);
    expect(n.map(x => x.to).sort()).toEqual(['Abena', 'George', 'Kofi']);
  });
  it('tells the others about a comment', () => {
    const prev = T();
    const n = taskNotices(prev, { ...prev, ...addComment(prev, { by: 'Kofi', text: 'Which album style?' }) }, 'Kofi');
    expect(n.map(x => x.to).sort()).toEqual(['Ama', 'George']);
    expect(n[0].body).toBe('Which album style?');
  });
  it('says nothing when nothing that matters changed', () => {
    expect(taskNotices(T(), T({ notes: 'x' }), 'George')).toEqual([]);
  });
});
