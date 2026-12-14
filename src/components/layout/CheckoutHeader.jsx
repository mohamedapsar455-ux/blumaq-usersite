import { assetUrl } from '@/utils/assets';
import useSiteData from '@/hooks/useSiteData';
import { Link } from 'react-router-dom';

export default function CheckoutHeader({ step = 0 }) {
  const { settings } = useSiteData();
  const media = settings?.sections?.find(section => section.key === 'promo_strip')?.media;
  const steps = ['Cart', 'Delivery', 'Payment'];

  return (
    <header className="ckh">
      <div className="wrap ckh-in">
        <Link className="logo" to="/" style={{ height: 50 }}>
          <img src={assetUrl(media?.logo, 'm') || '/assets/img/bmd-logo.webp'} alt="Blumaq Diamonds" />
        </Link>
        <div className="steps">
          {steps.map((s, i) => (
            <div key={s} className={`st${i <= step ? ' on' : ''}`}>{s}</div>
          ))}
        </div>
        <span className="sec-lock">
          <svg className="i s" viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 018 0v3" /></svg>
          {' '}No payment collected
        </span>
      </div>
    </header>
  );
}
