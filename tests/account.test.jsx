import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../src/api/client';
import AccountMenu from '../src/components/layout/AccountMenu.jsx';
import AccountPage from '../src/pages/AccountPage.jsx';
import CartPage from '../src/pages/CartPage.jsx';
import useCartStore from '../src/stores/cartStore.js';
import { enquiryPath } from '../src/api/siteRequests.js';
import { storage } from '../src/utils/storage.js';

const product = { _id: 'p1', sku: 'BD-R01', slug: 'bloom-ring', name: 'Bloom Ring', pricePaise: 4_500_000, images: [], thumbnail: null, category: { name: 'Rings', slug: 'rings' } };
const savedHome = { _id: 'a1', label: 'Home', name: 'Asha', phone: '9000000001', line1: '5 Lake Road', city: 'Madurai', state: 'Tamil Nadu', pincode: '625001', country: 'India', isDefault: true };
const savedWork = { ...savedHome, _id: 'a2', label: 'Work', line1: '9 Market St', isDefault: false };
const profile = { _id: 'u1', name: 'Asha Kumar', email: 'asha@example.test', phone: '9000000001', panOnFile: true, addresses: [savedHome, savedWork] };
const enquiries = [
  { _id: 'e1', source: 'custom_jewellery', status: 'in_progress', message: 'Ring with my initials', createdAt: '2026-12-01T10:00:00.000Z' },
  { _id: 'e2', source: 'contact', status: 'new', message: 'Store timings?', createdAt: '2026-12-02T10:00:00.000Z' },
];

vi.mock('../src/api/client', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), interceptors: { response: { use: vi.fn() } } },
}));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  window.location.hash = '';
  useCartStore.getState().replaceItems([]);
  api.get.mockImplementation((url) => {
    if (url === '/customer/me') return Promise.resolve({ data: { data: profile } });
    if (url === '/customer/orders') return Promise.resolve({ data: { data: [] } });
    if (url === '/customer/enquiries') return Promise.resolve({ data: { data: enquiries } });
    if (url.startsWith('/products/')) return Promise.resolve({ data: { data: product } });
    if (url === '/customer/cart') return Promise.resolve({ data: { data: { items: [] } } });
    return Promise.resolve({ data: { data: [] } });
  });
  api.put.mockResolvedValue({ data: { data: {} } });
  api.post.mockImplementation((url) => {
    if (url === '/customer/cart/quote') return Promise.resolve({ data: { data: { items: [{ unitPricePaise: 4_500_000 }], subtotalPaise: 4_500_000, discountPaise: 0, totalPaise: 4_500_000 } } });
    if (url === '/customer/order-enquiry') return Promise.resolve({ data: { data: { orderNo: 'BD261221-ABC123' } } });
    // Stop before the Razorpay window: payment is not configured in this test.
    if (url === '/customer/payment/razorpay/order') return Promise.reject({ response: { data: { error: { message: 'Online payment is not configured.' } } } });
    return Promise.resolve({ data: { data: {} } });
  });
});

