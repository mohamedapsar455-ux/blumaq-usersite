import { Link } from 'react-router-dom';
import { prefetchShopListing } from '@/api/shopListings';

export default function ShopLink({ to, ...props }) {
  return <Link {...props} to={to}
    onPointerEnter={(event) => { if (event.pointerType === 'mouse') prefetchShopListing(to); }}
    onPointerDown={(event) => { if (event.isPrimary) prefetchShopListing(to); }}
    onFocus={() => prefetchShopListing(to)} />;
}
