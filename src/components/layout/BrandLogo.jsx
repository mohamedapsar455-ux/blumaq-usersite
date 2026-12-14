import { assetUrl } from '@/utils/assets';

const artwork = '/assets/img/bmd-brand.webp';

// Each viewport shows a different part of the same square artwork.
function Detail({ x, y, width, height, viewBox }) {
  return (
    <svg x={x} y={y} width={width} height={height} viewBox={viewBox} overflow="hidden">
      <image href={artwork} width="1440" height="1440" />
    </svg>
  );
}

export default function BrandLogo({ asset } = {}) {
  const src = assetUrl(asset, 'm');
  if (src) {
    return <img className="brand-logo" src={src} alt="Blumaq Diamonds" decoding="async" />;
  }

  return (
    <svg className="brand-logo" viewBox="0 0 400 100" role="img" aria-label="Blumaq Diamonds">
      <Detail x={0} y={0} width={100} height={100} viewBox="374 277 708 708" />
      <Detail x={108} y={14} width={292} height={36} viewBox="190 1135 1060 131" />
      <Detail x={153} y={54} width={202} height={32} viewBox="430 1007 612 100" />
    </svg>
  );
}
