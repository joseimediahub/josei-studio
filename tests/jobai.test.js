import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { bestRates, liveItems, ownItems, allItems } from '../src/ratecards.js';
import { scrub, reqOf, jobFrom, matchClient, serviceFor, etypeFor, aiCost, madeToFit, inclOf } from '../src/jobai.js';
import { LISTS } from '../src/defaults.js';
import { ratePrice } from '../src/logic.js';

const RATES = [
  { id: 'r1', key: 'event.photo.0', price: 2600, active: 'Yes' },
  { id: 'r2', key: 'event.photo.0', price: 3000, ctype: 'Corporate', active: 'Yes' },
  { id: 'r3', name: 'Passport photos', cat: 'Studio', price: 50, unit: 'per set', active: 'Yes' },
  { id: 'r4', name: 'Old package', price: 1, active: 'No' },
  { id: 'r5', name: 'Corporate headshots', price: 300, unit: 'each', ctype: 'Corporate', active: 'Yes' },
];

describe('saved prices', () => {
  it('uses the price for the job’s kind of client, else the price for everyone', () => {
    const sep = ct => bestRates({ card: 'event', parts: { photo: 1 }, hours: 3, ctype: ct }, RATES).options.find(o => o.title === 'Separate services').total;
    expect(sep('')).toBe(2600); expect(sep('Corporate')).toBe(3000); expect(sep('NGO')).toBe(2600);
    expect(liveItems(RATES).find(i => i.key === 'event.photo.0').price).toBe(2600); // the public pages never see the Corporate row
    expect(ratePrice([{ name: 'X', price: 9, ctype: 'NGO' }, { name: 'X', price: 5 }], 'X')).toBe(5);
  });
  it('prices George’s own rates and adds extras to every option', () => {
    expect(ownItems(RATES).map(i => i.key)).toEqual(['rt.r3']);
    expect(ownItems(RATES, 'Corporate').map(i => i.key)).toEqual(['rt.r3', 'rt.r5']);
    expect(bestRates({ card: 'own', extras: [{ key: 'rt.r3', qty: 2 }] }, RATES).options[0].total).toBe(100);
    const o = bestRates({ card: 'event', parts: { photo: 1 }, hours: 3, extras: [{ key: 'book.A4', qty: 1 }] }, RATES).options;
    expect(o.every(x => x.lines.some(l => l.key === 'book.A4'))).toBe(true);
    expect(o.map(x => x.total).sort((a, b) => a - b)).toEqual([2250 + 1500, 2600 + 1500]);
    expect(allItems(RATES).length).toBe(liveItems(RATES).length + 1);
  });
});

describe('the assistant window', () => {
  it('takes phone numbers and e-mail addresses out before anything is sent', () => {
    const t = scrub('Call me on 024 123 4567 or +233 20 765 4321, mail ama.k@gmail.com. Budget 5000 4000, date 2026-12-20, 10:00-14:00, banner 6 x 3');
    expect(t).not.toMatch(/4567|4321|gmail/);
    expect(t).toMatch(/\[phone\].*\[phone\].*\[email\]/);
    expect(t).toMatch(/Budget 5000 4000, date 2026-12-20, 10:00-14:00, banner 6 x 3/);
  });
  it('turns what the assistant read into a request for the saved rates', () => {
    const j = jobFrom({ title: 'Wedding', card: 'wed', photo: true, video: true, start: '10:00', end: '16:00', date: '2027-03-20', events: ['white', 'bogus'], items: [{ key: 'wed.add.drone', qty: 1, width_ft: 0, height_ft: 0 }], unpriced: [{ name: 'Bridal robe hire', qty: 1, unit: '' }] });
    expect(j.events).toEqual(['white']); expect(j.unpriced[0].price).toBe('');
    const r = reqOf(j);
    expect(r.hours).toBe(6); expect(r.parts).toEqual({ photo: 1, video: 1 }); expect(r.extras).toEqual([{ key: 'wed.add.drone', qty: 1, w: 0, h: 0 }]); expect(r.items).toEqual([]);
    expect(reqOf(jobFrom({ card: 'print', items: [{ key: 'print.flex', qty: 1, width_ft: 6, height_ft: 3 }] })).items[0]).toEqual({ key: 'print.flex', qty: 1, w: 6, h: 3 });
    expect(reqOf(jobFrom({ card: 'short' }), 'NGO').corp).toBe(true);
    expect(jobFrom({ card: 'nonsense' }).card).toBe('event');
    expect(jobFrom({ card: 'wed', date: 'next week' }).date).toBe('');
  });
  it('matches clients in the app, by phone or exact name only', () => {
    const cl = [{ id: 'c1', name: 'Ama Mensah', phone: '0241234567' }, { id: 'c2', name: 'Kofi Boateng', phone: '0201112223' }, { id: 'c3', name: 'Kofi Boateng', phone: '0551112223' }];
    expect(matchClient(cl, '', '+233 24 123 4567').id).toBe('c1');
    expect(matchClient(cl, 'ama  mensah', '').id).toBe('c1');
    expect(matchClient(cl, 'Kofi Boateng', '')).toBe(null); // two clients with that name: George picks
    expect(matchClient(cl, 'Ama', '')).toBe(null);
  });
  it('picks the service and event type from the app’s own lists', () => {
    expect(serviceFor({ card: 'bless', occasion: 'Naming ceremony' }, '', LISTS)).toBe('Baptism / Christening / Naming');
    expect(etypeFor({ card: 'bless', occasion: 'Naming ceremony' }, LISTS)).toBe('Naming Ceremony');
    expect(serviceFor({ card: 'event' }, 'NGO', LISTS)).toBe('NGO Documentation');
    expect(etypeFor({ card: 'event', occasion: 'Annual conference' }, LISTS)).toBe('Conference / Workshop');
    expect(etypeFor({ card: 'wed', events: ['eng'] }, LISTS)).toBe('Engagement');
    expect(serviceFor({ card: 'print' }, '', LISTS)).toBe('Other');
  });
  it('works out the cost of a question', () => {
    expect(aiCost({ input: 1e6 })).toBe(4); expect(aiCost({ output: 1000, cacheRead: 10000 })).toBeCloseTo(0.022, 5);
  });
});

