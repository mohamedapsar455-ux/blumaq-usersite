import { assetUrl } from '@/utils/assets';
import { FALLBACK_PROMISE_GEM } from '@/utils/fallbackData';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';

export default function PromiseBand({ media } = {}) {
  const gemSrc = assetUrl(media?.gem, 'l') || FALLBACK_PROMISE_GEM;

  return (
    <section id="blumaq-story" className="band" style={{ marginTop: 44 }}>
      <div className="rays" />
      <div className="wrap">
        <img className="gem" src={gemSrc} alt="" data-spin />
        <div className="tx">
          <span className="kick" style={{ fontSize: '11px', letterSpacing: '.24em', textTransform: 'uppercase', color: 'var(--gold2)' }}>
            The Blumaq promise
          </span>
          <h2>Every diamond, <em>certified</em>. Every promise, kept.</h2>
          <p>We select natural diamonds for cut, colour and clarity — then back them with IGI certification and BIS hallmarked gold.</p>
          <div className="pts">
            <div>
              <svg className="i" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>
              IGI certified
            </div>
            <div>
              <svg className="i" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9l4-6z" /><path d="M2 9h20" /></svg>
              Dosham-free
            </div>
            <div>
              <svg className="i" viewBox="0 0 24 24"><path d="M4 7h13l-3-3M20 17H7l3 3" /></svg>
              Lifetime exchange
            </div>
            <div>
              <svg className="i" viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.6" /><path d="M4 4v4.6h4.6" /></svg>
              15-day returns
            </div>
          </div>
          <Link className="btn gold" to="/shop">
            Shop certified diamonds <Icon name="arr" className="s" />
          </Link>
        </div>
      </div>
    </section>
  );
}
