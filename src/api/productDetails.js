import api from '@/api/client';

const FRESH_FOR_MS = 30_000;
const MAX_ENTRIES = 40;
const cache = new Map();
const pending = new Map();
let prefetching = false;
if (typeof window !== 'undefined') window.addEventListener('focus', () => cache.clear());

export function loadProductDetails(code) {
  const key = code.toLowerCase();
  const cached = cache.get(key);
  if (cached?.expires > Date.now()) return Promise.resolve(cached.product);
  if (pending.has(key)) return pending.get(key);

  const request = api.get(`/products/${encodeURIComponent(code)}`).then(({ data }) => {
    const product = data?.data || data;
    if (!product?.name) throw new Error('Invalid product details');
    const entry = { product, expires: Date.now() + FRESH_FOR_MS };
    for (const alias of new Set([key, product?.slug?.toLowerCase(), product?.sku?.toLowerCase()].filter(Boolean))) {
      cache.delete(alias);
      cache.set(alias, entry);
      if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
    }
    return product;
  }).finally(() => pending.delete(key));

  pending.set(key, request);
  return request;
}

export function prefetchProductDetails(code) {
  if (typeof code !== 'string' || !code || navigator.connection?.saveData || prefetching) return;
  prefetching = true;
  loadProductDetails(code).catch(() => {}).finally(() => { prefetching = false; });
}
