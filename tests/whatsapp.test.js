import { describe, it, expect } from 'vitest';
import { waWindow, waNumOf, waConvId, WA_STOP, WA_START, waAutoOf, waParams, waTplCount, KIND_AREA } from '../src/logic.js';

describe('WhatsApp', () => {
  it('knows the 24-hour reply window', () => {
    const now = Date.parse('2026-12-17T12:00:00Z');
    expect(waWindow({ lastIn: '2026-12-17T10:00:00Z' }, now)).toBe(22 * 36e5);
    expect(waWindow({ lastIn: '2026-12-16T11:00:00Z' }, now)).toBe(0);
    expect(waWindow({}, now)).toBe(0);
  });
  it('turns Ghana numbers into WhatsApp numbers', () => {
    expect(waNumOf('024 412 3456')).toBe('233244123456');
    expect(waNumOf('+233 24 412 3456')).toBe('233244123456');
    expect(waNumOf('00233244123456')).toBe('233244123456');
    expect(waNumOf('12')).toBe('');
    expect(waConvId('0244123456')).toBe('wc-233244123456');
  });
  it('hears STOP and START', () => {
    for (const t of ['STOP', 'stop', ' Unsubscribe. ', 'opt out']) expect(WA_STOP.test(t)).toBe(true);
    for (const t of ['please stop by tomorrow', 'stopping']) expect(WA_STOP.test(t)).toBe(false);
    expect(WA_START.test('Start')).toBe(true);
  });
  it('maps reminder keys to their switches', () => {
    expect(waAutoOf('pay:BK1:2026-12-20:due')).toBe('pay');
    expect(waAutoOf('gexp:G1:2026-12-20')).toBe('gallery');
    expect(waAutoOf('gsel:G1')).toBe('sel');
    expect(waAutoOf('quest:Q1:7')).toBe('questA');
  });
  it('fills a template from the reminder text', () => {
    const t = 'Hello Ama, a reminder from jOsei: GH₵ 500 is due today.\nPay here: https://x.test/#pay/1 Thank you!';
    expect(waParams(['name', 'message', 'link', 'business'], t, 'jOsei Media Hub')).toEqual(['Ama', 'a reminder from jOsei: GH₵ 500 is due today. · Pay here: https://x.test/#pay/1 Thank you!', 'https://x.test/#pay/1', 'jOsei Media Hub']);
    expect(waParams(['name'], 'No greeting here', '')).toEqual(['there']);
    expect(waTplCount('Hi {{1}}, your {{2}} on {{3}}')).toBe(3);
    expect(waTplCount('No params')).toBe(0);
  });
  it('chats belong to the clients area', () => { expect(KIND_AREA.waconv).toBe('clients'); });
});
