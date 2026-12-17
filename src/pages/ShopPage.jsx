import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import api from '@/api/client';
import { getCachedShopPage, listingSearchParams, loadShopPage, shopQueryKey, SHOP_FILTER_GROUPS as FILTER_GROUPS, SHOP_PAGE_SIZE } from '@/api/shopListings';
import ShopLink from '@/components/shop/ShopLink';
import { assetUrl } from '@/utils/assets';
import useSiteData from '@/hooks/useSiteData';
import ProductCard from '@/components/ui/ProductCard';
import LoadingState from '@/components/ui/LoadingState';
import FilterSidebar from '@/components/shop/FilterSidebar';
import { PRICE_RANGES, featuredTags, tagHref } from '@/components/shop/filterOptions';
import useUiStore from '@/stores/uiStore';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, tags = [], settings } = useSiteData();
  const openModal = useUiStore((s) => s.openModal);

  // Each category has its own page (/category/:slug); /shop lists all jewellery.
  const { slug } = useParams();
  const legacyCategory = !slug && searchParams.getAll('cat').filter(Boolean)[0];
  const listingParams = listingSearchParams(slug ? `/category/${slug}` : '/shop', searchParams);
  if (!slug) listingParams.delete('cat');

  const filters = {
    ...Object.fromEntries(FILTER_GROUPS.map((key) => [key, listingParams.getAll(key).filter(Boolean)])),
    q: searchParams.get('q') || '',
  };
  const sort = searchParams.get('sort') || 'pop';
  const queryKey = shopQueryKey(listingParams);

  const [loadedProducts, setProducts] = useState([]);
  const [loadedTotal, setTotal] = useState(0);
  const [pageState, setPageState] = useState({ queryKey: '', page: 1 });
  const page = pageState.queryKey === queryKey ? pageState.page : 1;
  const [loading, setLoading] = useState(true);
  const [loadedKey, setLoadedKey] = useState(null);
  const cached = loadedKey !== queryKey ? getCachedShopPage(queryKey) : null;
  const products = cached ? cached.data : loadedProducts;
  const total = cached ? cached.pagination?.total ?? cached.data.length : loadedKey === queryKey ? loadedTotal : 0;
  const hasLoadedFirstPage = loadedKey !== null;
  const [loadingMore, setLoadingMore] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [storeMode, setStoreMode] = useState(false);
  const [facets, setFacets] = useState({});
  const abortRef = useRef(null);
  const pendingSearch = useRef(null);

  const activeCat = slug ? categories.find((c) => c.slug === slug) || { slug, name: slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()) } : null;

  useEffect(() => {
    if (!hasLoadedFirstPage) return;
    const controller = new AbortController();
    api.get('/products/facets', { signal: controller.signal })
      .then(({ data }) => setFacets(data.data))
      .catch(() => {});
    return () => controller.abort();
  }, [hasLoadedFirstPage]);

  const fetchProducts = useCallback(async (requestKey, p, append) => {
    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    if (append) setLoadingMore(true);
    else setLoading(true);

    try {
      const body = await loadShopPage(requestKey, p, ctrl.signal);
      const docs = body.data || [];
      const t = body.pagination?.total ?? docs.length;

      if (!ctrl.signal.aborted) {
        setProducts((prev) => append ? [...prev, ...docs] : docs);
        setTotal(t);
        setFetchError(null);
        setPageState({ queryKey: requestKey, page: p });
      }
    } catch (err) {
      if (!ctrl.signal.aborted && err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
        console.error('[ShopPage] Product fetch failed:', err.message, err.status);
        setProducts((prev) => append ? prev : []);
        setTotal(0);
        if (!append) {
          setFetchError(err.response?.status === 429
            ? 'We are seeing a lot of visitors right now. Please try again in a minute.'
            : err.message || 'Unable to reach the server.');
        }
      }
    } finally {
      if (!ctrl.signal.aborted) {
        setLoadedKey(requestKey);
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [setLoading, setProducts, setTotal, setPageState]);

  useEffect(() => {
    const refresh = () => fetchProducts(queryKey, 1, false);
    window.addEventListener('focus', refresh);
    const timer = window.setTimeout(refresh, 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [fetchProducts, queryKey]);

  function handleLoadMore() {
    if (copySearchParams().toString() !== searchParams.toString()) return;
    if (loadedKey === queryKey && !loading && !loadingMore) fetchProducts(queryKey, page + 1, true);
  }

  function copySearchParams() {
    // Router transitions may commit after the next checkbox click.
    const pending = pendingSearch.current;
    return new URLSearchParams(pending?.base === searchParams ? pending.next : searchParams);
  }

  function updateSearchParams(next) {
    pendingSearch.current = { base: searchParams, next };
    setSearchParams(next, { replace: true });
  }

  function setFilter(key, value) {
    const next = copySearchParams();
    if (next.getAll(key).includes(value)) next.delete(key, value);
    else next.append(key, value);
    updateSearchParams(next);
  }

  function clearAllFilters() {
    updateSearchParams(new URLSearchParams());
  }

  function handleSort(e) {
    const nextSort = e.target.value || 'pop';
    const next = copySearchParams();
    if (nextSort !== 'pop') next.set('sort', nextSort);
    else next.delete('sort');
    updateSearchParams(next);
  }

  function removeFilter(key, value) {
    const next = copySearchParams();
    next.delete(key, value);
    updateSearchParams(next);
  }

  function openMobileFilter() {
    setFilterOpen(true);
  }

  function closeMobileFilter() {
    setFilterOpen(false);
  }

  const activeFilters = FILTER_GROUPS.filter((key) => key !== 'cat').flatMap((key) => filters[key].map((value) => {
    const label = key === 'price' ? PRICE_RANGES.find((range) => range.key === value)?.label : value;
    return { key, value, label: label || value };
  }));
  if (filters.q) activeFilters.push({ key: 'q', value: filters.q, label: `"${filters.q}"` });

  // A single tag (e.g. /shop?tag=Bridal) gets that tag's admin-managed banner and name.
  const activeTag = !activeCat && !filters.q && filters.tag.length === 1
    ? tags.find((tag) => tag.name.toLowerCase() === filters.tag[0].toLowerCase())
    : null;

  const pageTitle = filters.q
    ? `Results for "${filters.q}"`
    : activeCat
      ? `Diamond ${activeCat.name}`
      : filters.tag.length === 1
        ? `${activeTag?.name || filters.tag[0]} Jewellery`
        : 'All Jewellery';

  // Admin-managed banners: each category's page banner, and the All Jewellery banner for /shop.
  const shopMedia = settings?.sections?.find((section) => section.key === 'promo_duo')?.media;
  const banner = activeCat ? activeCat.bannerImage : activeTag?.bannerImage || shopMedia?.shop;
  const bannerImg = assetUrl(banner, 'original');

  const breadcrumbLabel = activeCat ? activeCat.name : 'All Jewellery';
  const visibleCategories = categories.filter((category) => category.slug && category.status !== 'inactive');

  if (legacyCategory) {
    const rest = new URLSearchParams(searchParams);
    rest.delete('cat');
    const search = rest.toString();
    return <Navigate replace to={`/category/${encodeURIComponent(legacyCategory)}${search ? `?${search}` : ''}`} />;
  }

  return (
    <main className="listing-page">
      {bannerImg && (
        <div className="cban">
          <img src={bannerImg} alt={`${activeCat ? activeCat.name : activeTag ? activeTag.name : 'All jewellery'} – Blumaq Diamonds`} fetchPriority="high" />
        </div>
      )}
      <div className="wrap">
        <div className="crumb">
          <Link to="/">Home</Link> / {activeCat ? <><Link to="/shop">All Jewellery</Link> / </> : null}<span>{breadcrumbLabel}</span>
        </div>

        <div className="ltitle center">
          <h1>{pageTitle}</h1>
          {activeTag?.description && <p className="ltitle-desc">{activeTag.description}</p>}
          <span>{total} Designs</span>
        </div>

        {visibleCategories.length > 0 && (
          <nav className="catnav" aria-label="Jewellery categories">
            <ShopLink to="/shop" className={activeCat || activeTag ? '' : 'on'} aria-current={activeCat || activeTag ? undefined : 'page'}>All</ShopLink>
            {visibleCategories.map((category) => (
              <ShopLink key={category.slug} to={`/category/${category.slug}`} className={activeCat?.slug === category.slug ? 'on' : ''} aria-current={activeCat?.slug === category.slug ? 'page' : undefined}>
                {category.name}
              </ShopLink>
            ))}
            {featuredTags(tags).map((tag) => (
              <ShopLink key={tag.name} to={tagHref(tag.name)} className={activeTag?.name === tag.name ? 'on' : ''} aria-current={activeTag?.name === tag.name ? 'page' : undefined}>
                {tag.name}
              </ShopLink>
            ))}
          </nav>
        )}

        <div className="ltool">
          <button
            className={`tb fbtn hide-d${activeFilters.length ? ' act' : ''}`}
            onClick={openMobileFilter}
          >
            <svg className="i s" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
            Filter<i></i>
          </button>
          <button className={`tb hide-m${storeMode ? '' : ' on'}`} data-mode="all" aria-pressed={!storeMode} onClick={() => setStoreMode(false)}>All designs</button>
          <button className={`tb hide-m${storeMode ? ' on' : ''}`} data-mode="store" aria-pressed={storeMode} onClick={() => {
            setStoreMode(true);
            useUiStore.getState().showToast('Showing designs available at our Madurai store');
          }}>Designs in store</button>
          <button className="tb" aria-label="Pincode" onClick={() => openModal('pin')}>
            <svg className="i s" viewBox="0 0 24 24">
              <path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
            <span className="hide-m">Pincode</span>
          </button>
          <span className="sp"></span>
          <select value={sort} onChange={handleSort} aria-label="Sort">
            <option value="pop">Featured</option>
            <option value="new">New arrivals</option>
            <option value="lo">Price: low to high</option>
            <option value="hi">Price: high to low</option>
          </select>
        </div>

        <div className="fby">
          {activeFilters.length > 0 && (
            <>
              Filtered by{' '}
              {activeFilters.map((f) => (
                <button key={`${f.key}:${f.value}`} className="x" onClick={() => removeFilter(f.key, f.value)}>
                  {f.label} <b>×</b>
                </button>
              ))}
              <button className="x" onClick={clearAllFilters}>Clear all</button>
            </>
          )}
        </div>

        <div className="lmain">
          <aside className="side">
            <FilterSidebar
              categories={categories}
              filters={filters}
              facets={facets}
              tags={tags.map((tag) => tag.name)}
              onFilterChange={setFilter}
            />
          </aside>

          <div className="lgrid">
            {!cached && (loading || loadedKey !== queryKey) ? (
              <LoadingState count={SHOP_PAGE_SIZE} type="card" />
            ) : !cached && fetchError ? (
              <div className="empty">
                <h3>Something went wrong</h3>
                <p>{fetchError}</p>
                <button className="btn gold" onClick={() => fetchProducts(queryKey, 1, false)}>
                  Try again
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="empty">
                <h3>No designs match</h3>
                <p>Try removing a filter — or tell us what you're looking for.</p>
                <button className="btn gold" onClick={() => openModal('enquiry')}>
                  Enquire for a custom design
                </button>
              </div>
            ) : (
              <>
                <div className="grid">
                  {products.map((p, i) => (
                    <ProductCard key={p._id || p.sku || i} product={p} index={i} eagerImage={i < 4} />
                  ))}
                </div>
                <div className="more" style={{ flexDirection: 'column', alignItems: 'center', gap: '8px', display: products.length < total ? '' : 'none' }}>
                  <button className="btn line" onClick={handleLoadMore} disabled={loadingMore}>
                    {loadingMore ? 'Loading…' : 'Load more'}
                  </button>
                  <small className="mute">Showing {products.length} of {total}</small>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {filterOpen && (
        <>
          <div className="ov open" onClick={closeMobileFilter} />
          <div className="modal open pan-filter" role="dialog" aria-modal="true" aria-label="Filter by">
            <div className="mh">
              <h3>Filter <b>by</b></h3>
              <button className="mx" onClick={closeMobileFilter} aria-label="Close">
                <svg className="i" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="mb">
              <FilterSidebar
                categories={categories}
                filters={filters}
                facets={facets}
              tags={tags.map((tag) => tag.name)}
                onFilterChange={setFilter}
              />
              <div className="buy" style={{ position: 'sticky', bottom: '-18px', background: '#fff', padding: '12px 0', margin: 0 }}>
                <button className="btn line" onClick={() => { clearAllFilters(); closeMobileFilter(); }}>Clear all</button>
                <button className="btn navy" onClick={closeMobileFilter}>Show {total} results</button>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
