import { assetUrl } from '@/utils/assets';
import { FALLBACK_REELS } from '@/utils/fallbackData';
import defaults from '@/utils/customerContentDefaults';
import { useRef, useEffect } from 'react';
import { Icon } from '@/components/icons/Icons';
import useUiStore from '@/stores/uiStore';

function Reel({ reel, icon }) {
  const videoRef = useRef(null);
  const openModal = useUiStore((state) => state.openModal);
  const openReel = () => openModal('video', reel);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries[0].isIntersecting ? video.play().catch(() => {}) : video.pause();
      },
      { threshold: 0.5 },
    );
    obs.observe(video);
    return () => obs.disconnect();
  }, []);

  return (
    <div className="reel" role="button" tabIndex={0} aria-label={reel.caption} onClick={openReel}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        openReel();
      }}>
      <video
        ref={videoRef}
        src={assetUrl(reel.video)}
        poster={assetUrl(reel.poster) || undefined}
        muted
        loop
        playsInline
        preload="none"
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
  const playable = videos.filter(({ video }) => video);
  const items = playable.length ? playable : FALLBACK_REELS;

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
      <div className="reels">
        {items.map((r) => (
          <Reel key={r._id} reel={r} icon={icon} />
        ))}
      </div>
    </section>
  );
}
