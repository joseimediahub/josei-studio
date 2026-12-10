import { describe, it, expect } from 'vitest';
import { linkKind } from '../src/pbsources.js';

describe('New album: what a pasted link is', () => {
  it('knows our gallery links and bare gallery codes', () => {
    expect(linkKind('https://joseimediahub.github.io/josei-studio/#g/ama-kofi')).toEqual({ k: 'gal', slug: 'ama-kofi' });
    expect(linkKind('ama-kofi')).toEqual({ k: 'gal', slug: 'ama-kofi' });
  });
  it('knows Drive folders (with a resource key) and Drive files', () => {
    expect(linkKind('https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp?resourcekey=0-xyz')).toEqual({ k: 'folder', id: '1AbCdEfGhIjKlMnOp', rk: '0-xyz' });
    expect(linkKind('https://drive.google.com/drive/u/1/folders/1AbCdEfGhIjKlMnOp')).toEqual({ k: 'folder', id: '1AbCdEfGhIjKlMnOp', rk: '' });
    expect(linkKind('https://drive.google.com/file/d/1sepimA86sAqRKaAAocy/view?usp=sharing')).toEqual({ k: 'file', id: '1sepimA86sAqRKaAAocy' });
    expect(linkKind('https://drive.google.com/open?id=1sepimA86sAqRKaAAocy')).toEqual({ k: 'file', id: '1sepimA86sAqRKaAAocy' });
  });
  it('spots Google Photos, plain web links and things that are not links', () => {
    expect(linkKind('https://photos.app.goo.gl/abc').k).toBe('gphotos');
    expect(linkKind('https://example.com/a.jpg')).toEqual({ k: 'url', url: 'https://example.com/a.jpg' });
    expect(linkKind('hello there')).toBe(null);
    expect(linkKind('')).toBe(null);
  });
});
