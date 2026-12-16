import { Link } from 'react-router-dom';
import { assetUrl } from '@/utils/assets';

export default function CategoryCard({ category }) {
  const c = category;
  const imgSrc = c.image?.url
    ? c.image.url
    : assetUrl(c.image?.asset || c.image, 'm');

  return (
    <Link className="catcard" to={`/category/${c.slug}`} data-up>
      <div className="catimg">
        <img loading="lazy" src={imgSrc} alt={c.name} />
      </div>
      <div className="catbd">
        <h3>{c.name}</h3>
        <span className="mute">{c.productCount ?? 0} designs</span>
        <span className="lnk">
          Explore <svg className="i s" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </span>
      </div>
    </Link>
  );
}
