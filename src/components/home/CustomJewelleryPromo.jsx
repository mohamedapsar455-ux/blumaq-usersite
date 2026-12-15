import { useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Gem, PenTool, ShieldCheck, Sparkles } from 'lucide-react';
import api from '@/api/client';
import { assetUrl } from '@/utils/assets';
import useUiStore from '@/stores/uiStore';
import './CustomJewelleryPromo.css';

const icons = { certificate: BadgeCheck, sparkles: Sparkles, shield: ShieldCheck, design: PenTool };

function HighlightedHeading({ heading, highlight }) {
  const split = useMemo(() => {
    const at = highlight ? heading.toLowerCase().indexOf(highlight.toLowerCase()) : -1;
    return at < 0 ? [heading, '', ''] : [heading.slice(0, at), heading.slice(at, at + highlight.length), heading.slice(at + highlight.length)];
  }, [heading, highlight]);
  return <>{split[0]}{split[1] && <em>{split[1]}</em>}{split[2]}</>;
}

export default function CustomJewelleryPromo({ fallbackMedia }) {
  const openModal = useUiStore((state) => state.openModal);
  const [banner, setBanner] = useState(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const slides = banner?.slides || [];
  const slide = slides[active];

  useEffect(() => {
    let current = true;
    api.get('/custom-jewellery/settings')
      .then((response) => {
        if (current) setBanner(response.data?.data?.banner || null);
      })
      .catch(() => { if (current) setBanner(null); });
    return () => { current = false; };
  }, []);

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return undefined;
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (reducedMotion || paused || slides.length < 2) return undefined;
    const timer = window.setTimeout(() => setActive((current) => (current + 1) % slides.length), 6500);
    return () => window.clearTimeout(timer);
  }, [active, paused, reducedMotion, slides.length]);

  if (!banner?.enabled || slides.length === 0) return null;
  const openCustomization = () => openModal('custom', {
    code: 'CUSTOM-DESIGN', name: 'Custom diamond jewellery', image: '',
    selection: { pur: '18K', col: 'yellow', q: 'Natural diamond', size: '' },
    sizes: [], purities: ['18K', '22K'], solitaire: false,
  });
  const image = (key) => assetUrl(slide?.[key], 'l');
  const fallbackImage = ['bridal', 'signature', 'temple', 'hands', 'everyday', 'pendants', 'gift']
    .map((key) => assetUrl(fallbackMedia?.[key], 'l')).find(Boolean) || '';
  const heroImage = image('desktopImage') || image('tabletImage') || image('mobileImage') || fallbackImage;
  const trustPoints = [...(banner.trustPoints || [])].sort((a, b) => a.displayOrder - b.displayOrder);
  const background = banner.backgroundStart;

  return <section className={`custom-jewellery-promo${banner.animationEnabled && !reducedMotion ? ' has-motion' : ''}`}
    aria-label={banner.heading} style={{ '--cj-start': banner.backgroundStart, '--cj-end': banner.backgroundEnd, '--cj-text': banner.textColor, '--cj-cta': banner.ctaColor, background }}
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
    onFocus={() => setPaused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
    onTouchStart={() => setPaused(true)} onTouchEnd={() => setPaused(false)}>
    {heroImage ? <picture className="custom-jewellery-promo-media">
      {image('mobileImage') && <source media="(max-width: 600px)" srcSet={image('mobileImage')} />}
      {image('tabletImage') && <source media="(max-width: 1000px)" srcSet={image('tabletImage')} />}
      <img src={heroImage} alt="" style={{ objectPosition: slide.focalPosition || 'center' }} />
    </picture> : <div className="custom-jewellery-promo-placeholder" aria-hidden="true"><Gem /><span>Made to be yours</span></div>}
    <div className="custom-jewellery-promo-shade" style={{ opacity: banner.overlayOpacity }} />
    <div className="custom-jewellery-promo-content">
      {banner.eyebrow && <p className="custom-jewellery-promo-eyebrow">{banner.eyebrow}</p>}
      <button className="custom-jewellery-promo-heading" type="button" onClick={openCustomization}>
        <HighlightedHeading heading={banner.heading} highlight={banner.highlightWord} />
      </button>
      {banner.tagline && <p className="custom-jewellery-promo-tagline">{banner.tagline}</p>}
      {banner.description && <p className="custom-jewellery-promo-description">{banner.description}</p>}
      <button className="custom-jewellery-promo-cta" type="button" onClick={openCustomization}>{banner.ctaText}<span aria-hidden="true">→</span></button>
      {!!trustPoints.length && <ul className="custom-jewellery-promo-trust">{trustPoints.map(({ icon, text }, index) => {
        const Icon = icons[icon] || Sparkles;
        return <li key={`${text}-${index}`}><Icon size={17} aria-hidden="true" />{text}</li>;
      })}</ul>}
    </div>
    {slides.length > 1 && <div className="custom-jewellery-promo-dots" aria-label="Promotion slides">
      {slides.map((item, index) => <button key={item._id || `${item.displayOrder}-${index}`} type="button" aria-label={`Show promotion image ${index + 1}`} aria-current={index === active ? 'true' : undefined} onClick={() => setActive(index)} />)}
    </div>}
  </section>;
}
