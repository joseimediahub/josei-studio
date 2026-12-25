import { describe, it, expect } from 'vitest';
import { greetName, noName, campMessage, isWish, wishOnly } from '../src/logic.js';
describe('messages to everyone in the chats', () => {
  it('greets with a real first name only', () => {
    expect(['Ama Mensah', 'Mr Kofi Mensah', 'Dr. Abena', 'MTN 2', '+233 24 000', '233240000001', 'Madam', '', 'Élodie K', '📷 Shop', 'K'].map(greetName)).toEqual(['Ama', 'Mr Kofi', 'Dr. Abena', 'MTN', '', '', '', '', 'Élodie', '', '']);
  });
  it('reads well without a name', () => {
    expect(['Merry Christmas {name}! Enjoy.', 'Hello {name}, merry Christmas', '{name}, merry Christmas', 'Merry Christmas, {name}!'].map(noName)).toEqual(['Merry Christmas! Enjoy.', 'Hello, merry Christmas', 'Merry Christmas', 'Merry Christmas!']);
    expect(campMessage({ body: 'Hi {name}, from {studio}', stop: false }, { anon: true }, 'jOsei')).toBe('Hi, from jOsei');
  });
  it('knows a wish, and when a person has to answer', () => {
    for (const t of ['Merry Christmas', 'Marry Christmas bossu', 'merry xmas bro 🎄', 'Happy New Year in advance', 'Wishing you a Merry and blessed Christmas', "Season's greetings", 'Compliments of the season to you', 'Afehyia pa!', 'Merry Christmas and a Happy New Year to you and your family', 'Enjoy Christmas with your family']) expect([t, wishOnly(t)]).toEqual([t, true]);
    for (const t of ['Good morning', 'Thank you', 'Happy birthday', 'Are you open at Christmas', '', 'New year booking']) expect([t, wishOnly(t)]).toEqual([t, false]);
    for (const t of ['Merry Christmas. How much is a wedding', 'Merry Christmas, please my money', 'Merry Christmas. Are you free?', 'Merry Christmas, my father passed away', 'Merry Christmas. Who is this', 'Merry Christmas, design mine']) expect([t, isWish(t), wishOnly(t)]).toEqual([t, true, false]);
  });
});
