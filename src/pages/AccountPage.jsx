import { useCallback, useEffect, useState } from 'react';
import api from '@/api/client';
import { isValidIndianMobile, normalizeIndianMobile, MOBILE_ERROR } from '@/utils/phone';
import useUiStore from '@/stores/uiStore';
import { storage } from '@/utils/storage';
import { formatPrice } from '@/utils/format';
import { Link, useSearchParams } from 'react-router-dom';
import { Heart, LogOut, MapPin, MessageSquareText, ReceiptText, Route, ShoppingBag, Sparkles, UserRound } from 'lucide-react';
import { WishlistPanel } from '@/components/ui/Modal';

const emptyAddress = { label: '', name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', isDefault: false };
const TABS = [
  ['profile', 'Profile Info', UserRound],
  ['orders', 'My Orders', ReceiptText],
  ['tracking', 'Order Tracking', Route],
  ['enquiries', 'Enquiry Status', MessageSquareText],
  ['customization', 'Customization Requests', Sparkles],
  ['wishlist', 'Wishlist', Heart],
  ['addresses', 'Saved Addresses', MapPin],
];
const CUSTOMIZATION_SOURCES = ['customization', 'custom_jewellery'];
const ENQUIRY_STATUS = { new: 'Sent', in_progress: 'In progress', resolved: 'Resolved' };
const ENQUIRY_TYPE = { contact: 'Contact form', enquiry: 'Enquiry', general: 'Enquiry', appointment: 'Appointment', product_enquiry: 'Product enquiry', customization: 'Product customization', custom_jewellery: 'Custom jewellery' };
const PAYMENT_LABEL = { pending: 'Payment pending', paid: 'Paid', failed: 'Payment failed', cancelled: 'Payment not completed', refunded: 'Refunded', partially_refunded: 'Partly refunded' };
const errorText = (error, fallback) => error?.response?.data?.error?.message || fallback;

function OrderDetailPanel({ orderId, onClose }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true); setError('');
    api.get(`/customer/orders/${orderId}`)
      .then((r) => setOrder(r.data.data))
      .catch((e) => setError(errorText(e, 'Unable to load order.')))
      .finally(() => setLoading(false));
  }, [orderId]);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  if (loading) return <section className="ccard" style={{ padding: 20, marginBottom: 20 }}><p role="status">Loading order…</p></section>;
  if (error) return <section className="ccard" style={{ padding: 20, marginBottom: 20 }}><p role="alert">{error}</p><button className="btn line" onClick={onClose}>Back to orders</button></section>;
  if (!order) return null;
  const address = order.shippingAddress || {};

  return <section className="ccard" style={{ padding: 20, marginBottom: 20 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
      <h2>Order {order.orderNo}</h2>
      <button className="btn line" onClick={onClose}>Back</button>
    </div>
    <p><strong>Status:</strong> {order.status?.replace(/_/g, ' ')} · <strong>Payment:</strong> {PAYMENT_LABEL[order.paymentStatus] || order.paymentStatus} · <strong>Placed:</strong> {new Date(order.createdAt).toLocaleDateString()}</p>

    <h3 style={{ marginTop: 16 }}>Items</h3>
    <div className="table-scroll">
      <table className="admin-table">
        <thead><tr><th>Product</th><th>SKU</th><th>Qty</th><th>Options</th><th>Price</th></tr></thead>
        <tbody>{(order.items || []).map((item, i) => <tr key={i}>
          <td>{item.name}</td><td>{item.sku}</td><td>{item.qty}</td>
          <td>{[item.purity, item.colour, item.size].filter(Boolean).join(', ') || '—'}</td>
          <td>{item.lineTotalPaise ? formatPrice(item.lineTotalPaise) : '—'}</td>
        </tr>)}</tbody>
      </table>
    </div>

    {order.totals?.grandTotal != null && <p style={{ marginTop: 12 }}><strong>Total:</strong> {formatPrice(order.totals.grandTotal)}</p>}
    {order.coupon?.code && <p>Coupon: {order.coupon.code} · Discount: {formatPrice(order.coupon.discountPaise || 0)}</p>}

    <h3 style={{ marginTop: 16 }}>{address.line1 === 'Store pickup' ? 'Collection' : 'Shipping'}</h3>
    <p>{[address.name, address.line1, address.line2, address.city, address.state, address.pincode].filter(Boolean).join(', ') || 'No shipping address'}</p>
    {order.shipment?.carrier && <p>Carrier: {order.shipment.carrier}{order.shipment.trackingNo ? ` · Tracking: ${order.shipment.trackingNo}` : ''}</p>}
    {order.shipment?.trackingUrl && <p><a href={order.shipment.trackingUrl} target="_blank" rel="noopener noreferrer">Track shipment</a></p>}

    {order.giftMessage?.to && <><h3 style={{ marginTop: 16 }}>Gift message</h3><p>To: {order.giftMessage.to} · From: {order.giftMessage.from || '—'}<br />{order.giftMessage.message}</p></>}

    {(order.statusHistory || []).length > 0 && <>
      <h3 style={{ marginTop: 16 }}>Status history</h3>
      <div className="table-scroll"><table className="admin-table"><thead><tr><th>Status</th><th>Date</th></tr></thead><tbody>
        {order.statusHistory.map((entry, i) => <tr key={i}><td>{entry.status?.replace(/_/g, ' ')}</td><td>{new Date(entry.at).toLocaleString()}</td></tr>)}
      </tbody></table></div>
    </>}
  </section>;
}

function PasswordChangeSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const submit = async (event) => {
    event.preventDefault(); setMessage(''); setIsError(false);
    if (newPassword !== confirm) { setMessage('Passwords do not match.'); setIsError(true); return; }
    if (newPassword.length < 8) { setMessage('New password must be at least 8 characters.'); setIsError(true); return; }
    setBusy(true);
    try {
      await api.post('/customer/change-password', { currentPassword, newPassword });
      setCurrentPassword(''); setNewPassword(''); setConfirm('');
      setMessage('Password changed. Other devices have been signed out.');
    } catch (error) { setMessage(errorText(error, 'Unable to change password.')); setIsError(true); }
    finally { setBusy(false); }
  };

  return <section className="ccard account-subpanel">
    <h2>Change password</h2>
    {message && <p role={isError ? 'alert' : 'status'}>{message}</p>}
    <form className="account-form" onSubmit={submit}>
      <label>Current password<input type="password" autoComplete="current-password" required minLength={1} maxLength={200} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
      <label>New password<input type="password" autoComplete="new-password" required minLength={8} maxLength={200} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" required minLength={8} maxLength={200} value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
      <button className="btn navy" disabled={busy}>{busy ? 'Changing…' : 'Change password'}</button>
    </form>
  </section>;
}

