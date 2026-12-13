import { describe, it, expect } from 'vitest';
import { CAT26, CAT_KEYS, liveCat } from '../src/catalog.js';
import { itemByKey, bestRates, cardFor, SESSIONS, cardText } from '../src/ratecards.js';
import { reqOf, jobFrom, serviceFor, etypeFor } from '../src/jobai.js';
import { LISTS } from '../src/defaults.js';

describe('booking page packages come from the saved rates', () => {
  it('links every package and priced add-on to a rate-card item with the same printed price', () => {
    for (const c of CAT26) {
      const K = CAT_KEYS[c.key];
      expect(K, c.key).toBeTruthy();
      expect(K.pk.length, c.key).toBe(c.pk.length);
      expect(K.add.length, c.key).toBe((c.add || []).length);
      c.pk.forEach((x, i) => expect([c.key, x[0], (itemByKey[K.pk[i]] || {}).price]).toEqual([c.key, x[0], x[1]]));
      (c.add || []).forEach((x, i) => {
        if (!K.add[i]) return expect([c.key, x[0], x[1]]).toEqual([c.key, x[0], 0]); // "Ask us"
        expect([c.key, x[0], (itemByKey[K.add[i]] || {}).price]).toEqual([c.key, x[0], x[1]]);
      });
    }
  });

  it('uses the saved price and what is included; switched-off ones are hidden', () => {
    const rates = [
      { key: 'wed.white.1.PV', price: 6200, incl: 'Line one\nLine two', active: 'Yes' },
      { key: 'wed.white.1.PV', price: 9999, ctype: 'Corporate', active: 'Yes' }, // one kind of client: never on the booking page
      { key: 'wed.white.2.R', price: 2100, active: 'No' },
      { key: 'wed.add.drone', price: 1700, active: 'Yes' },
      { key: 'wed.add.rush', price: 600, active: 'No' },
      { key: 'studio.kids.2', price: 1200, active: 'Yes' },
    ];
    const cats = liveCat(rates), wed = cats.find(c => c.key === 'wedding'), kids = cats.find(c => c.key === 'kids');
    const classic = wed.pk[CAT_KEYS.wedding.pk.indexOf('wed.white.1.PV')];
    expect(classic.slice(1, 5)).toEqual([6200, 'Line one · Line two', 'Most popular', false]);
    expect(wed.pk[CAT_KEYS.wedding.pk.indexOf('wed.white.2.R')][4]).toBe(true);
    expect(wed.add[CAT_KEYS.wedding.add.indexOf('wed.add.drone')]).toEqual(['Drone aerial coverage', 1700, false]);
    expect(wed.add[CAT_KEYS.wedding.add.indexOf('wed.add.rush')][2]).toBe(true);
    expect(kids.pk[2][1]).toBe(1200);
    // the same place for every package, so the page and the server agree on what was booked
    expect(wed.pk.length).toBe(CAT26.find(c => c.key === 'wedding').pk.length);
    // not saved yet: the printed price
    expect(liveCat([]).find(c => c.key === 'event').pk[0][1]).toBe(2500);
  });

  it('leaves out a kind of shoot when every package is switched off', () => {
    const off = CAT_KEYS.family.pk.map(key => ({ key, price: 1, active: 'No' }));
    expect(liveCat(off).some(c => c.key === 'family')).toBe(false);
    expect(liveCat([]).some(c => c.key === 'family')).toBe(true);
  });
});

