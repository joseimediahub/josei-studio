import { describe, it, expect } from 'vitest';
import { greetName, noName, campMessage } from '../src/logic.js';
describe('messages to everyone in the chats', () => {
  it('greets with a real first name only', () => {
    expect(['Ama Mensah', 'Mr Kofi Mensah', 'Dr. Abena', 'MTN 2', '+233 24 000', '233240000001', 'Madam', '', 'Élodie K', '📷 Shop', 'K'].map(greetName)).toEqual(['Ama', 'Mr Kofi', 'Dr. Abena', 'MTN', '', '', '', '', 'Élodie', '', '']);
  });
  it('reads well without a name', () => {
    expect(['Merry Christmas {name}! Enjoy.', 'Hello {name}, merry Christmas', '{name}, merry Christmas', 'Merry Christmas, {name}!'].map(noName)).toEqual(['Merry Christmas! Enjoy.', 'Hello, merry Christmas', 'Merry Christmas', 'Merry Christmas!']);
    expect(campMessage({ body: 'Hi {name}, from {studio}', stop: false }, { anon: true }, 'jOsei')).toBe('Hi, from jOsei');
  });
});
