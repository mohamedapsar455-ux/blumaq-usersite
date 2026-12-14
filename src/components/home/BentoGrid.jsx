import ShopLink from '@/components/shop/ShopLink';
import { assetUrl } from '@/utils/assets';
import { FALLBACK_CATEGORIES } from '@/utils/fallbackData';

const BENTO_ORDER = ['rings', 'earrings', 'necklaces', 'jhumkas', 'bangles', 'bracelets', 'pendants', 'nosepins'];
const TILE_CLASSES = { rings: 'bt big', earrings: 'bt tall' };
const BENTO_IMAGES = {
  rings: '/assets/b/ring-teal.webp',
  earrings: '/assets/b/earrings-black.webp',
  necklaces: '/assets/b/bridal-necklace.webp',
  jhumkas: '/assets/b/jhumka-hero.webp',
  bangles: '/assets/b/hands-teal.webp',
  bracelets: '/assets/b/bracelet-teal.webp',
  pendants: '/assets/p/BD-P06-1-l.webp',
  nosepins: '/assets/p/BD-NP02-1-l.webp',
};

function homeImgSrc(cat) {
  const slug = cat.slug || cat.name?.toLowerCase();
  const url = assetUrl(cat.homeImage, 'l');
  if (url) return url;
  return BENTO_IMAGES[slug] || '';
}

export default function BentoGrid({ categories, items }) {
  const cats = Array.isArray(categories) ? categories : FALLBACK_CATEGORIES;
  const ordered = items?.length
    ? items.map(({ slug }) => cats.find((category) => category.slug === slug)).filter(Boolean)
    : BENTO_ORDER.map((slug) => cats.find((c) => c.slug === slug)).filter(Boolean);

  ordered.push(...cats.filter(cat => !ordered.includes(cat)));
  if (!ordered.length) return null;

  return (
    <section className="sec">
      <div className="wrap">
        <div className="sh" data-up>
          <span className="k">Find your sparkle</span>
          <h2>Shop by <em>category</em></h2>
          <p>{ordered.length} collections, one promise — certified natural diamonds in 18K gold.</p>
        </div>
        <div className="bento">
          {ordered.map((cat) => {
            const slug = cat.slug || cat.name?.toLowerCase();
            const cls = cat.homeTileSize === 'big' ? 'bt big' : cat.homeTileSize === 'tall' ? 'bt tall' : (TILE_CLASSES[slug] || 'bt');
            return (
              <ShopLink key={cat._id || slug} className={cls} to={`/shop?cat=${slug}`}>
                <img src={homeImgSrc(cat)} alt={cat.name} loading="lazy" data-par="6" />
                <b>{cat.name}</b>
                <small>{cat.productCount || cat.stats?.productCount || 0} designs →</small>
              </ShopLink>
            );
          })}
        </div>
      </div>
    </section>
  );
}
