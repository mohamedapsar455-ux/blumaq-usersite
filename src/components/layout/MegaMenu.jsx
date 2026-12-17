import { Link } from 'react-router-dom';
import ShopLink from '@/components/shop/ShopLink';
import { assetUrl } from '@/utils/assets';
import RollingGoldRates from './RollingGoldRates';
import { FALLBACK_MEGA_FEATURED } from '@/utils/fallbackData';
import useSiteData from '@/hooks/useSiteData';
import { featuredTags, tagHref } from '@/components/shop/filterOptions';

const motifs = {
  all: 'M2 5h20M2 5q10 23 20 0M5 11l-2 3m6 1-1 4m7-4 1 4m3-8 2 3M12 16l-2 3 2 3 2-3z',
  rings: 'M8 5l2-3h4l2 3-4 4zM8 5h8M12 9a6.5 6.5 0 1 0 .01 0',
  earrings: 'M6 3a2 2 0 1 0 .01 0M18 3a2 2 0 1 0 .01 0M6 8Q-2 21 6 21T6 8M18 8q-8 13 0 13t0-13',
  jhumkas: 'M12 2a2.5 2.5 0 1 0 .01 0M12 7v2M4 17a8 8 0 0 1 16 0zM9 17q0-8 3-8t3 8M5 19v1m4-1v2m6-2v2m4-2v1',
  necklaces: 'M2 3q0 10 10 13Q22 13 22 3M5 3q0 8 7 10 7-2 7-10M12 16l-3 3 3 3 3-3z',
  pendants: 'M4 2l8 10 8-10M12 12l-4 5 4 5 4-5zM8 17h8',
  bangles: 'M10 4a8 8 0 1 0 .01 0M14 4a8 8 0 1 0 .01 0',
  bracelets: 'M9 4a8 8 0 1 0 6 0M9 4l3-2 3 2-3 3zM4 13h3m10 0h3m-8 5v3',
  'nose-pins': 'M17 5a9 9 0 1 0 4 8M18 5l-3 4 3 3 4-3zM15 9h7',
  bridal: 'M2 7l5 4 5-8 5 8 5-4-3 11H5zM6 21h12M12 11l-2 3 2 2 2-2z',
  gifts: 'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C-2 8 8-5 12 8c14 0 4-13 0 0',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01',
};

function Motif({ name }) {
  return <svg className="nav-motif" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d={motifs[name] || motifs.all} />
  </svg>;
}

const TAG_MOTIFS = { Bridal: 'bridal', Gift: 'gifts' };

const PRICE_RANGES = [
  { key: 'u25', label: 'Under ₹25,000' },
  { key: '25-50', label: '₹25,000 – ₹50,000' },
  { key: '50-1l', label: '₹50,000 – ₹1 Lakh' },
  { key: '1l-2l', label: '₹1 – 2 Lakh' },
  { key: '2l', label: 'Above ₹2 Lakh' },
];

const COLLECTIONS = [
  { key: 'Bestseller', label: 'Bestseller' },
  { key: 'New', label: 'New' },
  { key: 'Bridal', label: 'Bridal' },
  { key: 'Signature', label: 'Signature' },
  { key: 'Gift', label: 'Gift' },
  { key: 'For Him', label: 'For Him' },
];

