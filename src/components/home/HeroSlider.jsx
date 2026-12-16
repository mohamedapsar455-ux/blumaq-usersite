import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { assetUrl } from '@/utils/assets';
import MediaImage from '@/components/ui/MediaImage';
import { Icon } from '@/components/icons/Icons';
import useUiStore from '@/stores/uiStore';
import { STATIC_HERO } from '@/utils/fallbackData';

const SLIDES = [
  {
    bgClass: '',
    gemClass: 'hgem',
    kick: 'Natural · IGI certified',
    heading: 'Brilliance, <em>certified</em> for life',
    headingTag: 'h1',
    desc: 'Hand-set natural diamonds in 18K gold — crafted in Madurai, dosham-free and IGI certified.',
    cta1: { text: 'Shop now', href: '/shop' },
    cta2: { text: 'Enquire', action: 'enquiry' },
  },
  {
    bgClass: 'teal',
    gemClass: 'hgem neck',
    kick: 'The bridal edit',
    heading: 'Heirlooms for your <em>big day</em>',
    headingTag: 'h2',
    desc: 'Diamond necklaces, jhumkas and bangles made to be passed on.',
    cta1: { text: 'Explore bridal', href: '/shop?tag=Bridal' },
    cta2: { text: 'Video call', action: 'vcall' },
  },
  {
    bgClass: 'model',
    bgStyle: { objectPosition: '70% 22%' },
    kick: 'Everyday diamonds',
    heading: 'Light, lovely & <em>yours</em>',
    headingTag: 'h2',
    desc: 'Earrings and pendants for every day — starting at ₹17,986.',
    cta1: { text: 'Shop earrings', href: '/category/earrings' },
    cta2: { text: 'Under ₹25K', href: '/shop?price=u25' },
  },
];

const INTERVAL = 6000;
const SWIPE_MS = 850;
const SWIPE_EASE = 'cubic-bezier(.77,0,.18,1)';

function renderHeading(value) {
  const parts = [];
  const emphasized = /<em>([\s\S]*?)<\/em>/gi;
  let previous = 0;
  let match;
  while ((match = emphasized.exec(value))) {
    if (match.index > previous) parts.push(value.slice(previous, match.index));
    parts.push(<em key={`${match.index}-${match[1]}`}>{match[1]}</em>);
    previous = emphasized.lastIndex;
  }
  if (previous < value.length) parts.push(value.slice(previous));
  return parts;
}

