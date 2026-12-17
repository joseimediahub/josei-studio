import { describe, it, expect } from 'vitest';
import { STAFF_ROLES, PERM_AREAS, KIND_AREA, roleOf, roleNames, permLevel } from '../src/logic.js';
import { canRead, canWrite, seesMoney } from '../src/model.js';

describe('roles and permissions', () => {
  it('has the 13 roles from the spec, each with a level for every area', () => {
    expect(STAFF_ROLES.map(r => r[0])).toEqual(['Super Administrator', 'Administrator', 'Studio Manager', 'Secretary', 'Accountant', 'Photographer', 'Videographer', 'Drone Pilot', 'Photo Editor', 'Video Editor', 'Graphic Designer', 'Equipment Manager', 'Freelancer']);
    for (const [, base, p] of STAFF_ROLES) {
      expect(['admin', 'secretary', 'staff']).toContain(base);
      for (const [k] of PERM_AREAS) expect(['edit', 'view', 'none']).toContain(p[k]);
    }
  });
  it('people without a role keep the old rules', () => {
    expect(canRead('staff', 'payment', {})).toBe(false);
    expect(canWrite('staff', 'job', false, {})).toBe(true);
    expect(canWrite('staff', 'client', true, {})).toBe(true);
    expect(seesMoney('secretary', {})).toBe(true);
    expect(permLevel({ access: 'staff', perms: {} }, 'money')).toBe(null);
  });
  it('a role decides what can be seen and changed', () => {
    const acc = roleOf('Accountant')[2], fr = roleOf('Freelancer')[2], eq = roleOf('Equipment Manager')[2];
    expect(seesMoney('secretary', acc)).toBe(true);
    expect(canWrite('secretary', 'payment', false, acc)).toBe(true);
    expect(canWrite('secretary', 'booking', false, acc)).toBe(false);
    expect(canRead('secretary', 'booking', acc)).toBe(true);
    expect(seesMoney('staff', fr)).toBe(false);
    expect(canRead('staff', 'gallery', fr)).toBe(false);
    expect(canWrite('staff', 'card', false, fr)).toBe(true);
    expect(canRead('staff', 'client', eq)).toBe(false);
    expect(canWrite('staff', 'equipment', true, eq)).toBe(true);
    // tasks and notifications are not in any area: everyone keeps them
    expect(canWrite('staff', 'task', false, fr)).toBe(true);
    expect(canWrite('staff', 'notif', true, eq)).toBe(true);
  });
  it('a change for one person overrides the role', () => {
    const p = { ...roleOf('Photographer')[2], money: 'view' };
    expect(seesMoney('staff', p)).toBe(true);
    expect(canWrite('staff', 'payment', true, p)).toBe(false);
  });
  it('admins always can', () => {
    expect(canWrite('admin', 'rate', true, { rates: 'none' })).toBe(true);
    expect(permLevel({ access: 'admin', perms: {} }, 'audit')).toBe('edit');
  });
  it('the database maps kinds to the same areas', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync('supabase/migrations/20261218090000_sequences.sql', 'utf8');
    const block = sql.slice(sql.indexOf('studio_area(k text)'), sql.indexOf('else null end'));
    for (const [kind, area] of Object.entries(KIND_AREA)) {
      const line = block.split('\n').find(l => new RegExp(`'${kind}'`).test(l));
      expect(line, kind).toBeTruthy();
      expect(line, kind).toContain(`then '${area}'`);
    }
  });
  it('several roles together give the most any of them allows', () => {
    const r = roleOf('Photographer, Videographer, Photo Editor, Drone Pilot');
    expect(r[1]).toBe('staff');
    expect(r[2].gear).toBe('edit');
    expect(r[2].jobs).toBe('edit');
    expect(r[2].money).toBe('none');
    expect(roleNames(r[0])).toEqual(['Photographer', 'Videographer', 'Photo Editor', 'Drone Pilot']);
    const mix = roleOf('Accountant, Graphic Designer');
    expect(mix[1]).toBe('secretary');
    expect(mix[2].money).toBe('edit');
    expect(mix[2].marketing).toBe('edit');
    expect(mix[2].cards).toBe('view');
    expect(roleOf('Photographer')).toBe(STAFF_ROLES.find(x => x[0] === 'Photographer'));
    expect(roleOf('Creative Director')).toBe(null);
    expect(roleOf('')).toBe(null);
  });
});
