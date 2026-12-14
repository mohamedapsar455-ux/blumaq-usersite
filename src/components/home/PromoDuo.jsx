import MediaImage from '@/components/ui/MediaImage';
import { FALLBACK_PROMO_DUO } from '@/utils/fallbackData';
import { Link } from 'react-router-dom';

export default function PromoDuo({ media } = {}) {

  return (
    <section className="sec">
      <div className="wrap duo">
        <Link className="pb" to="/shop?tag=Bridal" data-up>
          <div className="bg">
            <MediaImage asset={media?.bridal} variant="l" fallback={FALLBACK_PROMO_DUO.bridal} alt="" data-par="8" style={{ objectPosition: '50% 30%' }} />
          </div>
          <div className="tx">
            <span className="k">Bridal 2026</span>
            <h3>Made for the moments that matter</h3>
            <p>Necklace sets, jhumkas &amp; bangles for the bride.</p>
            <span className="btn gold sm">Explore bridal</span>
          </div>
        </Link>
        <Link className="pb" to="/shop?cat=earrings" data-up style={{ '--d': '120ms' }}>
          <div className="bg">
            <MediaImage asset={media?.everyday} variant="l" fallback={FALLBACK_PROMO_DUO.everyday} alt="" data-par="8" style={{ objectPosition: '50% 25%' }} />
          </div>
          <div className="tx">
            <span className="k">Dosham-free</span>
            <h3>Diamonds you can wear with peace of mind</h3>
            <p>Every stone hand-picked and certified.</p>
            <span className="btn lt sm">Shop earrings</span>
          </div>
        </Link>
      </div>
    </section>
  );
}