// The banner's redirect (saved by the admin as button1.link) makes the whole image clickable.
function redirectLink(banner, index) {
  const link = banner?.button1?.link?.trim();
  if (!link) return null;
  const label = `Open banner ${index + 1}`;
  if (/^https:\/\//i.test(link)) return <a className="hslide-link" href={link} target="_blank" rel="noreferrer" aria-label={label} />;
  if (/^\/(?!\/)/.test(link)) return <Link className="hslide-link" to={link} aria-label={label} />;
  return null;
}

export default function HeroSlider({ banners = [] } = {}) {
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 899px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 899px)');
    const change = () => setMobile(query.matches);
    query.addEventListener?.('change', change);
    return () => query.removeEventListener?.('change', change);
  }, []);
  const [current, setCurrent] = useState(0);
  const timerRef = useRef(null);
  const touchRef = useRef(null);
  const openModal = useUiStore((s) => s.openModal);
  const liveBanners = Array.isArray(banners) ? banners : [];
  const slides = liveBanners.length
    ? liveBanners.map((banner, index) => ({ ...SLIDES[index % SLIDES.length], banner }))
    : SLIDES.map((slide) => ({ ...slide, banner: null }));

  // Admin-uploaded banners are image-only: no text, no CTA buttons.
  const imageOnly = liveBanners.length > 0;
  // One image per banner (admin uploads a single 1920×360 file), used on every screen size.
  const bannerImageFor = (banner) => banner?.image;
  const activeBanner = slides[current]?.banner;
  const activeBannerImage = imageOnly ? bannerImageFor(activeBanner) : mobile && (activeBanner?.mobileImage || activeBanner?.image);
  const activeBannerVariant = activeBannerImage?.variants?.find((variant) => variant.name === 'original') || activeBannerImage?.variants?.find((variant) => variant.name === 'l');
  const activeBannerWidth = activeBannerImage?.width || activeBannerVariant?.width;
  const activeBannerImageHeight = activeBannerImage?.height || activeBannerVariant?.height;
  const activeBannerHeight = activeBannerWidth && activeBannerImageHeight
    ? ((100 * activeBannerImageHeight / activeBannerWidth).toFixed(3) + 'vw')
    : undefined;

  const dirRef = useRef(1);
  const shownRef = useRef(0);
  const slideRefs = useRef([]);

  const go = useCallback((n) => {
    const idx = ((n % slides.length) + slides.length) % slides.length;
    if (idx === current) return;
    dirRef.current = n > current ? 1 : -1;
    setCurrent(idx);
  }, [current, slides.length]);

  // Swipe: the incoming slide pushes the outgoing one off in the direction of travel.
  useLayoutEffect(() => {
    const from = shownRef.current;
    shownRef.current = current;
    if (from === current) return;
    const incoming = slideRefs.current[current];
    const outgoing = slideRefs.current[from];
    if (typeof incoming?.animate !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const shift = dirRef.current * 100;
    const timing = { duration: SWIPE_MS, easing: SWIPE_EASE };
    incoming.animate([{ transform: `translate3d(${shift}%,0,0)` }, { transform: 'translate3d(0,0,0)' }], timing);
    outgoing?.animate([
      { transform: 'translate3d(0,0,0)', visibility: 'visible', zIndex: 1 },
      { transform: `translate3d(${-shift}%,0,0)`, visibility: 'visible', zIndex: 1 },
    ], timing);
  }, [current]);

  useEffect(() => {
    clearTimeout(timerRef.current);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    timerRef.current = setTimeout(() => go(current + 1), INTERVAL);
    return () => clearTimeout(timerRef.current);
  }, [current, go, slides.length]);

  function handleTouchStart(e) {
    touchRef.current = e.touches[0].clientX;
  }
  function handleTouchEnd(e) {
    if (touchRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchRef.current;
    if (Math.abs(dx) > 50) go(current + (dx < 0 ? 1 : -1));
    touchRef.current = null;
  }

  function handleAction(action) {
    if (action === 'enquiry') openModal('enquiry');
    else if (action === 'vcall') openModal('vcall');
  }

  return (
    <section className={'hero' + (imageOnly ? ' image-only' : '')}>
      <div
        className={'hs' + (imageOnly ? ' image-only' : activeBannerImage ? ' has-mobile-photo-banner' : '')} style={activeBannerHeight ? { '--hero-banner-height': activeBannerHeight } : undefined}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {slides.map((s, i) => {
          const { banner } = s;
          if (imageOnly) {
            return (
              <div key={banner?._id || i} ref={(el) => { slideRefs.current[i] = el; }} className={'hslide image-only' + (i === current ? ' on' : '')} aria-hidden={i !== current}>
                <div className="bg">
                  <MediaImage className="hero-banner-image" loading={i === current ? 'eager' : 'lazy'} fetchPriority={i === current ? 'high' : 'low'} sizes={mobile ? '100vw' : undefined} asset={bannerImageFor(banner)} variant={mobile ? 'l' : 'original'} alt={banner?.bigTitle || `Blumaq Diamonds banner ${i + 1}`} style={{ objectPosition: banner?.layout?.objectPosition }} />
                </div>
                {redirectLink(banner, i)}
              </div>
            );
          }
          const cta1 = banner?.button1?.name && banner?.button1?.link
            ? { text: banner.button1.name, href: banner.button1.link }
            : s.cta1;
          const cta2 = banner?.button2?.name && banner?.button2?.link
            ? { text: banner.button2.name, href: banner.button2.link }
            : s.cta2;
          const mobileImage = mobile && banner?.mobileImage;
          const usesDesktopImageOnMobile = Boolean(mobileImage && banner?.image && String(mobileImage._id || mobileImage) === String(banner.image._id || banner.image));
          const gem = banner?.layout?.gemImage || (s.gemClass && banner?.image);
          const scatter = assetUrl(banner?.layout?.scatterImage, 'l');
          const fb = STATIC_HERO[i] || {};
          const scatterSrc = scatter || fb.scatter;
          const usePhotoBackground = banner?.layout?.theme === 'photo' || Boolean(mobileImage) || (!s.gemClass && Boolean(banner?.image));
          const hasMobilePhotoBanner = Boolean(mobile && usePhotoBackground && (mobileImage || banner?.image));
          const heading = banner?.bigTitle || s.heading;
          return (
            <div key={i} ref={(el) => { slideRefs.current[i] = el; }} className={'hslide' + (i === current ? ' on' : '') + (hasMobilePhotoBanner ? ' has-mobile-photo-banner' : '')}>
              <div className="bg">
                {usePhotoBackground || s.bgStyle ? (
                  <MediaImage className={usesDesktopImageOnMobile ? 'hero-desktop-image-on-mobile' : 'hero-banner-image'} loading={i === current ? 'eager' : 'lazy'} fetchPriority={i === current ? 'high' : 'low'} sizes={mobile ? '100vw' : undefined} asset={mobileImage || banner?.image} variant={mobile ? 'l' : 'original'} fallback={fb.bg} style={{ objectPosition: usesDesktopImageOnMobile ? undefined : banner?.layout?.objectPosition || s.bgStyle?.objectPosition }} />
                ) : (
                  <>
                    <div className={'bgc' + ((banner?.layout?.theme === 'teal' || (!banner?.layout?.theme && s.bgClass)) ? ' teal' : '')} />
                    {scatterSrc && (
                      <div className="scat" style={{ backgroundImage: `url(${scatterSrc})` }} />
                    )}
                  </>
                )}
              </div>
              {!usePhotoBackground && s.gemClass && (
                <MediaImage loading={i === current ? 'eager' : 'lazy'} fetchPriority={i === current ? 'high' : 'low'} className={s.gemClass} asset={gem} variant="l" fallback={fb.gem} />
              )}
              <div className="tx">
                <span className="kick">{banner?.smallTitle || s.kick}</span>
                {s.headingTag === 'h1' ? (
                  <h1>{renderHeading(heading)}</h1>
                ) : (
                  <h2>{renderHeading(heading)}</h2>
                )}
                <p>{banner?.description || s.desc}</p>
                <div className="acts">
                  {cta1.href ? (
                    /^https:\/\//i.test(cta1.href)
                      ? <a className="btn gold" href={cta1.href} target="_blank" rel="noreferrer">{cta1.text} <Icon name="arr" className="s" /></a>
                      : <Link className="btn gold" to={cta1.href}>{cta1.text} <Icon name="arr" className="s" /></Link>
                  ) : (
                    <button className="btn gold" onClick={() => handleAction(cta1.action)}>
                      {cta1.text} <Icon name="arr" className="s" />
                    </button>
                  )}
                  {cta2.href ? (
                    /^https:\/\//i.test(cta2.href)
                      ? <a className="btn lt" href={cta2.href} target="_blank" rel="noreferrer">{cta2.text}</a>
                      : <Link className="btn lt" to={cta2.href}>{cta2.text}</Link>
                  ) : (
                    <button className="btn lt" onClick={() => handleAction(cta2.action)}>
                      {cta2.text}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hdots">
        {slides.map((_, i) => (
          <button
            key={i}
            aria-label={`Slide ${i + 1}`}
            className={i === current ? 'on' : ''}
            onClick={() => go(i)}
          >
            <i />
          </button>
        ))}
      </div>

      <div className="harr">
        <button aria-label="Previous" onClick={() => go(current - 1)}>
          <Icon name="arl" className="s" />
        </button>
        <button aria-label="Next" onClick={() => go(current + 1)}>
          <Icon name="arr" className="s" />
        </button>
      </div>
    </section>
  );
}
