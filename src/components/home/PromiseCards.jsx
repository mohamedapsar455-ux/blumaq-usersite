import { Icon } from '@/components/icons/Icons';

const promises = [
  { icon: 'shield', title: 'IGI certified', description: 'Independent certificate with every diamond' },
  { icon: 'gem', title: 'Dosham-free', description: 'Natural stones, hand-selected' },
  { icon: 'ex', title: 'Lifetime exchange', description: 'On every Blumaq piece' },
  { icon: 'ship', title: 'Free try-at-home', description: 'In Madurai · insured shipping India-wide' },
];

export default function PromiseCards() {
  return (
    <section className="sec promise-cards" aria-labelledby="promise-cards-heading">
      <div className="wrap">
        <div className="sh" data-up>
          <span className="k">Why Blumaq</span>
          <h2 id="promise-cards-heading">Our <em>promises</em></h2>
        </div>
        <ul className="promise-cards-grid">
          {promises.map(({ icon, title, description }) => (
            <li key={icon}>
              <span className="promise-card-icon"><Icon name={icon} /></span>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