// Signed-in enquiries (Enquiry Status) or customization requests, loaded when the tab opens.
function EnquiryList({ kind }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const openModal = useUiStore((state) => state.openModal);
  const load = useCallback(() => {
    setError(''); setRows(null);
    api.get('/customer/enquiries').then((r) => setRows(r.data.data || [])).catch((e) => setError(errorText(e, 'Unable to load your requests.')));
  }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  const customization = kind === 'customization';
  const list = (rows || []).filter((row) => CUSTOMIZATION_SOURCES.includes(row.source) === customization);

  return <section className="ccard account-subpanel">
    <div className="account-subpanel-heading"><div><p className="account-kicker">{customization ? 'BESPOKE DESIGNS' : 'YOUR QUESTIONS'}</p><h2>{customization ? 'Customization Requests' : 'Enquiry Status'}</h2></div>{rows && <span>{list.length} request{list.length === 1 ? '' : 's'}</span>}</div>
    {error ? <div role="alert"><p>{error}</p><button className="btn line" onClick={load}>Retry</button></div>
      : !rows ? <p role="status">Loading…</p>
      : list.length ? <div className="account-tracking-list">{list.map((row) => <article className="account-tracking-card" key={row._id}>
        <div className="account-tracking-head">
          <div><strong>{ENQUIRY_TYPE[row.source] || 'Enquiry'}{row.product?.name ? ` · ${row.product.name}` : ''}</strong><p>Sent {new Date(row.createdAt).toLocaleDateString()}{row.product?.sku ? ` · ${row.product.sku}` : ''}</p></div>
          <span className={`account-status-pill is-${row.status}`}>{ENQUIRY_STATUS[row.status] || row.status}</span>
        </div>
        {row.message && <p className="account-enquiry-message">{row.message}</p>}
      </article>)}</div>
      : <div className="account-empty"><h3>{customization ? 'No customization requests yet' : 'No enquiries yet'}</h3>
        <p>{customization ? 'Customization requests you send while signed in will appear here with their status.' : 'Enquiries and appointment requests you send while signed in will appear here.'}</p>
        {customization && <button className="btn navy" style={{ marginTop: 14 }} onClick={() => openModal('custom', { mode: 'bespoke' })}>Request a custom design</button>}
      </div>}
  </section>;
}

function AddressBook({ addresses, setAddresses, setMessage }) {
  const [form, setForm] = useState(emptyAddress);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const saveAddress = async (event) => {
    event.preventDefault(); setError(''); setMessage('');
    if (/^india$/i.test(form.country.trim()) && !/^\d{6}$/.test(form.pincode.trim())) { setError('Enter a 6-digit PIN code.'); return; }
    if (!isValidIndianMobile(form.phone)) { setError(`${MOBILE_ERROR}.`); return; }
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.entries({ ...form, phone: normalizeIndianMobile(form.phone) }).filter(([key, value]) => key === 'isDefault' || String(value).trim() !== ''));
      const response = editing ? await api.put(`/customer/addresses/${editing}`, body) : await api.post('/customer/addresses', body);
      const saved = response.data.data;
      setAddresses((current) => {
        const next = editing ? current.map((item) => item._id === editing ? saved : item) : [...current, saved];
        return saved.isDefault ? next.map((item) => ({ ...item, isDefault: item._id === saved._id })) : next;
      });
      setForm(emptyAddress); setEditing(null); setMessage('Address saved.');
    } catch (err) { setError(errorText(err, 'Unable to save address.')); }
    finally { setBusy(false); }
  };
  const makeDefault = async (id) => {
    setError('');
    try { const response = await api.put(`/customer/addresses/${id}/default`); setAddresses(response.data.data); setMessage('Default address updated.'); }
    catch (err) { setError(errorText(err, 'Unable to update the default address.')); }
  };
  const removeAddress = async (id) => {
    setError('');
    try {
      await api.delete(`/customer/addresses/${id}`);
      setAddresses((current) => {
        const next = current.filter((item) => item._id !== id);
        return next.length && !next.some((item) => item.isDefault) ? next.map((item, index) => ({ ...item, isDefault: index === 0 })) : next;
      });
      setMessage('Address removed.');
    } catch (err) { setError(errorText(err, 'Unable to remove address.')); }
  };

  return <section className="ccard account-subpanel">
    <div className="account-subpanel-heading"><div><p className="account-kicker">DELIVERY</p><h2>Saved addresses</h2></div><span>{addresses.length} of 10</span></div>
    {error && <p className="er" role="alert">{error}</p>}
    {addresses.length ? <div className="address-list">{addresses.map((address) => <article key={address._id} className="address-card">
      <strong>{address.label || address.name}{address.isDefault ? ' · Default' : ''}</strong>
      <p>{address.name}<br />{address.line1}{address.line2 ? `, ${address.line2}` : ''}<br />{address.city}, {address.state} {address.pincode}, {address.country}<br />{address.phone}</p>
      <div className="address-card-actions">
        <button className="btn line" onClick={() => { setEditing(address._id); setForm(Object.fromEntries(Object.keys(emptyAddress).map((key) => [key, address[key] ?? emptyAddress[key]]))); }}>Edit</button>
        {!address.isDefault && <button className="btn line" onClick={() => makeDefault(address._id)}>Set as default</button>}
        <button className="btn line" onClick={() => removeAddress(address._id)} aria-label={`Remove ${address.label || address.line1}`}>Remove</button>
      </div>
    </article>)}</div> : <div className="account-empty"><h3>No saved addresses</h3><p>Add an address to choose it quickly at checkout.</p></div>}
    {(editing || addresses.length < 10) && <form className="account-form" onSubmit={saveAddress}>
      <h3>{editing ? 'Edit address' : 'Add address'}</h3>
      {[['label', 'Label (e.g. Home)'], ['name', 'Recipient name'], ['phone', 'Phone'], ['line1', 'Address line 1'], ['line2', 'Address line 2'], ['city', 'City'], ['state', 'State'], ['pincode', 'PIN code'], ['country', 'Country']].map(([key, label]) =>
        <label key={key}>{label}<input required={!['label', 'line2'].includes(key)} type={key === 'phone' ? 'tel' : 'text'} inputMode={['phone', 'pincode'].includes(key) ? 'numeric' : undefined}
          autoComplete={{ name: 'name', phone: 'tel', line1: 'address-line1', line2: 'address-line2', city: 'address-level2', state: 'address-level1', pincode: 'postal-code', country: 'country-name' }[key]}
          pattern={key === 'phone' ? '[6-9][0-9]{9}' : undefined} title={key === 'phone' ? MOBILE_ERROR : undefined}
          maxLength={key === 'phone' ? 10 : key.startsWith('line') ? 200 : key === 'label' ? 40 : 120} value={key === 'phone' ? normalizeIndianMobile(form[key]) : form[key] || ''} onChange={(e) => setForm({ ...form, [key]: key === 'phone' ? normalizeIndianMobile(e.target.value) : e.target.value })} /></label>
      )}
      <label className="check-row"><input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />Set as default</label>
      <button className="btn navy" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save address' : 'Add address'}</button>
      {editing && <button type="button" className="btn line" onClick={() => { setEditing(null); setForm(emptyAddress); }}>Cancel</button>}
    </form>}
  </section>;
}

