import { assetUrl } from '@/utils/assets';
import { FALLBACK_FOUR_CS } from '@/utils/fallbackData';
import useUiStore from '@/stores/uiStore';

export default function FourCs({ cards = [], media } = {}) {
  const openModal = useUiStore((s) => s.openModal);
  const items = cards.length > 0 ? cards : FALLBACK_FOUR_CS;

  function handleClick(e) {
    e.preventDefault();
    openModal('enquiry');
  }

  return (
    <section className="sec">
      <div className="wrap shr" data-up>
        <div>
          <span className="k">Know your diamond</span>
          <h2>The <em>4Cs</em>, simply explained</h2>
        </div>
      </div>
      <div className="know">
        {items.map((item, i) => {
          const c = { ...item, image: media?.['card' + (i + 1)] || item.image };
          const src = (typeof c.image === 'string' && c.image.startsWith('/'))
            ? c.image
            : (assetUrl(c.image, 'm') || '');
          return (
            <a key={c.label} href="#" onClick={handleClick}>
              <img src={src} alt={c.label} loading="lazy" />
            </a>
          );
        })}
      </div>
    </section>
  );
}