describe('account menu', () => {
  it('lists every account section and supports keyboard use', async () => {
    const onSignOut = vi.fn();
    render(<MemoryRouter><AccountMenu user={{ name: 'Asha Kumar' }} onSignOut={onSignOut} /></MemoryRouter>);
    const trigger = screen.getByRole('button', { name: 'Account menu for Asha' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const menu = await screen.findByRole('menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const labels = screen.getAllByRole('menuitem').map((item) => item.textContent);
    expect(labels).toEqual(['Profile & account details', 'My Orders', 'Order Tracking', 'Enquiry Status', 'Customization Requests', 'Wishlist', 'Cart', 'Saved Addresses', 'Sign out']);
    expect(screen.getByRole('menuitem', { name: 'Customization Requests' })).toHaveAttribute('href', '/account?tab=customization');

    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});

describe('account page', () => {
  it('shows customization requests and other enquiries in separate sections', async () => {
    render(<MemoryRouter initialEntries={['/account?tab=customization']}><AccountPage /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Customization Requests' })).toBeInTheDocument();
    expect(await screen.findByText('Ring with my initials')).toBeInTheDocument();
    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.queryByText('Store timings?')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Enquiry Status/ }));
    expect(await screen.findByText('Store timings?')).toBeInTheDocument();
    expect(screen.queryByText('Ring with my initials')).not.toBeInTheDocument();
  });

  it('asks signed-out visitors to sign in', async () => {
    api.get.mockRejectedValue({ response: { status: 401, data: { error: { message: 'Authentication required' } } } });
    render(<MemoryRouter initialEntries={['/account?tab=orders']}><AccountPage /></MemoryRouter>);
    expect(await screen.findByRole('button', { name: 'Sign in or create account' })).toBeInTheDocument();
  });
});

describe('checkout address selection', () => {
  const cartItem = { k: 'BD-R01|18 KT||Yellow|EF-VVS', c: 'BD-R01', pur: '18 KT', size: '', col: 'Yellow', diamondQuality: 'EF-VVS', q: 1 };

  it('preselects the default saved address and sends the chosen address id with the order', async () => {
    storage.set('user', { id: 'u1', name: 'Asha Kumar', email: 'asha@example.test' });
    useCartStore.getState().replaceItems([cartItem]);
    window.location.hash = 'delivery';
    render(<MemoryRouter><CartPage /></MemoryRouter>);

    const home = await screen.findByRole('radio', { name: /Home · Default/ });
    expect(home).toBeChecked();
    expect(screen.getByLabelText('Full name *')).toHaveValue('Asha Kumar');
    expect(screen.queryByLabelText('Address *')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Work/ }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/customer/cart/quote', expect.anything()));
    await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: /Place order/ })[0]); });

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/customer/order-enquiry', expect.objectContaining({ addressId: 'a2', storePickup: false })));
    const body = api.post.mock.calls.find(([url]) => url === '/customer/order-enquiry')[1];
    expect(body).not.toHaveProperty('address');
    expect(body.contact).toEqual({ name: 'Asha Kumar', phone: '9000000001', email: 'asha@example.test' });
    expect(await screen.findByText('Online payment is not configured.')).toBeInTheDocument();
    // A failed order gets its own status screen; the cart is kept for a retry.
    expect(screen.getByText('Order not completed')).toBeInTheDocument();
    expect(screen.getByText(/Taking you to checkout in/)).toBeInTheDocument();
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it('finishes a paid order and empties the cart when the customer returns from payment', async () => {
    useCartStore.getState().replaceItems([cartItem]);
    storage.set('pendingOrder', { key: 'checkout-key-12345678', orderNo: 'BD261222-PAID01', name: 'Guest', mobile: '9000000009', total: '₹45,000', at: Date.now() });
    api.post.mockImplementation((url) => {
      if (url === '/customer/payment/razorpay/status') return Promise.resolve({ data: { data: { orderNo: 'BD261222-PAID01', paymentStatus: 'paid' } } });
      return Promise.resolve({ data: { data: { items: [], subtotalPaise: 0, discountPaise: 0, totalPaise: 0 } } });
    });
    render(<MemoryRouter><CartPage /></MemoryRouter>);
    expect(await screen.findByText('Order placed!')).toBeInTheDocument();
    expect(screen.getByText('BD261222-PAID01')).toBeInTheDocument();
    expect(screen.getByText(/Taking you to the shop in/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/customer/payment/razorpay/status', { idempotencyKey: 'checkout-key-12345678' });
    expect(useCartStore.getState().items).toEqual([]);
    expect(storage.get('pendingOrder', null)).toBeNull();
  });

  it('keeps guest checkout with a typed address', async () => {
    useCartStore.getState().replaceItems([cartItem]);
    window.location.hash = 'delivery';
    render(<MemoryRouter><CartPage /></MemoryRouter>);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    type('Full name *', 'Guest Buyer'); type('Mobile *', '9000000009'); type('Email *', 'guest@example.test');
    type('Address *', '1 Temple St'); type('Pincode *', '625001'); type('City *', 'Madurai'); type('State', 'Tamil Nadu');
    // The Delivery step's Place order button submits the form and places the order straight away.
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/customer/cart/quote', expect.anything()));
    await act(async () => { fireEvent.submit(document.getElementById('adf')); });
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/customer/order-enquiry', expect.objectContaining({
      address: { line1: '1 Temple St', city: 'Madurai', pincode: '625001', state: 'Tamil Nadu' },
    })));
    expect(api.post).not.toHaveBeenCalledWith('/customer/addresses', expect.anything());
  });
});

describe('enquiry routing', () => {
  it('sends signed-in enquiries through the account so they appear under Enquiry Status', () => {
    expect(enquiryPath('general')).toBe('/enquiries/general');
    storage.set('user', { id: 'u1', name: 'Asha' });
    expect(enquiryPath('product')).toBe('/customer/enquiries/submit/product');
  });
});
