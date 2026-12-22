import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

// Signed-in account menu: a button that opens a list of account destinations.
// Keyboard: Enter/Space/ArrowDown open it, arrows move, Escape closes and returns focus, Tab leaves.
const ACCOUNT_LINKS = [
  { to: '/account?tab=profile', label: 'Profile & account details' },
  { to: '/account?tab=orders', label: 'My Orders' },
  { to: '/account?tab=tracking', label: 'Order Tracking' },
  { to: '/account?tab=enquiries', label: 'Enquiry Status' },
  { to: '/account?tab=customization', label: 'Customization Requests' },
  { to: '/account?tab=wishlist', label: 'Wishlist' },
  { to: '/cart', label: 'Cart' },
  { to: '/account?tab=addresses', label: 'Saved Addresses' },
];

export default function AccountMenu({ user, onSignOut }) {
  const location = useLocation();
  const here = `${location.pathname}${location.search}`;
  // Remember where the menu was opened; navigating anywhere closes it without an effect.
  const [openAt, setOpenAt] = useState(null);
  const open = openAt === here;
  const setOpen = (value) => setOpenAt((current) => ((typeof value === 'function' ? value(current === here) : value) ? here : null));
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuId = useId();
  const firstName = user.name?.trim().split(/\s+/)[0] || 'there';

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => { if (!rootRef.current?.contains(event.target)) setOpenAt(null); };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  const items = () => [...(rootRef.current?.querySelectorAll('[role="menuitem"]') || [])];
  const focusItem = (index) => { const list = items(); list[(index + list.length) % list.length]?.focus(); };

  function onButtonKey(event) {
    if (['ArrowDown', 'Enter', ' '].includes(event.key)) { event.preventDefault(); setOpen(true); requestAnimationFrame(() => focusItem(0)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); requestAnimationFrame(() => focusItem(-1)); }
  }
  function onMenuKey(event) {
    const index = items().indexOf(document.activeElement);
    if (event.key === 'ArrowDown') { event.preventDefault(); focusItem(index + 1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); focusItem(index - 1); }
    else if (event.key === 'Home') { event.preventDefault(); focusItem(0); }
    else if (event.key === 'End') { event.preventDefault(); focusItem(-1); }
    else if (event.key === 'Escape') { event.preventDefault(); setOpen(false); buttonRef.current?.focus(); }
    else if (event.key === 'Tab') setOpen(false);
  }

  return <div className={`hdr-account-menu${open ? ' is-open' : ''}`} ref={rootRef}>
    <button ref={buttonRef} type="button" className="hi hdr-account-trigger" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}
      aria-label={`Account menu for ${firstName}`} onClick={() => setOpen((value) => !value)} onKeyDown={onButtonKey}>
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" /></svg>
      <span className="t"><span className="hdr-account-greeting">Hello, {firstName}</span><span className="hdr-account-dashboard-label">My Account</span></span>
    </button>
    {open && <div className="hdr-account-dropdown" id={menuId} role="menu" aria-label="Account" onKeyDown={onMenuKey}>
      {ACCOUNT_LINKS.map((item) => <Link key={item.to} role="menuitem" to={item.to} onClick={() => setOpen(false)}>{item.label}</Link>)}
      <button type="button" role="menuitem" className="hdr-account-signout" onClick={() => { setOpen(false); onSignOut(); }}>Sign out</button>
    </div>}
  </div>;
}
