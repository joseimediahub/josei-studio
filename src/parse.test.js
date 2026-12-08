import { describe, it, expect } from 'vitest';
import { readEnquiry, findDate, findTime } from './parse.js';
import { CAT26 } from './catalog.js';
const today = new Date(2026, 11, 8); // 8 Dec 2026 (a Tuesday)
describe('readEnquiry', () => {
  it('reads a kids birthday enquiry', () => {
    const r = readEnquiry('Hello, my name is Ama Mensah. I want photos for my daughter turning 5 on 19th December at 2pm in Bolga, the signature package. My number is 024 123 4567', CAT26, today);
    expect(r.cat.key).toBe('kids');
    expect(r.pkg).toBe('Kids Birthday: Signature');
    expect(r.date).toBe('2026-12-19');
    expect(r.time).toBe('14:00');
    expect(r.place).toBe('Bolgatanga');
    expect(r.phone).toBe('0241234567');
    expect(r.name).toBe('Ama Mensah');
  });
  it('reads maternity and dates in other forms', () => {
    expect(readEnquiry('Please I need maternity shoot', CAT26, today).cat.key).toBe('maternity');
    expect(findDate('on 5/1', today)).toBe('2027-01-05');
    expect(findDate('next saturday', today)).toBe('2026-12-19');
    expect(findDate('this saturday', today)).toBe('2026-12-12');
    expect(findDate('January 3rd', today)).toBe('2027-01-03');
    expect(findTime('around 10:30am')).toBe('10:30');
  });
});
