import { describe, it, expect } from 'vitest';
import { parseCases, casesText, parseSpeeds, speedsText, albumPrice } from '../src/logic.js';

const A = { price: 550, pages: 60, extra: 12 };
describe('Book cases and faster turnaround', () => {
  it('reads and writes the settings lists', () => {
    const k = parseCases('Regular book case | 45 | A black slide-in case\nCustom case | 95');
    expect(k).toHaveLength(2); expect(k[0]).toMatchObject({ name: 'Regular book case', price: 45, desc: 'A black slide-in case' });
    expect(parseCases(casesText(k))).toEqual(k);
    const s = parseSpeeds('Express | 2 | 250 | Ready in 48 hours\nSuper express | 1 | x2');
    expect(s[0]).toMatchObject({ days: '2', add: 250, mult: 0 }); expect(s[1]).toMatchObject({ days: '1', add: 0, mult: 2 });
    expect(parseSpeeds(speedsText(s))).toEqual(s);
  });
  it('prices them with the book', () => {
    const [k] = parseCases('Case | 45'), [ex, sx] = parseSpeeds('Express | 2 | 250\nSuper | 1 | x2');
    expect(albumPrice(A, null, 60, 1).one).toBe(550);
    expect(albumPrice(A, null, 60, 1, { speed: ex })).toMatchObject({ book: 550, fast: 250, box: 0, one: 800 });
    // double the book (with its extra pages and cover), the case on top; times copies
    const p = albumPrice(A, { price: 50 }, 62, 2, { speed: sx, case: k });
    expect(p).toMatchObject({ book: 612, fast: 612, box: 45, one: 1269, total: 2538 });
  });
});

import { leadTime, readyWindow } from '../src/logic.js';
describe('Ready times', () => {
  it('understands days and weeks', () => {
    expect(leadTime('5-7')).toEqual({ from: 5, to: 7, words: '5 to 7 working days' });
    expect(leadTime('2-3 Weeks (excluding holidays)')).toEqual({ from: 12, to: 18, words: '2 to 3 weeks' });
    expect(leadTime('1')).toEqual({ from: 1, to: 1, words: '1 working day' });
    expect(leadTime('')).toBe(null);
  });
  it('promises dates weeks away when the studio works in weeks', () => {
    // Monday 7 Dec 2026: 12 working days (Mon to Sat) later is Monday 21 Dec
    expect(readyWindow('2-3 weeks', '2026-12-07')).toEqual({ from: '2026-12-21', to: '2026-12-28' });
    expect(readyWindow('5-7', '2026-12-07')).toEqual({ from: '2026-12-12', to: '2026-12-15' });
  });
});
