import api from '@/api/client';

export const SHOP_FILTER_GROUPS = ['cat', 'price', 'metal', 'tag'];
export const SHOP_PAGE_SIZE = 12;
const sorts = { pop: 'featured', new: 'new_arrivals', lo: 'price_asc', hi: 'price_desc' };
const firstPages = new Map();
const pending = new Map();
const freshnessMs = 30_000;
const maxEntries = 24;
let prefetching = false;
if (typeof window !== 'undefined') window.addEventListener('focus', () => firstPages.clear());

export function shopQueryKey(searchParams) {
  const query = new URLSearchParams();
  for (const key of SHOP_FILTER_GROUPS) {
    for (const value of searchParams.getAll(key).filter(Boolean)) query.append(key, value);
  }
  const search = searchParams.get('q');
  if (search) query.set('q', search);
  const sort = searchParams.get('sort') || 'pop';
  query.set('sort', Object.hasOwn(sorts, sort) ? sorts[sort] : 'newest');
  return query.toString();
}

export function getCachedShopPage(key) {
  const cached = firstPages.get(key);
  return cached?.expires > Date.now() ? cached.data : null;
}

export function loadShopPage(key, page, signal) {
  if (page === 1) {
    const cached = getCachedShopPage(key);
    if (cached) return Promise.resolve(cached);
    if (pending.has(key)) return pending.get(key);
  }

  const params = new URLSearchParams(key);
  params.set('page', page);
  params.set('limit', SHOP_PAGE_SIZE);
  // The public listing does not use a session or a JSON request body.
  const request = api.get('/products', {
    params, signal: page === 1 ? undefined : signal, withCredentials: false,
    headers: { 'Content-Type': null },
  }).then(({ data }) => {
    if (!Array.isArray(data?.data)) throw new Error('Invalid shop listing response');
    if (page === 1) {
      firstPages.delete(key);
      firstPages.set(key, { data, expires: Date.now() + freshnessMs });
      if (firstPages.size > maxEntries) firstPages.delete(firstPages.keys().next().value);
    }
    return data;
  });

  if (page !== 1) return request;
  const shared = request.finally(() => pending.delete(key));
  pending.set(key, shared);
  return shared;
}

// Category pages live at /category/:slug; the listing API still filters by `cat`.
export function listingSearchParams(pathname, searchParams) {
  const params = new URLSearchParams(searchParams);
  const match = /^\/category\/([^/?#]+)/.exec(pathname || '');
  if (match) {
    params.delete('cat');
    params.set('cat', decodeURIComponent(match[1]));
  }
  return params;
}

export function prefetchShopListing(href) {
  if (prefetching || navigator.connection?.saveData) return;
  const url = new URL(href, window.location.origin);
  const key = shopQueryKey(listingSearchParams(url.pathname, url.searchParams));
  if (getCachedShopPage(key) || pending.has(key)) return;
  prefetching = true;
  loadShopPage(key, 1).catch(() => {}).finally(() => { prefetching = false; });
}
