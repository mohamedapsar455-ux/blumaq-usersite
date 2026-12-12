import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '@/api/client';
import useSiteData from '@/hooks/useSiteData';
import ProductCard from '@/components/ui/ProductCard';
import { Icon } from '@/components/icons/Icons';
import { storage } from '@/utils/storage';
import useUiStore from '@/stores/uiStore';
import { assetUrl } from '@/utils/assets';

const TRENDING = ['Jhumka', 'Solitaire', 'Bridal', 'Rose gold', 'Nose pin', 'Bangles', 'Pendant', 'Gift'];

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const { categories } = useSiteData();
  const openModal = useUiStore((state) => state.openModal);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recents, setRecents] = useState(() => storage.get('recentq', []));
  const [popular, setPopular] = useState([]);
  const inputRef = useRef(null);
  const timerRef = useRef(null);
  const abortRef = useRef(null);
  const popularRef = useRef(null);

  const doSearch = useCallback(async (q, save) => {
    abortRef.current?.abort();
    q = q.trim();
    setQuery(q);
    if (q.length < 2) {
      setResults([]);
      setTotal(0);
      setSearched(false);
      setLoading(false);
      return;
    }

    if (save) {
      setRecents((prev) => {
        const next = [q, ...prev.filter((x) => x !== q)].slice(0, 6);
        storage.set('recentq', next);
        return next;
      });
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);

    try {
      const res = await api.get('/products', { params: { q, limit: 24 }, signal: ctrl.signal });
      const body = res.data;
      if (!ctrl.signal.aborted) {
        setResults(body.data || []);
        setTotal(body.pagination?.total ?? (body.data?.length || 0));
        setSearched(true);
      }
    } catch (err) {
      if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
        setResults([]);
        setTotal(0);
        setSearched(true);
      }
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }

  }, []);

  useEffect(() => {
    const initQ = searchParams.get('q');
    let timer;
    if (initQ) timer = window.setTimeout(() => doSearch(initQ, true), 0);
    else if (inputRef.current && window.innerWidth >= 900) inputRef.current.focus();
    return () => { clearTimeout(timer); clearTimeout(timerRef.current); abortRef.current?.abort(); };
  }, [doSearch, searchParams]);

  useEffect(() => {
    Promise.all(['Bestseller', 'Signature'].map((tag) =>
      api.get('/products', { params: { tag, limit: 10, sort: 'featured' } })))
      .then((responses) => setPopular(responses.flatMap((res) => res.data?.data || []).slice(0, 10)))
      .catch(() => {});
  }, []);

  function handleInput(e) {
    const v = e.target.value;
    setQuery(v);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doSearch(v, false), 180);
  }

  function handleSubmit(e) {
    e.preventDefault();
    clearTimeout(timerRef.current);
    doSearch(query, true);
    inputRef.current?.blur();
  }

  function handleClear() {
    clearTimeout(timerRef.current);
    doSearch('', false);
    inputRef.current?.focus();
  }

  function handleChip(q) {
    doSearch(q, true);
  }

  function clearRecents() {
    setRecents([]);
    storage.set('recentq', []);
  }

  const showIdle = !searched && !loading;

  return (
    <main>
      <div className="wrap">
        <div className="sbig">
          <form className="sbox" role="search" onSubmit={handleSubmit}>
            <svg className="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input
              ref={inputRef}
              type="search"
              maxLength={200}
              aria-label="Search jewellery"
              placeholder="Search for rings, jhumkas, bridal…"
              autoComplete="off"
              enterKeyHint="search"
              value={query}
              onChange={handleInput}
            />
            <button type="button" onClick={handleClear} aria-label="Clear">
              <Icon name="x" className="s" />
            </button>
          </form>
        </div>

        {showIdle && (
          <div id="sidle">
            <div className="sblock" data-up>
              <h4>Trending searches</h4>
              <div className="tchips">
                {TRENDING.map((t) => (
                  <button key={t} onClick={() => handleChip(t)}>{t}</button>
                ))}
              </div>
            </div>

            {
              <div className="sblock" data-up>
                <h4>Recent searches <button onClick={clearRecents}>Clear</button></h4>
                <div className="tchips">
                  {!recents.length && <span className="mute" style={{ fontSize: '12.5px' }}>Your searches will show here</span>}
                  {recents.map((q) => (
                    <button key={q} onClick={() => handleChip(q)}>
                      <Icon name="clock" className="s" /> {q}
                    </button>
                  ))}
                </div>
              </div>
            }

            <div className="sblock" data-up>
              <h4>Browse categories</h4>
              <div className="tchips" style={{ gap: 8 }}>
                {categories.map((cat) => {
                  const imgId = cat.thumbImage;
                  return (
                    <Link key={cat.slug} className="chip" to={`/shop?cat=${cat.slug}`}>
                      {imgId && <img src={assetUrl(imgId, 's')} alt="" />}
                      {cat.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <p className="mute" style={{ fontSize: '13px', margin: '6px 0 10px' }}>
          {searched && <>{total} result{total === 1 ? '' : 's'} for &ldquo;{query}&rdquo;</>}
        </p>

        {searched && results.length === 0 && !loading && (
          <div className="empty">
            <h3>No designs found</h3>
            <p>Try &ldquo;ring&rdquo;, &ldquo;jhumka&rdquo;, &ldquo;bridal&rdquo; or &ldquo;rose gold&rdquo; — or ask our experts.</p>
            <button className="btn gold" onClick={() => openModal('enquiry')}>Enquire now</button>
          </div>
        )}

        {searched && results.length > 0 && (
          <div className="grid" aria-label="Search results">
            {results.map((p, i) => (
              <ProductCard key={p._id || p.sku || i} product={p} index={i} eagerImage={i < 4} />
            ))}
          </div>
        )}

      </div>
      {popular.length > 0 && (
          <section className="sec">
            <div className="wrap shr" data-up>
              <div>
                <span className="k">Most loved</span>
                <h2>Popular <em>right now</em></h2>
              </div>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <div className="rarr">
                  <button aria-label="Previous" onClick={() => { const r = popularRef.current; if (r) r.scrollBy({ left: -r.clientWidth * 0.8, behavior: 'smooth' }); }}>
                    <svg className="i s" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
                  </button>
                  <button aria-label="Next" onClick={() => { const r = popularRef.current; if (r) r.scrollBy({ left: r.clientWidth * 0.8, behavior: 'smooth' }); }}>
                    <svg className="i s" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </button>
                </div>
              </div>
            </div>
            <div className="rail-w">
              <div className="rail" ref={popularRef}>
                {popular.map((p, i) => (
                  <ProductCard key={p._id || i} product={p} index={i} />
                ))}
              </div>
            </div>
          </section>
      )}
    </main>
  );
}
