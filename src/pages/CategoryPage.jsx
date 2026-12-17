import { FALLBACK_CATEGORIES } from '@/utils/fallbackData';
import { Link } from 'react-router-dom';
import useSiteData from '@/hooks/useSiteData';
import { formatPrice } from '@/utils/format';
import MediaImage from '@/components/ui/MediaImage';
import { PriceLinks } from '@/components/home/PriceGrid';
import TagCollections from '@/components/home/TagCollections';
import { featuredTags, tagHref } from '@/components/shop/filterOptions';

const PRICE_STEPS = [
  { key: 'u25', label: 'Under 25K' },
  { key: '25-50', label: '25K–50K' },
  { key: '50-1l', label: '50K–1L' },
  { key: '1l-2l', label: '1L–2L' },
];

const COLLECTIONS = [
  { tag: 'Bridal' }, { tag: 'Bestseller' }, { tag: 'New' }, { tag: 'Signature' }, { tag: 'For Him' }, { tag: 'Gift' },
];

export default function CategoryPage() {
  const { categories, tags = [], categoriesLoading: loading, settings } = useSiteData();
  const media = settings?.sections?.find((section) => section.key === 'posters')?.media;
  const totalDesigns = categories.reduce((s, c) => s + (c.productCount || 0), 0);
  // Tags switched on in Admin → Tag Setup ("Show in header & shop"). The desktop header lists them next to the
  // categories; mobile has no header menu, so they are listed here with the categories.
  const navTags = featuredTags(tags);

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
                <Link className="im" to={`/category/${cat.slug}`}>
                  <MediaImage asset={cat.thumbImage} fallback={FALLBACK_CATEGORIES.find(item => item.slug === cat.slug)?.thumb} variant="s" loading="lazy" alt={cat.name} />
                </Link>
                <div className="tx">
                  <h3><Link to={`/category/${cat.slug}`}>{cat.name}</Link></h3>
                  <small>
                    {cat.productCount} designs
                    {cat.minPricePaise ? ` · from ${formatPrice(cat.minPricePaise)}` : ''}
                  </small>
                  <div className="pl">
                    {PRICE_STEPS.map((s) => (
                      <Link
                        key={s.key}
                        to={`/category/${cat.slug}?price=${s.key}`}
                      >
                        {s.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
          {navTags.map((tag, i) => (
            <div key={tag._id || tag.name} className="catrow" data-up style={{ '--d': `${((categories.length + i) % 2) * 90}ms` }}>
              <Link className="im" to={tagHref(tag.name)}>
                <MediaImage asset={tag.homeImage || tag.bannerImage} variant="s" loading="lazy" alt={tag.name} />
              </Link>
              <div className="tx">
                <h3><Link to={tagHref(tag.name)}>{tag.name}</Link></h3>
                <small>{tag.productCount ? `${tag.productCount} designs` : 'Collection'}</small>
                <div className="pl">
                  {PRICE_STEPS.map((s) => (
                    <Link key={s.key} to={`${tagHref(tag.name)}&price=${s.key}`}>{s.label}</Link>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Collections section: admin-managed tags (the original six until the tags request returns). */}
      <TagCollections tags={tags.length ? tags : COLLECTIONS.map(({ tag }) => ({ name: tag }))} posterMedia={media} />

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
