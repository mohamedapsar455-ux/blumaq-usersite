import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CartPage from '../src/pages/CartPage.jsx';
import api from '../src/api/client';
import useCartStore from '../src/stores/cartStore.js';
import useUiStore from '../src/stores/uiStore.js';
import Modal from '../src/components/ui/Modal.jsx';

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
      if (url === '/customer/coupons') return Promise.resolve({ data: { success: true, data: [{ code: 'TEN', title: 'Ten percent', description: '10% off' }] } });
      if (url === '/categories') return Promise.resolve({ data: { success: true, data: [] } });
      if (url === '/homepage') return Promise.resolve({ data: { success: true, data: { categories: [], rates: [] } } });
      return Promise.resolve({ data: { success: true, data: [] } });
    }),
    // Server quote deliberately differs from the product's listed pricePaise to prove the total is server-priced.
    post: vi.fn((url, body) => {
      if (url === '/customer/cart/quote') {
        const coupon = body?.couponCode === 'TEN';
        return Promise.resolve({ data: { success: true, data: {
          currency: 'INR', items: [{ product: '1', qty: 1, unitPricePaise: 4600000, lineTotalPaise: 4600000 }],
          subtotalPaise: 4600000, deliveryPaise: 0, taxIncluded: true,
          discountPaise: coupon ? 460000 : 0, coupon: coupon ? { code: 'TEN' } : null,
          couponError: body?.couponCode && !coupon ? 'This coupon code is not valid or has expired' : null,
          totalPaise: coupon ? 4140000 : 4600000,
        } } });
      }
      return Promise.resolve({ data: { success: true, data: {} } });
    }),
    put: vi.fn(() => Promise.resolve({ data: { success: true, data: {} } })),
  },
}));

describe('Cart order summary extras', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.location.hash = '';
    localStorage.clear();
    useUiStore.getState().closeModal();
    useCartStore.getState().replaceItems([{ k: 'BD-R01|18 KT||Yellow|EF-VVS', c: 'BD-R01', pur: '18 KT', size: '', col: 'Yellow', diamondQuality: 'EF-VVS', q: 1 }]);
  });

  const renderCart = () => render(<MemoryRouter><CartPage /><Modal /></MemoryRouter>);

  it('saves a gift message even after an earlier order cleared it', async () => {
    localStorage.setItem('bq_gift', 'null');
    renderCart();
    fireEvent.click(await screen.findByText('Add gift message'));
    fireEvent.change(screen.getByLabelText('To *'), { target: { value: 'Asha' } });
    fireEvent.change(screen.getByLabelText('From *'), { target: { value: 'Ravi' } });
    fireEvent.click(screen.getByText('Save message'));
    await waitFor(() => expect(screen.getByText('Gift message for Asha')).toBeInTheDocument());
  });

  it('offers Enquiry and Store visit above Continue', async () => {
    renderCart();
    fireEvent.click(await screen.findByText('Store visit'));
    expect(screen.getByText('Book an appointment')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /In store/ })).toHaveAttribute('aria-pressed', 'true');
    useUiStore.getState().closeModal();
    fireEvent.click(await screen.findByText('Enquiry'));
    expect(await screen.findByText('Enquire')).toBeInTheDocument();
  });

  const fillDelivery = (pin) => {
    fireEvent.change(screen.getByLabelText('Full name *'), { target: { value: 'Synthetic Buyer' } });
    fireEvent.change(screen.getByLabelText('Mobile *'), { target: { value: '9000000001' } });
    fireEvent.change(screen.getByLabelText('Email *'), { target: { value: 'buyer@example.test' } });
    fireEvent.change(screen.getByLabelText('Address *'), { target: { value: 'KK Nagar' } });
    fireEvent.change(screen.getByLabelText('Pincode *'), { target: { value: pin } });
    fireEvent.change(screen.getByLabelText('City *'), { target: { value: 'Madurai' } });
  };

  it('shows the pincode error and stays on delivery when the pincode is short', async () => {
    window.location.hash = 'delivery';
    renderCart();
    await screen.findByText('Delivery details');
    fillDelivery('61204');
    fireEvent.submit(document.getElementById('adf'));
    const error = await screen.findByText('Enter a 6-digit pincode');
    expect(error.closest('.fld')).toHaveClass('err');
    expect(window.location.hash).toBe('#delivery');
  });

  it('places a store pickup order without a delivery address', async () => {
    window.location.hash = 'delivery';
    renderCart();
    await screen.findByText('Delivery details');
    expect(screen.getAllByRole('button', { name: /Place order/ }).length).toBeGreaterThan(0);
    fillDelivery('61204');
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.submit(document.getElementById('adf'));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/customer/order-enquiry', expect.objectContaining({ storePickup: true })));
    const body = api.post.mock.calls.find(([url]) => url === '/customer/order-enquiry')[1];
    expect(body.address).toBeUndefined();
  });

  it('applies a coupon from the offers list and shows the discount', async () => {
    renderCart();
    fireEvent.click(await screen.findByText('Apply coupon'));
    await screen.findByText('TEN');
    fireEvent.click(within(document.querySelector('.cpn-list')).getByText('Apply'));
    expect(await screen.findByText('Coupon (TEN)')).toBeInTheDocument();
    expect(screen.getAllByText('₹41,400').length).toBeGreaterThan(0);
    fireEvent.click(within(document.querySelector('.cpn-applied')).getByText('Remove'));
    await waitFor(() => expect(screen.queryByText('Coupon (TEN)')).toBeNull());
  });

  it('explains why a typed coupon does not apply', async () => {
    renderCart();
    fireEvent.click(await screen.findByText('Apply coupon'));
    fireEvent.change(screen.getByLabelText('Coupon code'), { target: { value: 'nope' } });
    fireEvent.submit(document.querySelector('.cpn-form'));
    expect(await screen.findByText(/NOPE: This coupon code is not valid or has expired/)).toBeInTheDocument();
  });
});
