import MediaImage from '@/components/ui/MediaImage';
import { FALLBACK_STORE_IMAGE } from '@/utils/fallbackData';
import useUiStore from '@/stores/uiStore';

export default function StoreBlock({ media } = {}) {
  const openModal = useUiStore((s) => s.openModal);

  return (
    <section className="sec home-store">
      <div className="wrap">
        <div className="store" data-up>
          <div className="im" data-zoom>
            <MediaImage asset={media?.store} variant="l" fallback={FALLBACK_STORE_IMAGE} alt="" loading="lazy" decoding="async" />
          </div>
          <div className="bd">
            <span className="k" style={{ fontSize: '10.5px', letterSpacing: '.24em', textTransform: 'uppercase', color: 'var(--gold3)' }}>
              Visit us
            </span>
            <h3>Blumaq Diamonds, Anna Nagar</h3>
            <p>323, AK Towers, 80 Feet Road, Anna Nagar, Madurai – 625020. Try on any design in store or at home.</p>
            <div className="qgrid">
              <a href="tel:+918807360600">
                <span className="ic">
                  <svg className="i s" viewBox="0 0 24 24"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 005 5L15 12l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z" /></svg>
                </span>
                Call
              </a>
              <a className="w" href="https://wa.me/918807360600" target="_blank" rel="noopener">
                <span className="ic">
                  <svg className="i s f" viewBox="0 0 24 24">
                    <path className="f" d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.6 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1s.8-2.2 1.1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.1 1.5z" />
                  </svg>
                </span>
                WhatsApp
              </a>
              <a href="https://www.google.com/maps/place/Blumaq+Diamonds/@9.9190109,78.1484064,17z/data=!3m1!4b1!4m6!3m5!1s0x3b00c50670323db5:0xc6eaf5f0aa3ff278!8m2!3d9.9190109!4d78.1484064!16s%2Fg%2F11txlqtpkj?entry=ttu" target="_blank" rel="noopener noreferrer">
                <span className="ic">
                  <svg className="i s" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
                </span>
                Directions
              </a>
              <a href="#" onClick={(e) => { e.preventDefault(); openModal('vcall'); }}>
                <span className="ic">
                  <svg className="i s" viewBox="0 0 24 24"><rect x="2.5" y="6" width="13" height="12" rx="2" /><path d="M15.5 10.5l6-3.5v10l-6-3.5" /></svg>
                </span>
                Video call
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
