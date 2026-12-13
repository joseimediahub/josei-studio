import { describe, it, expect } from 'vitest';
import { wmNorm, wmHTML } from '../src/gwm.js';

describe('watermark options', () => {
  it('cleans and limits the options', () => {
    expect(wmNorm({})).toBe(null);
    const n = wmNorm({ text: 'jOsei Media', scale: 99, op: 2, pos: 'nowhere', font: 'comic', color: 'pink' });
    expect(n).toMatchObject({ text: 'jOsei Media', scale: 60, op: 0.1, pos: 'lr', font: 'sans', color: 'white' });
  });
  it('uses the logo only for image watermarks with a real image', () => {
    expect(wmNorm({ type: 'image', img: 'javascript:alert(1)', text: '' })).toBe(null);
    expect(wmNorm({ type: 'image', img: 'data:image/png;base64,AAAA' }).img).toBe('data:image/png;base64,AAAA');
  });
  it('carries the font and colour onto the page', () => {
    const h = wmHTML({ text: 'jOsei <b>', font: 'serif', color: 'black', pos: 'c' });
    expect(h).toContain('f-serif'); expect(h).toContain('c-black'); expect(h).toContain('p-c');
    expect(h).toContain('Times New Roman'); expect(h).toContain('jOsei &lt;b&gt;');
  });
});
