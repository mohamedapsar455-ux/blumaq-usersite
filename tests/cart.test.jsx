import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CartPage from '../src/pages/CartPage.jsx';
import useCartStore from '../src/stores/cartStore.js';

vi.mock('../src/api/client', () => ({
  default: {
    get: vi.fn((url) => {
      if (url.startsWith('/products/')) {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              _id: '1', sku: 'BD-R01', slug: 'bloom-solitaire-ring', name: 'Bloom Solitaire Ring',
              pricePaise: 4522400, compareAtPaise: 5064000, metalLabel: '18K Rose Gold',
              category: { name: 'Rings', slug: 'rings' },
              images: [{ asset: { _id: 'a1' } }], thumbnail: { asset: { _id: 'a1' } },
            },
          },
        });
      }
      if (url === '/categories') return Promise.resolve({ data: { success: true, data: [] } });
      if (url === '/homepage') return Promise.resolve({ data: { success: true, data: { categories: [], rates: [] } } });
      return Promise.resolve({ data: { success: true, data: [] } });
    }),
    // Server quote deliberately differs from the product's listed pricePaise to prove the total is server-priced.
    post: vi.fn((url) => {
      if (url === '/customer/cart/quote') {
        return Promise.resolve({ data: { success: true, data: {
          currency: 'INR', items: [{ product: '1', qty: 1, unitPricePaise: 4600000, lineTotalPaise: 4600000 }],
          subtotalPaise: 4600000, deliveryPaise: 0, taxIncluded: true, totalPaise: 4600000,
        } } });
      }
      return Promise.resolve({ data: { success: true, data: {} } });
    }),
    put: vi.fn(() => Promise.resolve({ data: { success: true, data: {} } })),
  },
}));

describe('CartPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.location.hash = '';
    localStorage.clear();
    useCartStore.getState().replaceItems([]);
  });

  it('shows empty cart state when no items', () => {
    render(<MemoryRouter><CartPage /></MemoryRouter>);
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
    expect(screen.getByText('Shop now')).toBeInTheDocument();
  });

  it('renders checkout header with steps', () => {
    render(<MemoryRouter><CartPage /></MemoryRouter>);
    expect(screen.getByText('Cart')).toBeInTheDocument();
    expect(screen.getByText('Delivery')).toBeInTheDocument();
    expect(screen.getByText('Place order')).toBeInTheDocument();
  });

  it('renders trust bar with assurance badges', () => {
    const { container } = render(<MemoryRouter><CartPage /></MemoryRouter>);
    expect(screen.getByText('IGI certified')).toBeInTheDocument();
    expect(screen.getByText('Lifetime exchange')).toBeInTheDocument();
    expect(screen.queryByText('15-day returns')).not.toBeInTheDocument();
    expect(container.textContent).toContain('Delivery confirmed before ordering');
    expect(container.textContent.match(/No payment collected/g)).toHaveLength(2);
  });

  it('shows shop now link to /shop', () => {
    render(<MemoryRouter><CartPage /></MemoryRouter>);
    const link = screen.getByText('Shop now');
    expect(link.closest('a')).toHaveAttribute('href', '/shop');
  });

  it('clarifies that no payment is collected', () => {
    render(<MemoryRouter><CartPage /></MemoryRouter>);
    expect(screen.getAllByText(/No payment collected/)).toHaveLength(2);
  });

  it('shows the server-calculated payable total (GST included, free delivery) and ignores old unverified vouchers', async () => {
    useCartStore.getState().replaceItems([{ k: 'BD-R01|18 KT||Yellow', c: 'BD-R01', pur: '18 KT', size: '', col: 'Yellow', q: 1 }]);
    localStorage.setItem('bq_voucher', JSON.stringify('BLUMAQ5'));
    render(<MemoryRouter><CartPage /></MemoryRouter>);

    expect(await screen.findByText('Product subtotal')).toBeInTheDocument();
    expect(screen.getAllByText('Payable total')).toHaveLength(2);
    // ₹46,000 comes from the server quote, not the listed ₹45,224.
    expect((await screen.findAllByText('₹46,000')).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('Not available')).not.toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
    expect(screen.getByText('Included')).toBeInTheDocument();
    // The old unverified voucher key is ignored; coupons are applied through the server quote only.
    expect(screen.getByText('Apply coupon')).toBeEnabled();
    expect(screen.queryByText(/Coupon \(/)).not.toBeInTheDocument();
    expect(localStorage.getItem('bq_voucher')).toBe(JSON.stringify(''));
  });

  it('moves an item to a purity its product offers (22K-only product added as 18 KT)', async () => {
    const client = (await import('../src/api/client')).default;
    client.get.mockImplementation((url) => {
      if (url.startsWith('/products/')) {
        return Promise.resolve({ data: { success: true, data: {
          _id: '1', sku: 'BD-R01', slug: 'bloom-solitaire-ring', name: 'Bloom Solitaire Ring', pricePaise: 4522400,
          goldKarat: 22, purityOptions: [{ karat: 22 }], images: [], thumbnail: null,
        } } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });
    useCartStore.getState().replaceItems([{ c: 'BD-R01', pur: '18 KT', size: '', col: 'Yellow', q: 1 }]);
    render(<MemoryRouter><CartPage /></MemoryRouter>);

    await vi.waitFor(() => expect(useCartStore.getState().items[0].pur).toBe('22 KT'));
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it('keeps selected diamond quality as a separate cart option', () => {
    useCartStore.getState().addItem('BD-R01', { pur: '18 KT', size: '16', col: 'Yellow', diamondQuality: 'EF-VVS' });

    expect(useCartStore.getState().items[0]).toMatchObject({
      c: 'BD-R01', pur: '18 KT', size: '16', col: 'Yellow', diamondQuality: 'EF-VVS', q: 1,
    });
    expect(useCartStore.getState().items[0].k).toBe('BD-R01|18 KT|16|Yellow|EF-VVS');
  });

  it('renders logo link in checkout header', () => {
    render(<MemoryRouter><CartPage /></MemoryRouter>);
    const logo = screen.getByRole('img', { name: 'Blumaq Diamonds' });
    expect(logo.querySelector('image')).toHaveAttribute('href', '/assets/img/bmd-brand.webp');
  });
});
