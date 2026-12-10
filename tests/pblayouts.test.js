import { describe, it, expect } from 'vitest';
import { genLayouts, randomLayout, cleanRects, pageRects, layoutOf, fillPage, PB_LAYOUTS } from '../src/logic.js';

const inside = b => b[0] >= -0.01 && b[1] >= -0.01 && b[0] + b[2] <= 100.01 && b[1] + b[3] <= 100.01;
const overlap = (a, b) => a[0] + a[2] > b[0] + 0.01 && b[0] + b[2] > a[0] + 0.01 && a[1] + a[3] > b[1] + 0.01 && b[1] + b[3] > a[1] + 0.01;

describe('layout generator', () => {
  it('works out many different grids for each photo count, inside the page, nothing overlapping', () => {
    for (let n = 1; n <= 9; n++) {
      const L = genLayouts(n, 40);
      expect(L.length).toBeGreaterThan(n === 1 ? 0 : 3);
      const sigs = new Set(L.map(s => JSON.stringify(s)));
      expect(sigs.size).toBe(L.length);
      for (const s of L) {
        expect(s.length).toBe(n);
        s.forEach(b => expect(inside(b)).toBe(true));
        s.forEach((a, i) => s.forEach((b, j) => { if (i < j) expect(overlap(a, b)).toBe(false); }));
      }
    }
  });
  it('makes up a new layout with the right number of boxes, the same one again for the same seed', () => {
    for (let n = 1; n <= 9; n++) for (let seed = 1; seed < 40; seed++) {
      const r = randomLayout(n, seed);
      expect(r.length).toBe(n);
      expect(randomLayout(n, seed)).toEqual(r);
      expect(cleanRects(r).length).toBe(n);
    }
  });
});

describe('drawn layouts', () => {
  it('cleans what comes in: at most 12 boxes, sizes and tilt kept in range', () => {
    expect(cleanRects('x')).toEqual([]);
    const r = cleanRects([[10, 10, 50, 50, 90], ['a', 5, 500, 2], ...Array(20).fill([0, 0, 10, 10])]);
    expect(r.length).toBe(12);
    expect(r[0][4]).toBe(25);
    expect(r[1][2]).toBe(100); expect(r[1][3]).toBe(3);
  });
  it('a drawn grid takes the book spacing (photos stretch to the edge space); a tilted one is kept as drawn', () => {
    const grid = [[10, 10, 38, 80], [52, 10, 38, 80]];
    const R = pageRects('u', { e: 0, g: 0, w: 30, h: 30 }, grid);
    expect(R[0][0]).toBe(0); expect(R[1][0] + R[1][2]).toBe(100); expect(R[0][1]).toBe(0); expect(R[0][3]).toBe(100);
    const tilt = [[10, 10, 40, 40, 5], [50, 50, 40, 40]];
    expect(pageRects('u', { e: 0, g: 0, w: 30, h: 30 }, tilt)).toEqual(cleanRects(tilt));
    expect(layoutOf('u', grid).n).toBe(2);
  });
  it('fills a drawn layout and keeps its boxes on the page', () => {
    const p = fillPage('u', [{ k: 'a', w: 3, h: 2 }, { k: 'b', w: 2, h: 3 }], { w: 30, h: 30 }, '', [[5, 5, 60, 40], [70, 5, 25, 90]]);
    expect(p.l).toBe('u'); expect(p.r.length).toBe(2);
    expect(p.s[0].k).toBe('a'); expect(p.s[1].k).toBe('b'); // wide photo in the wide box, tall in the tall
  });
  it('the free layouts keep their tilt and white space', () => {
    expect(pageRects('tilt2', { e: 0, g: 0, w: 30, h: 30 })).toEqual(PB_LAYOUTS.tilt2.s);
  });
  it('edge to edge spacing makes a grid fill the whole page', () => {
    const R = pageRects('four', { e: 0, g: 0, w: 30, h: 30 });
    expect(Math.min(...R.map(b => b[0]))).toBe(0);
    expect(Math.max(...R.map(b => b[0] + b[2]))).toBe(100);
    expect(Math.max(...R.map(b => b[1] + b[3]))).toBe(100);
  });
});
