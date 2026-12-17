import { describe, expect, it } from 'vitest';
import { allowedKarats, defaultPurity, fitPurity } from './purity';

describe('purity rules', () => {
  it('uses the admin purity list when set', () => {
    const product = { goldKarat: 22, purityOptions: [{ karat: 22 }] };
    expect(allowedKarats(product)).toEqual([22]);
    expect(defaultPurity(product)).toBe('22 KT');
    expect(fitPurity(product, '18 KT')).toBe('22 KT');
    expect(fitPurity(product, '22 KT')).toBe('22 KT');
  });

  it('offers 18 KT and 22 KT when no list is set, defaulting to the product karat', () => {
    const product = { goldKarat: 22 };
    expect(allowedKarats(product)).toEqual([18, 22]);
    expect(defaultPurity(product)).toBe('22 KT');
    expect(fitPurity(product, '18 KT')).toBe('18 KT');
    expect(defaultPurity({ metalLabel: '18K Rose Gold' })).toBe('18 KT');
  });
});
