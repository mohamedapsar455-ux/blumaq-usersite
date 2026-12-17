import { useEffect, useState } from 'react';

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const amount = (paise) => paise == null ? 'On request' : Number.isSafeInteger(paise) ? money.format(paise / 100) : 'On request';

function dateLabel(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  }) : '';
}

export default function PriceChart({ product, purity, quote, loading, error, onRetry, fallbackPricePaise }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const rows = quote ? [
    ...quote.rows.map((row) => ({ ...row, component: row.kind === 'gold' ? `${quote.karat} KT` : row.component,
      rate: row.rateLabel ?? (row.kind === 'gold' ? `${money.format(quote.ratePerG)}/g` : '—'),
      weight: row.weightLabel ?? (row.weightG == null ? '—' : `${row.weightG} g`) })),
    { component: 'Sub Total', rate: '—', weight: quote.grossWeightG ? `${quote.grossWeightG} g (gross)` : '—', valuePaise: quote.subtotalPaise },
    { component: 'GST', rate: `${quote.gstPercent}%`, weight: '—', valuePaise: quote.gstPaise },
  ] : [];
  const trigger = <button type="button" className="btn line view-price-chart" onClick={() => setOpen(true)}>View chart</button>;

  const compareAtPaise = quote?.originalPricePaise ?? product.compareAtPaise;
  const currentPaise = quote?.grandTotalPaise ?? fallbackPricePaise;
  return <div className="product-pricing">
    <div className="product-current-price"><span>{purity} price</span>{Number(compareAtPaise) > Number(currentPaise) && <s className="product-compare-price">{amount(compareAtPaise)}</s>}<strong>{loading ? 'Updating…' : amount(currentPaise)}</strong>{trigger}</div>
    {open && <div className="price-chart-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="price-chart-dialog" role="dialog" aria-modal="true" aria-labelledby="price-chart-title">
        <header><div><h2 id="price-chart-title">Price breakdown</h2><p>{product.name} · {purity}{quote?.rateEffectiveFrom && ` · Rate as of ${dateLabel(quote.rateEffectiveFrom)}`}</p></div><button type="button" className="price-chart-close" aria-label="Close price chart" onClick={() => setOpen(false)}>×</button></header>
        <div className="price-chart-content" data-lenis-prevent="">
        {loading ? <p role="status">Loading current price…</p> : error ? <p role="alert">{error} <button type="button" className="lk" onClick={onRetry}>Retry</button></p> : <div className="price-chart-table-wrap"><table aria-label="Price breakdown">
          <thead><tr>{['Component', 'Rate', 'Weight', 'Final Value'].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{rows.map((row, index) => <tr key={`${row.component}-${index}`}><th scope="row">{row.component}</th><td>{row.rate ?? '—'}</td><td>{row.weight ?? '—'}</td><td>{amount(row.valuePaise)}</td></tr>)}</tbody>
          <tfoot><tr><th scope="row" colSpan={3}>Grand Total</th><td>{amount(quote.grandTotalPaise)}</td></tr></tfoot>
        </table></div>}
        <p className="price-chart-note">{quote?.fixedTotal
          ? 'This product’s chart is not itemised in Admin yet. The selected gold rate is current, unavailable component values are marked On request, and the grand total remains the verified catalogue price.'
          : 'Gold is calculated using the selected purity’s current rate and product weight. Other component values are configured for this product in Admin. GST is 3%.'}</p>
        </div>
      </section>
    </div>}
  </div>;
}