function AllJewelleryMega({ categories, featured }) {
  // Admin-managed tags, listed like categories; the original six show until the tags request returns.
  const { tags = [] } = useSiteData();
  const collections = tags.length ? tags.map((t) => ({ key: t.name, label: t.name, count: t.productCount })) : COLLECTIONS;
  return (
    <div className="mega">
      <div className="wrap mega-in">
        <div className="col">
          <h5>Shop by category</h5>
          <ul>
            {categories.map((c) => (
              <li key={c.slug}>
                <ShopLink to={`/category/${c.slug}`}>
                  {c.name} <span className="mute">({c.productCount ?? 0})</span>
                </ShopLink>
              </li>
            ))}
          </ul>
        </div>
        <div className="col">
          <h5>Shop by price</h5>
          <ul>
            {PRICE_RANGES.map((r) => (
              <li key={r.key}><Link to={`/shop?price=${r.key}`}>{r.label}</Link></li>
            ))}
          </ul>
        </div>
        <div className="col">
          <h5>Collections</h5>
          <ul>
            {collections.map((c) => (
              <li key={c.key}>
                <Link to={`/shop?tag=${encodeURIComponent(c.key)}`}>
                  {c.label}{c.count != null && <> <span className="mute">({c.count})</span></>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {featured && featured.length > 0 && (
          <div className="feat">
            {featured.slice(0, 2).map((f) => (
              <Link key={f.href} to={f.href}>
                <img src={f.img} alt="" loading="lazy" />
                <span>{f.label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CategoryMega({ category, featured }) {
  const slug = category.slug;
  const prices = (category.priceRanges || PRICE_RANGES.slice(0, 3)).map((r) =>
    typeof r === 'string' ? PRICE_RANGES.find((p) => p.key === r) || { key: r, label: r } : r
  );
  const tags = category.tags || [];
  const metals = category.metals || [];

  return (
    <div className="mega">
      <div className="wrap mega-in">
        <div className="col">
          <h5>Shop by price</h5>
          <ul>
            {prices.map((r) => (
              <li key={r.key}><Link to={`/category/${slug}?price=${r.key}`}>{r.label}</Link></li>
            ))}
            <li><ShopLink to={`/category/${slug}`}><b>View all {category.name} →</b></ShopLink></li>
          </ul>
        </div>
        {tags.length > 0 && (
          <div className="col">
            <h5>Collections</h5>
            <ul>
              {tags.map((t) => (
                <li key={t}><Link to={`/category/${slug}?tag=${t}`}>{t}</Link></li>
              ))}
            </ul>
          </div>
        )}
        {metals.length > 0 && (
          <div className="col">
            <h5>Metal</h5>
            <ul>
              {metals.map((m) => (
                <li key={m}><Link to={`/category/${slug}?metal=${m}`}>{m}</Link></li>
              ))}
            </ul>
          </div>
        )}
        {featured && featured.length > 0 && (
          <div className="feat">
            {featured.slice(0, 2).map((f) => (
              <Link key={f.href} to={f.href}>
                <img src={f.img} alt="" loading="lazy" />
                <span>{f.label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const PLACEHOLDER_SRC = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" fill="none"><rect width="260" height="260" rx="8" fill="%23f0ede8"/><path d="M110 155l20-50 20 50M118 143h24" stroke="%23c4b8a8" stroke-width="2"/></svg>'
);

export default function MegaMenu({ categories = [], rates, media }) {
  const { tags = [] } = useSiteData();
  const allFeatured = [
    { href: '/shop?tag=Bridal', img: assetUrl(media?.bridal, 'm') || FALLBACK_MEGA_FEATURED.bridal || PLACEHOLDER_SRC, label: 'Bridal edit' },
    { href: '/category/jhumkas', img: assetUrl(media?.jhumkas, 'm') || FALLBACK_MEGA_FEATURED.jhumkas || PLACEHOLDER_SRC, label: 'Diamond jhumkas' },
  ];

  const hasRates = Boolean(rates?.gold18 && rates?.gold22);

  return (
    <nav className="navbar">
      <div className="wrap navbar-in">
        {/* All Jewellery mega */}
        <div className="mi">
          <ShopLink className="nl" to="/shop"><Motif name="all" />All Jewellery</ShopLink>
          <AllJewelleryMega categories={categories} featured={allFeatured} />
        </div>

        {/* Per-category megas */}
        {categories.map((cat) => (
          <div className="mi" key={cat.slug}>
            <ShopLink className="nl" to={`/category/${cat.slug}`}><Motif name={cat.slug} />{cat.name}</ShopLink>
            <CategoryMega category={cat} featured={cat.featuredProducts?.map((product) => ({
              href: `/product/${product.slug}`,
              img: assetUrl(product.thumbnail, 's') || PLACEHOLDER_SRC,
              label: product.name,
            }))} />
          </div>
        ))}

        {/* Tags switched on in Admin → Tag Setup ("Show in header & shop"), listed like categories */}
        {featuredTags(tags).map((tag) => (
          <Link key={tag.name} className="nl" to={tagHref(tag.name)}><Motif name={TAG_MOTIFS[tag.name] || 'tag'} />{tag.name}</Link>
        ))}

        {/* Gold rate */}
        {hasRates && (
          <span className="rate"><i></i><RollingGoldRates rates={rates} compact /></span>
        )}
      </div>
    </nav>
  );
}
