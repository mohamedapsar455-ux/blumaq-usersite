import { useId, useState } from 'react';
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
];

export default function PosterStrip({ media } = {}) {
  const headingId = useId();
  const [active, setActive] = useState(0);
  const count = POSTERS.length;
  const move = (step) => setActive((current) => (current + step + count) % count);

  return (
    <section className="sec collections-carousel" aria-labelledby={headingId} aria-roledescription="carousel">
      <div className="wrap sh" data-up>
        <span className="k">Handpicked for you</span>
        <h2 id={headingId}>Our curated <em>collections</em></h2>
      </div>
      <div className="posters collections-stage">
        {POSTERS.map((poster, index) => {
          const offset = (index - active + count + 2) % count - 2;
          const distance = Math.abs(offset);
          return (
            <div key={poster.slot} className="poster" data-distance={distance} inert={distance > 2}
              style={{ '--offset': offset, '--distance': distance }}>
              <MediaImage asset={media?.[poster.slot]} variant="l" fallback={FALLBACK_POSTERS[poster.slot]} loading="lazy" />
              {distance === 0 ? (
                <Link className="collection-link" to={poster.href}>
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
      </div>
      <span className="collection-status" aria-live="polite">{POSTERS[active].title}, {active + 1} of {count}</span>
    </section>
  );
}
