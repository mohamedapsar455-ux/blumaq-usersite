import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import { assetUrl } from '@/utils/assets';

const fallbackVideo = '/assets/v/reel-bridal.mp4';
const fallbackPoster = '/assets/v/reel-bridal.jpg';

export default function BrandVideo({ video, poster }) {
  const videoRef = useRef(null);
  const [failedSource, setFailedSource] = useState(null);
  const configuredSource = assetUrl(video);
  const source = configuredSource && configuredSource !== failedSource ? configuredSource : fallbackVideo;

  useEffect(() => {
    const element = videoRef.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) element.play().catch(() => {});
      else element.pause();
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [source]);

  return (
    <section className="brand-video" aria-labelledby="brand-video-heading">
      <video key={source} ref={videoRef} src={source} poster={assetUrl(poster, 'l') || fallbackPoster}
        muted loop playsInline preload="none" aria-hidden="true"
        onError={source !== fallbackVideo ? () => setFailedSource(source) : undefined} />
      <div className="brand-video-copy">
        <span className="k">Crafted in Madurai</span>
        <h2 id="brand-video-heading">Every piece begins with <em>one perfect diamond</em></h2>
        <p>From hand-selecting dosham-free stones to setting them one by one in 18K gold — this is how Blumaq jewellery is made.</p>
        <div className="brand-video-actions">
          <a className="btn gold" href="#blumaq-story">Our story <Icon name="arr" className="s" /></a>
          <Link className="btn lt" to="/contact">Visit the store</Link>
        </div>
      </div>
    </section>
  );
}
