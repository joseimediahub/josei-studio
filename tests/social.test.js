import { describe, it, expect } from 'vitest';
import { socialStats, advice, engage, PROFILE_CHECKS } from '../src/social.js';

const P = (o) => ({ status: 'Posted', platform: 'Instagram', type: 'Photo', topic: 'Wedding', views: 100, likes: 10, ...o });

describe('social stats', () => {
  it('counts engagement and rate', () => {
    expect(engage({ views: 200, likes: 10, comments: 5, shares: 3, saves: 2 })).toEqual({ e: 20, rate: 0.1 });
    expect(engage({}).rate).toBe(0);
  });
  it('splits last 30 days from the 30 before and ranks post types', () => {
    const posts = [P({ date: '2026-12-01', type: 'Reel', views: 1000, likes: 90, leads: 2 }), P({ date: '2026-12-05', type: 'Reel', likes: 50 }), P({ date: '2026-12-08' }), P({ date: '2026-10-20' }), { date: '2026-12-20', status: 'Planned' }];
    const st = socialStats({ posts, today: '2026-12-10' });
    expect(st.now.posts).toBe(3); expect(st.before.posts).toBe(1); expect(st.now.leads).toBe(2);
    expect(st.byType[0].k).toBe('Reel'); expect(st.planned.length).toBe(1);
  });
  it('links bookings from social platforms to money', () => {
    const bookings = [{ source: 'Instagram', status: 'Confirmed', edate: '2026-12-02' }, { source: 'Instagram', status: 'Lost' }, { source: 'Referral' }];
    const st = socialStats({ bookings, money: b => ({ paid: b.status === 'Confirmed' ? 500 : 0 }), today: '2026-12-10' });
    expect(st.bySource).toEqual([{ platform: 'Instagram', enquiries: 2, won: 1, paid: 500 }]); expect(st.recentEnq).toBe(1);
  });
  it('reads follower growth from the log', () => {
    const st = socialStats({ accounts: { Instagram: { handle: 'josei', log: [{ date: '2026-10-01', n: 900 }, { date: '2026-12-09', n: 1000 }] } }, today: '2026-12-10' });
    expect(st.followers[0]).toMatchObject({ platform: 'Instagram', n: 1000, change: 100 });
  });
  it('gives advice, most important first', () => {
    const a = advice(socialStats({ today: '2026-12-10' }), {});
    expect(a.length).toBeGreaterThan(2); expect(a[0][0]).toBe(1);
    const full = Object.fromEntries(PROFILE_CHECKS.map(([k]) => [k, true]));
    expect(advice(socialStats({ today: '2026-12-10' }), full).some(x => /Profile set-up/.test(x[1]))).toBe(false);
  });
});
