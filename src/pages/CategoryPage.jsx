import { FALLBACK_POSTERS, FALLBACK_CATEGORIES } from '@/utils/fallbackData';
import { Link } from 'react-router-dom';
import useSiteData from '@/hooks/useSiteData';
import { formatPrice } from '@/utils/format';
import MediaImage from '@/components/ui/MediaImage';
import { PriceLinks } from '@/components/home/PriceGrid';

const PRICE_STEPS = [
  { key: 'u25', label: 'Under 25K' },
  { key: '25-50', label: '25K–50K' },
  { key: '50-1l', label: '50K–1L' },
  { key: '1l-2l', label: '1L–2L' },
];

const COLLECTIONS = [
  { tag: 'Bridal', slot: 'bridal', title: 'Bridal' },
  { tag: 'Bestseller', slot: 'everyday', title: 'Bestsellers' },
  { tag: 'New', slot: 'categoryNew', title: 'New arrivals' },
  { tag: 'Signature', slot: 'categorySignature', title: 'Signature' },
  { tag: 'For Him', slot: 'hands', title: 'For Him' },
  { tag: 'Gift', slot: 'gift', title: 'Gifts' },
];

export default function CategoryPage() {
  const { categories, categoriesLoading: loading, settings } = useSiteData();
  const media = settings?.sections?.find((section) => section.key === 'posters')?.media;
  const totalDesigns = categories.reduce((s, c) => s + (c.productCount || 0), 0);

  return (
    <main>
      <div className="wrap">
        <div className="crumb"><Link to="/">Home</Link> / Categories</div>

        <div className="sh" style={{ textAlign: 'left', margin: '4px 0 18px' }} data-up>
          <span className="k">All categories</span>
          <h2>Explore <em>Blumaq</em></h2>
          <p style={{ marginLeft: 0 }}>
            {loading ? '…' : `${totalDesigns} certified designs across ${categories.length} categories.`}
          </p>
        </div>

        <div className="catlist">
          {categories.map((cat, i) => {
            return (
              <div
                key={cat._id || cat.slug}
                className="catrow"
                data-up
                style={{ '--d': `${(i % 2) * 90}ms` }}
              >
                <Link className="im" to={`/shop?cat=${cat.slug}`}>
                  <MediaImage asset={cat.thumbImage} fallback={FALLBACK_CATEGORIES.find(item => item.slug === cat.slug)?.thumb} variant="s" loading="lazy" alt={cat.name} />
                </Link>
                <div className="tx">
                  <h3><Link to={`/shop?cat=${cat.slug}`}>{cat.name}</Link></h3>
                  <small>
                    {cat.productCount} designs
                    {cat.minPricePaise ? ` · from ${formatPrice(cat.minPricePaise)}` : ''}
                  </small>
                  <div className="pl">
                    {PRICE_STEPS.map((s) => (
                      <Link
                        key={s.key}
                        to={`/shop?cat=${cat.slug}&price=${s.key}`}
                      >
                        {s.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collections section */}
      <section className="sec">
        <div className="wrap shr" data-up>
          <div>
            <span className="k">Curated</span>
            <h2>Shop by <em>collection</em></h2>
          </div>
        </div>
        <div className="posters">
          {COLLECTIONS.map((col) => (
            <Link key={col.tag} className="poster" to={`/shop?tag=${col.tag}`}>
              <MediaImage asset={media?.[col.slot]} fallback={FALLBACK_POSTERS[col.slot]} variant="l" alt="" loading="lazy" />
              <div className="tx">
                <span className="k">Collection</span>
                <h3>{col.title}</h3>
                <span className="lnk">
                  Explore{' '}
                  <svg className="i s" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Price section */}
      <section className="sec">
        <div className="wrap">
          <div className="shr" data-up>
            <div>
              <span className="k">Budget</span>
              <h2>Shop by <em>price</em></h2>
            </div>
          </div>
          <PriceLinks />
        </div>
      </section>
    </main>
  );
}
