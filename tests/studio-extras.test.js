import { describe, it, expect } from 'vitest';
import { makeSchedule, scheduleState, couponCheck, findCoupon, couponKey } from '../src/logic.js';
import { fillContract } from '../src/model.js';

const T = '2026-12-08';

describe('payment schedules', () => {
  it('splits a total into a deposit and equal instalments, the last one taking the rounding', () => {
    const s = makeSchedule({ total: 1000, depp: 0.3, count: 3, first: '2027-01-01', gap: 30, today: T });
    expect(s).toEqual([
      { label: 'Deposit', due: T, amount: 300 },
      { label: 'Instalment 1', due: '2027-01-01', amount: 233 },
      { label: 'Instalment 2', due: '2027-01-31', amount: 233 },
      { label: 'Instalment 3', due: '2027-03-02', amount: 234 },
    ]);
    expect(s.reduce((t, r) => t + r.amount, 0)).toBe(1000);
  });
  it('one instalment is called the balance; no deposit when 0%', () => {
    expect(makeSchedule({ total: 500, depp: 0, count: 1, first: '2026-12-20', today: T })).toEqual([{ label: 'Balance', due: '2026-12-20', amount: 500 }]);
  });
  it('counts money received against instalments in date order', () => {
    const sched = [{ label: 'Balance', due: '2026-12-10', amount: 500 }, { label: 'Deposit', due: '2026-12-01', amount: 300 }, { label: 'Final', due: '2027-01-30', amount: 200 }];
    const r = scheduleState(sched, 400, T, 3);
    expect(r.map(x => [x.label, x.paid, x.owe, x.state])).toEqual([['Deposit', 300, 0, 'paid'], ['Balance', 100, 400, 'soon'], ['Final', 0, 200, 'upcoming']]);
    expect(scheduleState(sched, 0, T)[0].state).toBe('overdue');
    expect(scheduleState([{ label: 'X', due: T, amount: 10 }], 0, T)[0].state).toBe('today');
  });
});

describe('coupons', () => {
  const list = [{ ccode: 'xmas10', type: 'pct', value: 10, where: 'all', active: 'Yes' }, { ccode: 'PRINT50', type: 'amt', value: 50, where: 'prints', min: 100, max: 2, uses: 1, expires: '2026-12-31' }];
  it('finds codes whatever the case or spaces', () => {
    expect(couponKey(' xmas 10 ')).toBe('XMAS10');
    expect(findCoupon(list, 'Xmas10')).toBe(list[0]);
    expect(findCoupon(list, '')).toBe(null);
  });
  it('works out the discount', () => {
    expect(couponCheck(list[0], { amount: 850, where: 'booking', today: T })).toMatchObject({ ok: true, off: 85 });
    expect(couponCheck(list[1], { amount: 120, where: 'prints', today: T })).toMatchObject({ ok: true, off: 50 });
    expect(couponCheck(list[1], { amount: 30, where: 'prints', today: T }).ok).toBe(false); // under the minimum
  });
  it('refuses codes that are off, expired, used up or for the other place', () => {
    expect(couponCheck(list[1], { amount: 500, where: 'booking', today: T }).msg).toMatch(/prints/);
    expect(couponCheck(list[1], { amount: 500, where: 'prints', today: '2027-01-02' }).msg).toMatch(/expired/);
    expect(couponCheck({ ...list[1], uses: 2 }, { amount: 500, where: 'prints', today: T }).msg).toMatch(/used up/);
    expect(couponCheck({ ...list[0], active: 'No' }, { amount: 500, where: 'prints', today: T }).ok).toBe(false);
    expect(couponCheck(null, { amount: 500, where: 'prints', today: T }).ok).toBe(false);
  });
  it('never takes off more than the total', () => {
    expect(couponCheck({ ccode: 'BIG', type: 'amt', value: 900 }, { amount: 300, where: 'booking', today: T }).off).toBe(300);
  });
});

