import BrandLogo from './BrandLogo';
import { Link } from 'react-router-dom';
import useSiteData from '@/hooks/useSiteData';

export default function CheckoutHeader({ step = 0 }) {
  const { settings } = useSiteData();
  const logo = settings?.sections?.find(section => section.key === 'promo_strip')?.media?.logo;
  const steps = ['Cart', 'Delivery', 'Payment'];

  return (
    <header className="ckh">
      <div className="wrap ckh-in">
        <Link className="logo" to="/">
          <BrandLogo asset={logo} />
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
