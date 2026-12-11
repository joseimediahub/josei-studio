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

import { mergeMedia, guessTopic, logFollowers } from '../src/social.js';
describe('automatic numbers', () => {
  it('guesses the topic from the caption', () => {
    expect(guessTopic('Ama & Kofi traditional wedding 💍')).toBe('Wedding');
    expect(guessTopic('Mini sessions are open, book now')).toBe('Offer / promo');
    expect(guessTopic('sunset')).toBe('Other');
  });
  it('makes new rows, updates linked ones and fills a planned post', () => {
    const posts = [{ id: 'a', ext: 'Instagram:1', title: 'My title', topic: 'Birthday', leads: 3, views: 10 }, { id: 'b', platform: 'Instagram', date: '2026-12-05', status: 'Planned', title: 'Reel plan' }];
    const media = [{ id: '1', ts: '2026-12-01T18:30:00+0000', type: 'VIDEO', product: 'REELS', caption: 'Wedding day', reach: 500, views: 900, likes: 40, comments: 3, saves: 5, shares: 2 },
      { id: '2', ts: '2026-12-05T19:00:00+0000', type: 'IMAGE', product: 'FEED', caption: 'Birthday shoot\nmore', likes: 7, reach: 100, views: null },
      { id: '3', ts: '2026-12-07T08:00:00+0000', type: 'CAROUSEL_ALBUM', caption: '', likes: 1 }];
    const r = mergeMedia('Instagram', posts, media);
    expect(r[0]).toMatchObject({ id: 'a', d: { views: 900, likes: 40, type: 'Reel', status: 'Posted', time: '18:30' } });
    expect(r[0].d.title).toBeUndefined(); expect(r[0].d.topic).toBeUndefined();
    expect(r[1]).toMatchObject({ id: 'b', d: { ext: 'Instagram:2', views: 100, type: 'Photo', date: '2026-12-05' } }); expect(r[1].d.title).toBeUndefined();
    expect(r[2]).toMatchObject({ id: null, d: { type: 'Carousel', title: 'Instagram carousel', topic: 'Other' } });
  });
  it('TikTok and YouTube shorts get the right type', () => {
    expect(mergeMedia('TikTok', [], [{ id: 'x', ts: '2026-12-01T00:00:00Z', views: 5 }])[0].d.type).toBe('Video');
    expect(mergeMedia('YouTube', [], [{ id: 'y', ts: '2026-12-01T00:00:00Z', type: 'SHORT' }])[0].d.type).toBe('Reel');
  });
  it('Facebook reels and posts keep views empty when Facebook gives none', () => {
    const [r, p] = mergeMedia('Facebook', [], [{ id: '1_2', ts: '2026-12-02T09:30:00Z', type: 'REELS', product: 'REELS', views: 120, likes: 4 }, { id: '1_3', ts: '2026-12-02T09:18:00Z', type: 'IMAGE', views: null, likes: 2 }]);
    expect(r.d).toMatchObject({ ext: 'Facebook:1_2', type: 'Reel', views: 120, likes: 4 });
    expect(p.d).toMatchObject({ type: 'Photo', views: '', likes: 2 });
  });
  it('logs followers once a day', () => {
    let a = logFollowers({}, 100, '2026-12-09', '@josei'); a = logFollowers(a, 105, '2026-12-10'); a = logFollowers(a, 107, '2026-12-10');
    expect(a).toEqual({ handle: 'josei', log: [{ date: '2026-12-09', n: 100 }, { date: '2026-12-10', n: 107 }] });
  });
});
