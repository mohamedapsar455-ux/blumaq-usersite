import ShopLink from '@/components/shop/ShopLink';
import MediaImage from '@/components/ui/MediaImage';
import { FALLBACK_CATEGORIES, FALLBACK_BRIDAL_STORY } from '@/utils/fallbackData';

const BRIDAL_STORY = {
  slug: 'bridal',
  name: 'Bridal',
  href: '/shop?tag=Bridal',
};

function thumbSrc(cat) {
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
              <span><MediaImage asset={cat.thumbImage} variant="s" fallback={thumbSrc(cat)} alt="" /></span>
            </div>
            {cat.name}
          </ShopLink>
        );
      })}
      <ShopLink className="story" to={BRIDAL_STORY.href}>
        <div className="rg">
          <span><MediaImage asset={bridalImage} variant="s" fallback={FALLBACK_BRIDAL_STORY} alt="" /></span>
        </div>
        {BRIDAL_STORY.name}
      </ShopLink>
    </div>
  );
}
