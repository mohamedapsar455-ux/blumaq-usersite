import { useEffect, useId, useRef, useState } from 'react';
import { FALLBACK_POSTERS } from '@/utils/fallbackData';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import MediaImage from '@/components/ui/MediaImage';

const POSTERS = [
  { href: '/shop?tag=Bridal', slot: 'bridal', kick: 'Bridal', title: 'The wedding vault' },
  { href: '/category/pendants', slot: 'everyday', kick: 'Everyday', title: 'Office to evening' },
  { href: '/category/jhumkas', slot: 'temple', kick: 'Temple', title: 'Diamond jhumkas' },
  { href: '/shop?tag=Signature', slot: 'signature', kick: 'Signature', title: 'Blumaq originals' },
  { href: '/category/rings', slot: 'hands', kick: 'Hands', title: 'Rings & bracelets' },
  { href: '/shop?tag=Gift', slot: 'gift', kick: 'Gifting', title: 'Little luxuries' },
  { href: '/category/pendants', slot: 'pendants', kick: 'Pendants', title: 'Light & lovely' },
];

// Admin-managed cards (Banners → Collections) replace the original seven once saved.
function collectionCards(items, media) {
  if (Array.isArray(items) && items.length) {
    return items.filter((item) => item?.title && item?.link).map((item, index) => ({
      key: `${index}-${item.title}`, href: item.link, kick: item.kicker || '', title: item.title, image: item.image || (item.slot ? media?.[item.slot] : undefined), fallback: item.slot ? FALLBACK_POSTERS[item.slot] : undefined,
    }));
  }
  return POSTERS.map((poster) => ({ key: poster.slot, href: poster.href, kick: poster.kick, title: poster.title, image: media?.[poster.slot], fallback: FALLBACK_POSTERS[poster.slot] }));
}

export default function PosterStrip({ media, items } = {}) {
  const cards = collectionCards(items, media);
  const headingId = useId();
  const [active, setActive] = useState(0);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const wheel = useRef({ time: -Infinity, total: 0 });
  const [dragging, setDragging] = useState(false);
  const rotating = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [cardFocused, setCardFocused] = useState(false);
  const count = cards.length;
  const move = (step) => setActive((current) => (current + step + count) % count);

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.target.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function endDrag(event) {
    const start = drag.current;
    if (!start || event.pointerId !== start.id) return;
    drag.current = null;
    setDragging(false);
    if (event.type === 'pointercancel') return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(event.clientY - start.y)) return;
    suppressClick.current = true;
    if (Math.abs(dx) >= 32) move(dx < 0 ? 1 : -1);
  }

  function scrollCards(event) {
    if (event.ctrlKey) return;
    const delta = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
    if (!delta || (!event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY))) return;
    const state = wheel.current;
    if (event.timeStamp - state.time > 180) state.total = 0;
    state.time = event.timeStamp;
    if (state.total === null) return;
    state.total += delta;
    if (Math.abs(state.total) >= 24) {
      move(Math.sign(state.total));
      state.total = null;
    }
  }

  useEffect(() => {
    if (!rotating || cardFocused || dragging) return;
    const timer = setTimeout(() => setActive((active + 1) % count), 5000);
    return () => clearTimeout(timer);
  }, [active, cardFocused, count, dragging, rotating]);

  return (
    <section className="sec collections-carousel" aria-labelledby={headingId} aria-roledescription="carousel">
      <div className="wrap sh" data-up>
        <span className="k">Handpicked for you</span>
        <h2 id={headingId}>Our curated <em>collections</em></h2>
      </div>
      <div className="posters collections-stage" tabIndex={0} role="group" aria-label="Browse collections"
        onPointerDown={startDrag} onPointerUp={endDrag} onPointerCancel={endDrag}
        onDragStart={event => event.preventDefault()} onWheel={scrollCards}
        onClickCapture={event => {
          if (suppressClick.current && event.detail) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}>
        {cards.map((poster, index) => {
          const offset = (index - active + count + 3) % count - 3;
          const distance = Math.abs(offset);
          return (
            <div key={poster.key} className="poster" data-distance={distance} inert={distance > 2}
              style={{ '--offset': offset, '--distance': distance }}>
              <MediaImage asset={poster.image} variant="l" fallback={poster.fallback} loading="lazy" />
              {distance === 0 ? (
                <Link className="collection-link" to={poster.href} {...(/^https?:/i.test(poster.href) ? { reloadDocument: true } : {})} onFocus={() => setCardFocused(true)} onBlur={() => setCardFocused(false)}>
                  <div className="tx">
                    {poster.kick && <span className="k">{poster.kick}</span>}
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
          {cards.map(({ key, title }, index) => (
            <button key={key} type="button" onClick={() => setActive(index)} aria-label={`Go to ${title}`} aria-current={index === active ? 'true' : undefined} />
          ))}
        </div>
        <button className="collection-arrow" type="button" onClick={() => move(1)} aria-label="Next collection"><Icon name="arr" className="s" /></button>
      </div>
      <span className="collection-status" aria-live={rotating ? 'off' : 'polite'}>{cards[active]?.title}, {active + 1} of {count}</span>
    </section>
  );
}
