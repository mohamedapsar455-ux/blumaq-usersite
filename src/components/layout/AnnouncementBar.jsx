import { useEffect, useRef, useState } from 'react';
import RollingGoldRates from './RollingGoldRates';

export default function AnnouncementBar({ items, rates }) {
  const [idx, setIdx] = useState(0);
  const [exiting, setExiting] = useState(null);
  const current = useRef(0);
  const hasRates = Boolean(rates?.gold18 && rates?.gold22);
  const promoOffset = hasRates ? 1 : 0;
  const count = (items?.length || 0) + promoOffset;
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
  }, [count]);

  if (count === 0) return null;

  return (
    <div className="promo">
      {hasRates && <div className={`pi rate-promo${activeIndex === 0 ? ' on' : ''}${exiting === 0 ? ' out' : ''}`}>
        <RollingGoldRates rates={rates} />
      </div>}
      {(items || []).map((item, i) => (
        <div
          key={i}
          className={`pi${i + promoOffset === activeIndex ? ' on' : ''}${i + promoOffset === exiting ? ' out' : ''}`}
          dangerouslySetInnerHTML={{ __html: item }}
        />
      ))}
    </div>
  );
}