describe('contracts', () => {
  it('fills the placeholders from the booking', () => {
    const t = fillContract('Between {business} and {client} for {service} on {date}. Total {total}, deposit {deposit}. {unknown}', {
      business: 'jOsei Media Hub', client: 'Ama Mensah', service: 'Wedding', date: '20 December 2026', total: 'GH₵ 5,000', deposit: 'GH₵ 3,500' });
    expect(t).toBe('Between jOsei Media Hub and Ama Mensah for Wedding on 20 December 2026. Total GH₵ 5,000, deposit GH₵ 3,500. {unknown}');
  });
  it('keeps line breaks and paragraphs', () => {
    expect(fillContract('A {client}\n\nB', { client: 'X' })).toBe('A X\n\nB');
  });
});

import { parseBooks, booksText, bookPrice } from '../src/logic.js';
describe('photobooks', () => {
  const books = parseBooks('Classic 8x8 | 600 | 30 | 15 | Hard cover\nMini 6x6 | 250 | 20\nbad line | x\n');
  it('reads the price list, skipping lines without a price', () => {
    expect(books.map(b => [b.name, b.price, b.inc, b.extra, b.desc])).toEqual([['Classic 8x8', 600, 30, 15, 'Hard cover'], ['Mini 6x6', 250, 20, 0, '']]);
    expect(parseBooks(booksText(books))).toEqual(books);
  });
  it('charges extra photos over the included number, or refuses them when there is no extra price', () => {
    expect(bookPrice(books[0], 25)).toMatchObject({ ok: true, total: 600, over: 0 });
    expect(bookPrice(books[0], 34)).toMatchObject({ ok: true, total: 660, over: 4 });
    expect(bookPrice(books[1], 21)).toMatchObject({ ok: false, over: 1 });
    expect(bookPrice(books[1], 0).ok).toBe(false);
    expect(bookPrice(null, 3).ok).toBe(false);
  });
});

import { parseFrames, framesText, framePrice, sizeInches, printDpi } from '../src/logic.js';
describe('frames', () => {
  const fr = parseFrames('Classic black | frame | black | 5x7 A5: 86, 8x12 A4: 151, 24x36: 857 | Solid wood\nGallery | mat | #f4f2ee | 12x16 A3: 300\nCanvas | canvas | white | bad, 16x20 A2: 280\nNo sizes | frame | black | \n');
  it('reads frames with their sizes and prices, skipping bad sizes and frames with none', () => {
    expect(fr.map(f => [f.name, f.style, f.colour, f.sizes.length])).toEqual([['Classic black', 'frame', 'black', 3], ['Gallery', 'mat', '#f4f2ee', 1], ['Canvas', 'canvas', 'white', 1]]);
    expect(fr[0].sizes[1]).toEqual({ label: '8x12 A4', price: 151 });
    expect(parseFrames(framesText(fr))).toEqual(fr);
  });
  it('prices by size and quantity, and reads inches from size names', () => {
    expect(framePrice(fr[0], '8x12 A4', 2)).toBe(302);
    expect(framePrice(fr[0], '9x9', 1)).toBe(0);
    expect(sizeInches('12 × 8 A4')).toEqual({ w: 8, h: 12 });
    expect(sizeInches('A4')).toBe(null);
  });
  it('works out print sharpness from the photo size, print size and zoom', () => {
    expect(printDpi(3600, 2400, 12, 8)).toBe(300);
    expect(printDpi(3600, 2400, 12, 8, 2)).toBe(150);
    expect(printDpi(1200, 1200, 8, 12)).toBe(100); // square photo in a tall frame: the height decides
  });
});

