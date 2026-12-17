import { describe, it, expect } from 'vitest';
import { crmOf, chatSignals, crmDupes, crmMerge, crmCat, CRM_CATS } from '../src/logic.js';
import { parseCsv, parseVcf, parseWaChat, guessCols, rowsToContacts, toIsoDate, hasHead } from '../src/importers.js';

const t = '2026-12-17';
const cat = (c, x = {}) => crmOf(c, { today: t, ...x });

describe('customer categories', () => {
  it('sorts leads by how warm they are', () => {
    expect(cat({ stage: 'New Lead', leadAt: '2026-12-10T09:00:00Z' }).cat).toBe('warm');
    expect(cat({ stage: 'New Lead', leadAt: '2026-10-01T09:00:00Z' }).cat).toBe('cold');
    expect(cat({ stage: 'Quotation Sent', leadAt: '2026-12-12T09:00:00Z' }).cat).toBe('pending');
    const hot = cat({ stage: 'Interested', leadAt: '2026-12-15T09:00:00Z', edate: '2027-02-14', sig: { price: '2026-12-15T09:00:00Z', avail: '2026-12-15T10:00:00Z', pay: '2026-12-16T10:00:00Z' } });
    expect(hot.score).toBe(55); // 10 + 15 + 15 + 15
    expect(cat({ ...{ stage: 'Quotation Sent', leadAt: '2026-12-15T09:00:00Z', edate: '2027-02-14', sig: { avail: '2026-12-15T10:00:00Z', pay: '2026-12-16T10:00:00Z' } } }).cat).toBe('hot'); // 20 + 15 + 15 + 15 = 65
    expect(cat({ stage: 'Lost Lead', leadAt: '2026-11-01T09:00:00Z' }).cat).toBe('lost');
  });
  it('sorts past clients', () => {
    expect(cat({}, { st: { jobs: 1, spent: 2000, lastContact: '2026-11-20' } }).cat).toBe('existing');
    expect(cat({}, { st: { jobs: 3, spent: 4000, lastContact: '2026-11-20' } }).cat).toBe('loyal');
    expect(cat({}, { st: { jobs: 2, spent: 15000, lastContact: '2026-11-20' } }).cat).toBe('vip');
    expect(cat({}, { st: { jobs: 1, spent: 2000, lastContact: '2026-01-20' } }).cat).toBe('dormant');
    expect(cat({}, { st: { jobs: 1, spent: 2000, lastContact: '2026-11-20' }, owedNow: 500 }).cat).toBe('owing');
    expect(cat({ updates: 'No' }, { st: { jobs: 3, spent: 20000 } }).cat).toBe('dnc');
    expect(cat({}, { conv: { optout: '2026-12-01T00:00:00Z' } }).cat).toBe('dnc');
    expect(cat({}).cat).toBe('');
  });
  it('lets the team set a category by hand, including their own', () => {
    const x = cat({ cat: 'Church partners', stage: 'New Lead', leadAt: '2026-12-10T09:00:00Z' });
    expect(x.cat).toBe('Church partners'); expect(x.auto).toBe('warm'); expect(x.manual).toBe(true);
    expect(crmCat('Church partners', [{ name: 'Church partners', emoji: '⛪' }])[1]).toBe('⛪');
    expect(CRM_CATS).toHaveLength(11);
  });
});
describe('opportunity score', () => {
  it('counts each thing once, caps at 100 and drops with silence', () => {
    const all = { price: 'x', quote: 'x', avail: 'x', date: 'x', pay: 'x', replied: 'x' };
    for (const k in all) all[k] = '2026-12-16T09:00:00Z';
    expect(cat({ sig: all }, { st: { jobs: 1, lastContact: t } }).score).toBe(100);
    const old = cat({ sig: { price: '2026-08-01T09:00:00Z' } });
    expect(old.score).toBe(0); // 10 − 35 for 138 days, floored at 0
    expect(old.parts.at(-1)[1]).toBe(-35);
    expect(cat({ sig: { price: '2026-12-01T09:00:00Z' } }).score).toBe(5); // 16 days: −5
  });
});
describe('what clients wrote', () => {
  it('finds prices, dates, payment and promises in their messages only', () => {
    const s = chatSignals([
      { at: '2026-12-01T09:00:00Z', from: 'them', t: 'Hello, how much do you charge for a birthday shoot?' },
      { at: '2026-12-01T09:05:00Z', from: 'us', t: 'Our packages start at GH₵ 800. Are you available to pay a deposit?' },
      { at: '2026-12-03T10:00:00Z', from: 'them', t: "It's on 24th December. Let me discuss it with my husband, I'll get back to you" },
      { at: '2026-12-04T10:00:00Z', from: 'them', t: 'Your price is too high oo. Send me your MoMo number' },
    ]);
    expect(Object.keys(s).sort()).toEqual(['date', 'dear', 'later', 'pay', 'price', 'replied']);
    expect(s.avail).toBeUndefined(); // "available" was in OUR message
  });
});
describe('duplicates and merging', () => {
  const a = { id: 'a', code: 'CL-0001', name: 'Ama Owusu', phone: '0244 123 456', notes: 'Wedding 2025', added: '2025-01-01' };
  const b = { id: 'b', code: 'CL-0009', name: 'Ama O.', phone: '+233244123456', email: 'ama@x.test', notes: 'Asked for frames', added: '2024-06-01', sig: { price: '2026-01-01' } };
  const c = { id: 'c', code: 'CL-0010', name: 'Kofi Mensah', phone: '0200000001' }, d = { id: 'd', code: 'CL-0011', name: 'Kofi Mensah', phone: '0200000002' };
  it('finds the same number in different formats, but not two people with one name', () => {
    const g = crmDupes([a, b, c, d]);
    expect(g).toHaveLength(1); expect(g[0].why).toBe('Same phone number');
  });
  it('keeps the chosen record and takes what it is missing', () => {
    const m = crmMerge(a, b);
    expect(m.id).toBe('a'); expect(m.name).toBe('Ama Owusu'); expect(m.email).toBe('ama@x.test');
    expect(m.notes).toContain('(From CL-0009) Asked for frames'); expect(m.added).toBe('2024-06-01');
    expect(m.sig.price).toBe('2026-01-01'); expect(m.merged[0].code).toBe('CL-0009');
  });
});
describe('reading files', () => {
  it('reads CSV with quotes, semicolons and headings', () => {
    const rows = parseCsv('Name;Mobile;E-mail\n"Owusu, Ama";0244123456;ama@x.test\nKofi;"020 000 0001";\n');
    expect(rows).toEqual([['Name', 'Mobile', 'E-mail'], ['Owusu, Ama', '0244123456', 'ama@x.test'], ['Kofi', '020 000 0001', '']]);
    expect(hasHead(rows)).toBe(true);
    const map = guessCols(rows[0]); expect(map).toEqual(['name', 'phone', 'email']);
    expect(rowsToContacts(rows.slice(1), map)[0]).toEqual({ name: 'Owusu, Ama', phone: '0244123456', email: 'ama@x.test' });
    expect(guessCols(['First Name', 'Last Name', 'Phone 1 - Value', 'Phone 2 - Value', 'Birthday'])).toEqual(['first', 'last', 'phone', 'phone2', 'bday']);
  });
  it('reads phone contact cards', () => {
    const v = parseVcf('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Mensah;Kofi;;;\r\nFN:Kofi Mensah\r\nTEL;TYPE=CELL:+233 20 000 0001\r\nTEL:0244000000\r\nBDAY:1990-05-04\r\nEND:VCARD\r\nBEGIN:VCARD\r\nN:Asante;Efua;;;\r\nTEL:0555000000\r\nEND:VCARD\r\n');
    expect(v).toHaveLength(2);
    expect(v[0]).toMatchObject({ name: 'Kofi Mensah', phone: '+233 20 000 0001', phone2: '0244000000', bday: '1990-05-04' });
    expect(v[1].name).toBe('Efua Asante');
  });
  it('reads Android and iPhone WhatsApp exports', () => {
    const and = parseWaChat('17/12/2026, 10:15 - Messages and calls are end-to-end encrypted.\n17/12/2026, 10:15 - Ama: Hi, how much for a shoot?\nSecond line\n17/12/2026, 10:20 - George: GH₵ 800\n18/12/2026, 9:02 pm - Ama: Ok thanks');
    expect(and.senders).toEqual([['Ama', 2], ['George', 1]]);
    expect(and.msgs[0].t).toBe('Hi, how much for a shoot?\nSecond line');
    expect(and.msgs[2].at).toBe('2026-12-18T21:02:00.000Z');
    const ios = parseWaChat('[12/17/26, 10:15:22 AM] +233 24 412 3456: Are you available on Saturday?\n[12/17/26, 10:16:00 AM] jOsei Media Hub: Yes!');
    expect(ios.msgs[0]).toMatchObject({ who: '+233 24 412 3456', at: '2026-12-17T10:15:22.000Z' });
  });
  it('turns dates into 2026-12-17', () => {
    expect(toIsoDate('17/12/2026')).toBe('2026-12-17'); expect(toIsoDate('2026-1-5')).toBe('2026-01-05'); expect(toIsoDate('46008')).toBe('2025-12-17');
  });
});
