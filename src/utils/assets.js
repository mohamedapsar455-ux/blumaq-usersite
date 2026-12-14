/* global __BUNDLED_IMAGES__ */
const bundledImages = __BUNDLED_IMAGES__;
const API_BASE = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

export function staticProductImage(sku, variant = 's') {
  const code = String(sku || '').trim();
  if (!/^[a-z0-9_-]+$/i.test(code) || !['s', 'm', 'l', 'original'].includes(variant)) return '';
  return `/assets/p/${code}-1-${variant}.webp`;
}

export function assetUrl(assetId, variant) {
  if (!assetId) return '';
  if (assetId.checksum && Object.hasOwn(bundledImages, assetId.checksum)) {
    const image = bundledImages[assetId.checksum];
    return variant === 's' && image.thumb ? image.thumb : image.url;
  }
  if (typeof assetId === 'string') {
    const path = assetId.trim();
    if (/^(?:https?:|data:|blob:)/i.test(path)) return path;
    if (/^(?:\/assets\/|assets\/)/.test(path)) return path.startsWith('/') ? path : `/${path}`;
    if (path.startsWith('/api/assets/')) {
      return /\/(?:s|m|l|original)$/.test(path) || !variant ? path : `${path}/${variant}`;
    }
  }
  const id = typeof assetId === 'object'
    ? (assetId._id || assetId.$oid || assetId.id || '')
    : assetId;
  if (!id) return '';
  const v = variant ? `/${variant}` : '';
  return `${API_BASE}/assets/${id}${v}`;
}
