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
  const previewAutoplay = active && Number(reel.video?.size || 0) <= 5 * 1024 * 1024;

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
        loop
        playsInline
        preload={active ? 'metadata' : 'none'}
        autoPlay={previewAutoplay}
        fetchPriority={active ? 'low' : 'auto'}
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
  const playable = videos.filter(({ video }) => video);
  const items = playable.length ? playable : FALLBACK_REELS;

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
      <div className="wrap shr" data-up>
        <div>
          <span className="k">@blumaqdiamonds on Instagram</span>
          <h2>{heading || <>Watch the <em>sparkle</em></>}</h2>
          {description && <p className="reels-description">{description}</p>}
        </div>
        <a className="lnk" href={instagramUrl} target="_blank" rel="noreferrer">
          Follow us <Icon name="arr" className="s" />
        </a>
      </div>
      <div className="reels" ref={stripRef}>
        {items.map((r, index) => (
          <Reel key={r._id || r.video || index} reel={r} icon={icon} index={index} active={activeReel === index} />
        ))}
      </div>
    </section>
  );
}
