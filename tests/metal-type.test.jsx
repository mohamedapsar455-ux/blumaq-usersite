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

describe('shop metal filter', async () => {
  const { render, screen } = await import('@testing-library/react');
  const { default: FilterSidebar } = await import('@/components/shop/FilterSidebar');
  const filters = { cat: [], price: [], metal: [], tag: [] };
  it('shows only yellow gold until a product is rose or white gold', () => {
    const facets = { price: {}, tag: {}, metal: { '22KT Yellow Gold': 44, '18KT Yellow Gold': 76, '22KT Rose Gold': 0, '18KT White Gold': 3 } };
    render(<FilterSidebar filters={filters} facets={facets} onFilterChange={() => {}} />);
    expect(screen.getByText('22KT (Yellow Gold)')).toBeTruthy();
    expect(screen.getByText('18KT (Yellow Gold)')).toBeTruthy();
    expect(screen.queryByText('22KT (Rose Gold)')).toBeNull();
    expect(screen.getByText('18KT (White Gold)')).toBeTruthy();
  });
});
