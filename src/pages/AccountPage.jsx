import { useCallback, useEffect, useState } from 'react';
import api from '@/api/client';
import useUiStore from '@/stores/uiStore';
import { storage } from '@/utils/storage';
import { formatPrice } from '@/utils/format';

const emptyAddress = { label: '', name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', isDefault: false };

function OrderDetailPanel({ orderId, onClose }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true); setError('');
    api.get(`/customer/orders/${orderId}`)
      .then((r) => setOrder(r.data.data))
      .catch((e) => setError(e?.response?.data?.error?.message || 'Unable to load order.'))
      .finally(() => setLoading(false));
  }, [orderId]);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  if (loading) return <section className="ccard" style={{ padding: 20, marginBottom: 20 }}><p>Loading order…</p></section>;
  if (error) return <section className="ccard" style={{ padding: 20, marginBottom: 20 }}><p role="alert">{error}</p><button className="btn line" onClick={onClose}>Back to orders</button></section>;
  if (!order) return null;

  return <section className="ccard" style={{ padding: 20, marginBottom: 20 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
      <h2>Order {order.orderNo}</h2>
      <button className="btn line" onClick={onClose}>Back</button>
    </div>
    <p><strong>Status:</strong> {order.status?.replace(/_/g, ' ')} · <strong>Payment:</strong> {order.paymentStatus} · <strong>Placed:</strong> {new Date(order.createdAt).toLocaleDateString()}</p>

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

    <h3 style={{ marginTop: 16 }}>Shipping</h3>
    <p>{order.shippingAddress ? [order.shippingAddress.name, order.shippingAddress.line1, order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.pincode].filter(Boolean).join(', ') : 'No shipping address'}</p>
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
    if (newPassword.length < 10) { setMessage('New password must be at least 10 characters.'); setIsError(true); return; }
    setBusy(true);
    try {
      await api.post('/customer/change-password', { currentPassword, newPassword });
      setCurrentPassword(''); setNewPassword(''); setConfirm('');
      setMessage('Password changed. Other sessions have been signed out.');
    } catch (error) { setMessage(error?.response?.data?.error?.message || 'Unable to change password.'); setIsError(true); }
    finally { setBusy(false); }
  };

  return <section className="ccard" style={{ padding: 20, marginBottom: 20 }}>
    <h2>Change password</h2>
    {message && <p role={isError ? 'alert' : 'status'}>{message}</p>}
    <form className="account-form" onSubmit={submit}>
      <label>Current password<input type="password" required minLength={1} maxLength={200} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
      <label>New password<input type="password" required minLength={10} maxLength={200} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
      <label>Confirm new password<input type="password" required minLength={10} maxLength={200} value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
      <button className="btn navy" disabled={busy}>{busy ? 'Changing…' : 'Change password'}</button>
    </form>
  </section>;
}

