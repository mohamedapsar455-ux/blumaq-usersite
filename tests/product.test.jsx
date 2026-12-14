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
    get: vi.fn((url) => {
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
    const chart = screen.getByRole('table', { name: 'Price breakdown' });
    expect(chart).toHaveTextContent('Grand Total₹45,224');
    expect(chart).toHaveTextContent('HUID Hallmark Charges——₹0');
    expect(chart).toHaveTextContent('0.71 g');
    expect(chart).toHaveTextContent('₹9,350.25');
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

  it('renders metal color customization options', async () => {
    render(
      <MemoryRouter initialEntries={['/product/BD-R01']}>
        <ProductPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
    expect(screen.getByText('Yellow')).toBeInTheDocument();
    expect(screen.getByText('Rose')).toBeInTheDocument();
    expect(screen.getByText('White')).toBeInTheDocument();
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

it('uses a dated matching reference only when the product has no gold rate', () => {
  const rates = [{ metal: 'gold', karat: 18, ratePerG: { $numberDecimal: '10265' }, effectiveFrom: '2026-12-02T18:30:00Z' }];
  const product = { goldKarat: 18, pricePaise: 4522400, taxPercent: 3 };
  const { rerender } = render(<PriceChart product={product} purity="18 KT" rates={rates} />);
  expect(screen.getByText('10265 ₹/g')).toBeInTheDocument();
  expect(screen.getByText(/reference rate as of 3 Dec 2026/)).toBeInTheDocument();
  expect(screen.getByText('VA Charges').closest('tr')).toHaveTextContent('On request');
  expect(screen.getByText('₹45,224')).toBeInTheDocument();
  rerender(<PriceChart product={{ ...product, goldRatePerG: 9500 }} purity="18 KT" rates={rates} />);
  expect(screen.getByText('9500 ₹/g')).toBeInTheDocument();
  expect(screen.queryByText(/reference rate/)).toBeNull();
});
