import { describe, it, expect } from 'vitest';
import { COVER_DESIGNS, coverPages, coverSlots } from '../src/pbcover.js';

const album = { w: 30, h: 30 };
const src = k => `blob:${k}`;
const P = { title: 'Ama <b>& Kofi', sub: '28 November 2026', cs: { k: 'a', x: 50, y: 40, z: 1 }, pages: [{ s: [{ k: 'b' }, { k: 'c' }] }] };

describe('photobook cover designs', () => {
  it('has 25 designs, each drawing a back and a front page', () => {
    expect(Object.keys(COVER_DESIGNS)).toHaveLength(25);
    for (const cd of Object.keys(COVER_DESIGNS)) {
      const [back, front] = coverPages({ ...P, cd }, album, src);
      expect(back).toContain('class="pbp pbcov cvd cv-' + cd + ' back');
      expect(front).toContain('front');
      expect(back + front).not.toContain('<b>&'); // the title is escaped
    }
  });
  it('fills the second and third photo from the book only for the preview', () => {
    const s = coverSlots(P);
    expect(s[0].k).toBe('a');
    expect(s[1]).toMatchObject({ k: 'b', auto: true });
    expect(coverSlots({ ...P, cx: [{ k: 'z' }] })[1].k).toBe('z');
  });
  it('falls back to the full-photo design and a safe colour', () => {
    const [, front] = coverPages({ ...P, cd: 'nope', cc: 'red;x' }, album, src);
    expect(front).toContain('cv-full');
    expect(front).not.toContain('red;x');
  });
});
