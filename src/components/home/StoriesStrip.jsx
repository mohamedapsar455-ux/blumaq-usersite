import ShopLink from '@/components/shop/ShopLink';
import MediaImage from '@/components/ui/MediaImage';
import { FALLBACK_BRIDAL_STORY } from '@/utils/fallbackData';

const BRIDAL_STORY = {
  slug: 'bridal',
  name: 'Bridal',
  href: '/shop?tag=Bridal',
};

export default function StoriesStrip({ categories, bridalImage }) {
  const cats = Array.isArray(categories) ? categories : [];
  if (!cats.length) return null;

  return (
    <div className="stories">
      {cats.map((cat) => {
        const slug = cat.slug || cat.name?.toLowerCase();
        return (
          <ShopLink key={cat._id || slug} className="story" to={`/shop?cat=${slug}`}>
            <div className="rg">
              <span><MediaImage asset={cat.thumbImage} variant="s" alt="" /></span>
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
