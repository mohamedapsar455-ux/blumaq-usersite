import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/client';
import MediaImage from '@/components/ui/MediaImage';
import Footer from '@/components/layout/Footer';
import useUiStore from '@/stores/uiStore';
import './StoryPage.css';

// Brand facts that frame the admin-written story. Kept short so they read as hallmarks, not copy.
const HALLMARKS = [
  { value: '4th', label: 'Generation of gem & diamond merchants' },
  { value: 'IF–VVS', label: 'Clarity, with EF colour only' },
  { value: 'IGI', label: 'Certified natural, ideal-cut diamonds' },
  { value: '100%', label: 'HUID hallmarked jewellery' },
];

function richText(text = '') {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));
}

function telephoneUrl(phone = '') {
  return 'tel:' + phone.replace(/[^\d+]/g, '');
}

function Diamond() {
  return <svg className="st-gem" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
    <path d="M6 3h12l4 6-10 12L2 9z" /><path d="M2 9h20M9 3 7.5 9 12 21 16.5 9 15 3" />
  </svg>;
}

export default function StoryPage() {
  const [story, setStory] = useState(null);
  const [failed, setFailed] = useState(false);
  const openModal = useUiStore((s) => s.openModal);

  useEffect(() => {
    window.scrollTo(0, 0);
    let request;
    function load() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      api.get('/homepage/our-story', { signal: controller.signal }).then(({ data }) => {
        if (!controller.signal.aborted) setStory(data.data);
      }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    }
    load();
    window.addEventListener('focus', load);
    return () => {
      request.abort();
      window.removeEventListener('focus', load);
    };
  }, []);

  if (!story) {
    return <main className="st-state" role="status">
      {failed
        ? <><p>Our story could not load.</p><div><button className="st-btn" onClick={() => window.location.reload()}>Retry</button> <Link className="st-btn ghost" to="/">Home</Link></div></>
        : <><Diamond /><p>Loading our story…</p></>}
    </main>;
  }

  const { text: t, images } = story;
  function photo(key, alt = '') {
    return <MediaImage asset={images[key]} variant="l" fallback={'/assets/story/' + key + '.webp'} alt={alt} loading={key === 'banner' ? 'eager' : 'lazy'} />;
  }

  const collections = [
    { key: 'rings', title: t.ringTitle, text: t.ringText },
    { key: 'wedding', title: t.weddingTitle, text: t.weddingText },
  ];
  const policies = [
    { key: 'gold', title: t.goldTitle, text: t.goldText },
    { key: 'buyback', title: t.buybackTitle, text: t.buybackText },
    { key: 'solitaire', title: t.solitaireTitle, text: t.solitaireText },
  ];

  return <>
    <div className="our-story">
      <header className="st-hero">
        <div className="st-hero-media">{photo('banner')}</div>
        <div className="st-hero-copy">
          <p className="st-eyebrow" data-up><Diamond /> Our Story</p>
          <h1 data-up style={{ '--d': '120ms' }}>{t.welcome}</h1>
          <div className="st-hero-cta" data-up style={{ '--d': '240ms' }}>
            <Link className="st-btn" to="/shop">Explore the collection</Link>
            <a className="st-btn ghost" href="#about">Read our story</a>
          </div>
        </div>
      </header>

      <section className="st-hallmarks" aria-label="Our hallmarks">
        {HALLMARKS.map(({ value, label }, i) => <div key={value} data-up style={{ '--d': i * 90 + 'ms' }}>
          <strong>{value}</strong><span>{label}</span>
        </div>)}
      </section>

      <main>
        <section id="about" className="st-about">
          <div className="st-about-copy">
            <p className="st-kicker" data-up>Four generations of diamonds</p>
            <h2 data-up>{t.aboutTitle}</h2>
            <p className="st-lede" data-up>{richText(t.aboutText)}</p>
            <p className="st-sign" data-up><span />Crafted in Madurai</p>
          </div>
          <div className="st-about-media">
            <figure className="st-frame a" data-zoom>{photo('rings', t.ringTitle)}</figure>
            <figure className="st-frame b" data-zoom>{photo('wedding', t.weddingTitle)}</figure>
            <div className="st-badge" aria-hidden="true"><Diamond /><span>Dosham-free<br />natural diamonds</span></div>
          </div>
        </section>

        <section className="st-collections" aria-labelledby="st-collections-title">
          <div className="st-head" data-up>
            <p className="st-kicker">The collections</p>
            <h2 id="st-collections-title">Made in our own workshop</h2>
          </div>
          <div className="st-cards">
            {collections.map(({ key, title, text }, i) =>
              <Link key={key} to="/shop" className="st-card" data-up style={{ '--d': i * 120 + 'ms' }}>
                <div className="st-card-media">{photo(key)}</div>
                <div className="st-card-body">
                  <span className="st-num">0{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <span className="st-link">Shop now <span aria-hidden="true">→</span></span>
                </div>
              </Link>)}
          </div>
        </section>
      </main>

      <section className="st-promise" aria-labelledby="st-promise-title">
        <div className="st-promise-inner">
          <div className="st-head light" data-up>
            <p className="st-kicker">The Blumaq promise</p>
            <h2 id="st-promise-title">Value that stays with you</h2>
          </div>
          <div className="st-policies">
            {policies.map(({ key, title, text }, i) => <article key={key} className={'st-policy ' + key} data-up style={{ '--d': i * 120 + 'ms' }}>
              {key !== 'buyback' && <div className="st-policy-media">{photo(key, title)}</div>}
              <div className="st-policy-body">
                <span className="st-num">0{i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>)}
          </div>
        </div>
      </section>

      <section className="st-gallery" aria-labelledby="st-gallery-title">
        <div className="st-head" data-up>
          <p className="st-kicker">Worn &amp; loved</p>
          <h2 id="st-gallery-title">Moments in Blumaq</h2>
        </div>
        <div className="st-grid">
          {Array.from({ length: 6 }, (_, i) => <figure key={i} data-zoom>{photo('gallery' + (i + 1), 'Blumaq Diamonds collection ' + (i + 1))}</figure>)}
        </div>
      </section>

      <section className="st-visit" aria-labelledby="st-visit-title">
        <div data-up>
          <p className="st-kicker">Visit our showroom</p>
          <h2 id="st-visit-title">See the sparkle in person</h2>
          <p>Sit with our family, hold the stones in your hand and design the piece you have always imagined.</p>
        </div>
        <div className="st-visit-cta" data-up style={{ '--d': '120ms' }}>
          <button type="button" className="st-btn" onClick={() => openModal('enquiry')}>Book an appointment</button>
          <a className="st-btn ghost" href={telephoneUrl(t.phone)}>Call {t.phone}</a>
          <Link className="st-link" to="/contact">Directions &amp; store hours <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </div>
    <Footer contact={t} />
  </>;
}
