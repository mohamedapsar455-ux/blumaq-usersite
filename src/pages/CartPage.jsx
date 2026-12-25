import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/client';
import useCartStore from '@/stores/cartStore';
import useWishlistStore from '@/stores/wishlistStore';
import useUiStore from '@/stores/uiStore';
import { Icon } from '@/components/icons/Icons';
import { formatPrice } from '@/utils/format';
import { assetUrl } from '@/utils/assets';
import { storage } from '@/utils/storage';
import CheckoutHeader from '@/components/layout/CheckoutHeader';
import { telUrl, useBusinessContact, whatsappUrl } from '@/utils/businessContact';
import { fitPurity } from '@/utils/purity';
import StatusRedirect from '@/components/ui/StatusRedirect';
import { isValidIndianMobile, normalizeIndianMobile, MOBILE_ERROR } from '@/utils/phone';


// Asks the server whether the order is paid (it checks Razorpay itself). Resolves to the status, or ''.
async function checkPayment(idempotencyKey) {
  if (!idempotencyKey) return '';
  try {
    const response = await api.post('/customer/payment/razorpay/status', { idempotencyKey });
    return response.data?.data?.paymentStatus || '';
  } catch { return ''; }
}

export default function CartPage() {
  const business = useBusinessContact();
  const [step, setStep] = useState(() => {
    const h = window.location.hash.slice(1);
    return ['cart', 'delivery', 'payment'].includes(h) ? h : 'cart';
  });
  const cartItems = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const replaceItems = useCartStore((s) => s.replaceItems);
  const clearCart = useCartStore((s) => s.clearCart);
  const addWish = useWishlistStore((s) => s.toggle);
  const showToast = useUiStore((s) => s.showToast);
  const openModal = useUiStore((s) => s.openModal);
  const modal = useUiStore((s) => s.modal);

  const [products, setProducts] = useState({});
  const cartHydrated = useRef(false);
  const cartSync = useRef({ running: false, pending: null });
  const [cartSyncError, setCartSyncError] = useState('');
  const [gift, setGift] = useState(() => storage.get('gift', null));
  const [addr, setAddr] = useState({});
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState('');
  const [placed, setPlaced] = useState(null);
  const [failed, setFailed] = useState(null);
  const orderKey = useRef('');
  const orderKeyFor = useRef('');
  // Signed-in customers: profile and saved addresses for the delivery step.
  const [account, setAccount] = useState(() => ({ status: storage.get('user', null) ? 'loading' : 'guest', profile: null, addresses: [] }));
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const loadAccount = useCallback(() => {
    if (!storage.get('user', null)) { setAccount({ status: 'guest', profile: null, addresses: [] }); return; }
    setAccount((current) => ({ ...current, status: 'loading' }));
    api.get('/customer/me').then((response) => {
      const profile = response.data?.data || null;
      const addresses = profile?.addresses || [];
      setAccount({ status: 'ready', profile, addresses });
      setSelectedAddressId((current) => current || (addresses.find((item) => item.isDefault) || addresses[0])?._id || 'new');
    }).catch((error) => {
      setAccount({ status: error?.response?.status === 401 ? 'guest' : 'error', profile: null, addresses: [] });
      setSelectedAddressId('new');
    });
  }, []);
  useEffect(() => { const timer = setTimeout(loadAccount, 0); return () => clearTimeout(timer); }, [loadAccount, modal]);

  useEffect(() => {
    if (modal === null) {
      const timer = setTimeout(() => {
        setGift(storage.get('gift', null));
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [modal]);

  useEffect(() => {
    // Previous versions persisted address details and accepted unverified voucher codes.
    storage.set('addr', null);
    storage.set('voucher', '');
  }, []);

  // Coupon chosen in the cart; the server validates it and calculates the discount in the quote.
  const [couponCode, setCouponCode] = useState(() => storage.get('coupon', '') || '');
  function applyCoupon(code) {
    const next = String(code || '').trim().toUpperCase();
    setCouponCode(next);
    storage.set('coupon', next);
  }

  // Returning to the site after paying (a reload, or a redirect back from a UPI app): finish that order.
  useEffect(() => {
    const pending = storage.get('pendingOrder', null);
    if (!pending?.key) return undefined;
    if (Date.now() - (pending.at || 0) > 24 * 60 * 60 * 1000) { storage.set('pendingOrder', null); return undefined; }
    let cancelled = false;
    checkPayment(pending.key).then((status) => {
      if (cancelled) return;
      if (status === 'paid') {
        setPlaced({ orderNo: pending.orderNo, name: pending.name, mobile: pending.mobile, total: pending.total });
        storage.set('pendingOrder', null);
        storage.set('gift', null);
        storage.set('coupon', '');
        replaceItems([]);
        window.history.replaceState(null, '', window.location.pathname);
      } else if (status === 'failed' || status === 'cancelled') {
        storage.set('pendingOrder', null);
      }
    });
    return () => { cancelled = true; };
  }, [replaceItems]);

  useEffect(() => {
    function onHash() {
      const h = window.location.hash.slice(1);
      if (['cart', 'delivery', 'payment'].includes(h)) setStep(h);
    }
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api.get('/customer/cart').then((res) => {
      if (cancelled) return;
      const remote = (res.data?.data?.items || []).filter((row) => row.product?.sku || row.product?.slug).map((row) => {
        const code = row.product.sku || row.product.slug;
        const pur = row.purity || '18 KT'; const size = row.size || ''; const col = row.colour || 'Yellow';
        const diamondQuality = row.diamondQuality || 'EF-VVS';
        return { k: `${code}|${pur}|${size}|${col}|${diamondQuality}`, c: code, pur, size, col, diamondQuality, q: row.qty || 1 };
      });
      if (storage.get('cartExplicitlyCleared', false)) {
        if (remote.length) {
          // A store visit or cancelled payment explicitly emptied this browser's cart.
          // Finish clearing the remote copy instead of hydrating stale items back in.
          api.put('/customer/cart', { items: [] }).then(() => storage.set('cartExplicitlyCleared', false)).catch(() => {});
        } else storage.set('cartExplicitlyCleared', false);
        cartHydrated.current = true;
        return;
      }
      const local = useCartStore.getState().items;
      const combined = new Map(local.map((item) => [item.k, item]));
      remote.forEach((item) => {
        const localItem = combined.get(item.k);
        combined.set(item.k, localItem ? { ...localItem, q: Math.max(localItem.q || 1, item.q || 1) } : item);
      });
      if (remote.length) replaceItems([...combined.values()]);
      cartHydrated.current = true;
    }).catch(() => { cartHydrated.current = true; });
    return () => { cancelled = true; };
  }, [replaceItems]);

  useEffect(() => {
    const codes = [...new Set(cartItems.map((i) => i.c))];
    if (codes.length === 0) return;
    codes.forEach((code) => {
      if (products[code]) return;
      api.get(`/products/${encodeURIComponent(code)}`)
        .then((res) => {
          const p = res.data?.data;
          if (p) setProducts((prev) => ({ ...prev, [code]: p }));
        })
        .catch(() => {});
    });
  }, [cartItems, products]);

  useEffect(() => {
    if (!cartHydrated.current) return;
    const allProductsLoaded = cartItems.every((item) => products[item.c]?._id);
    if (!allProductsLoaded) return;
    cartSync.current.pending = cartItems.map((item) => ({
      product: products[item.c]._id,
      purity: item.pur,
      colour: item.col,
      diamondQuality: item.diamondQuality || 'EF-VVS',
      size: item.size,
      qty: item.q,
    }));

    async function flushCart() {
      const sync = cartSync.current;
      if (sync.running) return;
      sync.running = true;
      try {
        while (sync.pending) {
          const pending = sync.pending;
          sync.pending = null;
          try {
            await api.put('/customer/cart', { items: pending });
            if (pending.length === 0) storage.set('cartExplicitlyCleared', false);
            setCartSyncError('');
          } catch (error) {
            // CART_SESSION_REQUIRED: the browser blocked the API's guest-cart cookie (e.g. Incognito blocks
            // third-party cookies). The cart still lives on this device and the total is priced statelessly.
            if (error?.response?.data?.error?.code === 'CART_SESSION_REQUIRED') setCartSyncError('');
            else setCartSyncError(error?.response?.data?.error?.message || 'Your cart is saved on this device but could not be synced. Retry by changing a cart item.');
          }
        }
      } finally {
        sync.running = false;
        if (sync.pending) flushCart();
      }
    }
    flushCart();
  }, [cartItems, products]);

  // Items added before purity rules were applied (e.g. quick-add defaulted to 18 KT on a 22K-only product)
  // are moved to a purity the product offers, merging any duplicates, so the server can price the cart.
  useEffect(() => {
    if (!cartItems.length || !cartItems.every((item) => products[item.c])) return;
    if (cartItems.every((item) => fitPurity(products[item.c], item.pur) === item.pur)) return;
    const merged = new Map();
    cartItems.forEach((item) => {
      const pur = fitPurity(products[item.c], item.pur);
      const k = [item.c, pur, item.size || '', item.col || 'Yellow', item.diamondQuality || 'EF-VVS'].join('|');
      const prior = merged.get(k);
      merged.set(k, prior ? { ...prior, q: Math.min(5, (prior.q || 1) + (item.q || 1)) } : { ...item, pur, k });
    });
    replaceItems([...merged.values()]);
  }, [cartItems, products, replaceItems]);

  const items = cartItems.map((i) => ({ i, p: products[i.c] })).filter((x) => x.p);

  // Server-priced total (same quote as the product page for the chosen karat, GST included).
  const [quote, setQuote] = useState({ status: 'idle', data: null, error: '', key: '' });
  const [quoteNonce, setQuoteNonce] = useState(0);
  const quoteKey = items.map((x) => `${x.p._id}|${x.i.pur}|${x.i.col}|${x.i.diamondQuality || ''}|${x.i.size}|${x.i.q}`).join(',') + (couponCode ? `#${couponCode}` : '');
  const allLoaded = cartItems.length > 0 && items.length === cartItems.length;
  useEffect(() => {
    if (!allLoaded || !quoteKey) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      setQuote((current) => ({ ...current, status: 'loading', error: '' }));
      api.post('/customer/cart/quote', {
        items: items.map((x) => ({
          product: x.p._id, purity: x.i.pur, colour: x.i.col, diamondQuality: x.i.diamondQuality || 'EF-VVS',
          ...(x.i.size ? { size: x.i.size } : {}), qty: Math.min(5, Math.max(1, x.i.q || 1)),
        })),
        ...(couponCode ? { couponCode } : {}),
      }).then((res) => {
        if (!cancelled) setQuote({ status: 'ready', data: res.data?.data || null, error: '', key: quoteKey });
      }).catch((error) => {
        if (!cancelled) setQuote({ status: 'error', data: null, error: error?.response?.data?.error?.message || 'The total could not be calculated. Please try again.', key: quoteKey });
      });
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
    // items is derived from quoteKey's inputs; quoteKey captures every priced field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey, allLoaded, quoteNonce]);

  const quoted = quote.status === 'ready' && quote.key === quoteKey ? quote.data : null;
  const unitPrice = (x) => {
    const index = items.indexOf(x);
    return quoted?.items?.[index]?.unitPricePaise ?? (x.p.pricePaise || 0);
  };
  const sub = quoted ? quoted.subtotalPaise : items.reduce((a, x) => a + unitPrice(x) * x.i.q, 0);
  // If the server quote fails, still show the total of the listed (server) prices rather than "Unavailable".
  const quoteFailed = quote.status === 'error' && quote.key === quoteKey;
  const discount = quoted?.discountPaise || 0;
  const appliedCoupon = quoted?.coupon?.code || '';
  const couponError = quoted?.couponError || '';
  const payable = quoted ? formatPrice(quoted.totalPaise ?? sub) : quoteFailed ? formatPrice(sub) : 'Calculating…';

  const stepIdx = ['cart', 'delivery', 'payment'].indexOf(step);

  function handleRemove(key) {
    removeItem(key);
    showToast('Removed from cart');
  }

  function handleMoveToWish(item) {
    addWish(item.c);
    removeItem(item.k);
    showToast('Moved to wishlist');
  }

  function goStep(s) {
    window.location.hash = s;
  }

  function validateAddr(values) {
    const errs = {};
    if (!values.name?.trim()) errs.name = 'Name is required';
    if (!isValidIndianMobile(values.mobile)) errs.mobile = MOBILE_ERROR;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email?.trim() || '')) errs.email = 'Enter a valid email';
    if (account.status !== 'ready' && !/^[A-Z]{5}\d{4}[A-Z]$/.test(String(values.pan || '').replace(/\s+/g, '').toUpperCase())) errs.pan = 'Enter a valid 10-character PAN';
    // Store pickup and a chosen saved address need no typed address.
    if (!values.store && !values.addressId) {
      if (!values.addr?.trim()) errs.addr = 'Address is required';
      if (!/^\d{6}$/.test(values.pin?.trim() || '')) errs.pin = 'Enter a 6-digit pincode';
      if (!values.city?.trim()) errs.city = 'City is required';
      if (values.saveAddress && !values.state?.trim()) errs.state = 'State is required to save this address';
    }
    return errs;
  }

  async function handleDeliverySubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const values = Object.fromEntries(fd);
    values.store = fd.has('store');
    values.saveAddress = fd.has('saveAddress');
    const saved = !values.store && account.status === 'ready' && selectedAddressId && selectedAddressId !== 'new'
      ? account.addresses.find((item) => item._id === selectedAddressId) : null;
    values.addressId = saved?._id || '';
    const errs = validateAddr(values);
    setErrors(errs);
    const firstError = Object.keys(errs)[0];
    if (firstError) {
      const input = document.getElementById(`f-${firstError}`);
      input?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      input?.focus({ preventScroll: true });
      return;
    }
    if (!values.store && !values.addressId && values.saveAddress && account.status === 'ready') {
      try {
        const response = await api.post('/customer/addresses', {
          name: values.name.trim(), phone: values.mobile.trim(), line1: values.addr.trim(), ...(values.line2?.trim() ? { line2: values.line2.trim() } : {}),
          city: values.city.trim(), state: values.state.trim(), pincode: values.pin.trim(), country: 'India',
        });
        const created = response.data.data;
        setAccount((current) => ({ ...current, addresses: [...current.addresses, created] }));
        setSelectedAddressId(created._id);
        values.addressId = created._id;
        showToast('Address saved to your account');
      } catch (error) {
        setErrors({ form: error?.response?.data?.error?.message || 'We could not save this address. Untick "Save" to continue without saving.' });
        return;
      }
    }
    const nextAddr = { ...values, saved: values.addressId ? (saved || account.addresses.find((item) => item._id === values.addressId) || { line1: values.addr, line2: values.line2, city: values.city, state: values.state, pincode: values.pin }) : null };
    setAddr(nextAddr);
    await placeOrder(nextAddr);
  }

  // Tell the server the payment window closed or failed; it checks with Razorpay before recording anything.
  // Resolves to the payment status the server found ('paid' when Razorpay captured the money), or ''.
  async function reportPayment(reason, razorpayOrderId) {
    const idempotencyKey = orderKey.current;
    if (!idempotencyKey) return '';
    try {
      const response = await api.post('/customer/payment/razorpay/failure', { idempotencyKey, razorpay_order_id: razorpayOrderId, reason });
      return response.data?.data?.paymentStatus || '';
    } catch { return ''; }
  }

  // Paid: show the confirmation and empty the cart on this device (the server empties its copy).
  function finishPaid(order) {
    setPlaced(order);
    setFailed(null);
    orderKey.current = '';
    storage.set('pendingOrder', null);
    storage.set('gift', null);
    setGift(null);
    applyCoupon('');
    clearCart();
    window.history.replaceState(null, '', window.location.pathname);
    window.scrollTo(0, 0);
  }

  // Called from the Delivery form with the address it just checked, or from the review step with the saved one.
  async function placeOrder(nextAddr) {
    if (placing) return;
    const orderAddr = nextAddr?.name ? nextAddr : addr;
    if (!allLoaded) { setPlaceError('Your cart is still loading. Please try again in a moment.'); return; }
    setPlacing(true); setPlaceError('');
    // One key per cart and coupon, so a double click or retry never creates two orders. Changing only the
    // address keeps the key (the server updates the unpaid order); a different cart gets a new order.
    if (orderKeyFor.current !== quoteKey) { orderKey.current = ''; orderKeyFor.current = quoteKey; }
    if (!orderKey.current) orderKey.current = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
    try {
      await api.post('/customer/order-enquiry', {
        items: items.map((x) => ({
          product: x.p._id, purity: x.i.pur, colour: x.i.col, diamondQuality: x.i.diamondQuality || 'EF-VVS',
          ...(x.i.size ? { size: x.i.size } : {}), qty: Math.min(5, Math.max(1, x.i.q || 1)),
        })),
        contact: { name: orderAddr.name.trim(), phone: orderAddr.mobile.trim(), email: orderAddr.email.trim() },
        ...(account.status !== 'ready' ? { pan: orderAddr.pan.trim().toUpperCase() } : {}),
        storePickup: Boolean(orderAddr.store),
        ...(orderAddr.store ? {} : orderAddr.addressId ? { addressId: orderAddr.addressId } : {
          address: {
            line1: orderAddr.addr.trim(), city: orderAddr.city.trim(), pincode: orderAddr.pin.trim(),
            ...(orderAddr.line2?.trim() ? { line2: orderAddr.line2.trim() } : {}), ...(orderAddr.state?.trim() ? { state: orderAddr.state.trim() } : {}),
          },
        }),
        ...(gift ? { giftMessage: { to: gift.to || undefined, message: gift.msg || undefined, from: gift.from || undefined } } : {}),
        ...(appliedCoupon ? { couponCode: appliedCoupon } : {}),
        idempotencyKey: orderKey.current,
      });
      const paymentOrder = await api.post('/customer/payment/razorpay/order', { idempotencyKey: orderKey.current });
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = resolve;
          script.onerror = () => reject(new Error('Unable to load secure payment checkout. Please retry.'));
          document.body.appendChild(script);
        });
      }
      const paymentData = paymentOrder.data.data;
      const paidOrder = { orderNo: paymentData.orderNo, name: orderAddr.name.trim(), mobile: orderAddr.mobile.trim(), total: payable };
      // Kept until the result is known, so a page reload or a return from a UPI app still finds this order.
      storage.set('pendingOrder', { key: orderKey.current, ...paidOrder, at: Date.now() });
      await new Promise((resolve, reject) => {
        let settled = false;
        let failure = '';
        const finish = (error) => { if (settled) return; settled = true; if (error) reject(error); else resolve(); };
        const checkout = new window.Razorpay({
          key: paymentData.key,
          amount: paymentData.amountPaise,
          currency: 'INR',
          name: 'Blumaq Diamonds',
          description: `Order ${paymentData.orderNo}`,
          order_id: paymentData.razorpayOrderId,
          prefill: { name: orderAddr.name.trim(), email: orderAddr.email.trim(), contact: orderAddr.mobile.trim() },
          handler: async (result) => {
            try {
              await api.post('/customer/payment/razorpay/verify', { ...result, idempotencyKey: orderKey.current });
              finish();
            } catch (error) {
              // Razorpay can take a few seconds to capture (often with UPI): ask again before reporting a failure.
              for (let attempt = 0; attempt < 5; attempt += 1) {
                await new Promise((wait) => setTimeout(wait, 2000));
                if (await checkPayment(orderKey.current) === 'paid') { finish(); return; }
              }
              finish(error);
            }
          },
          modal: {
            ondismiss: async () => {
              if (settled) return;
              const status = await reportPayment(failure ? 'failed' : 'cancelled', paymentData.razorpayOrderId);
              if (status === 'paid') finish();
              else if (status === 'cancelled' || status === 'failed') {
                clearCart();
                storage.set('pendingOrder', null);
                orderKey.current = '';
                const cancelled = new Error('Payment was cancelled or unsuccessful. Your cart has been cleared.');
                cancelled.cartCleared = true;
                finish(cancelled);
              } else finish(new Error(failure || 'Payment was not completed. Your order is saved; select Place order to try again.'));
            },
          },
          theme: { color: '#b68b4e' },
        });
        // Razorpay keeps its window open after a failed attempt so the customer can retry there; the result is
        // decided when the window closes or a later attempt succeeds.
        checkout.on('payment.failed', (event) => { failure = event?.error?.description || 'Payment failed. Please try again.'; });
        checkout.open();
      });
      // Clear the persisted server cart before showing success so a reload cannot
      // hydrate the just-purchased items back into the local cart.
      try { await api.put('/customer/cart', { items: [] }); } catch { /* Payment is already confirmed; clear the local cart below. */ }
      finishPaid(paidOrder);
    } catch (error) {
      if (error?.cartCleared) {
        setPlaceError('');
        setFailed({ message: error.message, orderNo: '', cartCleared: true });
        window.scrollTo(0, 0);
        return;
      }
      // A coupon that stopped working: refresh the quote so the summary shows why.
      const code = error?.response?.data?.error?.code;
      if (code === 'COUPON_INVALID') { orderKey.current = ''; setQuoteNonce((n) => n + 1); }
      if (code === 'CHECKOUT_CHANGED' || code === 'ORDER_CLOSED' || code === 'CHECKOUT_CONFLICT') orderKey.current = '';
      const message = error?.response?.data?.error?.message || error?.message || 'We could not place your order. Please try again or contact us on WhatsApp.';
      setPlaceError(message);
      const pending = storage.get('pendingOrder', null);
      setFailed({ message, orderNo: pending?.key === orderKey.current ? pending.orderNo : '' });
      if (pending?.key === orderKey.current) storage.set('pendingOrder', null);
      window.scrollTo(0, 0);
    } finally { setPlacing(false); }
  }

  // Back from the failure screen to the review step, where Place order retries with the same saved order.
  const retryCheckout = useCallback(() => {
    setFailed(null);
    window.location.hash = 'payment';
  }, []);

  if (placed) {
    return (
      <main>
        <CheckoutHeader step={3} />
        <div className="wrap">
          <div className="ck" style={{ display: 'block' }}>
            <div className="done" role="status">
              <div className="tick"><Icon name="check" /></div>
              <h2 className="serif" style={{ fontSize: 28, color: 'var(--navy)' }}>Order placed!</h2>
              {placed.orderNo && <p style={{ margin: '0 0 6px' }}>Order number <b>{placed.orderNo}</b></p>}
              <p className="mute">
                Thank you, {placed.name}. Your payment is confirmed. Our team will contact you on +91 {placed.mobile} about delivery.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link className="btn gold" to="/shop">Continue shopping</Link>
                <a className="btn line" target="_blank" rel="noopener" href={whatsappUrl(business, `Hi Blumaq, I just placed order ${placed.orderNo || ''}.`)}>WhatsApp us</a>
              </div>
              {storage.get('user', null)
                ? <StatusRedirect seconds={10} to="/account?tab=orders" label="My Orders" />
                : <StatusRedirect seconds={10} to="/shop" label="the shop" />}
            </div>
          </div>
        </div>
        <TrustBar />
      </main>
    );
  }

  if (failed) {
    return (
      <main>
        <CheckoutHeader step={2} />
        <div className="wrap">
          <div className="ck" style={{ display: 'block' }}>
            <div className="done order-failed" role="alert">
              <div className="tick" style={{ background: '#b3261e', color: '#fff' }}><Icon name="x" /></div>
              <h2 className="serif" style={{ fontSize: 28, color: 'var(--navy)' }}>Order not completed</h2>
              {failed.orderNo && <p style={{ margin: '0 0 6px' }}>Order number <b>{failed.orderNo}</b> is saved, unpaid.</p>}
              <p className="mute">{failed.message}</p>
              {!failed.cartCleared && <p className="mute">Your cart is unchanged. No money is taken unless Razorpay confirms the payment.</p>}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                {failed.cartCleared
                  ? <Link className="btn gold" to="/shop">Continue shopping</Link>
                  : <button type="button" className="btn gold" onClick={retryCheckout}>Try again</button>}
                <a className="btn line" target="_blank" rel="noopener" href={whatsappUrl(business, `Hi Blumaq, my order ${failed.orderNo || ''} could not be completed.`)}>WhatsApp us</a>
              </div>
              {!failed.cartCleared && <StatusRedirect seconds={10} onDone={retryCheckout} label="checkout" />}
            </div>
          </div>
        </div>
        <TrustBar />
      </main>
    );
  }

  if (items.length === 0 && cartItems.length === 0) {
    return (
      <main>
        <CheckoutHeader step={0} />
        <div className="wrap">
          <div className="ck" style={{ display: 'block' }}>
            <div className="done">
              <div className="tick"><Icon name="bag" /></div>
              <h2 className="serif" style={{ fontSize: 28, color: 'var(--navy)' }}>Your cart is empty</h2>
              <p className="mute">Discover certified diamond jewellery crafted in Madurai.</p>
              <Link className="btn gold" to="/shop">Shop now</Link>
            </div>
          </div>
        </div>
        <TrustBar />
      </main>
    );
  }

  const nextLabel = step === 'delivery' && placing ? 'Placing order…' : 'Place order';

  return (
    <main>
      <CheckoutHeader step={stepIdx} />
      <div className="wrap">
        <div className="ck">
          <div>
            {cartSyncError && <p role="alert" className="mute" style={{ margin: '0 0 14px' }}>{cartSyncError}</p>}
            <p className="mute" role="status" style={{ margin: '0 0 14px', fontSize: 13 }}>
              Prices include GST and free insured delivery. Pay securely online to place your order.
            </p>
            {step === 'cart' && (
              <CartStep
                items={items}
                unitPrice={unitPrice}
                updateQty={updateQty}
                handleRemove={handleRemove}
                handleMoveToWish={handleMoveToWish}
              />
            )}
            {step === 'delivery' && (
              <DeliveryStep
                addr={addr}
                errors={errors}
                onSubmit={handleDeliverySubmit}
                account={account}
                selectedAddressId={selectedAddressId}
                onSelectAddress={setSelectedAddressId}
                onRetryAccount={loadAccount}
                placeError={placeError}
              />
            )}
            {step === 'payment' && (
              <PaymentStep addr={addr} goStep={goStep} onPlace={placeOrder} placing={placing} error={placeError} total={payable} />
            )}
          </div>

          <div className="sumcol">
            <div className="sum">
              <h4>Order summary</h4>
              <div className="r"><span>Product subtotal</span><span>{formatPrice(sub)}</span></div>
              <div className="r d"><span>Delivery</span><span>Free</span></div>
              <div className="r d"><span>GST (3%)</span><span>Included</span></div>
              {discount > 0 && <div className="r d cpn-line"><span>Coupon ({appliedCoupon})</span><span>−{formatPrice(discount)}</span></div>}
              <div className="r t"><span>Payable total</span><span>{payable}</span></div>
              {quoteFailed && <p role="status" className="mute" style={{ margin: '6px 0 0', fontSize: 12 }}>Estimated from listed prices; our team confirms the final amount.</p>}
              {appliedCoupon ? (
                <div className="cpn-applied">
                  <span><Icon name="tag" className="s" /> <b>{appliedCoupon}</b> applied · you save {formatPrice(discount)}</span>
                  <button type="button" onClick={() => applyCoupon('')}>Remove</button>
                </div>
              ) : (
                <button className="vc" type="button" onClick={() => openModal('voucher', { code: couponCode, onApply: applyCoupon })}>
                  <Icon name="tag" className="s" /> {couponCode && couponError ? 'Try another coupon' : 'Apply coupon'}
                </button>
              )}
              {couponCode && couponError && (
                <p role="alert" className="cpn-error">{couponCode}: {couponError} <button type="button" onClick={() => applyCoupon('')}>Remove</button></p>
              )}
              <div className="gm">
                <span><Icon name="gift" className="s" /> {gift ? `Gift message for ${gift.to}` : 'Buying for a loved one?'}</span>
                <button onClick={() => openModal('gift')}>{gift ? 'Edit' : 'Add gift message'}</button>
              </div>
              <div className="ck-help-acts">
                <button type="button" className="btn line" onClick={() => openModal('enquiry', {
                  cartEnquiry: true,
                  ...(items.length === 1 ? { name: items[0].p.name, code: items[0].p.sku } : {}),
                  message: `Cart enquiry (${payable}): ${items.map((x) => `${x.p.name} (${x.p.sku}) · ${x.i.pur} · ${x.i.col}${x.i.size ? ` · size ${x.i.size}` : ''} × ${x.i.q}`).join('; ')}`.slice(0, 1900),
                })}>
                  <Icon name="mail" className="s" /> Enquiry
                </button>
                <button type="button" className="btn line" onClick={() => openModal('vcall', { mode: 'in_store', ...(items.length === 1 ? { name: items[0].p.name, code: items[0].p.sku } : {}) })}>
                  <Icon name="pin" className="s" /> Store visit
                </button>
              </div>
              <div className="hide-m" style={{ marginTop: 14 }}>
                {step === 'cart' && (
                  <button className="btn gold bl" onClick={() => goStep('delivery')}>
                    {nextLabel} <Icon name="arr" className="s" />
                  </button>
                )}
                {step === 'delivery' && (
                  <button className="btn gold bl" type="submit" form="adf" disabled={placing}>
                    {nextLabel} <Icon name="arr" className="s" />
                  </button>
                )}
                {step === 'payment' && addr?.name && (
                  <button className="btn gold bl" type="button" onClick={placeOrder} disabled={placing}>
                    {placing ? 'Placing order…' : 'Place order'} <Icon name="arr" className="s" />
                  </button>
                )}
              </div>
              <p className="help">
                Need help? Call <a href={telUrl(business.phones[0])}>{business.phones[0]}</a> or{' '}
                <a target="_blank" rel="noopener" href={whatsappUrl(business, 'Hi Blumaq, I need help with my order')}>WhatsApp us</a>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="ckbar hide-d" style={{ display: 'flex' }}>
        <div className="pp"><small>Payable total</small><b>{payable}</b></div>
        {step === 'cart' && (
          <button className="btn gold" onClick={() => goStep('delivery')}>
            {nextLabel} <Icon name="arr" className="s" />
          </button>
        )}
        {step === 'delivery' && (
          <button className="btn gold" type="submit" form="adf" disabled={placing}>
            {nextLabel} <Icon name="arr" className="s" />
          </button>
        )}
        {step === 'payment' && addr?.name && (
          <button className="btn gold" type="button" onClick={placeOrder} disabled={placing}>
            {placing ? 'Placing…' : 'Place order'} <Icon name="arr" className="s" />
          </button>
        )}
      </div>

      <TrustBar />
    </main>
  );
}

