import { describe, it, expect } from 'vitest';
import { videoChecks, shapeOf, kindFromName, fmtDur } from '../src/postvid.js';

const note = (r, p) => r.notes.find(n => n[0] === p);
describe('post a video: checks', () => {
  it('a 30 s vertical 1080p video is a Facebook Reel and a YouTube Short', () => {
    const r = videoChecks({ dur: 30, w: 1080, h: 1920, size: 40e6, sound: { rms: -18, peak: -1 } });
    expect(r.fbReel).toBe(true); expect(r.ytShort).toBe(true);
    expect(r.notes.every(n => n[1] === 'ok')).toBe(true);
  });
  it('a 4-minute wide film is a normal video everywhere and too long for Reels', () => {
    const r = videoChecks({ dur: 240, w: 1920, h: 1080, size: 500e6 });
    expect(r.fbReel).toBe(false); expect(r.ytShort).toBe(false);
    expect(note(r, 'Instagram')[1]).toBe('bad'); expect(note(r, 'TikTok')[1]).toBe('warn');
    expect(note(r, 'Sound')).toBeUndefined();
  });
  it('a 2-minute vertical video: Facebook video (not a Reel), still a Short, with a length tip', () => {
    const r = videoChecks({ dur: 120, w: 720, h: 1280, size: 90e6, sound: null });
    expect(r.fbReel).toBe(false); expect(r.ytShort).toBe(true);
    expect(note(r, 'Length')[1]).toBe('warn'); expect(note(r, 'Sound')[2]).toMatch(/No sound/);
  });
  it('warns about small, huge, quiet and clipping videos', () => {
    expect(note(videoChecks({ dur: 20, w: 480, h: 854, size: 5e6 }), 'Quality')[1]).toBe('warn');
    expect(note(videoChecks({ dur: 20, w: 1080, h: 1920, size: 5e9 }), 'Size')[1]).toBe('bad');
    expect(note(videoChecks({ dur: 20, w: 1080, h: 1920, size: 5e6, sound: { rms: -40, peak: -20 } }), 'Sound')[2]).toMatch(/quiet/);
    expect(note(videoChecks({ dur: 20, w: 1080, h: 1920, size: 5e6, sound: { rms: -12, peak: 0 } }), 'Sound')[2]).toMatch(/crackle/);
  });
  it('names shapes, guesses the caption kind and formats the length', () => {
    expect(shapeOf(1080, 1920)[0]).toBe('9:16'); expect(shapeOf(1080, 1350)[0]).toBe('4:5'); expect(shapeOf(1080, 1080)[0]).toBe('1:1'); expect(shapeOf(1920, 1080)[0]).toBe('16:9');
    expect(kindFromName('Ama_Kofi_Wedding_Reel.mp4')).toBe('wedding'); expect(kindFromName('naming ceremony.mov')).toBe('family'); expect(kindFromName('BTS day 2.mp4')).toBe('bts');
    expect(fmtDur(75)).toBe('1:15');
  });
});
