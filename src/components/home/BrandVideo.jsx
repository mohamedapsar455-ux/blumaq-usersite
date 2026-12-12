import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import { assetUrl } from '@/utils/assets';

const fallbackVideo = '/assets/v/reel-bridal.mp4';
const fallbackPoster = '/assets/v/reel-bridal.jpg';

export default function BrandVideo({ video, poster }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const source = assetUrl(video) || fallbackVideo;

  useEffect(() => {
    const element = videoRef.current;
    if (!playing) {
      element.pause();
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) element.play().catch(() => {});
      else element.pause();
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [playing, source]);

  return (
    <section className="brand-video" aria-labelledby="brand-video-heading">
      <video key={source} ref={videoRef} src={source} poster={assetUrl(poster, 'l') || fallbackPoster}
        muted loop playsInline preload="none" aria-hidden="true"
        onError={(event) => {
          const element = event.currentTarget;
          if (element.getAttribute('src') !== fallbackVideo) {
            element.src = fallbackVideo;
            if (playing) element.play().catch(() => {});
          }
        }} />
      <div className="brand-video-copy">
        <span className="k">Crafted in Madurai</span>
        <h2 id="brand-video-heading">Every piece begins with <em>one perfect diamond</em></h2>
        <p>From hand-selecting dosham-free stones to setting them one by one in 18K gold — this is how Blumaq jewellery is made.</p>
        <div className="brand-video-actions">
          <a className="btn gold" href="#blumaq-story">Our story <Icon name="arr" className="s" /></a>
          <Link className="btn lt" to="/contact">Visit the store</Link>
        </div>
      </div>
      <button className="brand-video-toggle" type="button" onClick={() => setPlaying((current) => !current)}>{playing ? 'Pause video' : 'Play video'}</button>
    </section>
  );
}