describe('portraits, birthdays & maternity, and court weddings', () => {
  it('prices a studio session from the kind of session', () => {
    expect(bestRates({ card: 'studio' }).notes[0]).toMatch(/kind of session/);
    const r = bestRates({ card: 'studio', session: 'maternity' }, [{ key: 'studio.maternity.0', price: 550, active: 'Yes' }]);
    expect(r.options.map(o => o.total)).toEqual([550, 800, 1200, 1600, 2200]);
    expect(r.options[2].tag).toBe('Most booked');
  });

  it('prices a court wedding by coverage and hours', () => {
    expect(bestRates({ card: 'court', parts: { photo: 1, video: 1 }, hours: 2 }).options.map(o => o.total)).toEqual([2900]);
    expect(bestRates({ card: 'court', parts: { photo: 1 }, hours: 4 }).options.map(o => o.total)).toEqual([2000]);
    expect(bestRates({ card: 'court', parts: { photo: 1, video: 1 }, hours: 7 }).options[0].total).toBe(3700 + 2 * 500);
    expect(bestRates({ card: 'court', hours: 3 }).options.map(o => o.total)).toEqual([1500, 1700, 2900]);
  });

  it('knows the booking page packages', () => {
    expect(cardFor({ service: 'Wedding', etype: 'Wedding', package: 'Short Ceremony: Mercy (photo) 0 to 3 hrs' })).toBe('court');
    expect(cardFor({ service: 'Portrait', etype: 'Birthday', package: 'Kids Birthday: Signature' })).toBe('studio');
    expect(cardFor({ service: 'Portrait', etype: 'Studio Session' })).toBe('studio');
    expect(cardFor({ service: 'Family', etype: 'Studio Session' })).toBe('family');
    expect(cardFor({ service: 'Wedding', etype: 'Wedding' })).toBe('wed');
    // 2026 cards: Josei Blessings, birthday and kids shoots, family packages
    expect(cardFor({ service: 'Wedding', etype: 'Wedding', package: 'Jubilee · photo + video · up to 3 hrs' })).toBe('court');
    expect(cardFor({ service: 'Photography', etype: 'Josei Blessings short ceremony' })).toBe('court');
    expect(cardFor({ service: 'Photography', etype: 'Birthday photoshoot' })).toBe('studio');
    expect(cardFor({ service: 'Photography', etype: 'Kids photoshoot' })).toBe('studio');
    expect(cardFor({ etype: 'Birthday' })).toBe('party');
    expect(cardFor({ service: 'Portrait', etype: 'Studio Session', package: 'Family: Premium Experience' })).toBe('family');
  });

  it('puts the saved call / WhatsApp numbers on a rate card', () => {
    expect(cardText('studio', [], { phones: '020 123 4414 / 024 705 1611', whatsapp: '233201234414', momo: '059 897 3557' })).toContain('📞 Call / WhatsApp: 020 123 4414 / 024 705 1611');
    expect(cardText('studio', [], { phones: '020 123 4414 / 024 705 1611', momo: '059 897 3557' })).toContain('Mobile Money:* 059 897 3557');
    expect(cardText('studio', [], { whatsapp: '233201234414' })).toContain('Book on WhatsApp: 233201234414');
  });

  it('prices family photos from the 2026 family card', () => {
    expect(bestRates({ card: 'family' }).options.map(o => [o.total, o.tag || ''])).toEqual([[500, ''], [1000, ''], [1500, 'Most popular'], [2500, '']]);
    expect(itemByKey['family.add.out'].price).toBe(150);
    expect(itemByKey['family.add.slide'].price).toBe(250);
    const fam = liveCat([]).find(c => c.key === 'family');
    expect(fam.pk.map(x => x[1])).toEqual([500, 1000, 1500, 2500]);
    expect(fam.add.map(x => x[1])).toEqual([300, 400, 300, 150, 250]);
  });

  it('has priority delivery per image for every studio session', () => {
    expect(itemByKey['studio.add.pri24']).toMatchObject({ price: 30, unit: 'per image', card: 'studio' });
    expect(itemByKey['studio.add.pri48']).toMatchObject({ price: 20, unit: 'per image', card: 'studio' });
    expect(itemByKey['studio.add.pri24'].name).toBe('Priority delivery within 24 hours');
  });

  it('carries the kind of session from the assistant to the price', () => {
    const j = jobFrom({ card: 'studio', session: 'kids', title: 'Kids birthday photos' });
    expect(j.session).toBe('kids');
    expect(jobFrom({ card: 'studio', session: 'cats' }).session).toBe('');
    expect(reqOf(j).session).toBe('kids');
    expect(serviceFor(j, 'Individual', LISTS)).toBe(LISTS.Services.includes('Portrait') ? 'Portrait' : 'Other');
    expect(etypeFor(j, LISTS)).toBe((LISTS['Event Types'] || []).includes('Birthday') ? 'Birthday' : '');
    expect(SESSIONS.map(x => x[0])).toEqual(['kids', 'adult', 'portrait', 'maternity']);
  });
});
