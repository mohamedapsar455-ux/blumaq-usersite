import ShopLink from '@/components/shop/ShopLink';
import { assetUrl } from '@/utils/assets';
import { FALLBACK_CATEGORIES, FALLBACK_BRIDAL_STORY } from '@/utils/fallbackData';

const BRIDAL_STORY = {
  slug: 'bridal',
  name: 'Bridal',
  href: '/shop?tag=Bridal',
};

function thumbSrc(cat) {
  const url = assetUrl(cat.thumbImage, 's');
  if (url) return url;
  const fb = FALLBACK_CATEGORIES.find((f) => f.slug === (cat.slug || cat.name?.toLowerCase()));
  return fb?.thumb || '';
}

export default function StoriesStrip({ categories, bridalImage }) {
  if (Array.isArray(categories) && categories.length === 0) return null;
  const cats = categories?.length ? categories : FALLBACK_CATEGORIES;

  return (
    <div className="stories">
      {cats.map((cat) => {
        const slug = cat.slug || cat.name?.toLowerCase();
        return (
          <ShopLink key={cat._id || slug} className="story" to={`/shop?cat=${slug}`}>
            <div className="rg">
              <span><img src={thumbSrc(cat)} alt="" /></span>
            </div>
            {cat.name}
          </ShopLink>
        );
      })}
      <ShopLink className="story" to={BRIDAL_STORY.href}>
        <div className="rg">
          <span><img src={assetUrl(bridalImage, 's') || FALLBACK_BRIDAL_STORY} alt="" /></span>
        </div>
        {BRIDAL_STORY.name}
      </ShopLink>
    </div>
  );
}
