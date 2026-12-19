import PriceChart from '../src/pages/PriceChart.jsx';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProductPage from '../src/pages/ProductPage.jsx';
import api from '../src/api/client';
import { loadProductDetails, prefetchProductDetails } from '../src/api/productDetails';

const mockProduct = {
  _id: '1',
  sku: 'BD-R01',
  slug: 'bloom-solitaire-ring',
  name: 'Bloom Solitaire Ring',
  pricePaise: 4522400,
  goldWeightG: { $numberDecimal: "0.71" }, huidChargesPaise: 0, diamondPricePaise: 935025,
  metalLabel: '18K Rose Gold',
  metalColour: 'rose',
  shortDescription: 'A stunning solitaire ring with natural diamond.',
  isBridal: false,
  tags: ['Bestseller'],
  category: { _id: 'c1', name: 'Rings', slug: 'rings', lifestyleImage: 'shared', reelVideo: 'category-video' },
  images: [
    { asset: { _id: 'a1', filename: 'img1.webp', mimeType: 'image/webp', variants: {} } },
    { asset: { _id: 'a2', filename: 'img2.webp', mimeType: 'image/webp', variants: {} } },
  ],
  thumbnail: { _id: 'a1' },
};

const mockSimilar = [
  { _id: '2', sku: 'BD-R02', slug: 'diamond-cross-ring', name: 'Diamond Cross Ring', pricePaise: 3800000, tags: [], images: [] },
  { _id: '3', sku: 'BD-R03', slug: 'classic-ring', name: 'Classic Ring', pricePaise: 5100000, tags: [], images: [] },
];

vi.mock('../src/api/client', () => ({
  default: {
    get: vi.fn((url, config = {}) => {
      if (url.includes('/price-chart')) {
        const karat = config.params?.karat || 18;
        const goldValuePaise = karat === 22 ? 1250000 : 1026500;
        const gstPaise = Math.round(goldValuePaise * 0.03);
        return Promise.resolve({ data: { success: true, data: {
          karat, ratePerG: karat === 22 ? '12500' : '10265', rateEffectiveFrom: '2026-12-02T18:30:00Z',
          rows: [{ component: `${karat} KT`, kind: 'gold', ratePerG: karat === 22 ? 12500 : 10265, weightG: 1, valuePaise: goldValuePaise }],
          subtotalPaise: goldValuePaise, gstPercent: 3, gstPaise, grandTotalPaise: goldValuePaise + gstPaise,
        } } });
      }
      if (url.includes('/products/') && !url.includes('?')) {
        return Promise.resolve({ data: { success: true, data: mockProduct } });
      }
      if (url === '/products') {
        return Promise.resolve({
          data: { success: true, data: mockSimilar, pagination: { total: 2, page: 1, limit: 12, pages: 1 } },
        });
      }
      if (url === '/categories') return Promise.resolve({ data: { success: true, data: [] } });
      if (url === '/homepage') return Promise.resolve({ data: { success: true, data: { categories: [], rates: [] } } });
      return Promise.resolve({ data: { success: true, data: [] } });
    }),
  },
}));

describe('Product detail requests', () => {
  it('shares a pending prefetch with navigation and reuses the fresh response', async () => {
    const request = '/products/prefetch-fixture';
    prefetchProductDetails('prefetch-fixture');
    const navigation = loadProductDetails('prefetch-fixture');
    expect(loadProductDetails('prefetch-fixture')).toBe(navigation);
    expect(await navigation).toBe(mockProduct);
    expect(await loadProductDetails('prefetch-fixture')).toBe(mockProduct);
    expect(api.get.mock.calls.filter(([url]) => url === request)).toHaveLength(1);
  });

  it('does not cache failed requests', async () => {
    api.get.mockRejectedValueOnce(new Error('Temporary failure'));
    await expect(loadProductDetails('retry-fixture')).rejects.toThrow('Temporary failure');
    await expect(loadProductDetails('retry-fixture')).resolves.toBe(mockProduct);
  });
});

