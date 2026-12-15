import { useEffect, useRef, useState } from 'react';
import RollingGoldRates from './RollingGoldRates';

export default function AnnouncementBar({ items, rates, ticker }) {
  const [idx, setIdx] = useState(0);
  const [exiting, setExiting] = useState(null);
  const current = useRef(0);
  const managed = ticker !== null && ticker !== undefined;
  const messages = managed ? (ticker.enabled ? (ticker.messages || []).filter((item) => item.enabled && item.text?.trim()).sort((a, b) => a.displayOrder - b.displayOrder) : []) : [];
  const activeItems = managed ? messages.map((item) => item.text) : (items || []);
  const intervalMs = managed ? (ticker.intervalMs || 4000) : 3800;
  const hasRates = Boolean(rates?.gold18 && rates?.gold22);
  const promoOffset = hasRates ? 1 : 0;
  const count = activeItems.length + promoOffset;
  const activeIndex = count ? idx % count : 0;

  useEffect(() => {
    if (count <= 1 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    current.current %= count;
    let transition;
    const interval = setInterval(() => {
      setExiting(current.current);
      current.current = (current.current + 1) % count;
      setIdx(current.current);
      transition = setTimeout(() => setExiting(null), 700);
    }, 3800);
    return () => { clearInterval(interval); clearTimeout(transition); };
  }, [count, intervalMs]);

  if (count === 0) return null;

  return (
    <div className="promo">
      {hasRates && <div className="promo-mobile-rate"><RollingGoldRates rates={rates} compact /></div>}
      {hasRates && <div className={`pi rate-promo${activeIndex === 0 ? ' on' : ''}${exiting === 0 ? ' out' : ''}`}>
        <RollingGoldRates rates={rates} />
      </div>}
      {(activeItems || []).map((item, i) => (
        <div
          key={i}
          className={`pi${i + promoOffset === activeIndex ? ' on' : ''}${i + promoOffset === exiting ? ' out' : ''}`}
          {...(managed ? { children: item } : { dangerouslySetInnerHTML: { __html: item } })}
        />
      ))}
    </div>
  );
}
