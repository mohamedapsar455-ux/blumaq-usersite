import { Link } from 'react-router-dom';

const PRICES = [
  { key: 'u25', small: 'Under', big: '₹25K' },
  { key: '25-50', small: '₹25K –', big: '₹50K' },
  { key: '50-1l', small: '₹50K –', big: '₹1 Lakh' },
  { key: '1l-2l', small: '₹1 Lakh –', big: '₹2 Lakh' },
  { key: '2l', small: 'Above', big: '₹2 Lakh', dark: true },
];

export function PriceLinks() {
  return (
    <div className="prices">
      {PRICES.map((p) => (
        <Link key={p.key} to={`/shop?price=${p.key}`} className={p.dark ? 'dk' : undefined}>
          <small>{p.small}</small>
          <b>{p.big}</b>
        </Link>
      ))}
    </div>
  );
}

export default function PriceGrid() {
  return (
    <section className="sec price-section">
      <div className="wrap">
        <div className="sh" data-up>
          <span className="k">Every budget, every occasion</span>
          <h2>Shop by <em>price</em></h2>
        </div>
        <PriceLinks />
      </div>
    </section>
  );
}
