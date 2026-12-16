import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import ShopPage from '../src/pages/ShopPage.jsx';
import CategoryPage from '../src/pages/CategoryPage.jsx';
import FilterSidebar from '../src/components/shop/FilterSidebar.jsx';
import api from '../src/api/client';
import { getCachedShopPage, loadShopPage, prefetchShopListing, shopQueryKey } from '../src/api/shopListings';

const mockProducts = [
  { _id: '1', sku: 'BD-R01', slug: 'bloom-solitaire-ring', name: 'Bloom Solitaire Ring', pricePaise: 4522400, tags: ['Bestseller'], images: [] },
  { _id: '2', sku: 'BD-E01', slug: 'floral-drop-studs', name: 'Floral Drop Studs', pricePaise: 3200000, tags: ['New'], images: [] },
  { _id: '3', sku: 'BD-N01', slug: 'vine-necklace', name: 'Vine Diamond Necklace', pricePaise: 8500000, tags: [], images: [] },
];

const mockCategories = [
  { _id: '1', name: 'Rings', slug: 'rings', productCount: 30, minPricePaise: 2500000 },
  { _id: '2', name: 'Earrings', slug: 'earrings', showOnHome: false, productCount: 32, minPricePaise: 1800000 },
  { _id: '3', name: 'Jhumkas', slug: 'jhumkas', productCount: 10, minPricePaise: 5000000 },
];
const emptyFilters = { cat: [], price: [], metal: [], tag: [] };
function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location">{location.pathname + location.search}</span>;
}
const mockFacets = { price: { u25: 4 }, metal: {}, tag: {} };

vi.mock('../src/api/client', () => ({
  default: {
    get: vi.fn((url, config) => {
      if (url === '/products') {
        const products = config?.params.get('metal') === 'Platinum' ? [] : mockProducts;
        return Promise.resolve({
          data: {
            success: true,
            data: products,
            pagination: { total: products.length, page: 1, limit: 12, pages: products.length ? 1 : 0 },
          },
        });
      }
      if (url === '/products/facets') {
        return Promise.resolve({ data: { success: true, data: mockFacets } });
      }
      if (url === '/categories') {
        return Promise.resolve({ data: { success: true, data: mockCategories } });
      }
      if (url === '/homepage') {
        return Promise.resolve({
          data: {
            success: true,
            data: { categories: mockCategories, rates: [], announcement: null, sections: [] },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    }),
  },
}));

describe('FilterSidebar', () => {
  it('renders price, metal and collection groups but no category filter', () => {
    const { container } = render(
      <FilterSidebar filters={emptyFilters} facets={mockFacets} onFilterChange={() => {}} />,
    );
    expect(container.querySelectorAll('.fgrp').length).toBe(3);
    expect(screen.queryByText('Category')).toBeNull();
    expect(screen.queryByRole('checkbox', { name: /Rings/ })).toBeNull();
    expect(screen.getByText('Price')).toBeInTheDocument();
    expect(screen.getByText('Metal')).toBeInTheDocument();
    expect(screen.getByText('Collection')).toBeInTheDocument();
  });

  it('shows price counts', () => {
    render(<FilterSidebar filters={emptyFilters} facets={mockFacets} onFilterChange={() => {}} />);
    expect(screen.getByRole('checkbox', { name: /Under ₹25,000\s*\(4\)/ })).toBeInTheDocument();
  });

  it('calls onFilterChange when checkbox is toggled', () => {
    const handler = vi.fn();
    render(<FilterSidebar filters={emptyFilters} facets={mockFacets} onFilterChange={handler} />);
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    expect(handler).toHaveBeenCalledWith('price', 'u25');
  });

  it('shows active filter as checked', () => {
    render(<FilterSidebar filters={{ ...emptyFilters, price: ['u25'] }} facets={mockFacets} onFilterChange={() => {}} />);
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
  });
});

describe('Shop listing requests', () => {
  it('reuses the prefetched category page and keeps other filters and pages separate', async () => {
    const params = new URLSearchParams('cat=necklaces&tag=New&tag=Bestseller');
    const key = shopQueryKey(params);
    prefetchShopListing(`/shop?${params}`);
    const navigation = loadShopPage(key, 1);
    expect(loadShopPage(key, 1)).toBe(navigation);
    expect(await navigation).toBe(getCachedShopPage(key));
    expect(getCachedShopPage(shopQueryKey(new URLSearchParams('cat=necklaces&sort=hi')))).toBeNull();

    await loadShopPage(key, 2);
    const requests = api.get.mock.calls.filter(([url, config]) => url === '/products' && config.params.get('cat') === 'necklaces');
    expect(requests.map(([, config]) => config.params.get('page'))).toEqual(['1', '2']);
    expect(requests[0][1]).toMatchObject({ withCredentials: false, headers: { 'Content-Type': null } });
  });
});

describe('ShopPage', () => {
  it('renders page title and toolbar', async () => {
    render(
      <MemoryRouter initialEntries={['/shop']}>
        <ShopPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'All Jewellery' })).toBeInTheDocument();
    expect(screen.getByText('Featured')).toBeInTheDocument();
  });

  it('renders breadcrumb for All Jewellery', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/shop']}>
        <ShopPage />
      </MemoryRouter>,
    );
    expect(container.querySelector('.crumb')).toHaveTextContent('Home / All Jewellery');
  });

  it('shows no text banner when no banner image is set', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/shop']}>
        <ShopPage />
      </MemoryRouter>,
    );
    expect(container.querySelector('.lban')).toBeNull();
    expect(container.querySelector('.cban')).toBeNull();
  });

  it('renders sidebar filter groups without a category filter', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/shop']}>
        <ShopPage />
      </MemoryRouter>,
    );
    expect(container.querySelector('.side')).toBeInTheDocument();
    expect(container.querySelectorAll('.fgrp').length).toBe(3);
  });

  it('shows only one category on its own page, with links to the other categories', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/category/earrings']}>
        <Routes><Route path="/category/:slug" element={<ShopPage />} /></Routes>
      </MemoryRouter>,
    );
    await waitFor(() => {
      const request = api.get.mock.calls.findLast(([url]) => url === '/products');
      expect(request[1].params.get('cat')).toBe('earrings');
    });
    expect(container.querySelector('.crumb')).toHaveTextContent('Home / All Jewellery / Earrings');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Diamond Earrings' })).toBeInTheDocument());
    const nav = within(screen.getByRole('navigation', { name: 'Jewellery categories' }));
    expect(nav.getByRole('link', { name: 'Earrings' })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'Rings' })).toHaveAttribute('href', '/category/rings');
  });

  it('redirects old /shop?cat= links to the category page', async () => {
    render(
      <MemoryRouter initialEntries={['/shop?cat=rings&price=u25']}>
        <Routes>
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/category/:slug" element={<><ShopPage /><LocationProbe /></>} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/category/rings?price=u25'));
  });

  it('renders sort dropdown with correct options', () => {
    render(
      <MemoryRouter initialEntries={['/shop']}>
        <ShopPage />
      </MemoryRouter>,
    );
    const select = screen.getByLabelText('Sort');
    expect(select).toBeInTheDocument();
    expect(select.options.length).toBe(4);
  });

  it('shows products after loading', async () => {
    render(
      <MemoryRouter initialEntries={['/shop']}>
        <ShopPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Bloom Solitaire Ring')).toBeInTheDocument();
    });
    expect(screen.getByText('Floral Drop Studs')).toBeInTheDocument();
  });

  it('shows filter chips when URL has filters', () => {
    render(
      <MemoryRouter initialEntries={['/shop?tag=Bridal']}>
        <ShopPage />
      </MemoryRouter>,
    );
    expect(screen.getByText('Bridal Jewellery')).toBeInTheDocument();
  });

  it('renders empty state when no products match', async () => {
    render(
      <MemoryRouter initialEntries={['/shop?metal=Platinum']}>
        <ShopPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('No designs match')).toBeInTheDocument();
    });
  });
});

