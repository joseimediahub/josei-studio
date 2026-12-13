import { describe, it, expect } from 'vitest';
import { SITE_TABS, siteTab, acctPick } from '../src/logic.js';
import { CAT26 } from '../src/catalog.js';
import { CARDS } from '../src/ratecards.js';

describe('website tabs', () => {
  it('puts the studio albums on the right kind of shoot', () => {
    const t = s => siteTab(s);
    expect(t('Weddings')).toBe('weddings');
    expect(t('Funerals')).toBe('funerals');
    expect(t('Adorable Kids Moments')).toBe('studio');
    expect(t('Photoshoot/ Portraits (Studio & Outdoor)')).toBe('studio');
    expect(t('Family Sessions')).toBe('family');
    expect(t('Naming/Christening/Baptism/Suuna')).toBe('family');
    expect(t('Events (Corporate + Social)')).toBe('corporate');
    expect(t('Commercial / Brand Photography')).toBe('corporate');
    expect(t('Product Photography')).toBe('corporate');
    expect(t('Documentary & NGO Visual Production')).toBe('documentary');
    expect(t('Videography')).toBe('documentary');
    expect(t('Baby Zayn')).toBe('');
  });
  it('lets the studio choose, then goes by the booking category', () => {
    expect(siteTab('Weddings', { pick: 'funerals' })).toBe('funerals');
    expect(siteTab('Weddings', { pick: 'none' })).toBe('none');
    expect(siteTab('Weddings', { pick: 'nonsense' })).toBe('weddings');
    expect(siteTab('Baby Zayn', { cat: 'kids' })).toBe('studio');
    expect(siteTab('', { cat: 'baptism' })).toBe('family');
    expect(siteTab('', { cat: 'nikah' })).toBe('weddings');
  });
  it('only names booking categories and rate cards that exist', () => {
    const cats = new Set(CAT26.map(c => c.key));
    for (const t of SITE_TABS) {
      for (const c of t.cats) expect(cats.has(c), `${t.id}: ${c}`).toBe(true);
      for (const c of t.cards) expect(!!CARDS[c], `${t.id}: ${c}`).toBe(true);
    }
    // every bookable category is on some tab
    for (const c of cats) expect(SITE_TABS.some(t => t.cats.includes(c)), c).toBe(true);
  });
});

describe('client accounts', () => {
  const C = (id, data) => ({ id, data });
  const clients = [C('a', { phone: '024 123 4567', added: '2025-01-01' }), C('b', { phone: '+233 24 123 4567', ptok: 'x'.repeat(28), added: '2026-01-01' }), C('c', { email: 'Ama@Gmail.com', added: '2024-05-05' })];
  it('finds the client by a verified phone or e-mail', () => {
    expect(acctPick(clients, { phone: '0241234567' }).id).toBe('b'); // the one that already has a client page
    expect(acctPick(clients, { email: 'ama@gmail.com' }).id).toBe('c');
    expect(acctPick(clients, { phone: '0201112222' })).toBe(null);
    expect(acctPick(clients, {})).toBe(null);
  });
  it('prefers the record with the most bookings, then the oldest', () => {
    const two = [C('a', { phone: '0241234567', added: '2025-01-01' }), C('b', { phone: '0241234567', added: '2024-01-01' })];
    expect(acctPick(two, { phone: '0241234567' }).id).toBe('b');
    expect(acctPick(two, { phone: '0241234567' }, [{ data: { client: 'a' } }]).id).toBe('a');
  });
});