export default function AccountPage() {
  const modal = useUiStore((state) => state.modal);
  const openModal = useUiStore((state) => state.openModal);
  const [profile, setProfile] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [profileForm, setProfileForm] = useState({ firstName: '', lastName: '', phone: '' });
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some(([key]) => key === requestedTab) ? requestedTab : 'profile';
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewOrder, setViewOrder] = useState(null);

  const load = useCallback(async () => {
    setStatus('loading'); setError('');
    try {
      const [account, orderList] = await Promise.all([api.get('/customer/me'), api.get('/customer/orders', { params: { page: 1, limit: 50 } })]);
      const accountProfile = account.data.data;
      const [firstName = '', ...restName] = String(accountProfile.name || '').trim().split(/\s+/);
      setProfile(accountProfile); setAddresses(accountProfile.addresses || []); setOrders(orderList.data.data || []);
      setProfileForm({ firstName, lastName: restName.join(' '), phone: normalizeIndianMobile(accountProfile.phone) }); setStatus('ready');
    } catch (err) { setStatus(err?.response?.status === 401 ? 'signed-out' : 'error'); setError(errorText(err, 'Unable to load your account.')); }
  }, []);
  useEffect(() => { const timer = setTimeout(load, 0); return () => clearTimeout(timer); }, [load, modal]);

  const saveProfile = async (event) => {
    event.preventDefault(); setBusy(true); setMessage('');
    if (!isValidIndianMobile(profileForm.phone)) { setMessage(`${MOBILE_ERROR}.`); setBusy(false); return; }
    try {
      const fullName = `${profileForm.firstName.trim()} ${profileForm.lastName.trim()}`.trim();
      const phone = normalizeIndianMobile(profileForm.phone);
      const response = await api.put('/customer/profile', { name: fullName, phone });
      setProfile((current) => ({ ...current, ...response.data.data }));
      storage.set('user', { id: profile._id, name: fullName, email: profile.email, m: phone });
      setMessage('Profile saved.');
    } catch (err) { setMessage(errorText(err, 'Unable to save profile.')); }
    finally { setBusy(false); }
  };

  const signOut = async () => {
    try { await api.post('/customer/logout'); } catch { /* Local sign-out still works. */ }
    finally { storage.set('user', null); setProfile(null); setStatus('signed-out'); }
  };
  const selectTab = (key) => { setSearchParams(key === 'profile' ? {} : { tab: key }); setViewOrder(null); setMessage(''); };

  if (status === 'signed-out') return <main className="wrap" style={{ padding: '64px 0', minHeight: '55vh' }}>
    <h1 className="serif">Your Account</h1>
    <p className="mute">Sign in to see your orders, order tracking, enquiries, customization requests, wishlist and saved addresses.</p>
    <button className="btn navy" onClick={() => openModal('login')}>Sign in or create account</button>
  </main>;
  if (status === 'loading') return <main className="wrap" style={{ padding: '64px 0' }}><p role="status">Loading account…</p></main>;
  if (status === 'error') return <main className="wrap" style={{ padding: '64px 0' }}><p role="alert">{error}</p><button className="btn navy" onClick={load}>Retry</button></main>;

  const initials = String(profile.name || 'Blumaq Customer').trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
  const trackableOrders = orders.filter((order) => order.paymentStatus !== 'cancelled');
  const trackSteps = ['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered'];
  const renderTrack = (order) => {
    const current = trackSteps.indexOf(order.status);
    const cancelled = ['cancelled', 'returned'].includes(order.status);
    return <div className={`account-track${cancelled ? ' is-cancelled' : ''}`} aria-label={`Order status: ${order.status?.replace(/_/g, ' ')}`}>
      {trackSteps.map((step, index) => <div className={`account-track-step${!cancelled && current >= index ? ' is-done' : ''}`} key={step}>
        <span className="account-track-dot" /><span>{step.replace(/_/g, ' ')}</span>
      </div>)}
    </div>;
  };

  return <main className="wrap account-dashboard">
    <header className="account-dashboard-head">
      <div><p className="account-kicker">BLUMAQ DIAMONDS</p><h1>My Account</h1><p>Manage your profile, orders, requests and addresses.</p></div>
    </header>
    {message && <p className="account-message" role="status">{message}</p>}
    <div className="account-layout">
      <aside className="account-sidebar">
        <nav className="account-tabs" aria-label="Account sections">
          {TABS.map(([key, label, Icon]) =>
            <button type="button" key={key} className={activeTab === key ? 'is-active' : ''} aria-current={activeTab === key ? 'page' : undefined} onClick={() => selectTab(key)}><Icon className="account-nav-icon" aria-hidden="true" />{label}{key === 'orders' && <span className="account-order-count">{orders.length}</span>}</button>
          )}
          <Link className="account-tab-link" to="/cart"><ShoppingBag className="account-nav-icon" aria-hidden="true" />Cart</Link>
          <button type="button" className="account-signout" onClick={signOut}><LogOut className="account-nav-icon" aria-hidden="true" />Sign out</button>
        </nav>
      </aside>
      <div className="account-content">
    {activeTab === 'profile' && <div className="account-panel-stack">
      <section className="ccard account-profile-card">
        <div className="account-profile-hero"><div className="account-avatar" aria-hidden="true">{initials}</div><div><p className="account-kicker">PROFILE INFO</p><h2>{profile.name}</h2><p>{profile.email}</p></div></div>
        <form className="account-form account-profile-form" onSubmit={saveProfile}>
          <label>First name<input required maxLength={80} autoComplete="given-name" value={profileForm.firstName} onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })} /></label>
          <label>Last name<input required maxLength={80} autoComplete="family-name" value={profileForm.lastName} onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })} /></label>
          <label>Phone number<input type="tel" required inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" title={MOBILE_ERROR} minLength={10} maxLength={10} value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: normalizeIndianMobile(e.target.value) })} /></label>
          <label>Email<input type="email" disabled value={profile.email || ''} /></label>
          <p className="account-pan-status">PAN: {profile.panOnFile ? 'on file (stored securely, not shown)' : 'not on file — contact the store if you need to add it'}</p>
          <button className="btn navy" disabled={busy}>{busy ? 'Saving…' : 'Update profile'}</button>
        </form>
      </section>
      <PasswordChangeSection />
    </div>}

    {activeTab === 'addresses' && <AddressBook addresses={addresses} setAddresses={setAddresses} setMessage={setMessage} />}

    {activeTab === 'orders' && (viewOrder
      ? <OrderDetailPanel orderId={viewOrder} onClose={() => setViewOrder(null)} />
      : <section className="ccard account-subpanel"><div className="account-subpanel-heading"><div><p className="account-kicker">PURCHASE HISTORY</p><h2>My Orders</h2></div><span>{orders.length} order{orders.length === 1 ? '' : 's'}</span></div>
        {orders.length ? <div className="table-scroll"><table className="admin-table account-orders-table"><thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Payment</th><th>Total</th><th></th></tr></thead>
          <tbody>{orders.map((order) => <tr key={order._id}><td>{order.orderNo}</td><td>{new Date(order.createdAt).toLocaleDateString()}</td><td>{order.status?.replace(/_/g, ' ')}</td><td>{PAYMENT_LABEL[order.paymentStatus] || order.paymentStatus}</td><td>{order.totals?.grandTotal == null ? '—' : formatPrice(order.totals.grandTotal)}</td><td><button className="btn line" onClick={() => setViewOrder(order._id)}>View details</button></td></tr>)}</tbody>
        </table></div> : <div className="account-empty"><h3>No orders yet</h3><p>Your orders will appear here after checkout.</p></div>}
      </section>)}

    {activeTab === 'tracking' && (viewOrder && trackableOrders.some((order) => order._id === viewOrder)
      ? <OrderDetailPanel orderId={viewOrder} onClose={() => setViewOrder(null)} />
      : <section className="ccard account-subpanel"><div className="account-subpanel-heading"><div><p className="account-kicker">DELIVERY UPDATES</p><h2>Order Tracking</h2></div></div>
        {trackableOrders.length ? <div className="account-tracking-list">{trackableOrders.map((order) => <article className="account-tracking-card" key={order._id}>
          <div className="account-tracking-head"><div><strong>{order.orderNo}</strong><p>Placed {new Date(order.createdAt).toLocaleDateString()} · {PAYMENT_LABEL[order.paymentStatus] || order.paymentStatus}</p></div><button className="btn line" onClick={() => setViewOrder(order._id)}>Order details</button></div>
          {renderTrack(order)}
          {order.shipment?.trackingNo ? <p className="account-tracking-reference">Tracking number: <strong>{order.shipment.trackingNo}</strong>{order.shipment.carrier ? ` · ${order.shipment.carrier}` : ''}</p> : <p className="account-tracking-reference">Tracking information will appear here once your order is dispatched.</p>}
          {order.shipment?.trackingUrl && <a className="account-track-link" href={order.shipment.trackingUrl} target="_blank" rel="noopener noreferrer">Track with carrier ↗</a>}
        </article>)}</div> : <div className="account-empty"><h3>No orders to track</h3><p>Your delivery updates will appear here.</p></div>}
      </section>)}

    {activeTab === 'enquiries' && <EnquiryList key="enquiries" kind="enquiries" />}
    {activeTab === 'customization' && <EnquiryList key="customization" kind="customization" />}
    {activeTab === 'wishlist' && <section className="ccard account-subpanel"><div className="account-subpanel-heading"><div><p className="account-kicker">SAVED DESIGNS</p><h2>Wishlist</h2></div></div><WishlistPanel /></section>}
      </div>
    </div>
  </main>;
}