function CartStep({ items, unitPrice, updateQty, handleRemove, handleMoveToWish }) {
  return (
    <>
      <h2 className="serif" style={{ fontSize: 22, color: 'var(--navy)', marginBottom: 12 }}>
        My cart <span className="mute" style={{ font: '400 13px var(--sans)' }}>({items.length} item{items.length > 1 ? 's' : ''})</span>
      </h2>
      {items.map((x) => (
        <CartItem key={x.i.k} x={x} unitPrice={unitPrice} updateQty={updateQty} handleRemove={handleRemove} handleMoveToWish={handleMoveToWish} />
      ))}
      <div className="ticks">
        <span><Icon name="check" /> Free try-at-home in Madurai</span>
        <span><Icon name="check" /> Lifetime exchange</span>
        <span><Icon name="check" /> IGI certificate included</span>
      </div>
    </>
  );
}

function CartItem({ x, unitPrice, updateQty, handleRemove, handleMoveToWish }) {
  const [removing, setRemoving] = useState(false);
  const removal = useRef(null);
  useEffect(() => () => clearTimeout(removal.current), []);

  function dismiss(action) {
    if (removal.current !== null) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      action();
      return;
    }
    setRemoving(true);
    removal.current = setTimeout(action, 350);
  }

  const slug = x.p.slug || x.p.sku || x.p.code;
  const imgSrc = assetUrl(
    x.p.thumbnail?.asset || x.p.thumbnail || x.p.images?.[0]?.asset || x.p.images?.[0],
    's',
  );

  return (
    <div className={removing ? 'ci rm' : 'ci'}>
      <Link className="im" to={`/product/${slug}`}>
        <img src={imgSrc} alt="" />
      </Link>
      <div>
        <h3>{x.p.name}</h3>
        <div className="code">
          {x.p.sku || x.i.c} · {x.i.pur} · {x.i.col} Gold · {x.i.diamondQuality || 'EF-VVS'}{x.i.size ? ` · Size ${x.i.size}` : ''}
        </div>
        <div className="rw">
          <label>
            Qty{' '}
            <select value={x.i.q} onChange={(e) => updateQty(x.i.k, +e.target.value)}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <b>{formatPrice(unitPrice(x) * x.i.q)}</b>
        </div>
        <div className="lk">
          <button disabled={removing} onClick={() => dismiss(() => handleRemove(x.i.k))}><Icon name="trash" className="s" /> Remove</button>
          <button disabled={removing} onClick={() => dismiss(() => handleMoveToWish(x.i))}><Icon name="heart" className="s" /> Move to wishlist</button>
        </div>
      </div>
    </div>
  );
}

