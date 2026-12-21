import BrandLogo from './BrandLogo';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SearchBar from './SearchBar';
import AccountMenu from './AccountMenu';
import MegaMenu from './MegaMenu';
import useCartStore from '@/stores/cartStore';
import useWishlistStore from '@/stores/wishlistStore';
import useUiStore from '@/stores/uiStore';
import { storage } from '@/utils/storage';
import api from '@/api/client';

export default function Header({ categories = [], rates, media }) {
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState(() => storage.get('user', null));
  const navigate = useNavigate();
  const cartItems = useCartStore((s) => s.items);
  const wishItems = useWishlistStore((s) => s.items);
  const openModal = useUiStore((s) => s.openModal);

  const cartCount = cartItems.reduce((a, i) => a + i.q, 0);
  const wishCount = wishItems.length;

  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 10); }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const syncUser = () => setUser(storage.get('user', null));
    window.addEventListener('blumaq-user-change', syncUser);
    window.addEventListener('storage', syncUser);
    return () => { window.removeEventListener('blumaq-user-change', syncUser); window.removeEventListener('storage', syncUser); };
  }, []);

  // Re-check a remembered sign-in once per load; an expired session clears it (see the API client).
  useEffect(() => {
    if (!storage.get('user', null)) return;
    api.get('/customer/me').then((response) => {
      const me = response.data?.data;
      if (me) storage.set('user', { id: me._id, name: me.name, email: me.email, m: me.phone || '' });
    }).catch(() => {});
  }, []);

  const signOut = async () => {
    try { await api.post('/customer/logout'); } catch { /* Clear local state if the session expired. */ }
    storage.set('user', null);
    setUser(null);
    navigate('/');
  };

  return (
    <header className={`hdr${scrolled ? ' sc' : ''}`}>
      <div className="wrap hdr-top">
        {/* Mobile account icon (left): opens the account area, which lists every account section. */}
        <div className="hl">
          <Link className="hi hide-d" to="/account" aria-label={user ? 'My account' : 'Sign in or create account'}>
            <svg className="i " viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" /></svg>
          </Link>
          <SearchBar />
        </div>

        {/* Logo */}
        <Link className="logo" to="/" aria-label="Blumaq Diamonds home">
          <BrandLogo />
        </Link>

        {/* Header icons (right) */}
        <div className="hicons">
          <Link className="hi hide-m" to="/contact">
            <svg className="i " viewBox="0 0 24 24"><path d="M3 9l1.5-5h15L21 9M3 9h18v2a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0V9zM5 13v8h14v-8M10 21v-5h4v5" /></svg>
            <span className="t">Store</span>
          </Link>

          <button className="hi" onClick={() => openModal('wish')} aria-label="Wishlist">
            <svg className="i " viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4z" /></svg>
            <span className="t">Wishlist</span>
            <span className="bd" data-n={wishCount}>{wishCount}</span>
          </button>

          <Link className="hi" to="/cart" aria-label="Cart">
            <svg className="i " viewBox="0 0 24 24"><path d="M5 8h14l-1 12.5H6L5 8z" /><path d="M9 8V6.5a3 3 0 016 0V8" /></svg>
            <span className="t">Cart</span>
            <span className="bd" data-n={cartCount}>{cartCount}</span>
          </Link>

          {user ? <div className="hide-m"><AccountMenu user={user} onSignOut={signOut} /></div> : <Link className="hi hide-m" to="/account">
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" /></svg>
            <span className="t">Sign in</span>
          </Link>}
        </div>
      </div>

      <MegaMenu categories={categories} rates={rates} media={media} />
    </header>
  );
}
