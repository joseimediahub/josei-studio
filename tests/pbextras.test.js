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