describe('ProductPage', () => {
  it('renders product name after loading', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Bloom Solitaire Ring' })).toBeInTheDocument();
    });
  });

  it('updates the displayed total and chart when the selected gold purity changes', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await screen.findByRole('button', { name: 'View chart' });
    await waitFor(() => expect(screen.getAllByText('₹10,572.95').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /22 KT/ }));
    await waitFor(() => expect(screen.getAllByText('₹12,875').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: 'View chart' }));
    expect(await screen.findByText('₹12,500/g')).toBeInTheDocument();
  });

  it('renders product code and metal', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
    expect(screen.getByText(/Product code: BD-R01/)).toBeInTheDocument();
  });

  it('renders the price chart and only 18 and 22 KT options', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
    const purButtons = container.querySelectorAll('.pur button');
    expect(purButtons.length).toBe(2);
    expect(screen.getByRole('button', { name: 'View chart' })).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Price breakdown' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'View chart' }));
    const chart = await screen.findByRole('table', { name: 'Price breakdown' });
    expect(chart).toHaveTextContent('Grand Total₹10,572.95');
    expect(chart).toHaveTextContent('18 KT');
    expect(screen.queryByText('15-day returns')).not.toBeInTheDocument();
    expect(screen.queryByText('14 KT')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /18 KT/ })).toBeInTheDocument();
    expect(screen.getByText('22 KT')).toBeInTheDocument();
  });

  it('renders gallery with images', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
    expect(container.querySelector('.gal')).toBeInTheDocument();
    expect(container.querySelectorAll('.gslide')).toHaveLength(2);
    expect(container.querySelectorAll('.gthumbs button')).toHaveLength(2);
    expect(container.querySelector('.gal video')).toBeNull();
    expect(container.querySelectorAll('.gthumbs button').length).toBeGreaterThanOrEqual(2);
  });

  it('renders certification badges', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('IGI')).toBeInTheDocument();
    });
    expect(screen.getByText('BIS 916')).toBeInTheDocument();
    expect(screen.getByText('Dosham-free')).toBeInTheDocument();
  });

  it('renders size selector for rings', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
    const options = screen.getByText('Select size').parentElement.options;
    expect(Array.from(options, option => option.text).slice(1)).toEqual(
      Array.from({ length: 21 }, (_, index) => String(index + 6)),
    );
  });

  it('renders buy buttons', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
    expect(screen.getAllByText('Add to cart').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Buy now')).toBeInTheDocument();
  });

  it('renders product details tab', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Product details')).toBeInTheDocument();
    });
    expect(screen.getByText('IGI certified · BIS hallmarked')).toBeInTheDocument();
  });

  it('renders secondary actions (Enquire, WhatsApp, Share)', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Enquire')).toBeInTheDocument();
    });
    expect(screen.getByText('WhatsApp')).toBeInTheDocument();
    expect(screen.getByText('Share')).toBeInTheDocument();
  });

  it('renders assurance row', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
    const assure = screen.getAllByText('Lifetime exchange');
    expect(assure.length).toBeGreaterThanOrEqual(1);
  });

  it('renders similar products after loading', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Diamond Cross Ring')).toBeInTheDocument();
    });
  });

  it('offers both karats in the customisation request, even for a 22 KT-only design', async () => {
    const { default: useUiStore } = await import('../src/stores/uiStore');
    mockProduct.purityOptions = [{ karat: 22 }];
    try {
      render(<MemoryRouter initialEntries={['/product/BD-R01']}><ProductPage /></MemoryRouter>);
      fireEvent.click(await screen.findByRole('button', { name: /Customization/ }));
      expect(useUiStore.getState().modal).toBe('custom');
      expect(useUiStore.getState().modalData.purities).toEqual(['18 KT', '22 KT']);
    } finally { delete mockProduct.purityOptions; }
  });

  it('shows only the metal type chosen in Admin', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
    // The mock product is rose gold, so the Metal row offers Rose only.
    expect(screen.getByText('Rose')).toBeInTheDocument();
    expect(screen.queryByText('Yellow')).not.toBeInTheDocument();
    expect(screen.queryByText('White')).not.toBeInTheDocument();
  });

  it('renders diamond quality options', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('GH-SI')).toBeInTheDocument();
    });
    expect(screen.getByText('EF-VVS')).toBeInTheDocument();
  });

  it('shows product not found for invalid code', async () => {
    api.get.mockRejectedValueOnce({ response: { status: 404 } });
    render(
      <MemoryRouter initialEntries={['/product/INVALID']}>
        <Routes><Route path="/product/:code" element={<ProductPage />} /></Routes>
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Product not found')).toBeInTheDocument();
    });
  });

  it('retries a temporary product request failure', async () => {
    api.get.mockRejectedValueOnce(new Error('Timed out'));
    render(
      <MemoryRouter initialEntries={['/product/temporary-product']}>
        <Routes><Route path="/product/:code" element={<ProductPage />} /></Routes>
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { level: 1, name: mockProduct.name })).toBeInTheDocument();
  });
});

it('opens a rate-based chart and shows the dynamic product total', () => {
  const quote = { karat: 18, ratePerG: '10265', rateEffectiveFrom: '2026-12-02T18:30:00Z',
    rows: [{ component: '18 KT', kind: 'gold', ratePerG: 10265, weightG: 1, valuePaise: 1026500 }],
    subtotalPaise: 1026500, gstPercent: 3, gstPaise: 30795, grandTotalPaise: 1057295 };
  render(<PriceChart product={{ name: 'Test Ring' }} purity="18 KT" quote={quote} fallbackPricePaise={4522400} />);
  fireEvent.click(screen.getByRole('button', { name: 'View chart' }));
  expect(screen.getByRole('dialog', { name: 'Price breakdown' })).toBeInTheDocument();
  expect(screen.getByRole('dialog').querySelector('.price-chart-content')).toHaveAttribute('data-lenis-prevent', '');
  expect(screen.getAllByText('18 KT').length).toBeGreaterThan(0);
  expect(screen.getByText('₹10,265/g')).toBeInTheDocument();
  expect(screen.getAllByText('₹10,572.95').length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('button', { name: 'Close price chart' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('shows the verified fixed total and on-request rows when Admin has not itemised a product', () => {
  const quote = { karat: 22, ratePerG: '12540', rateEffectiveFrom: '2026-12-03T00:00:00Z',
    rows: [{ component: '22 KT', kind: 'gold', ratePerG: 12540, weightG: null, valuePaise: null }],
    subtotalPaise: null, gstPercent: 3, gstPaise: null, grandTotalPaise: 4522400, fixedTotal: true, complete: false };
  render(<PriceChart product={{ name: 'Bloom Solitaire Ring' }} purity="22 KT" quote={quote} fallbackPricePaise={4522400} />);
  fireEvent.click(screen.getByRole('button', { name: 'View chart' }));
  expect(screen.queryByRole('alert')).toBeNull();
  const table = screen.getByRole('table', { name: 'Price breakdown' });
  expect(table.querySelector('tbody tr')).toHaveTextContent('22 KT');
  expect(table.querySelector('tbody tr')).toHaveTextContent('₹12,540/g');
  expect(screen.getAllByText('On request').length).toBeGreaterThan(2);
  expect(table).toHaveTextContent('Grand Total₹45,224');
  expect(screen.getByText(/not itemised in Admin yet/)).toBeInTheDocument();
});