describe('server copies', () => {
  it('keeps the server copies the same as the app’s', () => {
    const same = (a, b) => expect(readFileSync(b, 'utf8').replace(/\r\n/g, '\n')).toBe(readFileSync(a, 'utf8').replace(/\r\n/g, '\n'));
    same('src/ratecards.js', 'supabase/functions/studio-ai/ratecards.js');
    same('src/catalog.js', 'supabase/functions/studio-public/catalog.js');
    same('src/logic.js', 'supabase/functions/studio-public/logic.js');
  });
});

describe('made to fit', () => {
  const itemOf = k => allItems([]).find(i => i.key === k);
  it('reads what a package includes', () => {
    expect(inclOf('30 mins · 1 to 2 outfits · 7 edited photos')).toMatchObject({ mins: 30, outfits: 2, photos: 7, reels: 0, video: false });
    expect(inclOf('1½ hours · 5 outfits · 18 edited photos · 30-sec video reel')).toMatchObject({ mins: 90, photos: 18, reels: 1 });
    expect(inclOf('1 to 2 hours · group portraits · 30+ professionally edited photos')).toMatchObject({ mins: 120, photos: 30 });
    expect(inclOf('3 hours · unlimited outfits · 30 edited photos · cinematic video')).toMatchObject({ mins: 180, outfits: 99, video: true, reels: 1 });
  });
  it('a short toddler shoot at home: the smallest package plus extra photos and the home visit', () => {
    const j = jobFrom({ card: 'studio', session: 'kids', wants: { minutes: 30, photos: 10, outfits: 2, reels: 0, video: false, place: 'home' } });
    const o = madeToFit(j, itemOf);
    expect(o.lines.map(l => [l.key, l.qty])).toEqual([['studio.kids.0', 1], ['studio.add.photo', 3], ['studio.add.bhome', 1]]);
    expect(o.total).toBe(400 + 3 * 70 + 150);
    expect(o.incl).toMatch(/30 mins session\n2 outfits\n10 professionally edited photos/);
    expect(o.incl).toMatch(/At your home/);
  });
  it('picks a bigger package when that is what covers the time or the outfits', () => {
    const o = madeToFit(jobFrom({ card: 'studio', session: 'kids', wants: { minutes: 60, photos: 12, outfits: 3 } }), itemOf);
    expect(o.lines.map(l => l.key)).toEqual(['studio.kids.1']);
  });
  it('family sessions buy extra hours; the assistant\'s plan becomes what is included', () => {
    const o = madeToFit(jobFrom({ card: 'family', wants: { minutes: 105, photos: 10 }, plan: ['Two set-ups', 'Snacks break'] }), itemOf);
    expect(o.lines.map(l => [l.key, l.qty])).toEqual([['family.classic', 1], ['family.add.xhour', 1]]);
    expect(o.incl).toBe('Two set-ups\nSnacks break');
  });
  it('nothing to fit when nothing particular was asked, and none for other kinds of job', () => {
    expect(madeToFit(jobFrom({ card: 'studio', session: 'kids' }), itemOf)).toBe(null);
    expect(madeToFit(jobFrom({ card: 'wed', wants: { minutes: 60 } }), itemOf)).toBe(null);
  });
});
