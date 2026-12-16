import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/client';
import { assetUrl } from '@/utils/assets';
import { formatPrice } from '@/utils/format';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const ref = useRef(null);
  const navigate = useNavigate();
  const debounce = useRef(null);
  const pending = useRef(null);
  const [resolvedQuery, setResolvedQuery] = useState('');

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      clearTimeout(debounce.current);
      pending.current?.abort();
    };
  }, []);

  function handleInput(e) {
    const q = e.target.value;
    setQuery(q);
    clearTimeout(debounce.current);
    pending.current?.abort();
    setResolvedQuery('');
    setResults([]);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    debounce.current = setTimeout(async () => {
      const controller = new AbortController();
      pending.current = controller;
      try {
        const { data } = await api.get('/products', { params: { q: q.trim(), limit: 5 }, signal: controller.signal });
        if (!controller.signal.aborted) {
          setResults(data.data || []);
          setResolvedQuery(q);
        }
      } catch {
        if (!controller.signal.aborted) setResults([]);
      }
    }, 300);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
      setOpen(false);
    }
  }

  return (
    <form className="hsearch" role="search" ref={ref} onSubmit={handleSubmit}>
      <svg className="i s" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
      <input
        type="search"
        maxLength={200}
        placeholder="Search rings, jhumkas, bridal…"
        aria-label="Search"
        value={query}
        onChange={handleInput}
        onFocus={() => setOpen(true)}
      />
      {open && (
        <div className="sdrop">
          <div className="res">
            {results.map((p) => (
              <a
                key={p.sku || p.slug}
                href={`/product/${p.slug || p.sku}`}
                onClick={(e) => { e.preventDefault(); navigate(`/product/${p.slug || p.sku}`); setOpen(false); }}
              >
                {p.thumbnail && <img src={assetUrl(p.thumbnail, 's')} alt="" />}
                {p.name}<b style={{ marginLeft: 'auto' }}>{formatPrice(p.pricePaise)}</b>
              </a>
            ))}
            {query === resolvedQuery && query.trim().length >= 2 && !results.length && (
              <p className="mute" style={{ fontSize: '12.5px' }}>No matches — try “ring” or “jhumka”</p>
            )}
          </div>
          <h6>Trending</h6>
          <div className="tchips">
            <a className="chip t" href="/category/jhumkas" onClick={(e) => { e.preventDefault(); navigate('/category/jhumkas'); setOpen(false); }}>Jhumkas</a>
            {' '}
            <a className="chip t" href="/shop?tag=Bridal" onClick={(e) => { e.preventDefault(); navigate('/shop?tag=Bridal'); setOpen(false); }}>Bridal</a>
            {' '}
            <a className="chip t" href="/category/rings" onClick={(e) => { e.preventDefault(); navigate('/category/rings'); setOpen(false); }}>Solitaire rings</a>
          </div>
        </div>
      )}
    </form>
  );
}
