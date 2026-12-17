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

// Rotation order: Gold 22K, Gold 18K, then each diamond quality.
function rateEntries(rates) {
  if (!rates?.gold18 || !rates?.gold22) return [];
  return [
    { key: 'gold22', label: 'Gold 22K', value: rates.gold22, unit: '/g', date: rates.gold22Date || rates.date || '', spoken: 'Gold 22 karat', spokenUnit: 'per gram' },
    { key: 'gold18', label: 'Gold 18K', value: rates.gold18, unit: '/g', date: rates.gold18Date || rates.date || '', spoken: 'Gold 18 karat', spokenUnit: 'per gram' },
    ...(rates.diamonds || []).filter((diamond) => diamond.ratePerCt > 0).map((diamond) => ({
      key: `diamond-${diamond.quality}`, label: `Diamond ${diamond.quality}`, value: diamond.ratePerCt, unit: '/ct', date: diamond.date || '',
      spoken: `Diamond ${diamond.quality}`, spokenUnit: 'per carat',
    })),
  ];
}

function RateSet({ entry }) {
  return (
    <span className="rolling-gold-set">
      <span className="rolling-gold-rate">
        <b>{entry.label}</b><span className="rolling-currency" aria-hidden="true">{'\u20B9'}</span><RollingNumber value={entry.value} /><span>{entry.unit}</span>
        {entry.date && <small className="rolling-rate-date">as of {entry.date}</small>}
      </span>
    </span>
  );
}

export default function RollingGoldRates({ rates, compact = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const entries = rateEntries(rates);
  const count = entries.length;

  useEffect(() => {
    if (count < 2) return undefined;
    const timer = window.setInterval(() => setActiveIndex((current) => (current + 1) % count), 5000);
    return () => window.clearInterval(timer);
  }, [count]);

  if (!count) return null;

  const label = entries.map((entry) =>
    `${entry.spoken} ${numberFormat.format(Math.round(entry.value))} rupees ${entry.spokenUnit}${entry.date ? `, ${entry.date}` : ''}`
  ).join('; ');
  const activeEntry = entries[activeIndex % count];

  return (
    <span
      className={`rolling-gold-rates${compact ? ' compact' : ''}`}
      aria-label={label}
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="rolling-gold-track">
        <RateSet key={activeEntry.key} entry={activeEntry} />
      </span>
    </span>
  );
}