const addressText = (a) => [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(', '), a.pincode].filter(Boolean).join(', ');

function DeliveryStep({ addr, errors, onSubmit, account, selectedAddressId, onSelectAddress, onRetryAccount, placeError }) {
  const savedPin = storage.get('pin', '');
  const [pickup, setPickup] = useState(Boolean(addr.store));
  const signedIn = account.status === 'ready';
  const profile = account.profile || {};
  const usingSaved = signedIn && !pickup && selectedAddressId && selectedAddressId !== 'new';
  const typed = addr.addressId ? {} : addr;

  return (
    <>
      <h2 className="serif" style={{ fontSize: 22, color: 'var(--navy)', marginBottom: 4 }}>Delivery details</h2>
      <p className="mute" style={{ margin: '0 0 16px', fontSize: '13px' }}>
        Where should we deliver? Our team will confirm availability and delivery with you before dispatch.
      </p>
      {/* Remount when the account finishes loading so profile details prefill the fields. */}
      <form id="adf" key={account.status} className="sum" noValidate onSubmit={onSubmit}>
        <Field name="name" label="Full name *" type="text" placeholder="Your name" defaultValue={addr.name || profile.name} error={errors.name} autoComplete="name" />
        <div className="g2">
          <Field name="mobile" label="Mobile *" type="tel" placeholder="10-digit mobile" prefix="+91" defaultValue={normalizeIndianMobile(addr.mobile || profile.phone)} error={errors.mobile} inputMode="numeric" autoComplete="tel-national" />
          <Field name="email" label="Email *" type="email" placeholder="you@email.com" defaultValue={addr.email || profile.email} error={errors.email} autoComplete="email" />
        </div>
        {!signedIn && <>
          <Field name="pan" label="PAN card number *" type="text" placeholder="ABCDE1234F" defaultValue={addr.pan} error={errors.pan} inputMode="text" autoComplete="off" maxLength={10} />
          <small className="account-pan-note">Required for guest checkout. Your PAN is stored as a one-way secure hash.</small>
        </>}
        <label className="chk">
          <input type="checkbox" name="store" checked={pickup} onChange={(e) => setPickup(e.target.checked)} />
          {' '}I&apos;ll pick up from Blumaq Diamonds, Madurai
        </label>

        {!pickup && account.status === 'loading' && <p className="mute" role="status" style={{ fontSize: 13 }}>Loading your saved addresses…</p>}
        {!pickup && account.status === 'error' && <p className="er" role="alert">We could not load your saved addresses. <button type="button" onClick={onRetryAccount} style={{ padding: 0, border: 0, background: "none", color: "inherit", textDecoration: "underline", font: "inherit", cursor: "pointer" }}>Retry</button> or enter an address below.</p>}

        {!pickup && signedIn && account.addresses.length > 0 && (
          <fieldset className="ck-addresses">
            <legend>Deliver to</legend>
            {account.addresses.map((a) => (
              <label key={a._id} className={`ck-address${selectedAddressId === a._id ? ' is-selected' : ''}`}>
                <input type="radio" name="addressChoice" value={a._id} checked={selectedAddressId === a._id} onChange={() => onSelectAddress(a._id)} />
                <span><b>{a.label || a.name}{a.isDefault ? ' · Default' : ''}</b><br />{a.name} · {a.phone}<br /><span className="mute">{addressText(a)}</span></span>
              </label>
            ))}
            <label className={`ck-address${selectedAddressId === 'new' ? ' is-selected' : ''}`}>
              <input type="radio" name="addressChoice" value="new" checked={selectedAddressId === 'new'} onChange={() => onSelectAddress('new')} />
              <span><b>Use a new address</b></span>
            </label>
          </fieldset>
        )}

        {!pickup && !usingSaved && <>
          <Field name="addr" label="Address *" type="text" placeholder="House no, street, area" defaultValue={typed.addr} error={errors.addr} autoComplete="address-line1" />
          <Field name="line2" label="Landmark / address line 2" type="text" placeholder="Optional" defaultValue={typed.line2} error={errors.line2} autoComplete="address-line2" />
          <div className="g2">
            <Field name="pin" label="Pincode *" type="tel" placeholder="6 digits" defaultValue={typed.pin || savedPin} error={errors.pin} inputMode="numeric" autoComplete="postal-code" />
            <Field name="city" label="City *" type="text" placeholder="City" defaultValue={typed.city} error={errors.city} autoComplete="address-level2" />
          </div>
          <Field name="state" label={signedIn ? 'State *' : 'State'} type="text" placeholder="State" defaultValue={typed.state} error={errors.state} autoComplete="address-level1" />
          {signedIn && account.addresses.length < 10 && (
            <label className="chk"><input type="checkbox" name="saveAddress" defaultChecked /> Save this address to my account</label>
          )}
        </>}
        {errors.form && <p className="er" role="alert">{errors.form}</p>}
        {placeError && <p className="er" role="alert">{placeError}</p>}
      </form>
    </>
  );
}

