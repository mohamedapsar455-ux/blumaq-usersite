import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronUp, Mail, MapPin, MessageCircle, Phone, ShoppingCart, User } from 'lucide-react';
import api from '@/api/client';
import useSiteData from '@/hooks/useSiteData';
import useUiStore from '@/stores/uiStore';
import Modal from '@/components/ui/Modal';
import Toast from '@/components/ui/Toast';
import MediaImage from '@/components/ui/MediaImage';
import './StoryPage.css';

function Collection({ title, description, ring }) {
  return <article>
    <svg width="72" height="72" viewBox="0 0 80 80" fill="none" stroke="#ffad42" strokeWidth="2.7" aria-hidden="true">
      {ring ? <>
        <circle cx="40" cy="51" r="25"/><circle cx="40" cy="51" r="19"/>
        <path d="M36 26 25 10 31 3H49L55 10 44 26M25 10H55M31 3 40 26 49 3M36 10 40 3 44 10M9 10H18M10 3 18 6M10 17 18 14M62 10H71M62 6 70 3M62 14 70 17"/>
      </> : <>
        <ellipse cx="40" cy="6" rx="13" ry="4"/>
        <path d="M27 6Q23 19 7 23Q13 58 40 65Q67 58 73 23Q57 19 53 6M32 62V71M48 62V71M18 18Q40 45 62 18"/>
        <ellipse cx="40" cy="73" rx="21" ry="4"/>
        {[20,26,33,40,47,54,60].map(x=><circle key={x} cx={x} cy={33-(x-40)**2/32} r="3.5" fill="black"/>)}
      </>}
    </svg>
    <h3>{title}</h3><p>{description}</p>
  </article>;
}

export default function StoryPage() {
  const [story, setStory] = useState(null);
  const [failed, setFailed] = useState(false);
  const [sticky, setSticky] = useState(false);
  const { rates } = useSiteData();
  const openModal = useUiStore(s => s.openModal);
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
    function scroll() { setSticky(window.scrollY > 60); }
    load();
    window.addEventListener('focus', load);
    window.addEventListener('scroll', scroll);
    return () => {
      request.abort();
      window.removeEventListener('focus', load);
      window.removeEventListener('scroll', scroll);
    };
  }, []);
  if (!story) return <main role="status">{failed ? <>Our story could not load. <button onClick={() => window.location.reload()}>Retry</button> <Link to="/">Home</Link></> : 'Loading our story…'}</main>;
  const { text: t, images } = story;
  function photo(key, alt = '') {
    return <MediaImage key={key} asset={images[key]} variant="l" fallback={'/assets/story/' + key + '.webp'} alt={alt} loading={key === 'banner' ? 'eager' : 'lazy'}/>;
  }
  const phones = <><a href={'tel:' + t.phone}>{t.phone}</a>{' '}<a href={'tel:' + t.secondPhone}>{t.secondPhone}</a></>;
  return <><div className="our-story">
    <header>
      {photo('banner')}
      <div className="story-tools">
        <span>{rates?.gold22 && rates?.gold18 ? 'Gold Rate : 22K : ' + rates.gold22 + ' | 18K : ' + rates.gold18 : ''}</span>
        <Link to="/cart"><ShoppingCart size={16}/> Cart</Link>
        <button onClick={() => openModal('login')}><User size={16}/> Login</button>
        <span><Phone size={16}/> {phones}</span>
      </div>
      <nav className={sticky ? 'story-fixed' : ''}>
        <Link to="/">Home</Link><a href="#about">About Us</a>
        <Link to="/"><img src="/assets/img/logo-white.png" alt="Blumaq Diamonds"/></Link>
        <Link to="/shop">Shop</Link><Link to="/contact">Contact Us</Link>
      </nav>
    </header>
    <main>
      <h1>{t.welcome}</h1>
      <section id="about">
        <div className="story-mosaic">
          <Collection ring title={t.ringTitle} description={t.ringText}/>
          {photo('rings',t.ringTitle)}{photo('wedding',t.weddingTitle)}
          <Collection title={t.weddingTitle} description={t.weddingText}/>
        </div>
        <div className="story-copy">
          <h2>{t.aboutTitle}</h2>
          <p>{t.aboutText.split('**').map((text,i) => i%2 ? <strong key={i}>{text}</strong> : text)}</p>
        </div>
      </section>
      <section className="story-policies">
        <div>{photo('gold',t.goldTitle)}<h3>{t.goldTitle}</h3><p>{t.goldText}</p></div>
        <div><h3>{t.buybackTitle}</h3><p>{t.buybackText}</p>{photo('solitaire',t.solitaireTitle)}<h3>{t.solitaireTitle}</h3><p>{t.solitaireText}</p></div>
      </section>
    </main>
    <div className="story-strip">{Array.from({length:6}, (_,i)=>photo('gallery'+(i+1),'Blumaq Diamonds collection '+(i+1)))}</div>
    <footer>
      {photo('pattern')}
      <div><MapPin/><h3>{t.addressTitle}</h3>{t.address}</div>
      <div><Phone/><h3>{t.phoneTitle}</h3>{phones}</div>
      <div><Mail/><h3>{t.emailTitle}</h3><a href={'mailto:'+t.email}>{t.email}</a></div>
    </footer>
    <aside>
      <a aria-label="WhatsApp" href={'https://wa.me/'+t.phone.replace(/\D/g,'')}><MessageCircle/></a>
      <a aria-label="Call" href={'tel:'+t.phone}><Phone/></a>
    </aside>
    {sticky && <button className="story-up" aria-label="Back to top" onClick={()=>window.scrollTo(0,0)}><ChevronUp/></button>}
    </div><Modal/><Toast/></>;
}
