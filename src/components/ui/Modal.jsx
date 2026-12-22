import { defaultColour, defaultPurity } from '@/utils/purity';
import { useCallback, useEffect, useRef, useState } from 'react';
import Customization from './Customization';
import CustomJewelleryRequest from './CustomJewelleryRequest';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import { formatPrice } from '@/utils/format';
import { assetUrl } from '@/utils/assets';
import useUiStore from '@/stores/uiStore';
import useWishlistStore from '@/stores/wishlistStore';
import useCartStore from '@/stores/cartStore';
import { storage } from '@/utils/storage';
import api from '@/api/client';
import { isValidIndianMobile, normalizeIndianMobile, MOBILE_ERROR } from '@/utils/phone';
import { enquiryPath } from '@/api/siteRequests';
import StatusRedirect from './StatusRedirect';
import { getLenis } from '@/hooks/useLenis';
import { instagramEmbedUrl } from '@/utils/instagram';

import { getBusinessContact } from '@/utils/businessContact';

const waBase = () => `https://wa.me/${getBusinessContact().whatsapp}?text=`;

export default function Modal() {
  const modal = useUiStore((s) => s.modal);
  const modalData = useUiStore((s) => s.modalData);
  const closeStoreModal = useUiStore((s) => s.closeModal);
  const navigate = useNavigate();
  const panelRef = useRef(null);
  const videoRef = useRef(null);
  const [videoState, setVideoState] = useState('loading');
  const location = useLocation();
  const resetToken = new URLSearchParams(location.search).get('resetToken');
  const activeModal = resetToken ? 'reset' : modal;
  // The reset panel is driven by ?resetToken=; closing it removes the token from the address bar too.
  const closeModal = useCallback(() => {
    if (new URLSearchParams(window.location.search).has('resetToken')) navigate(location.pathname, { replace: true });
    closeStoreModal();
  }, [closeStoreModal, location.pathname, navigate]);

  useEffect(() => {
    if (!activeModal) return;
    const lenis = getLenis();
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    lenis?.stop();
    return () => {
      document.body.style.overflow = oldOverflow;
      lenis?.start();
    };
  }, [activeModal]);

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') closeModal(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [closeModal]);

  useEffect(() => {
    if (activeModal !== 'video') return;
    setVideoState('loading');
    const video = videoRef.current;
    if (!video) return;
    video.play().catch(() => setVideoState('ready'));
  }, [activeModal, modalData?.video]);

  if (!activeModal) return null;

  if (activeModal === 'video') {
    return (
      <>
        <div className="ov open" onClick={closeModal} />
        <div className="modal open vid" role="dialog" aria-modal="true" aria-label="Watch reel">
          <div className="mb">
            <button type="button" className="mx" onClick={closeModal} aria-label="Close"
              style={{ position: 'absolute', zIndex: 3, top: 10, right: 10, background: 'rgba(0,0,0,.4)' }}>
              <Icon name="x" className="s" />
            </button>
            {instagramEmbedUrl(modalData?.instagramUrl) ? (
              <iframe className="reel-ig-player" src={instagramEmbedUrl(modalData.instagramUrl)} title={modalData.heading || modalData.caption || 'Instagram reel'}
                allow="autoplay; encrypted-media; picture-in-picture; clipboard-write" allowFullScreen scrolling="no" />
            ) : <>
            <video ref={videoRef} autoPlay muted src={assetUrl(modalData?.video) || undefined} poster={assetUrl(modalData?.poster) || undefined}
              loop playsInline controls preload="metadata" fetchPriority="high" onLoadedMetadata={() => setVideoState('ready')} onCanPlay={() => setVideoState('ready')} onWaiting={() => setVideoState('loading')}
              onPlaying={() => setVideoState('ready')} onError={() => setVideoState('error')} />
            <div className={`video-load-indicator${videoState === 'ready' ? ' ready' : videoState === 'error' ? ' error' : ''}`} role="status">
              {videoState === 'error' ? 'This video could not be loaded.' : 'Loading video…'}
            </div>
            </>}
          </div>
        </div>
      </>
    );
  }

  const wide = ['wish', 'sizer', 'quickview', 'custom'].includes(activeModal);

  return (
    <>
      <div className="ov open" onClick={closeModal} />
      <div className={`modal open pan-${activeModal}${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={modalTitle(activeModal, modalData)} ref={panelRef}>
        <div className="mh">
          <div>
            <h3>{modalTitle(activeModal, modalData)}</h3>
            {activeModal === 'vcall' && <small>Free, no obligation &mdash; see any design before you buy</small>}
          </div>
          <button className="mx" onClick={closeModal} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        <div className="mb" data-lenis-prevent="">
          <ModalContent modal={activeModal} data={activeModal === 'reset' ? { token: resetToken } : modalData} />
        </div>
      </div>
    </>
  );
}

function modalTitle(name, data) {
  if (name === 'custom' && data?.mode === 'bespoke' && data.popupHeading) return data.popupHeading;
  const titles = {
    login: 'Account',
    forgot: 'Forgot password',
    reset: 'Create a new password',
    wish: 'Wishlist',
    custom: 'Customize your Diamond Jewellery',
    vcall: 'Book an appointment',
    sizer: 'Ring size guide',
    pin: 'Check delivery',
    enquiry: 'Enquire',
    quickview: 'Quick view',
    voucher: 'Apply coupon',
    gift: 'Gift message',
    share: 'Share this design',
  };
  return titles[name] || '';
}

function ModalContent({ modal, data }) {
  switch (modal) {
    case 'wish': return <WishlistPanel />;
    case 'login': return <LoginPanel data={data} />;
    case 'forgot': return <ForgotPasswordPanel email={data?.email || ''} />;
    case 'reset': return <ResetPasswordPanel token={data?.token || ''} />;
    case 'custom': return data?.mode === 'bespoke' ? <CustomJewelleryRequest /> : <Customization data={data} />;
    case 'vcall': return <AppointmentPanel data={data} />;
    case 'sizer': return <RingSizerPanel />;
    case 'pin': return <PincodePanel />;
    case 'enquiry': return <EnquiryPanel data={data} />;
    case 'quickview': return <QuickViewPanel data={data} />;
    case 'voucher': return <VoucherPanel data={data} />;
    case 'gift': return <GiftPanel />;
    case 'share': return <SharePanel data={data} />;
    default: return null;
  }
}

function SharePanel({ data }) {
  const showToast = useUiStore((s) => s.showToast);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(data.url);
      showToast('Link copied');
    } catch {
      showToast('Copy: ' + data.url);
    }
  }

  return (
    <>
      <div className="pv">
        {data.image && <img src={data.image} alt="" />}
        <div><b>{data.name}</b><small>{data.sku} · {formatPrice(data.pricePaise)}</small></div>
      </div>
      <div className="buy2">
        <a className="w" target="_blank" rel="noopener noreferrer"
          href={waBase() + encodeURIComponent(`${data.name} — ${data.url}`)}>
          <Icon name="wa" className="s" />WhatsApp
        </a>
        <a target="_blank" rel="noopener noreferrer"
          href={'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(data.url)}>Facebook</a>
        <button type="button" onClick={copyLink}><Icon name="copy" className="s" />Copy link</button>
      </div>
    </>
  );
}

/* ---------- Wishlist ---------- */
export function WishlistPanel() {
  const items = useWishlistStore((s) => s.items);
  const toggle = useWishlistStore((s) => s.toggle);
  const showToast = useUiStore((s) => s.showToast);
  const [products, setProducts] = useState({});

  useEffect(() => {
    items.forEach((code) => {
      if (products[code]) return;
      api.get(`/products/${code}`)
        .then((res) => {
          const p = res.data?.data;
          if (p) setProducts((prev) => ({ ...prev, [code]: p }));
        })
        .catch(() => {});
    });
  }, [items, products]);

  if (items.length === 0) {
    return (
      <div className="ok" style={{ padding: '30px 16px', textAlign: 'center' }}>
        <div className="tick"><Icon name="heart" /></div>
        <h3>No favourites yet</h3>
        <p>Tap the heart on any design to save it here.</p>
        <Link className="btn gold bl" to="/shop" onClick={() => useUiStore.getState().closeModal()}>Start shopping</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: 16 }}>
      <p className="mute" style={{ fontSize: 13, marginBottom: 12 }}>{items.length} saved design{items.length === 1 ? '' : 's'}</p>
      {items.map((code) => {
        const p = products[code];
        if (!p) return <div key={code} className="mute" style={{ padding: '8px 0', fontSize: 13 }}>{code} — loading…</div>;
        const imgSrc = assetUrl(p.thumbnail?.asset || p.thumbnail || p.images?.[0]?.asset || p.images?.[0], 's');
        return (
          <div key={code} style={{ display: 'flex', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--line, #eee)', alignItems: 'center' }}>
            <Link to={`/product/${p.slug || p.sku}`} onClick={() => useUiStore.getState().closeModal()} style={{ flex: '0 0 60px' }}>
              <img src={imgSrc} alt="" style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 8 }} />
            </Link>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b style={{ fontSize: 13 }}>{p.name}</b>
              <div style={{ fontSize: 13 }}>{formatPrice(p.pricePaise || 0)}</div>
            </div>
            <button style={{ color: 'var(--err, red)', fontSize: 12 }} onClick={() => { toggle(code); showToast('Removed from wishlist'); }}>Remove</button>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Login ---------- */
function LoginPanel({ data }) {
  const navigate = useNavigate();
  const closeModal = useUiStore((s) => s.closeModal);
  const openModal = useUiStore((s) => s.openModal);
  const showToast = useUiStore((s) => s.showToast);
  const syncWishlist = useWishlistStore((s) => s.syncRemote);
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({ firstName: '', lastName: '', email: data?.email || '', mobile: '', pan: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const email = values.email.trim();
    const mobile = values.mobile;
    const pan = values.pan.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    if (register && (!values.firstName.trim() || !values.lastName.trim())) { setError('Enter your first and last name.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Enter a valid email address.'); return; }
    if (register && !isValidIndianMobile(mobile)) { setError(`${MOBILE_ERROR}.`); return; }
    if (register && !/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) { setError('Enter a valid 10-character PAN number.'); return; }
    if (!values.password) { setError('Enter your password.'); return; }
    if (register && values.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (register && values.password !== values.confirmPassword) { setError('Passwords do not match.'); return; }
    setError(''); setBusy(true);
    try {
      // Ensure the guest session exists and combine its persisted cart with local items
      // before authentication changes /customer/cart to the account owner.
      try {
        const guestResponse = await api.get('/customer/cart');
        const combined = new Map(useCartStore.getState().items.map((item) => [item.k, item]));
        for (const row of guestResponse.data?.data?.items || []) {
          const code = row.product?.sku || row.product?.slug;
          if (!code) continue;
          const pur = row.purity || '18 KT'; const size = row.size || ''; const col = row.colour || 'Yellow';
          const diamondQuality = row.diamondQuality || 'EF-VVS';
          const key = [code, pur, size, col, diamondQuality].join('|');
          const localItem = combined.get(key);
          combined.set(key, { k: key, c: code, pur, size, col, diamondQuality, q: Math.max(localItem?.q || 0, row.qty || 1) });
        }
        const guestItems = await Promise.all([...combined.values()].map(async (item) => {
          try {
            const product = (await api.get(`/products/${encodeURIComponent(item.c)}`)).data?.data;
            return product?._id ? { product: product._id, purity: item.pur, colour: item.col, diamondQuality: item.diamondQuality || 'EF-VVS', size: item.size, qty: item.q } : null;
          } catch { return null; }
        }));
        await api.put('/customer/cart', { items: guestItems.filter(Boolean) });
        useCartStore.getState().replaceItems([...combined.values()]);
      } catch { /* Authentication remains available when guest cart sync is unavailable. */ }

      if (register) await api.post('/customer/register', { name: `${values.firstName.trim()} ${values.lastName.trim()}`, email, phone: mobile, pan, password: values.password });
      const response = await api.post('/customer/login', { email, password: values.password });
      storage.set('user', { id: response.data.data.id, name: response.data.data.name, email: response.data.data.email, m: response.data.data.phone || '' });
      await api.post('/customer/cart/merge', {}).catch(() => {});
      try {
        const accountCart = await api.get('/customer/cart');
        const remoteItems = (accountCart.data?.data?.items || []).filter((row) => row.product?.sku || row.product?.slug).map((row) => {
          const code = row.product.sku || row.product.slug;
          const pur = row.purity || '18 KT'; const size = row.size || ''; const col = row.colour || 'Yellow';
          const diamondQuality = row.diamondQuality || 'EF-VVS';
          return { k: [code, pur, size, col, diamondQuality].join('|'), c: code, pur, size, col, diamondQuality, q: row.qty || 1 };
        });
        useCartStore.getState().replaceItems(remoteItems);
      } catch { /* Preserve local items if the account cart cannot be reloaded. */ }
      await syncWishlist();
      closeModal();
      navigate('/');
      showToast(register ? 'Your account is ready' : 'You are logged in');
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      setError(code === 'INVALID_CREDENTIALS' ? 'Incorrect email or password.'
        : err?.response?.status === 429 ? (err.response.data?.error?.message || 'Too many attempts. Please wait a few minutes and try again.')
        : !err?.response ? 'Could not reach the server. Check your connection and try again.'
        : err.response.data?.error?.message || 'Unable to sign in.');
    }
    finally { setBusy(false); }
  }

  return (
    <div style={{ padding: 16 }}>
      <p className="mute" style={{ marginBottom: 14, fontSize: 13 }}>{register ? 'Create your Blumaq customer account.' : 'Sign in to your Blumaq account.'}</p>
      <form noValidate onSubmit={handleSubmit}>
        {register && <div className="account-signup-names">
          <ModalField name="first-name" label="First name *" type="text" placeholder="First name" value={values.firstName} onChange={(e) => setValues({ ...values, firstName: e.target.value })} required />
          <ModalField name="last-name" label="Last name *" type="text" placeholder="Last name" value={values.lastName} onChange={(e) => setValues({ ...values, lastName: e.target.value })} required />
        </div>}
        <ModalField name="email" label="Email *" type="email" placeholder="you@email.com" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} required />
        {register && <>
          <ModalField name="mobile" label="Phone number *" type="tel" placeholder="10-digit mobile" prefix="+91" inputMode="numeric" value={values.mobile} onChange={(e) => setValues({ ...values, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })} maxLength={10} required />
          <ModalField name="pan" label="PAN card number *" type="text" placeholder="ABCDE1234F" value={values.pan} onChange={(e) => setValues({ ...values, pan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) })} maxLength={10} autoCapitalize="characters" required />
          <small className="account-pan-note">Your PAN is stored as a one-way secure hash and is not shown in your account.</small>
        </>}
        <ModalField name="password" label="Password *" type="password" placeholder={register ? 'At least 8 characters' : 'Your password'} value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} minLength={register ? 8 : undefined} required />
        {register && <ModalField name="confirm-password" label="Confirm password *" type="password" placeholder="Re-enter your password" value={values.confirmPassword} onChange={(e) => setValues({ ...values, confirmPassword: e.target.value })} required />}
        {!register && <button className="account-forgot-link" type="button" onClick={() => openModal('forgot', { email: values.email })}>Forgot password?</button>}
        {error && <div className="er" role="alert">{error}</div>}
        <button className="btn navy bl" type="submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
        <button className="btn line bl" type="button" style={{ marginTop: 8 }} onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Already registered? Sign in' : 'Create an account'}</button>
        <p className="mute" style={{ fontSize: '11.5px', textAlign: 'center', margin: '12px 0 0' }}>
          By continuing you agree to our Terms &amp; Privacy Policy
        </p>
      </form>
    </div>
  );
}

function ForgotPasswordPanel({ email: initialEmail = '' }) {
  const openModal = useUiStore((s) => s.openModal);
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [codeVerified, setCodeVerified] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (!codeSent) {
        const response = await api.post('/customer/forgot-password', { email: email.trim() });
        setCodeSent(true);
        setNotice(response.data?.data?.message || 'If an account exists for this email, a reset code has been sent.');
        return;
      }
      if (!codeVerified) {
        await api.post('/customer/verify-reset-code', { email: email.trim(), code: code.trim() });
        setCodeVerified(true);
        setError('');
        return;
      }
      if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
      if (password !== confirm) { setError('Passwords do not match.'); return; }
      await api.post('/customer/reset-password', { email: email.trim(), code: code.trim(), newPassword: password });
      openModal('login', { email: email.trim() });
    } catch (err) {
      setError(err?.response?.data?.error?.message || (codeSent ? 'Unable to reset your password. Check the code and try again.' : 'Unable to send a reset code right now. Please try again later.'));
    } finally { setBusy(false); }
  }
  return <div style={{ padding: 16 }}>
    <p className="mute" style={{ marginBottom: 14, fontSize: 13 }}>{codeVerified ? 'Code verified. Choose and confirm your new password.' : codeSent ? 'Enter the six-digit code from the email, or open the reset link in it. Both expire in 10 minutes.' : 'Enter the email address on your account. We will email a one-time code and a reset link, both valid for 10 minutes.'}</p>
    <form noValidate onSubmit={submit}>
      <ModalField name="reset-email" label="Email *" type="email" placeholder="you@email.com" value={email} onChange={(event) => setEmail(event.target.value)} required readOnly={codeSent} />
      {codeSent && <>
        <ModalField name="reset-code" label="One-time code *" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} maxLength={6} required />
      </>}
      {codeVerified && <>
        <ModalField name="reset-new-password" label="New password *" type="password" placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
        <ModalField name="reset-confirm-password" label="Confirm password *" type="password" placeholder="Re-enter your password" value={confirm} onChange={(event) => setConfirm(event.target.value)} minLength={8} required />
      </>}
      {notice && <div className="account-reset-success" role="status">{notice}</div>}
      {error && <div className="er" role="alert">{error}</div>}
      <button className="btn navy bl" type="submit" disabled={busy}>{busy ? (!codeSent ? 'Sending...' : codeVerified ? 'Updating...' : 'Verifying...') : !codeSent ? 'Send reset code' : codeVerified ? 'Update password' : 'Verify code'}</button>
      {codeSent && !codeVerified && <button className="btn line bl" type="button" style={{ marginTop: 8 }} disabled={busy} onClick={() => { setCodeSent(false); setCodeVerified(false); setCode(''); setPassword(''); setConfirm(''); setError(''); setNotice(''); }}>Send a new code</button>}
      <button className="btn line bl" type="button" style={{ marginTop: 8 }} onClick={() => openModal('login', { email })}>Back to sign in</button>
    </form>
  </div>;
}
function ResetPasswordPanel({ token }) {
  const navigate = useNavigate();
  const closeModal = useUiStore((s) => s.closeModal);
  const showToast = useUiStore((s) => s.showToast);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setError('');
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await api.post('/customer/reset-password', { token, newPassword: password });
      closeModal(); navigate('/account', { replace: true }); showToast('Password updated. Please sign in.');
      useUiStore.getState().openModal('login');
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'This reset link is invalid or expired. Request a new one.');
    } finally { setBusy(false); }
  }
  return <div style={{ padding: 16 }}>
    <p className="mute" style={{ marginBottom: 14, fontSize: 13 }}>Choose a new password with at least 8 characters.</p>
    <form noValidate onSubmit={submit}>
      <ModalField name="new-password" label="New password *" type="password" placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
      <ModalField name="confirm-new-password" label="Confirm password *" type="password" placeholder="Re-enter your password" value={confirm} onChange={(event) => setConfirm(event.target.value)} minLength={8} required />
      {error && <div className="er" role="alert">{error}</div>}
      <button className="btn navy bl" type="submit" disabled={busy || !token}>{busy ? 'Updating…' : 'Update password'}</button>
    </form>
  </div>;
}

/* ---------- Appointments ---------- */
const appointmentTimes = ['11:00 AM', '12:30 PM', '3:00 PM', '4:30 PM', '6:00 PM', '7:30 PM'];

function appointmentDates() {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const start = Date.parse(today);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(start + i * 86400000);
    const format = (options) => day.toLocaleDateString('en-IN', { ...options, timeZone: 'UTC' });
    return {
      iso: day.toISOString().slice(0, 10),
      weekday: format({ weekday: 'short' }),
      number: day.getUTCDate(),
      month: format({ month: 'short' }),
    };
  });
}

function slotPassed(date, time) {
  const [clock, period] = time.split(' ');
  const [hour, minute] = clock.split(':');
  const h = Number(hour) % 12 + (period === 'PM' ? 12 : 0);
  return Date.parse(`${date}T${h}:${minute}:00+05:30`) <= Date.now();
}

function AppointmentPanel({ data }) {
  const [dates] = useState(appointmentDates);
  const [date, setDate] = useState(() => dates[slotPassed(dates[0].iso, appointmentTimes.at(-1)) ? 1 : 0].iso);
  const [time, setTime] = useState('');
  const [virtual, setVirtual] = useState(data?.mode !== 'in_store');
  const [channel, setChannel] = useState('WhatsApp video');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [booked, setBooked] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = fields.get('name').trim();
    const mobile = fields.get('mobile').trim();
    const invalid = {};
    if (!time || slotPassed(date, time)) invalid.time = 'Choose a future time';
    if (!name) invalid.name = 'Name is required';
    if (!isValidIndianMobile(normalizeIndianMobile(mobile))) invalid.mobile = MOBILE_ERROR;
    setErrors(invalid);
    if (Object.keys(invalid).length) return;

    const message = [
      'Hi Blumaq Diamonds, please confirm my appointment request.',
      virtual ? 'Virtual - ' + channel : 'In store',
      date + ' at ' + time + ' IST',
      name + ' (+91 ' + mobile + ')',
      [data?.name, data?.code].filter(Boolean).join(' '),
    ].filter(Boolean).join('\n');
    setSubmitting(true); setSubmitError('');
    try {
      await api.post(enquiryPath('appointment'), {
        name, phone: normalizeIndianMobile(mobile), mode: virtual ? 'virtual' : 'in_store', ...(virtual ? { channel } : {}),
        date, time, ...(data?.code ? { productCode: data.code } : {}),
      });
      if (data?.mode === 'in_store' && !virtual) {
        useCartStore.getState().clearCart();
        try { await api.put('/customer/cart', { items: [] }); } catch { /* The appointment is saved; local cart is cleared below. */ }
      }
      setBooked({ name: name.split(' ')[0], mobile, message, when: (() => { const day = dates.find(item => item.iso === date); return `${day ? `${day.weekday} ${day.number} ${day.month}` : date} at ${time}`; })() });
    } catch (error) {
      setSubmitError(error?.response?.data?.error?.message || 'We could not book your appointment. Please try again.');
    } finally { setSubmitting(false); }
  }

  if (booked) {
    return (
      <div className="ok" style={{ padding: '20px 16px', textAlign: 'center' }}>
        <div className="tick"><Icon name="check" /></div>
        <h3>Appointment requested, {booked.name}!</h3>
        <p>{booked.when} IST · {virtual ? channel : 'In store'}. We&apos;ll call +91 {booked.mobile} to confirm.</p>
        <a className="btn wa bl" target="_blank" rel="noopener" href={waBase() + encodeURIComponent(booked.message)}>
          <Icon name="wa" className="s" /> Also send on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form className="appointment" onSubmit={handleSubmit} noValidate>
      <div className="appointment-modes" role="group" aria-label="Appointment type">
        <button type="button" aria-pressed={!virtual} onClick={() => setVirtual(false)}>
          <Icon name="pin" className="s" /> In store
        </button>
        <button type="button" aria-pressed={virtual} onClick={() => setVirtual(true)}>
          <Icon name="video" className="s" /> Virtual
        </button>
      </div>
      {data?.name && (
        <div className="pv">
          {data.image && <img src={data.image} alt="" />}
          <div>
            <b>{data.name}</b>
            <small>{[data.code, data.pricePaise != null && formatPrice(data.pricePaise)].filter(Boolean).join(' \u00b7 ')}</small>
          </div>
        </div>
      )}
      {virtual && (
        <div role="group" aria-label="Call on">
          <span>Call on</span>
          <div className="appointment-options">
            {['WhatsApp video', 'Google Meet'].map(option => (
              <button key={option} type="button" aria-pressed={channel === option} onClick={() => setChannel(option)}>{option}</button>
            ))}
          </div>
        </div>
      )}
      <div role="group" aria-label="Choose a date">
        <span>Choose a date *</span>
        <div className="appointment-options appointment-days">
          {dates.map(day => (
            <button key={day.iso} type="button" aria-pressed={date === day.iso}
              disabled={slotPassed(day.iso, appointmentTimes.at(-1))}
              onClick={() => { setDate(day.iso); setTime(''); }}>
              {day.weekday}<strong>{day.number}</strong>{day.month}
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="Choose a time">
        <span>Choose a time *</span>
        <div className="appointment-options">
          {appointmentTimes.map(slot => (
            <button key={slot} type="button" disabled={slotPassed(date, slot)}
              aria-pressed={time === slot} onClick={() => { setTime(slot); setErrors({ ...errors, time: '' }); }}>{slot}</button>
          ))}
        </div>
        {errors.time && <small role="alert">{errors.time}</small>}
      </div>
      <ModalField name="name" label="Full name *" type="text" placeholder="Your name" error={errors.name} />
      <ModalField name="mobile" label="Mobile number *" type="tel" placeholder="10-digit mobile" prefix="+91" inputMode="numeric" error={errors.mobile} />
      {submitError && <small role="alert">{submitError}</small>}
      <button className="btn gold bl" type="submit" disabled={submitting}>{submitting ? 'Booking…' : 'Confirm appointment'}</button>
    </form>
  );
}

/* ---------- Ring Sizer ---------- */
function RingSizerPanel() {
  const rows = [[10, 15.9, 50], [12, 16.5, 52], [14, 17.2, 54], [16, 17.8, 56], [18, 18.5, 58], [20, 19.1, 60], [22, 19.8, 62], [24, 20.4, 64]];

  return (
    <div style={{ padding: 16 }}>
      <p className="mute" style={{ marginBottom: 14, fontSize: 13 }}>
        Find your ring size — or ask for a FREE ring sizer
      </p>
      <p style={{ fontSize: 13, color: 'var(--mute)' }}>
        Wrap a strip of paper around your finger, mark the overlap and measure the length in mm. Match it to the circumference below.
      </p>
      <table className="sgtable">
        <thead>
          <tr><th>Indian size</th><th>Diameter (mm)</th><th>Circumference (mm)</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}><td><b>{r[0]}</b></td><td>{r[1]}</td><td>{r[2]}</td></tr>
          ))}
        </tbody>
      </table>
      <a
        className="btn gold bl"
        style={{ marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
        target="_blank"
        rel="noopener"
        href={waBase() + encodeURIComponent('Hi Blumaq, please send me a FREE ring sizer.')}
      >
        <Icon name="wa" className="s" /> Request free ring sizer
      </a>
    </div>
  );
}

/* ---------- Pincode ---------- */
function PincodePanel() {
  const [pin, setPin] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setError('Enter a valid 6-digit pincode');
      return;
    }
    setError('');
    storage.set('pin', pin);
    const local = /^62/.test(pin);
    const d = new Date();
    d.setDate(d.getDate() + (local ? 2 : 5));
    const dateStr = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    setResult(
      `Delivery by ${dateStr}${local ? ' · Try at home available in Madurai' : ' · Free insured shipping'}`
    );
  }

  return (
    <div style={{ padding: 16 }}>
      <p className="mute" style={{ marginBottom: 14, fontSize: 13 }}>Enter your pincode for delivery date &amp; try-at-home availability</p>
      <form noValidate onSubmit={handleSubmit}>
        <div className={`fld${error ? ' err' : ''}`} data-f="pin">
          <label htmlFor="f-modal-pin">Pincode</label>
          <div className="in">
            <input
              id="f-modal-pin"
              type="tel"
              placeholder="e.g. 625020"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </div>
          {error && <div className="er">{error}</div>}
        </div>
        <button className="btn navy bl" type="submit">Check</button>
      </form>
      {result && (
        <div style={{ marginTop: 12, fontSize: 13, color: 'var(--ok)' }}>
          <Icon name="check" className="s" /> {result}
        </div>
      )}
    </div>
  );
}

/* ---------- Enquiry ---------- */
function EnquiryPanel({ data }) {
  const showToast = useUiStore((s) => s.showToast);
  const closeModal = useUiStore((s) => s.closeModal);
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  const [submitted, setSubmitted] = useState({ name: '', mobile: '', msg: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const v = (n) => (fd.get(n) || '').trim();
    const errs = {};
    if (!v('name')) errs.name = 'Name is required';
    if (!isValidIndianMobile(normalizeIndianMobile(v('mobile')))) errs.mobile = MOBILE_ERROR;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) errs.email = 'Enter a valid email';
    if (!v('loc')) errs.loc = 'Location is required';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const productInfo = data?.name ? ` about ${data.name} (${data.code})` : '';
    const msg = `Hi Blumaq Diamonds, I would like to enquire${productInfo}.\nName: ${v('name')}\nMobile: ${v('mobile')}\nEmail: ${v('email')}\nLocation: ${v('loc')}`;
    setSubmitting(true); setSubmitError('');
    try {
      const body = { name: v('name'), phone: normalizeIndianMobile(v('mobile')), email: v('email'), location: v('loc'), message: data?.message || '', whatsappOptIn: Boolean(fd.get('whatsappOptIn')) };
      if (data?.code) {
        await api.post(enquiryPath('product'), { ...body, productCode: data.code, source: 'product_enquiry' });
      } else {
        const generalBody = { name: body.name, phone: body.phone, email: body.email, location: body.location, message: body.message, source: 'enquiry' };
        await api.post(enquiryPath('general'), generalBody);
      }
      if (data?.cartEnquiry) {
        useCartStore.getState().clearCart();
        try { await api.put('/customer/cart', { items: [] }); } catch { /* Keep the enquiry successful even if cart sync is unavailable. */ }
      }
      setSubmitted({ name: v('name').split(' ')[0], mobile: v('mobile'), msg });
      setDone(true);
      showToast('Enquiry submitted');
    } catch (error) {
      setSubmitError(error?.response?.data?.error?.message || 'We could not send your enquiry. Please try again.');
    } finally { setSubmitting(false); }
  }

  if (done) {
    return (
      <div className="ok" style={{ padding: '20px 16px', textAlign: 'center' }}>
        <div className="tick"><Icon name="check" /></div>
        <h3>Thank you, {submitted.name}!</h3>
        <p>Your enquiry has been sent. We&apos;ll call you on +91 {submitted.mobile} shortly.</p>
        <a className="btn wa bl" target="_blank" rel="noopener" href={waBase() + encodeURIComponent(submitted.msg)}>
          <Icon name="wa" className="s" /> Also send on WhatsApp
        </a>
        {storage.get('user', null)
          ? <StatusRedirect seconds={8} onDone={() => { closeModal(); navigate('/account?tab=enquiries'); }} label="Enquiry Status" />
          : <StatusRedirect seconds={8} onDone={closeModal} label="the page you were on" />}
      </div>
    );
  }

  if (submitError) {
    return (
      <div className="ok enquiry-failed" role="alert" style={{ padding: '20px 16px', textAlign: 'center' }}>
        <div className="tick" style={{ background: '#b3261e', color: '#fff' }}><Icon name="x" /></div>
        <h3>Enquiry not sent</h3>
        <p>{submitError}</p>
        <button type="button" className="btn gold bl" onClick={() => setSubmitError('')}>Try again</button>
        <a className="btn wa bl" style={{ marginTop: 10 }} target="_blank" rel="noopener" href={waBase() + encodeURIComponent(`Hi Blumaq Diamonds, I would like to enquire${data?.name ? ` about ${data.name} (${data.code})` : ''}.`)}>
          <Icon name="wa" className="s" /> Send on WhatsApp instead
        </a>
      </div>
    );
  }

  return (
    <div style={{ padding: 16 }}>
      <p className="mute" style={{ marginBottom: 14, fontSize: 13 }}>Our diamond consultant will call you within 2 working hours</p>
      <form noValidate onSubmit={handleSubmit}>
        <ModalField name="name" label="Full name *" type="text" placeholder="Your name" error={errors.name} />
        <ModalField name="mobile" label="Mobile number *" type="tel" placeholder="10-digit mobile" prefix="+91" inputMode="numeric" error={errors.mobile} />
        <ModalField name="email" label="Email *" type="email" placeholder="you@email.com" error={errors.email} />
        <ModalField name="loc" label="Location *" type="text" placeholder="City / Area" error={errors.loc} />
        <label className="chk"><input type="checkbox" name="whatsappOptIn" defaultChecked /> Send me updates on WhatsApp</label>
        <button className="btn gold bl" type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Submit enquiry'}</button>
      </form>
    </div>
  );
}

/* ---------- Quick View ---------- */
function QuickViewPanel({ data }) {
  const addItem = useCartStore((s) => s.addItem);
  const showToast = useUiStore((s) => s.showToast);
  const closeModal = useUiStore((s) => s.closeModal);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!data?.code) return;
    api.get(`/products/${data.code}`)
      .then((res) => { setProduct(res.data?.data || null); setLoading(false); })
      .catch(() => setLoading(false));
  }, [data?.code]);

  if (loading) return <p className="mute" style={{ padding: 16 }}>Loading…</p>;
  if (!product) return <p className="mute" style={{ padding: 16 }}>Product not found.</p>;

  const imgSrc = assetUrl(product.images?.[0]?.asset || product.images?.[0] || product.thumbnail?.asset || product.thumbnail, 'm');
  const pricePaise = product.pricePaise || 0;
  const mrpPaise = product.compareAtPaise;

  function handleAdd() {
    addItem(product.sku || product.code, { pur: defaultPurity(product), col: defaultColour(product) });
    showToast('Added to cart');
  }

  return (
    <div style={{ display: 'grid', gap: 14, padding: 16 }}>
      <div style={{ borderRadius: 12, overflow: 'hidden', background: 'var(--tile)', aspectRatio: '1' }}>
        <img src={imgSrc} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div>
        <h3 className="serif" style={{ fontSize: 22, color: 'var(--navy)' }}>{product.name}</h3>
        <p className="mute" style={{ margin: '6px 0 10px', fontSize: 13 }}>{product.shortDescription || ''}</p>
        <div className="pr" style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
          <b style={{ fontSize: 22 }}>{formatPrice(pricePaise)}</b>
          {mrpPaise > pricePaise && <s className="mute">{formatPrice(mrpPaise)}</s>}
        </div>
        <div className="buy" style={{ marginTop: 14 }}>
          <button className="btn navy" onClick={handleAdd}>
            <Icon name="bag" className="s" /> Add to cart
          </button>
          <Link className="btn gold" to={`/product/${product.slug || product.sku}`} onClick={closeModal}>
            View details
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ---------- Voucher ---------- */
function VoucherPanel({ data }) {
  const closeModal = useUiStore((s) => s.closeModal);
  const [code, setCode] = useState(data?.code || '');
  const [offers, setOffers] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api.get('/customer/coupons')
      .then((response) => { if (!cancelled) setOffers(Array.isArray(response.data?.data) ? response.data.data : []); })
      .catch(() => { if (!cancelled) setOffers([]); });
    return () => { cancelled = true; };
  }, []);

  function apply(value) {
    const next = String(value || '').trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(next)) { setError('Enter a valid coupon code.'); return; }
    data?.onApply?.(next);
    closeModal();
  }

  return (
    <div style={{ padding: 16 }}>
      <form className="cpn-form" noValidate onSubmit={(e) => { e.preventDefault(); apply(code); }}>
        <ModalField name="coupon" label="Coupon code" type="text" placeholder="Enter coupon code" value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }} maxLength={64} autoCapitalize="characters" error={error} />
        <button className="btn gold bl" type="submit">Apply</button>
      </form>
      <h4 className="cpn-heading">Available offers</h4>
      {offers === null ? <p className="mute">Loading offers…</p> : offers.length === 0 ? <p className="mute">No offers are running right now.</p> : (
        <ul className="cpn-list">
          {offers.map((offer) => (
            <li key={offer.code}>
              <div>
                <b>{offer.code}</b>{offer.title && <span> · {offer.title}</span>}
                <small>{offer.description}{offer.expiresAt ? ` · valid till ${new Date(offer.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}` : ''}</small>
              </div>
              <button type="button" className="btn line" onClick={() => apply(offer.code)}>Apply</button>
            </li>
          ))}
        </ul>
      )}
      <p className="mute" style={{ fontSize: 12, marginTop: 12 }}>One coupon per order. The discount is shown in your order summary once applied.</p>
    </div>
  );
}

/* ---------- Gift ---------- */
function GiftPanel() {
  const closeModal = useUiStore((s) => s.closeModal);
  const showToast = useUiStore((s) => s.showToast);
  const [errors, setErrors] = useState({});

  function handleSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const v = (n) => (fd.get(n) || '').trim();
    const errs = {};
    if (!v('to')) errs.to = 'Recipient name is required';
    if (!v('from')) errs.from = 'Your name is required';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    storage.set('gift', { to: v('to'), msg: v('msg').slice(0, 200), from: v('from') });
    closeModal();
    showToast('Gift message added');
  }

  const g = storage.get('gift', null) || {};

  return (
    <div style={{ padding: 16 }}>
      <p className="mute" style={{ marginBottom: 14, fontSize: 13 }}>Free gift wrap &amp; hand-written card</p>
      <form noValidate onSubmit={handleSubmit}>
        <ModalField name="to" label="To *" type="text" placeholder="Recipient name" defaultValue={g.to} error={errors.to} />
        <ModalField name="msg" label="Message" type="textarea" placeholder="Write something special (max 200 characters)" defaultValue={g.msg} />
        <ModalField name="from" label="From *" type="text" placeholder="Your name" defaultValue={g.from} error={errors.from} />
        <button className="btn gold bl" type="submit">Save message</button>
      </form>
    </div>
  );
}

/* ---------- Shared field component ---------- */
function ModalField({ name, label, type, placeholder, prefix, inputMode, error, defaultValue, value, onChange, maxLength, minLength, autoCapitalize, autoComplete, readOnly, required }) {
  const id = `f-modal-${name}`;
  const fieldValue = value !== undefined ? { value, onChange } : { defaultValue: defaultValue || '' };
  const phoneField = type === 'tel' && name !== 'pin';
  const handleChange = phoneField ? (event) => {
    const next = normalizeIndianMobile(event.target.value);
    if (value !== undefined) onChange?.({ target: { value: next } });
    else event.target.value = next;
  } : onChange;
  return (
    <div className={`fld${error ? ' err' : ''}`} data-f={name}>
      <label htmlFor={id}>{label}</label>
      <div className={`in${type === 'textarea' ? ' ta' : ''}`}>
        {prefix && <span className="pre">{prefix}</span>}
        {type === 'textarea' ? (
          <textarea id={id} name={name} placeholder={placeholder} {...fieldValue} />
        ) : (
          <input id={id} name={name} type={type} placeholder={placeholder} inputMode={phoneField ? 'numeric' : inputMode} autoComplete={autoComplete} minLength={phoneField ? 10 : minLength} maxLength={phoneField ? 10 : maxLength} pattern={phoneField ? '[6-9][0-9]{9}' : undefined} title={phoneField ? MOBILE_ERROR : undefined} autoCapitalize={autoCapitalize} readOnly={readOnly} required={required} {...fieldValue} onChange={handleChange} />
        )}
      </div>
      {error && <div className="er">{error}</div>}
    </div>
  );
}
