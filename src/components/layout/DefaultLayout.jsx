import { Outlet, useLocation } from 'react-router-dom';
import AnnouncementBar from './AnnouncementBar';
import Header from './Header';
import Footer from './Footer';
import MobileBottomNav from './MobileBottomNav';
import WhatsAppFAB from './WhatsAppFAB';
import BackToTop from './BackToTop';
import SeoSection from './SeoSection';
import Toast from '@/components/ui/Toast';
import Modal from '@/components/ui/Modal';
import useSiteData from '@/hooks/useSiteData';
import useLenis from '@/hooks/useLenis';
import useScrollReveal from '@/hooks/useScrollReveal';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect } from 'react';

export default function DefaultLayout({ showSeo = true, showFooter = true } = {}) {
  const { categories, rates, announcements, settings } = useSiteData();
  const location = useLocation();
  useLenis();
  useScrollReveal({ pathname: location.pathname, search: location.search });

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [location.pathname, location.search]);

  const goldRate = rates?.gold22 && rates?.gold18
    ? `<b>Today’s 22K gold rate</b> ₹${rates.gold22.toLocaleString('en-IN')}/g · 18K ₹${rates.gold18.toLocaleString('en-IN')}/g`
    : null;
  const promoItems = announcements.length > 0
    ? announcements
    : [
        '100% <b>IGI certified</b> · Dosham-free natural diamonds',
        'Free <b>try-at-home</b> in Madurai · Free insured shipping across India',
      ];

  return (
    <>
      <AnnouncementBar items={goldRate ? [goldRate, ...promoItems] : promoItems} />
      <Header categories={categories} rates={rates} media={settings?.sections?.find((section) => section.key === 'promo_strip')?.media} />
      <Outlet context={{ settings }} />
      {showSeo && <SeoSection />}
      {showFooter && <Footer settings={settings} />}
      <MobileBottomNav />
      <WhatsAppFAB />
      <BackToTop />
      <Toast />
      <Modal />
    </>
  );
}
