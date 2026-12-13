import { describe, it, expect } from 'vitest';
import { SORTS, sortFiles, addSorted, takenISO, sortName, needsDates } from '../src/gsort.js';

const F = [
  { id: 'a', n: 'IMG_10.jpg', u: '2026-12-01T10:00:00Z', t: '2026-11-30T09:00:00' },
  { id: 'b', n: 'IMG_2.jpg', u: '2026-12-03T10:00:00Z', t: '2026-11-29T09:00:00' },
  { id: 'c', n: 'img_3.jpg', u: '2026-12-02T10:00:00Z' },
  { id: 'd', n: 'IMG_1.jpg' },
];
const ids = l => l.map(f => f.id).join('');

describe('gallery sorting', () => {
  it('offers the seven Pixieset-style orders', () => {
    expect(SORTS.map(s => s[0])).toEqual(['up-new', 'up-old', 'taken-new', 'taken-old', 'name-az', 'name-za', 'random']);
    expect(sortName(undefined)).toBe('Name: A–Z');
    expect(needsDates('taken-old')).toBe(true); expect(needsDates('name-az')).toBe(false);
  });
  it('sorts names like a person reads them (numbers, any case)', () => {
    expect(ids(sortFiles(F, 'name-az'))).toBe('dbca');
    expect(ids(sortFiles(F, 'name-za'))).toBe('acbd');
  });
  it('sorts by upload date; photos with no date go last, by name', () => {
    expect(ids(sortFiles(F, 'up-new'))).toBe('bcad');
    expect(ids(sortFiles(F, 'up-old'))).toBe('acbd');
  });
  it('sorts by date taken, using the upload date when a photo has none', () => {
    expect(ids(sortFiles(F, 'taken-new'))).toBe('cabd');
    expect(ids(sortFiles(F, 'taken-old'))).toBe('bacd');
  });
  it('shuffles for random and never loses a photo', () => {
    let k = 0; const r = sortFiles(F, 'random', () => [0.9, 0.1, 0.5][k++ % 3]);
    expect(r).toHaveLength(4); expect(ids([...r].sort((x, y) => x.id.localeCompare(y.id)))).toBe('abcd');
    expect(F.map(f => f.id).join('')).toBe('abcd');
  });
  it('adds new photos in the set\'s order (random sets: at the end)', () => {
    const n = { id: 'e', n: 'IMG_0.jpg', u: '2026-12-04T10:00:00Z' };
    expect(ids(addSorted(F, [n], 'name-az'))).toBe('edbca');
    expect(ids(addSorted(F, [n], 'up-new'))[0]).toBe('e');
    expect(ids(addSorted(F, [n], 'random'))).toBe('abcde');
  });
  it('reads camera times from Google Drive', () => {
    expect(takenISO('2026:05:01 14:22:33')).toBe('2026-05-01T14:22:33');
    expect(takenISO('0000:00:00 00:00:00')).toBe('');
    expect(takenISO('')).toBe('');
  });
});
