import { useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Gem, PenTool, ShieldCheck, Sparkles } from 'lucide-react';
import api from '@/api/client';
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

export default function CustomJewelleryPromo() {
  const openModal = useUiStore((state) => state.openModal);
  const [customSettings, setCustomSettings] = useState(null);
  const banner = customSettings?.banner;
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    let current = true;
    api.get('/custom-jewellery/settings')
      .then((response) => {
        if (current) setCustomSettings(response.data?.data || null);
      })
      .catch(() => { if (current) setCustomSettings(null); });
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

  if (!banner?.enabled) return null;
  const openCustomization = () => openModal('custom', { mode: 'bespoke', popupHeading: customSettings?.form?.popupHeading });
  const trustPoints = [...(banner.trustPoints || [])].sort((a, b) => a.displayOrder - b.displayOrder);

  return <section className={`custom-jewellery-promo${banner.animationEnabled && !reducedMotion ? ' has-motion' : ''}`}
    aria-label={banner.heading} style={{ '--cj-start': banner.backgroundStart, '--cj-end': banner.backgroundEnd, '--cj-text': banner.textColor, '--cj-cta': banner.ctaColor }}>
    <div className="custom-jewellery-promo-art" aria-hidden="true"><span className="custom-jewellery-promo-art-glow" /><Gem className="custom-jewellery-promo-gem" strokeWidth={0.8} /><Sparkles className="custom-jewellery-promo-sparkle custom-jewellery-promo-sparkle-one" /><Sparkles className="custom-jewellery-promo-sparkle custom-jewellery-promo-sparkle-two" /></div>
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
  </section>;
}
