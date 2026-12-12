import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HomePage from '../src/pages/HomePage.jsx';
import FilterSidebar from '../src/components/shop/FilterSidebar.jsx';
import { homepageCategories as filterHomepageCategories } from '../src/utils/categoryVisibility.js';

const mocks = vi.hoisted(() => ({
  useSiteData: vi.fn(),
  useHomepageData: vi.fn(),
  apiGet: vi.fn(),
}));

vi.mock('../src/hooks/useSiteData.js', () => ({ default: mocks.useSiteData }));
vi.mock('../src/hooks/useHomepageData.js', () => ({ default: mocks.useHomepageData }));
vi.mock('../src/hooks/useGsapAnimations.js', () => ({ default: vi.fn() }));
vi.mock('../src/api/client.js', () => ({ default: { get: mocks.apiGet } }));

vi.mock('../src/components/home/HeroSlider.jsx', () => ({ default: () => null }));
vi.mock('../src/components/home/ProductRail.jsx', () => ({ default: () => null }));
vi.mock('../src/components/home/PromoDuo.jsx', () => ({ default: () => null }));
vi.mock('../src/components/home/PosterStrip.jsx', () => ({ default: () => null }));
vi.mock('../src/components/home/PromiseBand.jsx', () => ({ default: () => null }));
vi.mock('../src/components/home/FourCs.jsx', () => ({ default: () => null }));
vi.mock('../src/components/home/ReelsStrip.jsx', () => ({ default: () => null }));
vi.mock('../src/components/home/StoreBlock.jsx', () => ({ default: () => null }));

const categories = [
  { _id: '1', name: 'Visible Rings', slug: 'visible-rings', showOnHome: true, productCount: 10 },
  { _id: '2', name: 'Hidden Earrings', slug: 'hidden-earrings', showOnHome: false, productCount: 20 },
  { _id: '3', name: 'Legacy Necklace', slug: 'legacy-necklace', productCount: 30 },
];

function defaultSiteData() {
  return {
    categories,
    settings: { sections: [{ key: 'bento', items: categories.map(({ slug }) => ({ slug })) }] },
  };
}

describe('homepage category visibility', () => {
  beforeEach(() => {
    mocks.useSiteData.mockReturnValue(defaultSiteData());
    mocks.useHomepageData.mockReturnValue({ trending: [], loading: false });
    mocks.apiGet.mockResolvedValue({ data: { data: [], pagination: { total: 0 } } });
  });

  it('keeps enabled and legacy categories while excluding explicitly hidden categories', () => {
    expect(filterHomepageCategories(categories).map(({ slug }) => slug))
      .toEqual(['visible-rings', 'legacy-necklace']);
  });

  it('applies the same home visibility to Stories and Bento', () => {
    const { container } = render(<MemoryRouter><HomePage /></MemoryRouter>);

    const stories = within(container.querySelector('.stories'));
    expect(stories.getByRole('link', { name: /Visible Rings/ })).toBeInTheDocument();
    expect(stories.getByRole('link', { name: /Legacy Necklace/ })).toBeInTheDocument();
    expect(stories.queryByRole('link', { name: /Hidden Earrings/ })).not.toBeInTheDocument();

    const tiles = Array.from(container.querySelectorAll('.bento a')).map((tile) => tile.textContent);
    expect(tiles).toHaveLength(2);
    expect(tiles[0]).toContain('Visible Rings');
    expect(tiles[1]).toContain('Legacy Necklace');

  });

  it('keeps the complete category collection available to non-homepage filters', () => {
    render(<FilterSidebar categories={categories} filters={{ cat: [], price: [], metal: [], tag: [] }} facets={{}} onFilterChange={() => {}} />);
    expect(screen.getByRole('checkbox', { name: /Visible Rings/ })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Hidden Earrings/ })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Legacy Necklace/ })).toBeInTheDocument();
  });
});
