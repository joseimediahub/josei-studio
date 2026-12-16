import { describe, it, expect } from 'vitest';
import { galAct, galAlertNow, selRevision, selBrief, galDigest } from '../src/logic.js';

describe('gallery activity', () => {
  it('logs each activity, and adds repeat looks within 30 minutes to the same line', () => {
    const st = {};
    expect(galAct(st, { t: 'view', vid: 'v1', name: 'Ama', n: 5 }, '2026-12-16T10:00:00Z')).toBe(true);
    expect(galAct(st, { t: 'view', vid: 'v1', name: 'Ama', n: 3 }, '2026-12-16T10:10:00Z')).toBe(false);
    expect(st.act).toHaveLength(1);
    expect(st.act[0].n).toBe(8);
    expect(galAct(st, { t: 'view', vid: 'v1', n: 1 }, '2026-12-16T11:00:00Z')).toBe(true);
    expect(galAct(st, { t: 'dl', vid: 'v1', n: 2 }, '2026-12-16T11:01:00Z')).toBe(true);
    expect(galAct(st, { t: 'dl', vid: 'v1', n: 2 }, '2026-12-16T11:02:00Z')).toBe(true); // downloads always count
    expect(st.act).toHaveLength(4);
  });
  it('alerts by the chosen kinds, and always for a finished selection', () => {
    expect(galAlertNow('selsent', { mode: 'off' })).toBe(true);
    expect(galAlertNow('login', {})).toBe(true);
    expect(galAlertNow('view', {})).toBe(false);
    expect(galAlertNow('view', { types: { view: true } })).toBe(true);
    expect(galAlertNow('login', { mode: 'daily' })).toBe(false);
    expect(galAlertNow('login', { types: { login: false } })).toBe(false);
  });
  it('keeps what changed between selections', () => {
    const r1 = selRevision([], ['a', 'b', 'c']);
    expect(r1).toMatchObject({ n: 3, add: ['a', 'b', 'c'], rem: [] });
    const r2 = selRevision([r1], ['a', 'c', 'd']);
    expect(r2).toMatchObject({ n: 3, add: ['d'], rem: ['b'] });
    expect(selRevision([r1, r2], ['d'])).toMatchObject({ add: [], rem: ['a', 'c'] });
  });
  it('writes the editor brief with comments and file names', () => {
    const t = selBrief({ who: 'Akosua', gallery: 'Mensah wedding', event: 'Wedding, 19 Dec', n: 2, notes: { a: 'brighter please' }, names: [{ id: 'a', n: 'IMG_1.jpg' }, { id: 'b', n: 'IMG_2.jpg' }], rev: 2, link: 'https://x/#gal/1' });
    expect(t).toMatch(/Akosua changed their selection \(revision 2\): 2 photos/);
    expect(t).toMatch(/IMG_1.jpg: brighter please/);
    expect(t).toMatch(/Files:\nIMG_1.jpg\nIMG_2.jpg/);
    expect(t).toMatch(/Open the selection: https:\/\/x\/#gal\/1/);
  });
  it('sums up activity since the last summary', () => {
    const act = [{ t: 'login', name: 'Ama', at: '2026-12-16T09:00:00Z' }, { t: 'dl', name: 'Kofi', at: '2026-12-16T09:30:00Z' }, { t: 'view', name: 'Esi', at: '2026-12-16T09:40:00Z' }, { t: 'selsent', name: 'Ama', at: '2026-12-16T09:50:00Z' }, { t: 'login', name: 'Old', at: '2026-12-15T09:00:00Z' }];
    expect(galDigest([{ title: 'Mensah', act }, { title: 'Quiet', act: [] }], '2026-12-16T08:00:00Z')).toEqual(['Mensah: signed in (Ama); downloaded photos (Kofi)']);
  });
});
