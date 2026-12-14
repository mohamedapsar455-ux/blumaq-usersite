const money = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
});

function amount(paise) {
  return Number.isSafeInteger(paise) ? money.format(paise / 100) : null;
}

function measure(value, unit) {
  const raw = value?.$numberDecimal ?? value;
  return raw != null && raw !== '' && Number.isFinite(Number(raw)) ? raw + unit : null;
}

export default function PriceChart({ product, purity, rates }) {
  const p = product;
  const karat = p.goldKarat || Number(p.metalLabel?.match(/\b(18|22)\s*K/i)?.[1]);
  const gold = [18, 22].includes(karat) ? karat + ' KT' : 'Gold';
  const reference = rates?.find(r => r.metal === 'gold' && r.karat === karat);
  const referenceRate = measure(reference?.ratePerG, ' ₹/g');
  const storedRate = measure(p.goldRatePerG, ' ₹/g');
  const showReference = !storedRate && referenceRate;
  const effective = new Date(reference?.effectiveFrom);
  const date = Number.isFinite(effective.getTime()) ? effective.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  }) : '';
  const rows = [
    [gold, storedRate ?? referenceRate, measure(p.goldWeightG, ' g'), p.goldPricePaise],
    ['Diamond', measure(p.diamondRatePerCt, ' ₹/ct'), measure(p.diamondWeightCt ?? p.diamondCarat, ' ct'), p.diamondPricePaise],
    ['VA Charges', measure(p.vaPercent, '%'), null, p.vaChargesPaise],
    ['HUID Hallmark Charges', null, null, p.huidChargesPaise],
    ['Certification Charges', null, null, p.certificationChargesPaise],
    ['Sub Total', null, measure(p.totalGramWeight, ' g (gross)'), p.subtotalPaise],
    ['Discount', measure(p.discountPercent, '%'), null, p.discountPaise],
    ['GST', measure(p.taxPercent, '%'), null, p.taxPaise],
  ];

  const available = rows.filter(([, rate, weight, value]) => rate || weight || amount(value));
  return <div className="product-pricing">
    <table aria-label="Price breakdown">
      <thead><tr>{['Component', 'Rate', 'Weight', 'Final Value'].map(label =>
        <th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{available.map(([label, rate, weight, value]) =>
        <tr key={label}>
          <th scope="row">{label}</th><td>{rate ?? '—'}</td><td>{weight ?? '—'}</td>
          <td>{amount(value) ?? '—'}</td>
        </tr>)}</tbody>
      <tfoot><tr><th scope="row" colSpan={3}>Grand Total</th><td>{amount(p.pricePaise) ?? '—'}</td></tr></tfoot>
    </table>
    {showReference && <p className="pnote">{gold} reference rate{date && ' as of ' + date}. The listed total is fixed.</p>}
    {rows.some(row => row[3] == null) && <p className="pnote">Contact us for the full itemised quote.</p>}
    {gold !== 'Gold' && gold !== purity && <p role="status">Prices shown are for {gold}. Enquire for {purity} pricing.</p>}
  </div>;
}
