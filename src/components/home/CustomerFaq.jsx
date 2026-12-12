import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import defaults from '@/utils/customerContentDefaults';

export default function CustomerFaq({ items, full = false }) {
  const questions = items?.length ? items : defaults.faq;
  return (
    <section className="sec customer-faq" aria-labelledby="customer-faq-heading">
      <div className="wrap">
        <div className="sh">
          <span className="k">Good to know</span>
          <h2 id="customer-faq-heading">Frequently asked <em>questions</em></h2>
        </div>
        <div className="customer-faq-list">
          {(full ? questions : questions.slice(0, 7)).map(({ question, answer }, index) => (
            <details key={`${index}-${question}`}>
              <summary>{question}<span className="customer-faq-icon" aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
          {!full && <Link className="lnk customer-faq-all" to="/faq">All FAQs <Icon name="arr" className="s" /></Link>}
        </div>
      </div>
    </section>
  );
}
