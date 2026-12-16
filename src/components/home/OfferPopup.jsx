import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { assetUrl } from '@/utils/assets';
import './OfferPopup.css';

export default function OfferPopup({ config }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    if (!config?.enabled || !(config.image || config.mobileImage)) return undefined;

    const key = `blumaq-offer-popup-${config._id || 'home'}-${config.version ?? 0}`;
    try { if (window.sessionStorage.getItem(key)) return undefined; } catch { /* Continue when storage is unavailable. */ }

    const start = config.startsAt ? Date.parse(config.startsAt) : 0;
    const parsedEnd = config.endsAt ? Date.parse(config.endsAt) : Infinity;
    const end = Number.isFinite(parsedEnd) ? parsedEnd : Infinity;
    const delay = Math.max(0, Math.min(3600, Number(config.delaySeconds) || 0)) * 1000;
    let timer;
    let cancelled = false;

    function schedule() {
      if (cancelled) return;
      const now = Date.now();
      if (now >= end) return;
      if (now < start) {
        timer = window.setTimeout(schedule, Math.min(start - now, 2_147_000_000));
        return;
      }
      timer = window.setTimeout(() => {
        if (cancelled || Date.now() >= end) return;
        setOpen(true);
        try { window.sessionStorage.setItem(key, 'shown'); } catch { /* The popup still works without storage. */ }
      }, delay);
    }

    schedule();
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [config]);

  useEffect(() => {
    if (!open) return undefined;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!open) return null;
  const desktop = assetUrl(config.image, 'l') || assetUrl(config.image) || assetUrl(config.mobileImage, 'l') || assetUrl(config.mobileImage);
  const mobile = assetUrl(config.mobileImage, 'l') || assetUrl(config.mobileImage) || desktop;
  const close = () => setOpen(false);
  const picture = (
    <picture>
      <source media="(max-width: 700px)" srcSet={mobile} />
      <img src={desktop} alt="Special offer" />
    </picture>
  );
  const link = config.ctaLink || '';
  const target = !link ? <div className="offer-popup-media">{picture}</div>
    : /^\/(?!\/)/.test(link) ? <Link className="offer-popup-media" to={link} onClick={close} aria-label="View offer">{picture}</Link>
      : <a className="offer-popup-media" href={link} onClick={close} aria-label="View offer">{picture}</a>;

  return (
    <div className="offer-popup-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section className="offer-popup-dialog image-only" role="dialog" aria-modal="true" aria-label="Special offer">
        <button className="offer-popup-close" type="button" aria-label="Close offer" onClick={close}><span aria-hidden="true">&times;</span></button>
        {target}
      </section>
    </div>
  );
}
