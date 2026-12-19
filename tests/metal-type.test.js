import { describe, expect, it } from 'vitest';
import { allowedColours, defaultColour } from '@/utils/purity';
import { METALS } from '@/components/shop/filterOptions';

describe('metal type', () => {
  it('offers only the metal type Admin chose for the product', () => {
    expect(allowedColours({ metalColour: 'white' })).toEqual(['White']);
    expect(defaultColour({ metalColour: 'white' })).toBe('White');
    expect(allowedColours({ metalColour: 'rose' })).toEqual(['Rose']);
  });
  it('uses the colour list when Admin set one, and all three when nothing is set', () => {
    expect(allowedColours({ metalColour: 'yellow', metalColourOptions: ['yellow', 'white'] })).toEqual(['Yellow', 'White']);
    expect(allowedColours({})).toEqual(['Yellow', 'Rose', 'White']);
    expect(defaultColour({})).toBe('Yellow');
  });
  it('lists the metal types in the shop filter', () => {
    expect(METALS.map(({ label }) => label)).toEqual([
      '22KT (Yellow Gold)', '18KT (Yellow Gold)', '22KT (Rose Gold)', '18KT (Rose Gold)', '22KT (White Gold)', '18KT (White Gold)',
    ]);
    expect(METALS[0].key).toBe('22KT Yellow Gold');
  });
});