import { parseAlbums, albumsText, parseCovers, coversText, albumPrice, autoBuild, PB_LAYOUTS, slotDpi, layoutFit, bestLayouts, pageCounts, spreadOptions, pageRects, storyOrder, markDups } from '../src/logic.js';
describe('photobook designer', () => {
  const A = parseAlbums('A4 Landscape | 30x21 | 650 | 20 | 40 | Hard cover\n12x12 Square | 30x30 | 900 | 20 | 50\nbad line | 20x20 | 0');
  const C = parseCovers('Photo cover | photo | | 0\nBrown leather | leather | #6b3f22 | 150\nGold suede | suede | #e5c07b | 120 | out');
  it('reads books and covers and writes them back', () => {
    expect(A.length).toBe(2);
    expect(A[0]).toMatchObject({ id: 'a1-a4landscap', w: 30, h: 21, price: 650, pages: 20, extra: 40 });
    expect(parseAlbums(albumsText(A))).toEqual(A);
    expect(C[1]).toMatchObject({ type: 'leather', colour: '#6b3f22', price: 150, out: false });
    expect(C[2].out).toBe(true);
    expect(parseCovers(coversText(C))).toEqual(C);
  });
  it('prices extra pages, the cover and copies', () => {
    expect(albumPrice(A[0], C[0], 20).total).toBe(650);
    expect(albumPrice(A[0], C[1], 26, 2)).toMatchObject({ ok: true, one: 650 + 3 * 40 + 150, total: 2 * 920 });
    expect(albumPrice(A[0], C[0], 18).ok).toBe(false);
    expect(albumPrice(A[0], C[0], 21).ok).toBe(false);
    expect(albumPrice(A[0], C[2], 20).ok).toBe(false);
  });
  it('auto build places every photo once and keeps pages even', () => {
    const ph = Array.from({ length: 37 }, (_, i) => ({ k: 'p' + i, w: i % 2 ? 3000 : 2000, h: 2000 }));
    const pages = autoBuild(ph, 20);
    expect(pages.length).toBe(20);
    const used = pages.flatMap(p => p.s).filter(Boolean).map(s => s.k);
    expect(used.slice().sort()).toEqual(ph.map(p => p.k).sort());
    pages.forEach(p => expect(p.s.length).toBe(PB_LAYOUTS[p.l].n));
    const many = autoBuild(Array.from({ length: 130 }, (_, i) => ({ k: 'q' + i, w: 1, h: 1 })), 20);
    expect(many.length % 2).toBe(0);
    expect(many.flatMap(p => p.s).filter(Boolean).length).toBe(130);
  });
  it('lays out like a designer: tall photos in tall boxes, no near copies, story order, shuffle, spacing', () => {
    const page = { w: 30, h: 21 }, tall = { k: 't', w: 2000, h: 3000 }, wide = { k: 'w', w: 3000, h: 2000 };
    expect(layoutFit('two', [tall, tall], page).cost).toBeLessThan(layoutFit('twoh', [tall, tall], page).cost);
    expect(bestLayouts([wide, wide, wide], { w: 21, h: 30 })[0]).toBe('trioh');
    const f = layoutFit('three', [wide, tall, wide], page); expect(f.order[0]).toBe(1); // the big tall box gets the tall photo
    expect(pageCounts(10, 20).reduce((a, b) => a + b, 0)).toBe(10);
    const c = pageCounts(110, 20); expect(c.reduce((a, b) => a + b, 0)).toBe(110); expect(Math.max(...c)).toBeLessThanOrEqual(6); expect(Math.min(...c)).toBeGreaterThan(0);
    const ph = Array.from({ length: 50 }, (_, i) => ({ k: 'p' + i, w: 3000, h: 2000, dup: i % 5 === 4 }));
    const used = autoBuild(ph, 20, page).flatMap(p => p.s).filter(Boolean).map(s => s.k);
    expect(used.length).toBe(40); expect(used).not.toContain('p4');
    expect(autoBuild(ph.slice(0, 10), 20, page).flatMap(p => p.s).filter(Boolean).length).toBe(10); // too few: copies are used too
    expect(storyOrder([{ k: 'b', t: 5 }, { k: 'a', t: 2 }, { k: 'c', name: 'IMG_10' }, { k: 'd', name: 'IMG_9' }]).map(p => p.k)).toEqual(['d', 'c', 'a', 'b']);
    const opts = spreadOptions([wide, tall, wide, tall, wide], page);
    expect(opts.length).toBeGreaterThan(3);
    opts.forEach(o => expect(o.pages.flatMap(p => p.s).filter(Boolean).length).toBe(5));
    const r = pageRects('four', 'none'); expect(r[0][0]).toBe(0); expect(r[3][0] + r[3][2]).toBeCloseTo(100, 1);
    expect(r[1][0] - (r[0][0] + r[0][2])).toBeCloseTo(0.5, 1); // edge to edge: only a hairline between photos
    const t = pageRects('three', 'none'); expect(t[1][0] - (t[0][0] + t[0][2])).toBeCloseTo(0.5, 1); expect(t[2][1] - (t[1][1] + t[1][3])).toBeCloseTo(0.5, 1);
    expect(pageRects('four', 'classic')).toBe(PB_LAYOUTS.four.s);
  });
  it('spots near copies and keeps the sharpest of a burst', () => {
    const ph = [{ k: 'a', t: 1000, hash: 'ffff0000ffff0000', q: 300 }, { k: 'b', t: 4000, hash: 'ffff0000ffff0001', q: 500 }, { k: 'c', t: 9000, hash: '0f0f0f0f0f0f0f0f', q: 100 }, { k: 'd', t: 90000, hash: '0f0f0f0f0f0f0f0f', q: 50 }];
    markDups(ph);
    expect(ph.map(p => p.dup)).toEqual([true, false, false, false]); // a is a softer copy of b; d is the same picture but much later
  });
  it('works out print sharpness in a slot', () => {
    expect(slotDpi({ w: 3600, h: 2400 }, { w: 30.48, h: 30.48 }, [0, 0, 100, 100])).toBe(200);
    expect(slotDpi({ w: 3600, h: 2400 }, { w: 30.48, h: 30.48 }, [0, 0, 50, 50], 2)).toBe(200);
  });
});

