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
import useSiteData from '@/hooks/useSiteData';

const PUR = [
  { k: '14 KT' },
  { k: '18 KT' },
  { k: '22 KT' },
];

const METAL_COLOURS = [
  { key: 'Yellow', color: '#e0b866' },
  { key: 'Rose', color: '#e4a993' },
  { key: 'White', color: '#e6e6e6' },
];

function getSizes(catSlug) {
  if (catSlug === 'rings') return ['8', '10', '12', '14', '16', '18', '20', '22'];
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

  const { rates, settings } = useSiteData();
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
  const galleryVideoRef = useRef(null);
  const buyRef = useRef(null);
  const sizeRef = useRef(null);
  const recentRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const p = await loadProductDetails(productCode);
        if (!cancelled) {
          setProduct(p);
          setLoadedCode(productCode);
          setFailure(null);
          document.title = `${p.name} | Blumaq Diamonds`;
          addRecentlyViewed(p.sku || productCode);
          if (p.metalColour === 'rose') setSel((s) => ({ ...s, col: 'Rose' }));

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
    if (!buyRef.current) return;
    const obs = new IntersectionObserver((entries) => {
      const show = !entries[0].isIntersecting && entries[0].boundingClientRect.top < 0;
      setStickyShow(show);
    });
    obs.observe(buyRef.current);
    return () => obs.disconnect();
  }, [product]);

  useEffect(() => {
    const video = galleryVideoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        video.play().catch(() => { /* The browser may block autoplay. */ });
      } else {
        video.pause();
      }
    }, { threshold: 0.5 });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [product, settings, loading]);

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
    url: im.asset ? assetUrl(im.asset._id || im.asset, 'l') : '',
    thumbUrl: im.asset ? assetUrl(im.asset._id || im.asset, 's') : '',
  })).filter((im) => im.url);
  const localProductImage = staticProductImage(p.sku, 'l');
  if (!images.length && localProductImage) {
    images.push({ url: localProductImage, thumbUrl: staticProductImage(p.sku, 's') || localProductImage });
  }
  const lifestyle = p.category?.lifestyleImage;
  if (lifestyle) images.push({ url: assetUrl(lifestyle, 'l'), thumbUrl: assetUrl(lifestyle, 's') });
  const reel = settings?.sections?.find((section) => section.key === 'reels')?.videos
    ?.find((entry) => entry.video?._id === p.category?.reelVideo);
  const totalSlides = images.length + (reel ? 1 : 0);
  const sizes = getSizes(catSlug);
  const showSize = needsSize(catSlug);
  const gold22Rate = rates?.gold22 || 0;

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

  const waMsg = encodeURIComponent(`Hi Blumaq Diamonds, I'm interested in ${p.name} (${p.sku}) — ${formatPrice(p.pricePaise)}. Please share more details.`);

  return (
    <main>
      <div className="wrap" style={{ paddingTop: 14 }}>
        {/* PDP grid */}
        <div className="pdp">
          {/* Gallery */}
          <div className="gal">
            <div className="gtrack" ref={galleryRef} onScroll={handleGalleryScroll}>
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
              {reel && (
                <div className="gslide" data-v>
                  <video
                    ref={galleryVideoRef}
                    src={assetUrl(reel.video)}
                    preload="none"
                    poster={assetUrl(reel.poster) || undefined}
                    muted
                    loop
                    playsInline
                  />
                </div>
              )}
            </div>

            <button className={`wl${hasWish ? ' on' : ''}`} onClick={handleWish}>
              <Icon name="heart" />
            </button>

            <span className="gcount">{galleryIdx + 1} / {totalSlides}</span>

            <div className="gthumbs">
              {images.map((im, i) => (
                <button key={i} className={i === galleryIdx ? 'on' : ''} onClick={() => scrollGallery(i)}>
                  <MediaImage asset={im.thumbUrl} fallback={staticProductImage(p.sku, 's') || localProductImage} alt="" />
                </button>
              ))}
              {reel && (
                <button
                  className={galleryIdx === images.length ? 'on' : ''}
                  onClick={() => scrollGallery(images.length)}
                >
                  <MediaImage asset={reel.poster} variant="s" />
                  <span className="pl"><Icon name="play" className="s" /></span>
                </button>
              )}
            </div>

            <div className="certs">
              Certified by <span>IGI</span><span>BIS 916</span><span>Dosham-free</span>
            </div>
          </div>

          {/* Product info */}
          <div className="pinfo" data-up>
            <div className="bc">
              <Link to="/">Home</Link> / <Link to={`/shop?cat=${catSlug}`}>{catName}</Link>
            </div>

            <h1>{p.name}</h1>
            <div className="code">Product code: {p.sku} · {p.metalLabel}</div>

            {/* Purity options */}
            <div className="pur">
              {PUR.map((x) => {
                const pVal = p.pricePaise;
                return (
                  <button
                    key={x.k}
                    className={sel.pur === x.k ? 'on' : ''}
                    onClick={() => setSel((s) => ({ ...s, pur: x.k }))}
                  >
                    <small>{x.k}</small>
                    <b>{formatPrice(pVal)}</b>
                    <em>Select</em>
                  </button>
                );
              })}
            </div>

            <div className="pnote">
              Price inclusive of GST · Final value confirmed against today's gold rate
              {gold22Rate ? ` (₹${gold22Rate.toLocaleString('en-IN')}/g 22K)` : ''}
            </div>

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
            <div className="buy" ref={buyRef}>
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
              <div><Icon name="ret" />15-day returns</div>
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
                <div><Icon name="ret" />15-day returns</div>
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
          <b>{formatPrice(p.pricePaise)}</b>
        </div>
        <button className="btn line sm" onClick={() => openModal('enquiry', { code: p.sku })} style={{ height: 44 }}>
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
          <b>{formatPrice(p.pricePaise)}</b>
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
