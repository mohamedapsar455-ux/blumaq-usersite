import { assetUrl } from '@/utils/assets';
import { FALLBACK_REELS } from '@/utils/fallbackData';
import defaults from '@/utils/customerContentDefaults';
import { useRef, useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icons';
import useUiStore from '@/stores/uiStore';

function Reel({ reel, icon, index, active }) {
  const videoRef = useRef(null);
  const openModal = useUiStore((state) => state.openModal);
  const openReel = () => openModal('video', reel);
  const previewAutoplay = active;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !previewAutoplay) { video?.pause(); return; }
    video.play().catch(() => {});
    return () => video.pause();
  }, [previewAutoplay]);

  return (
    <div className="reel" data-reel-index={index} role="button" tabIndex={0} aria-label={reel.heading || reel.caption} onClick={openReel}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        openReel();
      }}>
      <video
        ref={videoRef}
        src={active ? assetUrl(reel.video) : undefined}
        poster={assetUrl(reel.poster) || undefined}
        muted
        defaultMuted
        loop
        playsInline
        preload={active ? 'auto' : 'none'}
        autoPlay={previewAutoplay}
        onCanPlay={(event) => { if (active) event.currentTarget.play().catch(() => {}); }}
        fetchPriority={active ? 'auto' : 'low'}
      />
      <div className="rh">
        <img src={assetUrl(icon, 's') || '/assets/img/icon-192.png'} alt="" />
        blumaqdiamonds
      </div>
      <div className="rf"><strong>{reel.heading || reel.caption}</strong>{reel.content && <span>{reel.content}</span>}</div>
    </div>
  );
}

export default function ReelsStrip({ icon, videos = [], instagramUrl = defaults.instagramUrl, heading, description } = {}) {
  const stripRef = useRef(null);
  const [activeReel, setActiveReel] = useState(null);
  const [scrollState, setScrollState] = useState({ start: true, end: false });
    
  const playable = videos.filter(({ video }) => video);
  const items = playable.length ? playable : FALLBACK_REELS;

  const scrollOne = (direction) => {
    const strip = stripRef.current;
    if (!strip) return;
    const card = strip.querySelector(".reel");
    const gap = Number.parseFloat(window.getComputedStyle(strip).columnGap) || 12;
    strip.scrollBy({ left: direction * ((card?.getBoundingClientRect().width || strip.clientWidth * 0.8) + gap), behavior: "smooth" });
  };

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return undefined;
    const updateScrollState = () => {
      const maxScroll = strip.scrollWidth - strip.clientWidth;
      setScrollState({ start: strip.scrollLeft <= 2, end: maxScroll <= 2 || strip.scrollLeft >= maxScroll - 2 });
    };
    updateScrollState();
    strip.addEventListener("scroll", updateScrollState, { passive: true });
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateScrollState);
    resizeObserver?.observe(strip);
    return () => { strip.removeEventListener("scroll", updateScrollState); resizeObserver?.disconnect(); };
  }, [items.length]);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip || !items.length) return undefined;
    if (!('IntersectionObserver' in window)) { setActiveReel(0); return undefined; }
    const ratios = new Map();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => ratios.set(Number(entry.target.dataset.reelIndex), entry.intersectionRatio));
      const mostVisible = [...ratios.entries()].filter(([, ratio]) => ratio > 0.25)
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
      setActiveReel(mostVisible ? mostVisible[0] : null);
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    strip.querySelectorAll('[data-reel-index]').forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [items.length]);

  return (
    <section className="sec">
      <div className="wrap shr reels-heading" data-up>
        <div>
          <span className="k">@blumaqdiamonds on Instagram</span>
          <h2>{heading || <>Watch the <em>sparkle</em></>}</h2>
          {description && <p className="reels-description">{description}</p>}
        </div>
        <div className="reels-actions">
          <span className="reels-count">{playable.length} videos</span>
          <button className="reels-nav" type="button" aria-label="Previous videos" onClick={() => scrollOne(-1)} disabled={scrollState.start}><Icon name="arl" className="s" /></button>
          <button className="reels-nav" type="button" aria-label="More videos" onClick={() => scrollOne(1)} disabled={scrollState.end}><Icon name="arr" className="s" /></button>
          <a className="lnk" href={instagramUrl} target="_blank" rel="noreferrer">Follow us <Icon name="arr" className="s" /></a>
        </div>
      </div>
      <div className="reels" ref={stripRef}>
        {items.map((r, index) => (
          <Reel key={r._id || r.video || index} reel={r} icon={icon} index={index} active={activeReel === index} />
        ))}
      </div>
    </section>
  );
}
