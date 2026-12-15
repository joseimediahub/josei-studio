import { describe, it, expect } from 'vitest';
import { teaserPick } from './pbvideo.js';

describe('teaserPick', () => {
  it('shows every spread when the teaser asks for all or more', () => {
    expect(teaserPick(5, 0)).toEqual([1, 2, 3, 4, 5]);
    expect(teaserPick(5, 8)).toEqual([1, 2, 3, 4, 5]);
  });
  it('spreads the chosen ones evenly, first and last included', () => {
    expect(teaserPick(20, 6)).toEqual([1, 5, 9, 12, 16, 20]);
    expect(teaserPick(10, 4)).toEqual([1, 4, 7, 10]);
  });
});