export default function AccountPage() {
  const modal = useUiStore((state) => state.modal);
  const openModal = useUiStore((state) => state.openModal);
  const [profile, setProfile] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(emptyAddress);
  const [editing, setEditing] = useState(null);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewOrder, setViewOrder] = useState(null);

  const load = useCallback(async () => {
    setStatus('loading'); setError('');
    try {
      const [account, orderList] = await Promise.all([api.get('/customer/me'), api.get('/customer/orders', { params: { page: 1, limit: 10 } })]);
      setProfile(account.data.data); setAddresses(account.data.data.addresses || []); setOrders(orderList.data.data || []);
      setProfileForm({ name: account.data.data.name || '', phone: String(account.data.data.phone || '').replace(/\D/g, '').slice(-10) }); setStatus('ready');
    } catch (err) { setStatus(err?.response?.status === 401 ? 'signed-out' : 'error'); setError(err?.response?.data?.error?.message || 'Unable to load your account.'); }
  }, []);
  useEffect(() => { const timer = setTimeout(load, 0); return () => clearTimeout(timer); }, [load, modal]);

  const saveProfile = async (event) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const response = await api.put('/customer/profile', profileForm);
      setProfile((current) => ({ ...current, ...response.data.data }));
      storage.set('user', { id: profile._id, name: profileForm.name, email: profile.email, m: profileForm.phone });
      setMessage('Profile saved.');
    } catch (err) { setMessage(err?.response?.data?.error?.message || 'Unable to save profile.'); }
    finally { setBusy(false); }
  };

  const saveAddress = async (event) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const response = editing ? await api.put(`/customer/addresses/${editing}`, form) : await api.post('/customer/addresses', form);
      const saved = response.data.data;
      setAddresses((current) => {
        const next = editing ? current.map((item) => item._id === editing ? saved : item) : [...current, saved];
        return saved.isDefault ? next.map((item) => ({ ...item, isDefault: item._id === saved._id })) : next;
      });
      setForm(emptyAddress); setEditing(null); setMessage('Address saved.');
    } catch (err) { setMessage(err?.response?.data?.error?.message || 'Unable to save address.'); }
    finally { setBusy(false); }
  };

  const removeAddress = async (id) => {
    setMessage('');
    try { await api.delete(`/customer/addresses/${id}`); setAddresses((current) => current.filter((item) => item._id !== id)); setMessage('Address removed.'); }
    catch (err) { setMessage(err?.response?.data?.error?.message || 'Unable to remove address.'); }
  };

  const signOut = async () => {
    try { await api.post('/customer/logout'); } catch { /* Local sign-out still works. */ }
    finally { storage.set('user', null); setProfile(null); setStatus('signed-out'); }
  };

  if (status === 'signed-out') return <main className="wrap" style={{ padding: '64px 0', minHeight: '55vh' }}>
    <h1 className="serif">Your Account</h1>
    <p className="mute">Sign in to manage your details, addresses, and orders.</p>
    <button className="btn navy" onClick={() => openModal('login')}>Sign in or create account</button>
  </main>;
  if (status === 'loading') return <main className="wrap" style={{ padding: '64px 0' }}><p role="status">Loading account…</p></main>;
  if (status === 'error') return <main className="wrap" style={{ padding: '64px 0' }}><p role="alert">{error}</p><button className="btn navy" onClick={load}>Retry</button></main>;

  return <main className="wrap" style={{ padding: '40px 0 72px' }}>
    <header className="page-head"><h1 className="serif">My Account</h1><button className="btn line" onClick={signOut}>Sign out</button></header>
    {message && <p role="status">{message}</p>}

    <section className="ccard" style={{ padding: 20, marginBottom: 20 }}>
      <h2>Profile</h2>
      <form className="account-form" onSubmit={saveProfile}>
        <label>Name<input required maxLength={120} value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} /></label>
        <label>Email<input type="email" disabled value={profile.email || ''} /></label>
        <label>Phone *<input type="tel" required inputMode="numeric" pattern="[0-9]{10}" minLength={10} maxLength={10} value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} /></label>
        <button className="btn navy" disabled={busy}>Save profile</button>
      </form>
    </section>

    <PasswordChangeSection />

    <section className="ccard" style={{ padding: 20, marginBottom: 20 }}>
      <h2>Addresses</h2>
      <div className="address-list">
        {addresses.map((address) => <article key={address._id} className="address-card">
          <strong>{address.label || address.name}{address.isDefault ? ' · Default' : ''}</strong>
          <p>{address.line1}{address.line2 ? `, ${address.line2}` : ''}<br />{address.city}, {address.state} {address.pincode}, {address.country}<br />{address.phone}</p>
          <button className="btn line" onClick={() => { setEditing(address._id); setForm(Object.fromEntries(Object.keys(emptyAddress).map((key) => [key, address[key] ?? emptyAddress[key]]))); }}>Edit</button>
          <button className="btn line" onClick={() => removeAddress(address._id)}>Remove</button>
        </article>)}
      </div>
      <form className="account-form" onSubmit={saveAddress}>
        <h3>{editing ? 'Edit address' : 'Add address'}</h3>
        {[['label', 'Label'], ['name', 'Recipient'], ['phone', 'Phone'], ['line1', 'Address line 1'], ['line2', 'Address line 2'], ['city', 'City'], ['state', 'State'], ['pincode', 'PIN code'], ['country', 'Country']].map(([key, label]) =>
          <label key={key}>{label}<input required={key !== 'label' && key !== 'line2'} maxLength={key.startsWith('line') ? 200 : 120} value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
        )}
        <label className="check-row"><input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />Set as default</label>
        <button className="btn navy" disabled={busy}>{editing ? 'Save address' : 'Add address'}</button>
        {editing && <button type="button" className="btn line" onClick={() => { setEditing(null); setForm(emptyAddress); }}>Cancel</button>}
      </form>
    </section>

    {viewOrder
      ? <OrderDetailPanel orderId={viewOrder} onClose={() => setViewOrder(null)} />
      : <section className="ccard" style={{ padding: 20 }}>
        <h2>Recent orders</h2>
        {orders.length ? <div className="table-scroll">
          <table className="admin-table">
            <thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Payment</th><th>Total</th><th></th></tr></thead>
            <tbody>{orders.map((order) => <tr key={order._id}>
              <td>{order.orderNo}</td>
              <td>{new Date(order.createdAt).toLocaleDateString()}</td>
              <td>{order.status?.replace(/_/g, ' ')}</td>
              <td>{order.paymentStatus}</td>
              <td>{order.totals?.grandTotal == null ? '—' : formatPrice(order.totals.grandTotal)}</td>
              <td><button className="btn line" onClick={() => setViewOrder(order._id)}>View</button></td>
            </tr>)}</tbody>
          </table>
        </div> : <p className="mute">No orders yet.</p>}
      </section>
    }
  </main>;
}