function Field({ name, label, type, placeholder, defaultValue, error, prefix, inputMode, autoComplete, maxLength }) {
  return (
    <div className={`fld${error ? ' err' : ''}`} data-f={name}>
      <label htmlFor={`f-${name}`}>{label}</label>
      <div className="in">
        {prefix && <span className="pre">{prefix}</span>}
        <input
          id={`f-${name}`}
          name={name}
          type={type}
          placeholder={placeholder}
          defaultValue={defaultValue || ''}
          inputMode={inputMode}
          autoComplete={autoComplete}
          maxLength={maxLength ?? (name === 'mobile' ? 10 : undefined)}
          pattern={name === 'mobile' ? '[6-9][0-9]{9}' : undefined}
          title={name === 'mobile' ? MOBILE_ERROR : undefined}
          onChange={name === 'mobile' ? (event) => { event.target.value = normalizeIndianMobile(event.target.value); } : undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `f-${name}-error` : undefined}
        />
      </div>
      {error && <div className="er" id={`f-${name}-error`}>{error}</div>}
    </div>
  );
}

function PaymentStep({ addr, goStep, onPlace, placing, error, total }) {
  if (!addr?.name) {
    return (
      <section className="sum">
        <h2 className="serif">Delivery details needed</h2>
        <p className="mute">Add your delivery details before placing the order.</p>
        <button className="btn line" onClick={() => goStep('delivery')}>Add delivery details</button>
      </section>
    );
  }

  return (
    <>
      <h2 className="serif" style={{ fontSize: 22, color: 'var(--navy)', marginBottom: 12 }}>Review &amp; place order</h2>
      <div className="sum" style={{ marginBottom: 14, fontSize: '13px' }}>
        <h4>
          Delivering to{' '}
          <button style={{ float: 'right', color: '#2f6fb7', letterSpacing: 0, textTransform: 'none' }} onClick={() => goStep('delivery')}>Change</button>
        </h4>
        <b>{addr.name}</b> · +91 {addr.mobile} · {addr.email}<br />
        <span className="mute">
          {addr.store
            ? 'Store pickup — Blumaq Diamonds, Madurai'
            : addr.saved
              ? `${addr.saved.name ? `${addr.saved.name}, ` : ''}${addressText(addr.saved)}`
              : addressText({ line1: addr.addr, line2: addr.line2, city: addr.city, state: addr.state, pincode: addr.pin })}
        </span>
      </div>
      <p className="mute" style={{ fontSize: '13px', marginTop: 12 }}>
        Your payment is processed securely by Razorpay. The order will be confirmed after payment verification.
      </p>
      {error && <p role="alert" className="er" style={{ margin: '0 0 12px' }}>{error}</p>}
      <button className="btn gold bl" type="button" onClick={onPlace} disabled={placing}>
        {placing ? 'Placing order…' : `Place order · ${total}`}
      </button>
    </>
  );
}

function TrustBar() {
  return (
    <section className="trust">
      <div className="wrap trust-in">
        <span className="t"><Icon name="shield" /> IGI certified</span>
        <span className="t"><Icon name="ex" /> Lifetime exchange</span>
        <span className="t"><Icon name="ship" /> Delivery confirmed before ordering</span>
        <span className="t"><Icon name="lock" /> Secure Razorpay payment</span>
      </div>
    </section>
  );
}
