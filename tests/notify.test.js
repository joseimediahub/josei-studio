import { describe, it, expect } from 'vitest';
import { notifCat, notifWants, inQuiet, workFor } from '../src/logic.js';

describe('notifications', () => {
  it('sorts notices into kinds', () => {
    expect(notifCat('task')).toBe('tasks');
    expect(notifCat('gsel')).toBe('gallery');
    expect(notifCat('daily')).toBe('summaries');
    expect(notifCat('lead')).toBe('leads');
  });
  it('phone on by default, email only for summaries and selections, unless the person chose', () => {
    expect(notifWants({}, 'push', 'tasks')).toBe(true);
    expect(notifWants({}, 'email', 'tasks')).toBe(false);
    expect(notifWants({}, 'email', 'summaries')).toBe(true);
    expect(notifWants({ push: { tasks: false } }, 'push', 'tasks')).toBe(false);
    expect(notifWants({ email: { leads: true } }, 'email', 'leads')).toBe(true);
  });
  it('knows quiet hours, also across midnight', () => {
    expect(inQuiet({ quiet: ['22:00', '06:00'] }, '23:30')).toBe(true);
    expect(inQuiet({ quiet: ['22:00', '06:00'] }, '05:59')).toBe(true);
    expect(inQuiet({ quiet: ['22:00', '06:00'] }, '12:00')).toBe(false);
    expect(inQuiet({ quiet: ['13:00', '14:00'] }, '13:30')).toBe(true);
    expect(inQuiet({}, '23:00')).toBe(false);
  });
  it("lists one person's day: events, overdue and due tasks, gear to bring back", () => {
    const data = {
      tasks: [{ who: 'Ama', title: 'Edit Mensah', due: '2026-12-18', status: 'In Progress' }, { who: 'Kofi', team: ['Ama'], title: 'Backup', due: '2026-12-16', status: 'Assigned' }, { who: 'Ama', title: 'Done one', due: '2026-12-18', status: 'Completed' }],
      bookings: [{ id: 'b1', client: 'c1', service: 'Wedding', sdate: '2026-12-18', stime: '10:00', loc: 'Bolga', plan: { report: '08:00', drone: 'Ama' } }, { id: 'b2', sdate: '2026-12-18', plan: { lead: 'Kofi' } }],
      jobs: [], checkouts: [{ who: 'Ama', code: 'EQ-001 R6', due: '2026-12-18', returned: 'No' }],
      clientName: id => (id === 'c1' ? 'Akosua' : ''),
    };
    const w = workFor('Ama', '2026-12-18', '2026-12-18', data);
    expect(w.n).toBe(4);
    expect(w.lines[0]).toBe('📅 Akosua · Wedding, report 08:00, Bolga');
    expect(w.lines[1]).toMatch(/Overdue since .*: Backup/);
    expect(w.lines[2]).toBe('✅ Due today: Edit Mensah');
    expect(w.lines[3]).toBe('🎒 Bring back EQ-001 R6 today');
    expect(workFor('Esi', '2026-12-18', '2026-12-18', data).n).toBe(0);
    expect(workFor('Ama', '2026-12-14', '2026-12-20', data).lines.some(l => l.startsWith('📅 Fri 18 Dec'))).toBe(true);
  });
});
