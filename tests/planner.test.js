import { describe, it, expect } from 'vitest';
import { weekendOf, crewOf, busySpan, planClashes, rosterText, dutiesByPerson } from '../src/planner.js';

describe('weekend planner', () => {
  it('finds the coming weekend, or this one from Friday', () => {
    expect(weekendOf('2026-12-16')).toEqual(['2026-12-18', '2026-12-19', '2026-12-20']); // Wednesday
    expect(weekendOf('2026-12-19')).toEqual(['2026-12-18', '2026-12-19', '2026-12-20']); // Saturday
    expect(weekendOf('2026-12-20')[0]).toBe('2026-12-18'); // Sunday
  });
  it('lists the crew once each, livestream team included', () => {
    expect(crewOf({ lead: 'Kofi', asst: 'Ama', live: ['Esi', 'Ama'] })).toEqual([{ name: 'Kofi', role: 'lead' }, { name: 'Ama', role: 'asst' }, { name: 'Esi', role: 'live' }]);
  });
  it('counts the crew busy from reporting time to an hour after the end', () => {
    expect(busySpan({ stime: '10:00', etime: '14:00', plan: { report: '08:00' } })).toEqual([480, 900]);
    expect(busySpan({})).toEqual([0, 1500]);
  });
  it('flags one person or one camera at two events that overlap', () => {
    const a = { id: 'a', sdate: '2026-12-19', stime: '09:00', etime: '13:00', plan: { lead: 'Kofi', gear: ['e1'] } };
    const b = { id: 'b', sdate: '2026-12-19', stime: '12:00', etime: '18:00', plan: { videog: 'Kofi', gear: ['e1', 'e2'] } };
    const c = { id: 'c', sdate: '2026-12-19', stime: '16:00', etime: '18:00', plan: { lead: 'Kofi' } };
    const cl = planClashes([a, b]);
    expect(cl).toContainEqual({ kind: 'staff', who: 'Kofi', a: 'a', b: 'b' });
    expect(cl).toContainEqual({ kind: 'gear', gear: 'e1', a: 'a', b: 'b' });
    expect(planClashes([a, c])).toEqual([]); // morning wedding, evening party: Kofi can do both
    const appt = planClashes([a], [{ id: 'm', date: '2026-12-19', time: '10:00', staff: 'Kofi', status: 'Scheduled' }]);
    expect(appt[0]).toMatchObject({ who: 'Kofi', appt: true });
  });
  it('writes a roster for WhatsApp and each person’s duties', () => {
    const b = { id: 'a', sdate: '2026-12-19', stime: '09:00', loc: 'Bolga', service: 'Wedding', plan: { report: '07:30', lead: 'Kofi', drone: 'Ama', transport: 'Studio car', deliver: '300 photos' } };
    const t = rosterText([{ b, name: 'Mensah wedding', phone: '024', gearNames: ['EQ-001 R6'], map: '' }], { title: 'Weekend duty roster' });
    expect(t).toMatch(/\*Weekend duty roster\*/);
    expect(t).toMatch(/report 07:30/);
    expect(t).toMatch(/Drone pilot: Ama/);
    expect(t).toMatch(/🎒 EQ-001 R6/);
    expect(dutiesByPerson([{ b, name: 'Mensah wedding' }]).Ama[0]).toMatchObject({ role: 'drone', report: '07:30' });
  });
});
