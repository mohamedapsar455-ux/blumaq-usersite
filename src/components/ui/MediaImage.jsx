import { assetUrl } from '@/utils/assets';

const fallback = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#f0ede8"/><path d="M38 61l12-24 12 24z" fill="none" stroke="#c4b8a8" stroke-width="2"/></svg>',
);

export default function MediaImage({ asset, variant, alt = '', fallback: fallbackSrc, sizes, srcSet: suppliedSrcSet, ...props }) {
  const src = assetUrl(asset, variant);
  const safeFallback = fallbackSrc || fallback;
  const responsiveSrcSet = suppliedSrcSet || (sizes && asset && typeof asset === 'object' && Array.isArray(asset.variants)
    ? ['s', 'm', 'l'].filter((name) => asset.variants.some((item) => item.name === name))
      .map((name) => `${assetUrl(asset, name)} ${({ s: 560, m: 900, l: 1300 })[name]}w`).join(', ')
    : undefined);

  function handleError(event) {
    const image = event.currentTarget;
    if (image.dataset.fallbackApplied !== 'true' && image.src !== new URL(safeFallback, window.location.href).href) {
      image.dataset.fallbackApplied = 'true';
      image.src = safeFallback;
      return;
    }
    if (image.src !== fallback) image.src = fallback;
  }

  return <img key={src} decoding="async" {...props} sizes={sizes} srcSet={responsiveSrcSet} src={src || safeFallback} alt={alt} onError={handleError} />;
}
