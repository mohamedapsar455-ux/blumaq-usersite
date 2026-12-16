import PriceChart from './PriceChart';
import { useState, useEffect, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '@/api/client';
import { loadProductDetails } from '@/api/productDetails';
import { formatPrice } from '@/utils/format';
import { animateCartAdd } from '@/utils/animateCartAdd';
import { assetUrl, staticProductImage } from '@/utils/assets';
import { Icon } from '@/components/icons/Icons';
import ProductCard from '@/components/ui/ProductCard';
import MediaImage from '@/components/ui/MediaImage';
import LoadingState from '@/components/ui/LoadingState';
import useCartStore from '@/stores/cartStore';
import useWishlistStore from '@/stores/wishlistStore';
import useUiStore from '@/stores/uiStore';

const PUR = [
  { k: '18 KT' },
  { k: '22 KT' },
];

const METAL_COLOURS = [
  { key: 'Yellow', color: '#e0b866' },
  { key: 'Rose', color: '#e4a993' },
  { key: 'White', color: '#e6e6e6' },
];

function getSizes(catSlug) {
  if (catSlug === 'rings') return Array.from({ length: 21 }, (_, i) => String(i + 6));
  if (catSlug === 'bangles') return ['2.2', '2.4', '2.6', '2.8'];
  return ['6.5 in', '7 in', '7.5 in'];
}

function needsSize(catSlug) {
  return ['rings', 'bangles', 'bracelets'].includes(catSlug);
}

function pinMsg(v) {
  const local = /^62/.test(v);
  const d = new Date();
  d.setDate(d.getDate() + (local ? 2 : 5));
  const dateStr = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  return local
    ? `Delivery by <b>${dateStr}</b> · Try at home available in Madurai`
    : `Delivery by <b>${dateStr}</b> · Free insured shipping`;
}

export default function ProductPage() {
  const { code } = useParams();
  const [searchParams] = useSearchParams();
  const productCode = code || searchParams.get('code') || '';

  const [product, setProduct] = useState(null);
  const [priceQuote, setPriceQuote] = useState(null);
  const [priceQuoteError, setPriceQuoteError] = useState('');
  const [priceQuoteLoading, setPriceQuoteLoading] = useState(false);
  const [priceQuoteAttempt, setPriceQuoteAttempt] = useState(0);
  const [showPriceCalculation, setShowPriceCalculation] = useState(false);
  const [loadedCode, setLoadedCode] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [recent, setRecent] = useState(null);
  const [recentVisibleCode, setRecentVisibleCode] = useState(null);
  const [failure, setFailure] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const refresh = () => setAttempt(current => current + 1);
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);
  const error = failure?.code === productCode ? failure : null;
  const loading = loadedCode !== productCode && !error;

  const addItem = useCartStore((s) => s.addItem);
  const toggleWish = useWishlistStore((s) => s.toggle);
  const hasWish = useWishlistStore((s) => s.has(productCode));
  const showToast = useUiStore((s) => s.showToast);
  const openModal = useUiStore((s) => s.openModal);
  const addRecentlyViewed = useUiStore((s) => s.addRecentlyViewed);
  const recentlyViewed = useUiStore((s) => s.recentlyViewed);

  const [sel, setSel] = useState({ pur: '18 KT', col: 'Yellow', q: 'GH-SI', size: '' });
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [custOpen, setCustOpen] = useState(true);
  const [pincode, setPincode] = useState(() => {
    try { return localStorage.getItem('bq_pin') || ''; } catch { return ''; }
  });
  const [pinResult, setPinResult] = useState(() => {
    try {
      const stored = localStorage.getItem('bq_pin');
      return stored ? pinMsg(stored) : '';
    } catch {
      return '';
    }
  });
  const [stickyShow, setStickyShow] = useState(false);

  const galleryRef = useRef(null);
  const productGridRef = useRef(null);
  const detailsRef = useRef(null);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const sizeRef = useRef(null);
  const recentRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const p = await loadProductDetails(productCode);
        if (!cancelled) {
          setProduct(p);
          setGalleryIdx(0);
          setLoadedCode(productCode);
          setFailure(null);
          document.title = `${p.name} | Blumaq Diamonds`;
          addRecentlyViewed(p.sku || productCode);
          setSel((s) => ({ ...s, pur: p.goldKarat === 22 || (!p.goldKarat && /22\s*K/i.test(p.metalLabel)) ? '22 KT' : '18 KT', col: p.metalColour === 'rose' ? 'Rose' : 'Yellow' }));

          const catSlug = p.category?.slug;
          if (catSlug) {
            api.get('/products', { params: { cat: catSlug, limit: 13, sort: 'featured' } })
              .then((r) => {
                const docs = r.data?.data || [];
                if (!cancelled) setSimilar(docs.filter((x) => x.sku !== p.sku).slice(0, 12));
              })
              .catch(() => { /* Similar designs are optional. */ });
          }
        }
      } catch (err) {
        if (!cancelled) {
          setFailure({ code: productCode, notFound: err.response?.status === 404 });
        }
      }
    }
    load();
    return () => { cancelled = true; };
  }, [productCode, addRecentlyViewed, attempt]);

  useEffect(() => {
    if (!product || loadedCode !== productCode) return undefined;
    const controller = new AbortController();
    const karat = Number.parseInt(sel.pur, 10);
    // Reset the previous product/karat quote before requesting a new one.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPriceQuote(null);
    setPriceQuoteError('');
    setPriceQuoteLoading(true);
    api.get(`/products/${encodeURIComponent(product.sku || productCode)}/price-chart`, {
      params: { karat }, signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setPriceQuote(data?.data || null);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      setPriceQuoteError(error.response?.data?.error?.message || 'A live price chart is not configured for this product yet.');
    }).finally(() => {
      if (!controller.signal.aborted) setPriceQuoteLoading(false);
    });
    return () => controller.abort();
  }, [product, productCode, loadedCode, sel.pur, priceQuoteAttempt]);

  const recentCode = product?.sku || productCode;
  useEffect(() => {
    const anchor = recentRef.current;
    if (!anchor || loadedCode !== productCode) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setRecentVisibleCode(productCode);
      observer.disconnect();
    }, { rootMargin: '250px' });
    observer.observe(anchor);
    return () => observer.disconnect();
  }, [loadedCode, productCode]);

  useEffect(() => {
    if (recentVisibleCode !== productCode || loadedCode !== productCode) return;
    const codes = recentlyViewed.filter((code) => code.toLowerCase() !== recentCode?.toLowerCase()).slice(0, 11);
    const controller = new AbortController();
    if (codes.length > 0) {
      Promise.all(codes.map((code) =>
        api.get(`/products/${encodeURIComponent(code)}`, { signal: controller.signal }).catch(() => null)))
        .then((all) => {
          if (!controller.signal.aborted) {
            setRecent({ code: productCode, products: all.map((response) => response?.data?.data).filter(Boolean) });
          }
        });
    }
    return () => controller.abort();
  }, [loadedCode, productCode, recentCode, recentlyViewed, recentVisibleCode]);

  useEffect(() => {
    if (!productGridRef.current) return;
    const obs = new IntersectionObserver((entries) => {
      const show = !entries[0].isIntersecting && entries[0].boundingClientRect.top < 0;
      setStickyShow(show);
    });
    obs.observe(productGridRef.current);
    const details = new IntersectionObserver(([entry]) => setDetailsVisible(entry.isIntersecting));
    if (detailsRef.current) details.observe(detailsRef.current);
    return () => {
      obs.disconnect();
      details.disconnect();
    };
  }, [product]);


  if (loading) return (
    <main><div className="wrap" style={{ paddingTop: 14 }}>
      <LoadingState count={1} type="detail" />
    </div></main>
  );

  if (error || !product) return (
    <main><div className="wrap" style={{ padding: '4rem 0', textAlign: 'center' }}>
      <h2>{error?.notFound ? 'Product not found' : 'Couldn’t load this product'}</h2>
      {error?.notFound ? (
        <Link className="btn gold" to="/shop">Browse all designs</Link>
      ) : (
        <button className="btn gold" type="button" onClick={() => { setFailure(null); setAttempt((current) => current + 1); }}>Try again</button>
      )}
    </div></main>
  );

  const p = product;
  const catSlug = p.category?.slug || '';
  const catName = p.category?.name || '';
  const images = (p.images || []).map((im) => ({
    url: im.asset ? assetUrl(im.asset, 'l') : '',
    thumbUrl: im.asset ? assetUrl(im.asset, 's') : '',
  })).filter((im) => im.url);
  const localProductImage = staticProductImage(p.sku, 'l');
  if (!images.length && localProductImage) {
    images.push({ url: localProductImage, thumbUrl: staticProductImage(p.sku, 's') || localProductImage });
  }
  const totalSlides = images.length;
  const sizes = getSizes(catSlug);
  const showSize = needsSize(catSlug);

  function scrollGallery(idx) {
    if (galleryRef.current) {
      galleryRef.current.scrollTo({ left: galleryRef.current.clientWidth * idx, behavior: 'smooth' });
    }
    setGalleryIdx(idx);
  }

  function handleGalleryScroll() {
    if (!galleryRef.current) return;
    const idx = Math.round(galleryRef.current.scrollLeft / galleryRef.current.clientWidth);
    setGalleryIdx(idx);
  }

  function handleWish() {
    const added = toggleWish(p.sku);
    showToast(added ? 'Added to wishlist' : 'Removed from wishlist');
  }

  function handlePinSubmit(e) {
    e.preventDefault();
    const v = e.target.elements.pin.value;
    if (!/^\d{6}$/.test(v)) {
      setPinResult('<span style="color:var(--err)">Enter a valid 6-digit pincode</span>');
      return;
    }
    try { localStorage.setItem('bq_pin', v); } catch { /* Pincode remains available for this page. */ }
    setPincode(v);
    setPinResult(pinMsg(v));
  }

  function doAdd() {
    if (showSize && !sel.size) {
      showToast('Please select a size');
      sizeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    addItem(p.sku, sel);
    animateCartAdd(galleryRef.current?.querySelector('.gslide img'));
    showToast('Added to cart');
    return true;
  }

  function handleBuyNow() {
    if (doAdd()) {
      setTimeout(() => { window.location.href = '/cart'; }, 600);
    }
  }

  const shownPricePaise = priceQuote?.grandTotalPaise ?? p.pricePaise;
  const waMsg = encodeURIComponent(`Hi Blumaq Diamonds, I'm interested in ${p.name} (${p.sku}) — ${formatPrice(shownPricePaise)}. Please share more details.`);

  return (
    <main className={detailsVisible ? "product-page details-visible" : "product-page"}>
      <div className="wrap" style={{ paddingTop: 14 }}>
        {/* PDP grid */}
        <div className="pdp" ref={productGridRef}>
          {/* Gallery */}
          <div className="gal">
            <div className="gtrack" key={p.sku} ref={galleryRef} onScroll={handleGalleryScroll}>
              {images.map((im, i) => (
                <div className="gslide" key={i} onMouseMove={(event) => {
                  const slide = event.currentTarget;
                  const { left, top, width, height } = slide.getBoundingClientRect();
                  const lens = slide.querySelector('.lens');
                  lens.style.backgroundPosition = `${(event.clientX - left) / width * 100}% ${(event.clientY - top) / height * 100}%`;
                }}>
                  <MediaImage asset={im.url} fallback={localProductImage} alt={`${p.name} view ${i + 1}`}
                    loading={i ? 'lazy' : 'eager'} fetchPriority={i ? undefined : 'high'} decoding="async" />
                  <div className="lens" style={{ backgroundImage: `url(${im.url})` }} />
                </div>
              ))}
            </div>

            <button className={`wl${hasWish ? ' on' : ''}`} onClick={handleWish}>
              <Icon name="heart" />
            </button>

            {totalSlides > 1 && <span className="gcount">{galleryIdx + 1} / {totalSlides}</span>}

            <div className="gthumbs">
              {images.map((im, i) => (
                <button key={i} className={i === galleryIdx ? 'on' : ''} onClick={() => scrollGallery(i)}>
                  <MediaImage asset={im.thumbUrl} fallback={staticProductImage(p.sku, 's') || localProductImage} alt="" />
                </button>
              ))}
            </div>

            <div className="certs">
              Certified by <span>IGI</span><span>BIS 916</span><span>Dosham-free</span>
            </div>
          </div>

          {/* Product info */}
          <div className="pinfo" ref={detailsRef} data-up>
            <div className="bc">
              <Link to="/">Home</Link> / <Link to={`/shop?cat=${catSlug}`}>{catName}</Link>
            </div>

            <h1>{p.name}</h1>
            <div className="code">Product code: {p.sku} · {p.metalLabel}</div>

            {/* Purity options */}
            <div className="pur">
              {PUR.map((x) => {
                return (
                  <button
                    key={x.k}
                    className={sel.pur === x.k ? 'on' : ''}
                    onClick={() => setSel((s) => ({ ...s, pur: x.k }))}
                  >
                    <small>{x.k}</small>
                    <em>Select</em>
                  </button>
                );
              })}
            </div>

            <PriceChart product={p} purity={sel.pur} quote={priceQuote} loading={priceQuoteLoading} error={priceQuoteError} fallbackPricePaise={p.pricePaise} onRetry={() => setPriceQuoteAttempt((count) => count + 1)} />
            <button type="button" className="btn line pdp-calculation-toggle" aria-expanded={showPriceCalculation} onClick={() => setShowPriceCalculation((visible) => !visible)}>
              {showPriceCalculation ? 'Hide price calculation' : 'Price calculation'}
            </button>
            {showPriceCalculation && <section className="pbox pdp-price-calculation" aria-label="Product price calculation">
              <h3>How this price is calculated</h3>
              {p.grossWeightG != null && <div><span>Gross weight</span><b>{Number(p.grossWeightG).toFixed(3)} g</b></div>}
              {p.diamondWeightCt != null && <div><span>Diamond weight</span><b>{Number(p.diamondWeightCt).toFixed(3)} ct</b></div>}
              {p.grossWeightG != null && <div><span>Net weight (gross − diamond weight ÷ 5)</span><b>{Number(p.netWeightG ?? (Number(p.grossWeightG) - Number(p.diamondWeightCt || 0) / 5)).toFixed(3)} g</b></div>}
              {priceQuote?.rows?.map((row, index) => <div key={`${row.component}-${index}`}><span>{row.component}{row.kind === 'gold' && row.ratePerG ? ` · ₹${Number(row.ratePerG).toLocaleString('en-IN')}/g` : ''}</span><b>{formatPrice(row.valuePaise)}</b></div>)}
              {priceQuote && <><div><span>Subtotal</span><b>{formatPrice(priceQuote.subtotalPaise)}</b></div><div><span>GST ({priceQuote.gstPercent}%)</span><b>{formatPrice(priceQuote.gstPaise)}</b></div><div className="pdp-calculation-total"><span>Final price</span><b>{formatPrice(priceQuote.grandTotalPaise)}</b></div></>}
              {!priceQuote && <p>{priceQuoteLoading ? 'Loading the latest product calculation…' : priceQuoteError || 'Price calculation is unavailable for this product.'}</p>}
            </section>}

            <div className="prow">
              <span className="vc"><Icon name="video" className="s" /></span>
              Want a closer look?{' '}
              <button className="lk" onClick={() => openModal('vcall', { code: p.sku, name: p.name, pricePaise: p.pricePaise, image: images[0]?.thumbUrl })}>
                Book an appointment
              </button>
            </div>

            {/* Pincode check */}
            <div className="pbox">
              <form className="pin" onSubmit={handlePinSubmit}>
                <label><Icon name="pin" className="s" />Deliver to</label>
                <div className="ib">
                  <input name="pin" inputMode="numeric" placeholder="Enter pincode" defaultValue={pincode} />
                  <button type="submit">Check</button>
                </div>
                <div className="res" dangerouslySetInnerHTML={{
                  __html: pinResult || '<span class="mute">Check delivery date & try-at-home availability</span>',
                }} />
              </form>
            </div>

            {p.shortDescription && <p className="summ">{p.shortDescription}</p>}

            {/* Customize */}
            <div className={`cust${custOpen ? ' open' : ''}`}>
              <button type="button" onClick={() => setCustOpen((o) => !o)}>
                Customise this design <Icon name="plus" className="s" />
              </button>
              <div className="cb">
                <div>
                  <div className="opts">
                    <div className="ogrp">
                      <span>Metal</span>
                      {METAL_COLOURS.map((m) => (
                        <button
                          key={m.key}
                          className={`opt${sel.col === m.key ? ' on' : ''}`}
                          onClick={() => setSel((s) => ({ ...s, col: m.key }))}
                        >
                          <i style={{ background: m.color }} />{m.key}
                        </button>
                      ))}
                    </div>
                    <div className="ogrp">
                      <span>Diamond</span>
                      <button className={`opt${sel.q === 'GH-SI' ? ' on' : ''}`} onClick={() => setSel((s) => ({ ...s, q: 'GH-SI' }))}>
                        GH-SI
                      </button>
                      <button className={`opt${sel.q === 'EF-VVS' ? ' on' : ''}`} onClick={() => setSel((s) => ({ ...s, q: 'EF-VVS' }))}>
                        EF-VVS
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Size */}
            {showSize && (
              <div className="size" ref={sizeRef}>
                <b>Size</b>
                <select value={sel.size} onChange={(e) => setSel((s) => ({ ...s, size: e.target.value }))}>
                  <option value="">Select size</option>
                  {sizes.map((s) => <option key={s}>{s}</option>)}
                </select>
                <button className="lk" style={{ color: '#2f6fb7', fontWeight: 500 }} onClick={() => openModal('sizer')}>
                  Size guide · Free sizer
                </button>
              </div>
            )}

            {/* Buy buttons */}
            <div className="buy">
              <button className="btn navy" onClick={doAdd}>
                <Icon name="bag" className="s" />Add to cart
              </button>
              <button className="btn gold" onClick={handleBuyNow}>Buy now</button>
              <button className="btn line custom-trigger" onClick={() => openModal('custom', {
                name: p.name, code: p.sku, image: images[0]?.thumbUrl, selection: sel,
                purities: PUR.map(item => item.k), sizes: showSize ? sizes : [],
                solitaire: Boolean(p.isSolitaire || /solitaire/i.test([p.name, catSlug, p.slug, ...(p.tags || [])].join(' '))),
              })}>
                <svg viewBox="0 0 24 24" className="i" aria-hidden="true"><path d="M3 7h7m4 0h7M3 17h3m4 0h11"/><circle cx="12" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>
                Customization
              </button>
            </div>

            {/* Secondary actions */}
            <div className="buy2">
              <button onClick={() => openModal('enquiry', { code: p.sku })}>
                <Icon name="mail" className="s" />Enquire
              </button>
              <a className="w" target="_blank" rel="noopener" href={`https://wa.me/918807360600?text=${waMsg}`}>
                <Icon name="wa" className="s" />WhatsApp
              </a>
              <button onClick={async () => {
                const url = new URL(`/product/${encodeURIComponent(p.sku)}`, window.location.origin).href;
                if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
                  try {
                    await navigator.share({ title: p.name, url });
                    return;
                  } catch (error) {
                    if (error.name === 'AbortError') return;
                  }
                }
                openModal('share', { name: p.name, sku: p.sku, pricePaise: p.pricePaise, image: images[0]?.thumbUrl, url });
              }}>
                <Icon name="share" className="s" />Share
              </button>
            </div>

            {/* Assurance */}
            <div className="assure">
              <div><Icon name="ex" />Lifetime exchange</div>
              <div><Icon name="shield" />Certified & hallmarked</div>
            </div>
          </div>
        </div>

        {/* Product details tabs */}
        <div className="ptabs">
          <div className="tbl">
            <h4>Product details</h4>
            <dl>
              <dt>Product code</dt><dd>{p.sku}</dd>
              <dt>Category</dt><dd>{catName}</dd>
              <dt>Metal</dt><dd>{p.metalLabel}</dd>
              <dt>Diamond</dt><dd>Natural · GH colour · SI clarity</dd>
              <dt>Certification</dt><dd>IGI certified · BIS hallmarked</dd>
              <dt>Dosham</dt><dd>Dosham-free diamonds</dd>
              {p.isBridal && <><dt>Occasion</dt><dd>Bridal · Engagement</dd></>}
            </dl>
            <p>Every Blumaq piece is crafted in-house in Madurai, hand-set and quality-checked under 10x magnification. Exact gross weight and diamond carat are shared on enquiry and printed on your certificate.</p>
          </div>

          <div>
            <div className="promise">
              <h4>The Blumaq promise</h4>
              <div className="pg">
                <div><Icon name="ex" />Lifetime exchange</div>
                <div><Icon name="shield" />Certified jewellery</div>
                <div><Icon name="ship" />Free insured shipping</div>
              </div>
            </div>
            <div className="cert">
              <h4>Certified by IGI</h4>
              <p>Every diamond comes with an independent International Gemological Institute certificate.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Similar products rail */}
      {similar.length > 0 && (
        <SimilarRail title="Similar <em>designs</em>" kick="You may also like" products={similar} />
      )}

      {/* Recently viewed rail */}
      <div ref={recentRef} />
      {recent?.code === productCode && recent.products.length > 0 && (
        <SimilarRail title="Recently <em>viewed</em>" kick="Your history" products={recent.products} />
      )}

      {/* Sticky bottom bar (mobile) */}
      <div className={`pbar${stickyShow ? ' show' : ''}`}>
        <div className="pp">
          <small>{sel.pur} · {sel.col} Gold · {sel.q}</small>
          <b>{formatPrice(shownPricePaise)}</b>
        </div>
        <button className="btn line sm" aria-label="Product enquiry" onClick={() => openModal('enquiry', { code: p.sku })} style={{ height: 44 }}>
          <Icon name="mail" className="s" />
        </button>
        <button className="btn gold" onClick={doAdd}>Add to cart</button>
      </div>

      {/* Sticky top bar (desktop scroll) */}
      <div className={`pstick${stickyShow ? ' show' : ''}`}>
        <div className="nm">
          {images[0] && <MediaImage asset={images[0].thumbUrl} fallback={staticProductImage(p.sku, 's') || localProductImage} alt="" />}
          {p.name}
        </div>
        <div className="pu">
          <span>{sel.pur} · {sel.col} Gold · {sel.q}</span>
          <b>{formatPrice(shownPricePaise)}</b>
        </div>
        <button className="btn gold" onClick={doAdd}>Add to cart</button>
      </div>
    </main>
  );
}

function SimilarRail({ title, kick, products }) {
  const railRef = useRef(null);

  function scroll(dir) {
    if (!railRef.current) return;
    const w = railRef.current.clientWidth * 0.8;
    railRef.current.scrollBy({ left: dir * w, behavior: 'smooth' });
  }

  return (
    <section className="sec">
      <div className="wrap shr" data-up>
        <div>
          <span className="k">{kick}</span>
          <h2 dangerouslySetInnerHTML={{ __html: title }} />
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div className="rarr">
            <button aria-label="Previous" onClick={() => scroll(-1)}>
              <svg className="i s" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            </button>
            <button aria-label="Next" onClick={() => scroll(1)}>
              <svg className="i s" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </div>
        </div>
      </div>
      <div className="rail-w">
        <div className="rail" ref={railRef}>
          {products.map((p, i) => (
            <ProductCard key={p._id || i} product={p} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
