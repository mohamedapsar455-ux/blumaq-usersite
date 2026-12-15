import { useEffect, useRef, useState } from 'react';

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

function RateSet({ entries, rates, duplicate = false }) {
  return (
    <span className="rolling-gold-set" aria-hidden={duplicate || undefined}>
      {entries.map(({ karat, value }, index) => (
        <span className="rolling-gold-rate" key={karat}>
          {index > 0 && <span className="rolling-rate-divider" aria-hidden="true">,</span>}
          <b>Gold {karat}K</b><span className="rolling-currency" aria-hidden="true">{'\u20B9'}</span><RollingNumber value={value} /><span>/g</span>
          {rateDate(rates, karat) && <small>· {rateDate(rates, karat)}</small>}
        </span>
      ))}
    </span>
  );
}

export default function RollingGoldRates({ rates, compact = false }) {
  const ratesRef = useRef(null);
  const [overflowing, setOverflowing] = useState(false);
  const validRates = Boolean(rates?.gold18 && rates?.gold22);
  const gold18Date = rateDate(rates, 18);
  const gold22Date = rateDate(rates, 22);
  const entries = [
    { karat: 18, value: rates?.gold18 },
    { karat: 22, value: rates?.gold22 },
  ];

  useEffect(() => {
    const container = ratesRef.current;
    const rateSet = container?.querySelector('.rolling-gold-set');
    if (!validRates || compact || !container || !rateSet) return undefined;

    let frame;
    const measure = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const next = rateSet.scrollWidth > container.clientWidth + 1;
        setOverflowing((current) => current === next ? current : next);
      });
    };

    measure();
    const observer = window.ResizeObserver ? new window.ResizeObserver(measure) : null;
    observer?.observe(container);
    observer?.observe(rateSet);
    if (!observer) window.addEventListener('resize', measure);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [compact, validRates, rates?.gold18, rates?.gold22, gold18Date, gold22Date]);

  if (!validRates) return null;

  const label = entries.map(({ karat, value }) =>
    `Gold ${karat} karat ${numberFormat.format(Math.round(value))} rupees per gram, ${rateDate(rates, karat)}`
  ).join('; ');

  return (
    <span
      ref={ratesRef}
      className={`rolling-gold-rates${compact ? ' compact' : ''}${overflowing && !compact ? ' is-overflowing' : ''}`}
      aria-label={label}
      tabIndex={overflowing && !compact ? 0 : undefined}
    >
      <span className="rolling-gold-track">
        <RateSet entries={entries} rates={rates} />
        {overflowing && !compact && <RateSet entries={entries} rates={rates} duplicate />}
      </span>
    </span>
  );
}
