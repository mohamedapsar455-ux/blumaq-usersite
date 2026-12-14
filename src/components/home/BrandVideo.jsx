import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import { assetUrl } from '@/utils/assets';

const fallbackVideo = '/assets/v/reel-bridal.mp4';
const fallbackPoster = '/assets/v/reel-bridal.jpg';

export default function BrandVideo({ video, poster }) {
  const [failedSource, setFailedSource] = useState(null);
  const section = useRef(null);
  const [nearby, setNearby] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (nearby) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNearby(true);
    }, { rootMargin: '400px' });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [nearby]);
  const configuredSource = assetUrl(video);
  const source = configuredSource && configuredSource !== failedSource ? configuredSource : fallbackVideo;

  return (
    <section ref={section} className="brand-video" aria-labelledby="brand-video-heading">
      <video key={source} src={nearby ? source : undefined} poster={assetUrl(poster, 'l') || fallbackPoster}
        autoPlay muted loop playsInline preload="metadata" aria-hidden="true"
        onError={source !== fallbackVideo ? () => setFailedSource(source) : undefined} />
      <div className="brand-video-copy">
        <span className="k">Crafted in Madurai</span>
        <h2 id="brand-video-heading">Every piece begins with <em>one perfect diamond</em></h2>
        <p>From hand-selecting dosham-free stones to setting them one by one in 18K gold — this is how Blumaq jewellery is made.</p>
        <div className="brand-video-actions">
          <Link className="btn gold" to="/our-story">Our story <Icon name="arr" className="s" /></Link>
          <Link className="btn lt" to="/contact">Visit the store</Link>
        </div>
      </div>
    </section>
  );
}
