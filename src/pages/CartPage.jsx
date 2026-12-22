import { useState, useEffect, useRef } from 'react';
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
  const orderKey = useRef('');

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
    if (!/^\d{10}$/.test(values.mobile?.trim() || '')) errs.mobile = 'Enter a 10-digit mobile';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email?.trim() || '')) errs.email = 'Enter a valid email';
    // Store pickup needs no delivery address.
    if (!values.store) {
      if (!values.addr?.trim()) errs.addr = 'Address is required';
      if (!/^\d{6}$/.test(values.pin?.trim() || '')) errs.pin = 'Enter a 6-digit pincode';
      if (!values.city?.trim()) errs.city = 'City is required';
    }
    return errs;
  }

  function handleDeliverySubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const values = Object.fromEntries(fd);
    values.store = fd.has('store');
    const errs = validateAddr(values);
    setErrors(errs);
    const firstError = Object.keys(errs)[0];
    if (firstError) {
      const input = document.getElementById(`f-${firstError}`);
      input?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      input?.focus({ preventScroll: true });
      return;
    }
    setAddr(values);
    goStep('payment');
  }

  async function placeOrder() {
    if (placing) return;
    if (!allLoaded) { setPlaceError('Your cart is still loading. Please try again in a moment.'); return; }
    setPlacing(true); setPlaceError('');
    // One key per cart + address, so a double click or retry never creates two orders.
    if (!orderKey.current) orderKey.current = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
    try {
      const response = await api.post('/customer/order-enquiry', {
        items: items.map((x) => ({
          product: x.p._id, purity: x.i.pur, colour: x.i.col, diamondQuality: x.i.diamondQuality || 'EF-VVS',
          ...(x.i.size ? { size: x.i.size } : {}), qty: Math.min(5, Math.max(1, x.i.q || 1)),
        })),
        contact: { name: addr.name.trim(), phone: addr.mobile.trim(), email: addr.email.trim() },
        storePickup: Boolean(addr.store),
        ...(addr.store ? {} : { address: { line1: addr.addr.trim(), city: addr.city.trim(), pincode: addr.pin.trim() } }),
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
      await new Promise((resolve, reject) => {
        const checkout = new window.Razorpay({
          key: paymentData.key,
          amount: paymentData.amountPaise,
          currency: 'INR',
          name: 'Blumaq Diamonds',
          description: `Order ${paymentData.orderNo}`,
          order_id: paymentData.razorpayOrderId,
          prefill: { name: addr.name.trim(), email: addr.email.trim(), contact: addr.mobile.trim() },
          handler: async (result) => {
            try {
              await api.post('/customer/payment/razorpay/verify', { ...result, idempotencyKey: orderKey.current });
              resolve();
            } catch (error) { reject(error); }
          },
          modal: { ondismiss: () => reject(new Error('Payment was not completed. Your order remains saved; retry checkout to pay.')) },
          theme: { color: '#b68b4e' },
        });
        checkout.on('payment.failed', (event) => reject(new Error(event?.error?.description || 'Payment failed. Please try again.')));
        checkout.open();
      });
      // Clear the persisted server cart before showing success so a reload cannot
      // hydrate the just-purchased items back into the local cart.
      try { await api.put('/customer/cart', { items: [] }); } catch { /* Payment is already confirmed; clear the local cart below. */ }
      setPlaced({ orderNo: paymentData.orderNo, name: addr.name.trim(), mobile: addr.mobile.trim(), total: payable });
      orderKey.current = '';
      storage.set('gift', null);
      setGift(null);
      applyCoupon('');
      clearCart();
      window.history.replaceState(null, '', window.location.pathname);
      window.scrollTo(0, 0);
    } catch (error) {
      // A coupon that stopped working: refresh the quote so the summary shows why.
      if (error?.response?.data?.error?.code === 'COUPON_INVALID') { orderKey.current = ''; setQuoteNonce((n) => n + 1); }
      setPlaceError(error?.response?.data?.error?.message || 'We could not place your order. Please try again or contact us on WhatsApp.');
    } finally { setPlacing(false); }
  }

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

  const nextLabel = step === 'cart' ? 'Add delivery details' : 'Continue';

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
                  <button className="btn gold bl" type="submit" form="adf">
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
          <button className="btn gold" type="submit" form="adf">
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

function DeliveryStep({ addr, errors, onSubmit }) {
  const savedPin = storage.get('pin', '');

  return (
    <>
      <h2 className="serif" style={{ fontSize: 22, color: 'var(--navy)', marginBottom: 4 }}>Delivery details</h2>
      <p className="mute" style={{ margin: '0 0 16px', fontSize: '13px' }}>
        Where should we deliver? Our team will confirm availability and delivery with you before dispatch.
      </p>
      <form id="adf" className="sum" noValidate onSubmit={onSubmit}>
        <Field name="name" label="Full name *" type="text" placeholder="Your name" defaultValue={addr.name} error={errors.name} />
        <div className="g2">
          <Field name="mobile" label="Mobile *" type="tel" placeholder="10-digit mobile" prefix="+91" defaultValue={addr.mobile} error={errors.mobile} inputMode="numeric" />
          <Field name="email" label="Email *" type="email" placeholder="you@email.com" defaultValue={addr.email} error={errors.email} />
        </div>
        <Field name="addr" label="Address *" type="text" placeholder="House no, street, area" defaultValue={addr.addr} error={errors.addr} />
        <div className="g2">
          <Field name="pin" label="Pincode *" type="tel" placeholder="6 digits" defaultValue={addr.pin || savedPin} error={errors.pin} inputMode="numeric" />
          <Field name="city" label="City *" type="text" placeholder="City" defaultValue={addr.city} error={errors.city} />
        </div>
        <label className="chk">
          <input type="checkbox" name="store" defaultChecked={addr.store} />
          {' '}I&apos;ll pick up from Blumaq Diamonds, Madurai
        </label>
      </form>
    </>
  );
}

function Field({ name, label, type, placeholder, defaultValue, error, prefix, inputMode }) {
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
        />
      </div>
      {error && <div className="er">{error}</div>}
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
            : `${addr.addr}, ${addr.city} – ${addr.pin}`}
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