import { parseLocs, readyWindow, cropFromBox, boxFromCrop } from '../src/logic.js';
describe('frames checkout', () => {
  it('reads pick-up points and delivery areas', () => {
    const L = parseLocs('Pickup: Studio, GNA Building | 0\nDelivery: Bolgatanga town | 20\nZuarungu');
    expect(L).toEqual([{ id: 'l1', kind: 'pickup', name: 'Studio, GNA Building', fee: 0 }, { id: 'l2', kind: 'delivery', name: 'Bolgatanga town', fee: 20 }, { id: 'l3', kind: 'pickup', name: 'Zuarungu', fee: 0 }]);
  });
  it('counts working days, skipping Sundays', () => {
    expect(readyWindow('2-3', '2026-12-05')).toEqual({ from: '2026-12-08', to: '2026-12-09' }); // Saturday → Tue, Wed
    expect(readyWindow('', '2026-12-07')).toEqual({ from: '2026-12-09', to: '2026-12-10' });
  });
  it('turns a crop box into the preview crop and back', () => {
    const ia = 1.5, wa = 2 / 3; // landscape photo, portrait print
    const c = cropFromBox({ x: 0.1, y: 0.2, w: 0.3 }, ia, wa);
    const b = boxFromCrop(c, ia, wa);
    expect(b.x).toBeCloseTo(0.1, 2); expect(b.y).toBeCloseTo(0.2, 2); expect(b.w).toBeCloseTo(0.3, 2);
    expect(cropFromBox({ x: 0, y: 0, w: 1 }, 1, 1)).toMatchObject({ x: 50, y: 50, z: 1 });
  });
});

import { pbSpace } from '../src/logic.js';
import { pageRects as pr2 } from '../src/logic.js';
describe('photobook spacing in centimetres', () => {
  it('puts the edge and the gaps where the designer set them', () => {
    expect(pbSpace({ e: 9, g: -1 })).toEqual({ e: 4, g: 0 });
    const r = pr2('two', { e: 1.5, g: 0.3, w: 30, h: 30 });
    expect(r[0][0]).toBeCloseTo(5, 1); // 1.5 cm of 30 cm
    expect(r[1][0] - (r[0][0] + r[0][2])).toBeCloseTo(1, 1); // 0.3 cm gap
    expect(pr2('full', { e: 0, g: 0, w: 30, h: 20 })[0]).toEqual([0, 0, 100, 100]);
  });
});
