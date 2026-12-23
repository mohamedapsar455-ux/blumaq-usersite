import { defaultColour, defaultPurity } from '@/utils/purity';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { prefetchProductDetails } from '@/api/productDetails';
import { Icon } from '@/components/icons/Icons';
import { formatPrice } from '@/utils/format';
import { animateCartAdd } from '@/utils/animateCartAdd';
import { assetUrl, staticProductImage } from '@/utils/assets';
import { FALLBACK_CATEGORIES } from '@/utils/fallbackData';
import useCartStore from '@/stores/cartStore';
import useWishlistStore from '@/stores/wishlistStore';
import useUiStore from '@/stores/uiStore';
import { getBusinessContact, whatsappUrl } from '@/utils/businessContact';

export default function ProductCard({ product, index = 0, eagerImage = false }) {
  const addItem = useCartStore((s) => s.addItem);
  const toggleWish = useWishlistStore((s) => s.toggle);
  const hasWish = useWishlistStore((s) => s.has(product.sku || product.code));
  const showToast = useUiStore((s) => s.showToast);
  const openModal = useUiStore((s) => s.openModal);
  const [wishAnimating, setWishAnimating] = useState(false);
  const [hoverImageRequested, setHoverImageRequested] = useState(false);
  const [loadedHoverImage, setLoadedHoverImage] = useState(null);

  const p = product;
  const slug = p.slug || p.sku || p.code;
  const pricePaise = p.pricePaise ?? p.price ?? 0;
  const mrpPaise = p.compareAtPaise;
  const thumbUrl = assetUrl(p.thumbnail?.asset || p.thumbnail?.url || p.thumbnail || p.images?.[0]?.asset || p.images?.[0], 's');
  const categorySlug = typeof p.category === 'string' ? p.category : p.category?.slug;
  const categoryFallback = FALLBACK_CATEGORIES.find((category) => category.slug === categorySlug)?.thumb
    || FALLBACK_CATEGORIES[0].thumb;
  const sku = String(p.sku || p.code || '').trim();
  const staticSkuImage = staticProductImage(sku, 's');

  function handlePrimaryImageError(event) {
    const image = event.currentTarget;
    const fallbacks = [staticSkuImage, categoryFallback].filter(Boolean);
    let next = Number(image.dataset.fallbackIndex || 0);
    while (next < fallbacks.length && new URL(fallbacks[next], window.location.href).href === image.src) next += 1;
    if (next < fallbacks.length) {
      image.dataset.fallbackIndex = String(next + 1);
      image.src = fallbacks[next];
    }
  }

  const altImg = assetUrl(p.images?.[1]?.asset || p.images?.[1]?.url || p.images?.[1], 's');

  const tag = p.tags?.[0] || p.tag || '';
  const isNew = tag === 'New';

  function handleWish(e) {
    e.preventDefault();
    const added = toggleWish(p.sku || p.code);
    setWishAnimating(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    showToast(added ? 'Added to wishlist' : 'Removed from wishlist');
  }

  function handleAdd(e) {
    e.preventDefault();
    addItem(p.sku || p.code, { pur: defaultPurity(p), col: defaultColour(p) });
    animateCartAdd(e.currentTarget.closest('.pc')?.querySelector('img.a'));
    showToast('Added to cart');
  }

  function handleEnquiry(e) {
    e.preventDefault();
    const productUrl = `${window.location.origin}/product/${encodeURIComponent(slug)}`;
    const message = `Hi, I'd like to enquire about ${p.name} (${p.sku || p.code}) — ${formatPrice(pricePaise)}. Product link: ${productUrl}`;
    window.open(whatsappUrl(getBusinessContact(), message), '_blank', 'noopener,noreferrer');
  }

  function handleVideoCall(e) {
    e.preventDefault();
    openModal('vcall', { code: sku, name: p.name, pricePaise, image: thumbUrl || staticSkuImage || categoryFallback });
  }

  function prefetchOnHover(event) {
    if (event.pointerType === 'mouse') prefetchProductDetails(slug);
  }

  return (
    <article className="pc" style={{ '--d': `${(index % 4) * 80}ms` }}
      onPointerEnter={altImg && !hoverImageRequested ? (event) => {
        if (event.pointerType === 'mouse' && window.matchMedia('(min-width: 900px)').matches) setHoverImageRequested(true);
      } : undefined}>
      <Link className={`im${altImg && loadedHoverImage === altImg ? ' has-hover-image' : ''}`} to={`/product/${slug}`}
        onPointerEnter={prefetchOnHover}
        onFocus={() => prefetchProductDetails(slug)}>
        <img className="a" loading={eagerImage ? 'eager' : 'lazy'} fetchPriority={eagerImage && index === 0 ? 'high' : undefined}
          decoding="async" src={thumbUrl || staticSkuImage || categoryFallback} alt={p.name}
          onError={handlePrimaryImageError} />
        {altImg && hoverImageRequested && (
          <img className="b" decoding="async" fetchPriority="low" src={altImg} alt="" onLoad={() => setLoadedHoverImage(altImg)} />
        )}
        {tag && <span className={`tag${isNew ? ' new' : ''}`}>{tag}</span>}
      </Link>
      <button className={`wl${hasWish ? ' on' : ''}${wishAnimating ? ' pop' : ''}`}
        onClick={handleWish} onAnimationEnd={() => setWishAnimating(false)} aria-label="Wishlist">
        <Icon name="heart" />
      </button>
      <button className="pv" onClick={() => openModal('quickview', { code: slug })} aria-label="Quick view">
        <Icon name="eye" />
      </button>
      <div className="bd">
        <h3><Link to={`/product/${slug}`} onPointerEnter={prefetchOnHover} onFocus={() => prefetchProductDetails(slug)}>{p.name}</Link></h3>
        <div className="pr">
          <b>{formatPrice(pricePaise)}</b>
          {mrpPaise > pricePaise && <s>{formatPrice(mrpPaise)}</s>}
        </div>
        <div className="ac">
          <button className="ad" onClick={handleAdd}>Add to cart</button>
          <button className="video-call" onClick={handleVideoCall} aria-label="Video call" title="Video call">
            <Icon name="video" />
          </button>
          <button className="en" onClick={handleEnquiry} aria-label="Enquire">
            <Icon name="wa" />
          </button>
        </div>
      </div>
    </article>
  );
}
