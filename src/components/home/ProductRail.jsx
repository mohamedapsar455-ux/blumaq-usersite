import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import ProductCard from '@/components/ui/ProductCard';

export default function ProductRail({ id, kick, title, viewAllHref, viewAllText, products, loading }) {
  const railRef = useRef(null);

  function scroll(dir) {
    if (!railRef.current) return;
    railRef.current.scrollBy({ left: dir * railRef.current.clientWidth * 0.8, behavior: 'smooth' });
  }

  return (
    <section className="sec">
      <div className="wrap shr" data-up>
        <div>
          <span className="k">{kick}</span>
          <h2 dangerouslySetInnerHTML={{ __html: title }} />
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          {viewAllHref && (
            <Link className="lnk hide-m" to={viewAllHref}>
              {viewAllText || 'View all'} <Icon name="arr" className="s" />
            </Link>
          )}
          {products.length > 0 && <div className="rarr">
            <button aria-label="Previous" onClick={() => scroll(-1)}>
              <Icon name="arl" className="s" />
            </button>
            <button aria-label="Next" onClick={() => scroll(1)}>
              <Icon name="arr" className="s" />
            </button>
          </div>}
        </div>
      </div>
      {!loading && products.length === 0 && (
        <p className="wrap mute">No designs are available in this selection right now.</p>
      )}
      <div className="rail-w">
        <div className="rail" id={id} ref={railRef}>
          {loading ? (
            [0, 1, 2, 3].map((k) => (
              <div className="sk" key={k} style={{ flex: '0 0 46%' }}>
                <i className="a" /><i className="b" /><i className="c" />
              </div>
            ))
          ) : (
            products.map((p, i) => (
              <ProductCard key={p.sku || p._id || i} product={p} index={i} />
            ))
          )}
        </div>
      </div>
    </section>
  );
}
