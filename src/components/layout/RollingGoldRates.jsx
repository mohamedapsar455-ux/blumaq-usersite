import { useEffect, useState } from 'react';

const numberFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

function RollingNumber({ value }) {
  const digits = numberFormat.format(Math.round(value)).split('');
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setStarted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return <span className="rolling-number" aria-hidden="true">
    {digits.map((character, index) => /\d/.test(character)
      ? <span className="rolling-digit-window" key={`${index}-${character}`}><span className="rolling-digit-strip" style={{ transform: `translateY(-${started ? Number(character) : 0}em)` }}>{Array.from({ length: 10 }, (_, digit) => <span key={digit}>{digit}</span>)}</span></span>
      : <span className="rolling-number-group" key={`${index}-${character}`}>{character}</span>)}
  </span>;
}

function rateDate(rates, karat) {
  return rates?.[`gold${karat}Date`] || rates?.date || '';
}

function RateSet({ entries, rates }) {
  return (
    <span className="rolling-gold-set">
      {entries.map(({ karat, value }, index) => (
        <span className="rolling-gold-rate" key={karat}>
          {index > 0 && <span className="rolling-rate-divider" aria-hidden="true">,</span>}
          <b>Gold {karat}K</b><span className="rolling-currency" aria-hidden="true">{'\u20B9'}</span><RollingNumber value={value} /><span>/g</span>
          {rateDate(rates, karat) && <small className="rolling-rate-date">as of {rateDate(rates, karat)}</small>}
        </span>
      ))}
    </span>
  );
}

export default function RollingGoldRates({ rates, compact = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const validRates = Boolean(rates?.gold18 && rates?.gold22);
  const entries = [
    { karat: 18, value: rates?.gold18 },
    { karat: 22, value: rates?.gold22 },
  ];

  useEffect(() => {
    if (!validRates) return undefined;
    const timer = window.setInterval(() => setActiveIndex((current) => (current + 1) % 2), 5000);
    return () => window.clearInterval(timer);
  }, [validRates, rates?.gold18, rates?.gold22]);

  if (!validRates) return null;

  const label = entries.map(({ karat, value }) =>
    `Gold ${karat} karat ${numberFormat.format(Math.round(value))} rupees per gram, ${rateDate(rates, karat)}`
  ).join('; ');
  const activeEntry = entries[activeIndex];

  return (
    <span
      className={`rolling-gold-rates${compact ? ' compact' : ''}`}
      aria-label={label}
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="rolling-gold-track">
        <RateSet key={activeEntry.karat} entries={[activeEntry]} rates={rates} />
      </span>
    </span>
  );
}
