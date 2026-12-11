import { describe, it, expect } from 'vitest';
import { ITEMS, bestRates, cardText, quoteText, liveItems, cardFor, hoursBetween, CARDS } from '../src/ratecards.js';

const tot = o => o.total;
describe('rate cards', () => {
  it('has every card, unique keys, and the printed prices', () => {
    expect(new Set(ITEMS.map(i => i.key)).size).toBe(ITEMS.length);
    Object.keys(CARDS).forEach(c => expect(ITEMS.some(i => i.card === c)).toBe(true));
    const k = Object.fromEntries(ITEMS.map(i => [i.key, i.price]));
    expect(k['wed.white.1.PV']).toBe(5900); expect(k['wed.journey.2.PV']).toBe(14550); expect(k['wed.two2.0.R']).toBe(1500);
    expect(k['bless.all1']).toBe(3350); expect(k['bless.pv2']).toBe(4200); expect(k['nikah.3.royale']).toBe(11500); expect(k['rent.pack.pro']).toBe(1200); expect(k['funeral.d2.PV']).toBe(8300); expect(k['frame.A2']).toBe(420); expect(k['print.flex']).toBe(4.5); expect(k['design.wedding.bundle']).toBe(500);
  });
  it('a George-edited rate row wins over the printed price; a switched-off row falls back', () => {
    const it1 = liveItems([{ key: 'frame.A4', price: 250, name: 'Frame A4', id: 'x' }]).find(i => i.key === 'frame.A4');
    expect(it1.price).toBe(250);
    expect(liveItems([{ key: 'frame.A4', price: 250, active: 'No' }]).find(i => i.key === 'frame.A4').price).toBe(200);
  });
});
describe('best rates', () => {
  it('weddings: engagement + white wedding on one day → Two Hearts, three levels, with the saving', () => {
    const r = bestRates({ card: 'wed', events: ['eng', 'white'], sameDay: true, parts: { photo: 1, video: 1 } });
    expect(r.options.map(tot)).toEqual([5300, 8100, 12400]);
    expect(r.options[1].tag).toBe('Most popular'); expect(r.options[0].was).toBe(2000 + 3900);
  });
  it('weddings: extra hours per crew member, drone free at Royal, reels added', () => {
    const r = bestRates({ card: 'wed', events: ['white'], hours: 8, parts: { photo: 1, video: 1, reels: 1, drone: 1 } });
    expect(r.options[0].total).toBe(3900 + 950 + 3 * 2 * 250 + 1500); // Essential: 5 hrs covered
    expect(r.options[2].total).toBe(9200 + 2100); // Royal: 8 hrs and drone included
  });
  it('weddings: a budget picks the best level that fits', () => {
    const r = bestRates({ card: 'wed', events: ['white'], parts: { photo: 1, video: 1 }, budget: 6000 });
    expect(r.options[0].total).toBe(5900); expect(r.options[0].tag).toBe('Best for the budget');
  });
  it('baptism: photo + video + reels for 3 hours → the Signature Legacy complete package is cheapest', () => {
    const r = bestRates({ card: 'bless', hours: 3, parts: { photo: 1, video: 1, reels: 1 } });
    expect(r.options.map(o => o.total)).toEqual([5100, 5700, 6150]); expect(r.options[0].tag).toBe('Best price'); expect(r.options[0].was).toBe(6150);
    expect(bestRates({ card: 'bless', hours: 2, parts: { photo: 1, video: 1 } }).options[0].total).toBe(2750);
  });
  it('Islamic weddings: 2 days Sakinah, Royale with its worth, and 3 days', () => {
    const r = bestRates({ card: 'nikah', days: 2, parts: { photo: 1, video: 1 } });
    expect(r.options.map(o => o.total)).toEqual([5750, 7800, 7450]); expect(r.options[1].was).toBe(9600);
    expect(bestRates({ card: 'nikah', days: 3, parts: { photo: 1, video: 1 } }).options[1].was).toBe(14250);
  });
  it('training: course bundles', () => {
    expect(bestRates({ card: 'train', courses: ['photo', 'video'] }).options[0].total).toBe(3800);
    const r = bestRates({ card: 'train', courses: ['photo', 'video', 'drone', 'design'] }).options[0];
    expect(r.total).toBe(5400 + 2000); expect(r.was).toBe(8000);
  });
  it('rentals: per day with a multi-day discount; flat items are not multiplied', () => {
    const r = bestRates({ card: 'rent', days: 3, items: [{ key: 'rent.pack.live', qty: 1 }, { key: 'rent.delivery', qty: 1 }] });
    expect(r.options[0].total).toBe(2700 + 50 - 270); // the discount is on the daily gear only
  });
  it('corporate: 7 hours photo + video + reels → Essential bundle; short events get the hourly rate too', () => {
    expect(bestRates({ card: 'event', hours: 7, parts: { photo: 1, video: 1, reels: 1 } }).options[0].total).toBe(7200);
    const r = bestRates({ card: 'event', hours: 3, parts: { photo: 1 } });
    expect(r.options.map(tot).sort((a, b) => a - b)).toEqual([2250, 2500]);
  });
  it('funerals: 2 days photo + video + live, and a rush booking adds 15%', () => {
    const r = bestRates({ card: 'funeral', days: 2, parts: { photo: 1, video: 1, live: 1 } });
    expect(r.options[0].total).toBe(18800);
    expect(bestRates({ card: 'funeral', days: 1, rush: true, parts: { photo: 1, video: 1 } }).options[0].total).toBe(4300 + 645);
  });
  it('parties, short events, printing, design and frames', () => {
    expect(bestRates({ card: 'party', hours: 3, parts: { photo: 1, video: 1 } }).options.map(tot).sort((a, b) => a - b)).toEqual([3000, 4600]);
    expect(bestRates({ card: 'short', hours: 3, corp: true, parts: { photo: 1, video: 1 } }).options[0].total).toBe(4500);
    expect(bestRates({ card: 'print', items: [{ key: 'print.flex', w: 4, h: 6, qty: 2 }, { key: 'print.pullS', qty: 1 }] }).options[0].total).toBe(108 * 2 + 850);
    expect(bestRates({ card: 'design', dcat: 'funeral' }).options.map(tot)).toEqual([100, 400]);
    expect(bestRates({ card: 'frames', frames: [{ size: 'A3', qty: 2 }, { size: '3648', qty: 1 }] }).options[0].total).toBe(1800);
  });
});
describe('messages', () => {
  it('writes a WhatsApp rate card with payment details and a quote with the deposit', () => {
    const biz = { name: 'JOsei Media Hub', momo: '0240000000', momoName: 'Test Name', bank: 'Test Bank', acctNo: '123' };
    const t = cardText('frames', [], biz);
    expect(t).toMatch(/\*Frame 16 × 20 \(A2\)\* – GH₵420/); expect(t).toMatch(/Mobile Money:\* 0240000000 \(Test Name\)/);
    expect(cardText('wed', [], biz)).toMatch(/Classic \(7 hrs\): Photo GH₵3,000 · Video GH₵3,600 · Photo \+ Video \*GH₵5,900\* · Reels GH₵1,450/);
    expect(cardText('print', [], biz)).toMatch(/GH₵4.50 per sq ft/);
    const o = bestRates({ card: 'bless', hours: 2, parts: { photo: 1, video: 1 } }).options[0];
    const q = quoteText(o, { first: 'Ama', what: 'naming ceremony', biz, card: 'bless' });
    expect(q).toMatch(/Hello Ama/); expect(q).toMatch(/Total: GH₵2,750/); expect(q).toMatch(/70% deposit \(GH₵1,925\)/);
  });
  it('prices a photobook basket and a design basket', () => {
    expect(bestRates({ card: 'books', items: [{ key: 'book.A4', qty: 2 }, { key: 'book.print', qty: 20 }] }).options[0].total).toBe(3300);
    const d = bestRates({ card: 'design', items: [{ key: 'design.wedding.bundle', qty: 1 }, { key: 'design.add.thanks', qty: 2 }], rush: true }).options;
    expect(d.length).toBe(1); expect(d[0].total).toBe(728);
    expect(bestRates({ card: 'design', dcat: 'birthday' }).options.length).toBe(2);
    expect(cardFor({ service: 'Photobook' })).toBe('books');
  });
  it('guesses the card and the hours from a booking', () => {
    expect(cardFor({ etype: 'Naming Ceremony' })).toBe('bless'); expect(cardFor({ etype: 'Nikah' })).toBe('nikah'); expect(cardFor({ etype: 'Funeral / Memorial' })).toBe('funeral'); expect(cardFor({ etype: 'Birthday' })).toBe('party'); expect(cardFor({ etype: 'Conference / Workshop' })).toBe('event');
    expect(hoursBetween('09:00', '13:30')).toBe(4.5); expect(hoursBetween('22:00', '01:00')).toBe(3);
  });
});
