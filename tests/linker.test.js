import { describe, it, expect } from 'vitest';
import { numberOf, isPrivateChat, contentOf, forServer, tickOf, peopleFrom, checkedFrom } from '../linker/lib.js';
const now = Date.parse('2026-12-25T10:00:00Z'), ts = now / 1000 - 60;
describe('the PC link', () => {
  it('knows people from groups, statuses and channels', () => {
    expect(numberOf('233244123456@s.whatsapp.net')).toBe('233244123456');
    expect(numberOf('233244123456:12@s.whatsapp.net')).toBe('233244123456');
    for (const j of ['120363041234567890@g.us', 'status@broadcast', '1203@newsletter', '99887766554433@lid', '']) expect(numberOf(j), j).toBe('');
    expect(isPrivateChat('99887766554433@lid')).toBe(true);
    for (const j of ['120363041234567890@g.us', 'status@broadcast', '1203@newsletter']) expect(isPrivateChat(j), j).toBe(false);
  });
  it('reads text, captions and voice notes, and leaves the rest', () => {
    expect(contentOf({ conversation: 'Hello' })).toEqual({ type: 'text', body: 'Hello' });
    expect(contentOf({ messageContextInfo: {}, extendedTextMessage: { text: 'Hi' } })).toEqual({ type: 'text', body: 'Hi' });
    expect(contentOf({ imageMessage: { caption: 'This style' } })).toEqual({ type: 'image', body: 'This style' });
    expect(contentOf({ audioMessage: { ptt: true } })).toEqual({ type: 'audio', body: '' });
    expect(contentOf({ protocolMessage: {} })).toBe(null); expect(contentOf(null)).toBe(null);
  });
  it('hands over new messages only', () => {
    const m = { key: { id: 'A1' }, messageTimestamp: ts, pushName: 'Ama' };
    expect(forServer(m, { conversation: 'Hi' }, '233244123456', now)).toEqual({ id: 'A1', num: '233244123456', me: false, name: 'Ama', type: 'text', body: 'Hi', ts });
    expect(forServer({ ...m, key: { id: 'A1', fromMe: true } }, { conversation: 'Hi' }, '233244123456', now)).toMatchObject({ me: true, name: '' });
    expect(forServer({ ...m, messageTimestamp: ts - 4 * 86400 }, { conversation: 'Hi' }, '233244123456', now)).toBe(null);
    expect(forServer(m, { conversation: 'Hi' }, '', now)).toBe(null);
  });
  it('shows the ticks', () => expect([1, 2, 3, 4, 5].map(tickOf)).toEqual(['', '', 'delivered', 'read', 'read']));
  it('old messages up to a year or so when asked', () => {
    const m = { key: { id: 'A1' }, messageTimestamp: ts - 200 * 86400 };
    expect(forServer(m, { conversation: 'Hi' }, '233244123456', now, 400)).toMatchObject({ body: 'Hi' });
  });
  it('contacts: saved names with a number, also behind a hidden address', () => {
    const lids = new Map([['555@lid', '233244000001@s.whatsapp.net']]);
    expect(peopleFrom([{ id: '233244123456@s.whatsapp.net', name: 'Ama' }, { id: '555@lid', name: 'Kofi' }, { id: '777@lid', phoneNumber: '233244000002@s.whatsapp.net', name: 'Esi' },
      { id: '233244000003@s.whatsapp.net', notify: 'Stranger' }, { id: '233244000004@s.whatsapp.net', name: '+233 24 400 0004' }, { id: '1203@g.us', name: 'Group' }, { id: '999@lid', name: 'Unknown' }], lids))
      .toEqual([{ num: '233244123456', name: 'Ama' }, { num: '233244000001', name: 'Kofi' }, { num: '233244000002', name: 'Esi' }]);
  });
  it('phone book check: the first number that is on WhatsApp, or no', () => {
    expect(checkedFrom([{ id: 'a', nums: ['1', '2'] }, { id: 'b', nums: ['3'] }], ['2'])).toEqual([{ id: 'a', wa: '2' }, { id: 'b', wa: 'no' }]);
  });
});