describe('CategoryPage', () => {
  it('starts all six collections with real pictures while settings load', () => {
    const { container } = render(<MemoryRouter><CategoryPage /></MemoryRouter>);
    const images = [...container.querySelectorAll('.posters img')];
    expect(images).toHaveLength(6);
    expect(images.every(image => image.getAttribute('src').startsWith('/assets/b/'))).toBe(true);
  });
  it('renders category heading', async () => {
    render(
      <MemoryRouter><CategoryPage /></MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('All categories')).toBeInTheDocument();
    });
  });

  it('renders collection posters', () => {
    const { container } = render(
      <MemoryRouter><CategoryPage /></MemoryRouter>,
    );
    expect(container.querySelectorAll('.poster').length).toBe(6);
    expect(screen.getByText('Bridal')).toBeInTheDocument();
    expect(screen.getByText('Bestsellers')).toBeInTheDocument();
  });

  it('renders price grid section', () => {
    const { container } = render(
      <MemoryRouter><CategoryPage /></MemoryRouter>,
    );
    expect(container.querySelectorAll('.prices a').length).toBe(5);
  });

  it('renders category rows after loading', async () => {
    render(
      <MemoryRouter><CategoryPage /></MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Rings')).toBeInTheDocument();
    });
    expect(screen.getByText('Earrings')).toBeInTheDocument();
  });

  it('shows price quick-links for each category', async () => {
    const { container } = render(
      <MemoryRouter><CategoryPage /></MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Rings')).toBeInTheDocument();
    });
    const priceLinks = container.querySelectorAll('.catrow .pl a');
    expect(priceLinks.length).toBeGreaterThan(0);
    expect(priceLinks[0].textContent).toBe('Under 25K');
  });
});
