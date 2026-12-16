import { assetUrl } from '@/utils/assets';
import { FALLBACK_REELS } from '@/utils/fallbackData';
import defaults from '@/utils/customerContentDefaults';
import { useRef, useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icons';
import useUiStore from '@/stores/uiStore';
import { instagramEmbedUrl } from '@/utils/instagram';

function Reel({ reel, icon, index }) {
  const videoRef = useRef(null);
  const openModal = useUiStore((state) => state.openModal);
  const openReel = () => openModal('video', reel);
  const embedUrl = instagramEmbedUrl(reel.instagramUrl);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.play().catch(() => {});
  }, []);

  return (
    <div className={`reel${embedUrl ? ' reel-ig' : ''}`} data-reel-index={index} role="button" tabIndex={0} aria-label={reel.heading || reel.caption} onClick={openReel}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        openReel();
      }}>
      {embedUrl ? (
        <iframe src={embedUrl} title={reel.heading || reel.caption || 'Instagram reel'} loading="lazy" scrolling="no" tabIndex={-1} aria-hidden="true" />
      ) : <video
        ref={videoRef}
        src={assetUrl(reel.video)}
        poster={assetUrl(reel.poster) || undefined}
        muted
        defaultMuted
        loop
        playsInline
        preload="auto"
        autoPlay
        onCanPlay={(event) => { event.currentTarget.play().catch(() => {}); }}
        fetchPriority="auto"
      />}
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
  const [scrollState, setScrollState] = useState({ start: true, end: false });
    
  const playable = videos.filter(({ video, instagramUrl }) => video || instagramEmbedUrl(instagramUrl));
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
          <Reel key={r._id || r.instagramUrl || r.video?._id || r.video || index} reel={r} icon={icon} index={index} />
        ))}
      </div>
    </section>
  );
}
