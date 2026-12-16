import { Link } from 'react-router-dom';
import MediaImage from '@/components/ui/MediaImage';
import { FALLBACK_POSTERS } from '@/utils/fallbackData';

// Poster artwork already used for the original six collections, so they look right before a tile image is uploaded.
const LEGACY_SLOTS = { Bridal: 'bridal', Bestseller: 'everyday', New: 'categoryNew', Signature: 'categorySignature', 'For Him': 'hands', Gift: 'gift' };
const LEGACY_TITLES = { Bestseller: 'Bestsellers', New: 'New arrivals', Gift: 'Gifts' };

const tagHref = (name) => `/shop?tag=${encodeURIComponent(name)}`;

// Admin-managed tags shown as collection tiles (same look as the category collections).
export default function TagCollections({ tags = [], posterMedia, kicker = 'Curated', heading = <>Shop by <em>collection</em></>, homeOnly = false }) {
  const list = tags.filter((tag) => !homeOnly || tag.showOnHome);
  if (!list.length) return null;
  return (
    <section className="sec">
      <div className="wrap shr" data-up>
        <div>
          <span className="k">{kicker}</span>
          <h2>{heading}</h2>
        </div>
      </div>
      <div className="posters">
        {list.map((tag) => {
          const slot = LEGACY_SLOTS[tag.name];
          return (
            <Link key={tag._id || tag.name} className="poster" to={tagHref(tag.name)}>
              <MediaImage asset={tag.homeImage || (slot ? posterMedia?.[slot] : null) || tag.bannerImage} fallback={slot ? FALLBACK_POSTERS[slot] : undefined}
                variant="l" alt="" loading="lazy" />
              <div className="tx">
                <span className="k">{tag.productCount ? `${tag.productCount} designs` : 'Collection'}</span>
                <h3>{LEGACY_TITLES[tag.name] || tag.name}</h3>
                <span className="lnk">
                  Explore{' '}
                  <svg className="i s" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
