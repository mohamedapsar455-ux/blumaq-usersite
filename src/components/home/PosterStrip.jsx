import { useEffect, useId, useState } from 'react';
import { FALLBACK_POSTERS } from '@/utils/fallbackData';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import MediaImage from '@/components/ui/MediaImage';

const POSTERS = [
  { href: '/shop?tag=Bridal', slot: 'bridal', kick: 'Bridal', title: 'The wedding vault' },
  { href: '/shop?cat=pendants', slot: 'everyday', kick: 'Everyday', title: 'Office to evening' },
  { href: '/shop?cat=jhumkas', slot: 'temple', kick: 'Temple', title: 'Diamond jhumkas' },
  { href: '/shop?tag=Signature', slot: 'signature', kick: 'Signature', title: 'Blumaq originals' },
  { href: '/shop?cat=rings', slot: 'hands', kick: 'Hands', title: 'Rings & bracelets' },
  { href: '/shop?tag=Gift', slot: 'gift', kick: 'Gifting', title: 'Little luxuries' },
  { href: '/shop?cat=pendants', slot: 'pendants', kick: 'Pendants', title: 'Light & lovely' },
];

export default function PosterStrip({ media } = {}) {
  const headingId = useId();
  const [active, setActive] = useState(0);
  const [rotating, setRotating] = useState(() => typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [cardFocused, setCardFocused] = useState(false);
  const count = POSTERS.length;
  const move = (step) => setActive((current) => (current + step + count) % count);

  useEffect(() => {
    if (!rotating || cardFocused) return;
    const timer = setTimeout(() => setActive((active + 1) % count), 5000);
    return () => clearTimeout(timer);
  }, [active, cardFocused, count, rotating]);

  return (
    <section className="sec collections-carousel" aria-labelledby={headingId} aria-roledescription="carousel">
      <div className="wrap sh" data-up>
        <span className="k">Handpicked for you</span>
        <h2 id={headingId}>Our curated <em>collections</em></h2>
      </div>
      <div className="posters collections-stage">
        {POSTERS.map((poster, index) => {
          const offset = (index - active + count + 3) % count - 3;
          const distance = Math.abs(offset);
          return (
            <div key={poster.slot} className="poster" data-distance={distance} inert={distance > 2}
              style={{ '--offset': offset, '--distance': distance }}>
              <MediaImage asset={media?.[poster.slot]} variant="l" fallback={FALLBACK_POSTERS[poster.slot]} loading="lazy" />
              {distance === 0 ? (
                <Link className="collection-link" to={poster.href} onFocus={() => setCardFocused(true)} onBlur={() => setCardFocused(false)}>
                  <div className="tx">
                    <span className="k">{poster.kick}</span>
                    <h3>{poster.title}</h3>
                    <span className="lnk">Explore <Icon name="arr" className="s" /></span>
                  </div>
                </Link>
              ) : (
                <button type="button" className="collection-link" onClick={() => setActive(index)} aria-label={`Show ${poster.title}`} tabIndex={-1} />
              )}
            </div>
          );
        })}
      </div>
      <div className="collection-controls">
        <button className="collection-arrow" type="button" onClick={() => move(-1)} aria-label="Previous collection"><Icon name="arr" className="s" /></button>
        <div className="collection-dots">
          {POSTERS.map(({ slot, title }, index) => (
            <button key={slot} type="button" onClick={() => setActive(index)} aria-label={`Go to ${title}`} aria-current={index === active ? 'true' : undefined} />
          ))}
        </div>
        <button className="collection-arrow" type="button" onClick={() => move(1)} aria-label="Next collection"><Icon name="arr" className="s" /></button>
        <button className="collection-rotation" type="button" onClick={() => setRotating((current) => !current)}
          aria-label={rotating ? 'Pause carousel' : 'Play carousel'}>
          {rotating ? <svg className="i s" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14" /></svg> : <Icon name="play" className="s" />}
        </button>
      </div>
      <span className="collection-status" aria-live={rotating ? 'off' : 'polite'}>{POSTERS[active].title}, {active + 1} of {count}</span>
    </section>
  );
}
