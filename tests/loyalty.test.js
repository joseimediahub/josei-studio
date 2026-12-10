import { describe, it, expect } from 'vitest';
import { loyalty } from '../src/logic.js';

describe('loyalty points', () => {
  const bookings = [
    { id: 'b1', client: 'c1' }, { id: 'b2', client: 'c2', refBy: 'c1' }, { id: 'b3', client: 'c3', refBy: 'c1' }, { id: 'b4', client: 'c1', refBy: 'c1' },
  ];
  const payments = [{ booking: 'b1', amount: 1255 }, { booking: 'b2', amount: 100 }, { booking: 'b4', amount: 50 }, { booking: 'b1', amount: 500, refund: true }];
  it('earns 1 point per GH₵ 10 paid, plus referral points for friends who paid', () => {
    const L = loyalty({ id: 'c1' }, { payments, bookings });
    expect(L.earned).toBe(130);    // 1255 + 50 paid, refunds left out
    expect(L.friends).toBe(1);     // c3 has not paid; a self-referral does not count
    expect(L.total).toBe(330);
    expect(L.worth).toBe(30);      // 300 points = GH₵ 30
  });
  it('takes away points already used and follows the settings', () => {
    const L = loyalty({ id: 'c1', ptsUsed: 300 }, { payments, bookings, S: { ptsPer: 5, refPts: 50, ptsValue: 20 } });
    expect(L.earned).toBe(261);
    expect(L.total).toBe(11);
    expect(L.worth).toBe(0);
  });
});
