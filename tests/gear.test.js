import { describe, it, expect } from 'vitest';
import { gearState, gearFlag, gearConflicts, moveState, checkinPatch, cardCode, cardAct, cardNext, formatBlockers, holdsUnsafeFiles, cardSearch } from '../src/gear.js';

const EQ = [{ id: 'e1', code: 'EQ-001', name: 'Canon R6', cond: 'Good' }, { id: 'e2', code: 'EQ-002', name: 'RF 24-70', cond: 'Good' }, { id: 'e3', code: 'EQ-003', name: 'Old flash', life: 'Retired' }];

describe('equipment', () => {
  it('blocks gear already out, reserved, retired or in repair on overlapping days', () => {
    const checkouts = [{ id: 'c1', equip: 'e1', who: 'Kofi', out: '2026-12-19', due: '2026-12-20', returned: 'No' }];
    const maints = [{ equip: 'e2', status: 'In maintenance', back: '2026-12-25' }];
    const cf = gearConflicts(['e1', 'e2', 'e3'], '2026-12-20', '2026-12-21', { equipment: EQ, checkouts, maints });
    expect(cf.e1).toMatch(/Kofi/);
    expect(cf.e2).toMatch(/maintenance/);
    expect(cf.e3).toBe('retired');
    expect(gearConflicts(['e1'], '2026-12-22', '2026-12-23', { equipment: EQ, checkouts })).toEqual({});
  });
  it('shows gear reserved a day or two ahead', () => {
    const s = gearState(EQ[0], [{ equip: 'e1', who: 'Ama', out: '2026-12-18', due: '2026-12-19', returned: 'No' }], '2026-12-17');
    expect(s.state).toBe('reserved'); expect(s.free).toBe(true);
  });
  it('keeps an item missing until found, and damaged until a repair is logged', () => {
    const lost = [{ id: 'c1', equip: 'e1', out: '2026-12-10', due: '2026-12-11', ...checkinPatch('missing', { at: '2026-12-11T10:00:00Z' }) }];
    expect(gearState(EQ[0], lost, '2026-12-16').state).toBe('missing');
    expect(gearConflicts(['e1'], '2026-12-20', '2026-12-21', { equipment: EQ, checkouts: lost }).e1).toBe('missing');
    const found = [{ ...lost[0], lost: 'Found', returned: 'Yes', retdate: '2026-12-12' }];
    expect(gearState(EQ[0], found, '2026-12-16').state).toBe('free');
    const hurt = [{ id: 'c2', equip: 'e2', out: '2026-12-10', due: '2026-12-11', ...checkinPatch('damaged', { cond: 'Good', at: '2026-12-11T10:00:00Z' }) }];
    expect(hurt[0].retcond).toBe('Needs Repair');
    expect(gearState(EQ[1], hurt, '2026-12-16').label).toBe('Damaged');
    expect(gearFlag('e2', hurt, [{ equip: 'e2', date: '2026-12-12', status: 'Done' }])).toBe(null);
  });
  it('tracks a job’s gear through a partial return', () => {
    const mv = { id: 'm1', out: '2026-12-16' };
    const rows = [{ move: 'm1', equip: 'e1', out: '2026-12-16', due: '2026-12-17', returned: 'Yes' }, { move: 'm1', equip: 'e2', out: '2026-12-16', due: '2026-12-17', returned: 'No' }];
    expect(moveState(mv, rows, '2026-12-17')).toBe('Partly returned');
    expect(moveState(mv, rows, '2026-12-18')).toBe('Overdue');
    expect(moveState(mv, [rows[0], { ...rows[1], lost: 'Yes' }], '2026-12-18')).toBe('Closed with missing items');
  });
});

describe('memory cards', () => {
  it('numbers cards by type', () => {
    expect(cardCode('SD', [{ code: 'SD-001' }, { code: 'MICROSD-004' }])).toBe('SD-002');
    expect(cardCode('CFexpress', [])).toBe('CFEXPRESS-001');
  });
  const walk = () => {
    let c = { id: 'k1', code: 'SD-001', status: 'Available' };
    const step = (act, d = {}, o = {}) => { const r = cardAct(c, act, d, { by: 'Ama', now: '2026-12-16T10:00:00Z', ...o }); if (r.error) throw new Error(r.error); c = { ...c, ...r.patch }; return c; };
    return { get: () => c, step };
  };
  it('will not let a card be formatted until both copies exist and the backup is checked and approved', () => {
    const w = walk();
    w.step('assign', { event: 'Mensah wedding', who: 'Kofi', edate: '2026-12-12' });
    w.step('use'); w.step('back', { files: 812, range: 'IMG_1001 to IMG_1812' });
    expect(holdsUnsafeFiles(w.get())).toBe(true);
    expect(cardAct(w.get(), 'approve', {}, { office: true }).error).toMatch(/Not safe/);
    expect(cardAct(w.get(), 'format', {}).error).toMatch(/not been approved/);
    w.step('queue', { xferBy: 'Ama' }); w.step('xfer', { primary: 'Studio PC D:' });
    expect(cardAct(w.get(), 'backup', { backup: '' }).error).toBeTruthy();
    w.step('backup', { backup: 'Backup HDD 2' });
    expect(cardAct(w.get(), 'verify', { checked: false }).error).toMatch(/check/);
    w.step('verify', { checked: true, files: 812 });
    expect(holdsUnsafeFiles(w.get())).toBe(false);
    expect(cardAct(w.get(), 'approve', {}, { office: false }).error).toMatch(/admin or secretary/);
    w.step('approve', {}, { office: true });
    expect(cardNext(w.get()).act).toBe('format');
    w.step('format');
    const c = w.get();
    expect(c.status).toBe('Formatted and Available');
    expect(c.use).toEqual({});
    expect(c.history[0]).toMatchObject({ event: 'Mensah wedding', primary: 'Studio PC D:', backup: 'Backup HDD 2', verBy: 'Ama', fmtBy: 'Ama', files: 812 });
  });
  it('refuses a backup in the same place as the main copy', () => {
    expect(formatBlockers({ primary: 'Studio PC', backup: 'studio pc', verBy: 'Ama' })[0]).toMatch(/different place/);
  });
  it('finds an old shoot by client, date, drive or file name, even after formatting', () => {
    const cards = [{ id: 'k1', code: 'SD-001', history: [{ event: 'Mensah wedding', client: 'c9', edate: '2026-09-14', who: 'Kofi', primary: 'Studio PC D:', backup: 'Backup HDD 2', range: 'C0001 to C0140' }], use: {} },
      { id: 'k2', code: 'SD-002', use: { event: 'Asante birthday', edate: '2026-12-10' } }];
    const name = id => (id === 'c9' ? 'Akosua Mensah' : '');
    expect(cardSearch(cards, 'akosua', name).map(h => h.c.code)).toEqual(['SD-001']);
    expect(cardSearch(cards, '2026-09', name)[0].past).toBe(true);
    expect(cardSearch(cards, 'HDD 2', name).length).toBe(1);
    expect(cardSearch(cards, 'C0100', name).length).toBe(0);
    expect(cardSearch(cards, 'C0001', name).length).toBe(1);
    expect(cardSearch(cards, 'sd-002', name)[0].u.event).toBe('Asante birthday');
  });
});
