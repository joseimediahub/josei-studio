import { describe, it, expect } from 'vitest';
import { parseShirtTypes, shirtTypesText, parseShirtColours, parseShirts, shirtsText, parseSizes, shirtPrice } from '../src/logic.js';

describe('T-shirts', () => {
  it('reads the settings lists', () => {
    const t = parseShirtTypes('Jersey Texture | 45 | 300 GSM\nUltra Cotton | 50\nNo price | 0');
    expect(t.map(x => x.name)).toEqual(['Jersey Texture', 'Ultra Cotton']);
    expect(parseShirtTypes(shirtTypesText(t))).toEqual(t);
    expect(parseShirtColours('White | #fff\nOdd | pink')).toEqual([{ name: 'White', hex: '#fff' }, { name: 'Odd', hex: '#ffffff' }]);
    const d = parseShirts('Gye Nyame | Culture | 5 | https://x/y.jpg | Gold');
    expect(d[0]).toMatchObject({ name: 'Gye Nyame', cat: 'Culture', extra: 5 });
    expect(parseShirts(shirtsText(d))).toEqual(d);
    expect(parseSizes('3xl, s ,M')).toEqual(['S', 'M', '3XL']);
  });
  it('prices a basket line', () => {
    const [j] = parseShirtTypes('Jersey | 45');
    expect(shirtPrice(j, { sizes: {} }).ok).toBe(false);
    expect(shirtPrice(j, { sizes: { M: 2, L: 1 } })).toMatchObject({ ok: true, unit: 45, qty: 3, total: 135 });
    expect(shirtPrice(j, { sizes: { M: 2, L: 1 }, back: true, backPrice: 6 })).toMatchObject({ unit: 51, total: 153 });
    expect(shirtPrice(j, { sizes: { XL: 1 }, extra: 5 })).toMatchObject({ unit: 50, total: 50 });
    expect(shirtPrice(null, { sizes: { M: 1 } }).ok).toBe(false);
  });
});
