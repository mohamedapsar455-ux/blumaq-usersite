import useSiteData from '@/hooks/useSiteData';
import useHomepageData from '@/hooks/useHomepageData';
import useGsapAnimations from '@/hooks/useGsapAnimations';
import HeroSlider from '@/components/home/HeroSlider';
import StoriesStrip from '@/components/home/StoriesStrip';
import BentoGrid from '@/components/home/BentoGrid';
import ProductRail from '@/components/home/ProductRail';
import PromoDuo from '@/components/home/PromoDuo';
import PosterStrip from '@/components/home/PosterStrip';
import BrandVideo from '@/components/home/BrandVideo';
import PromiseBand from '@/components/home/PromiseBand';
import PromiseCards from '@/components/home/PromiseCards';
import FourCs from '@/components/home/FourCs';
import ReelsStrip from '@/components/home/ReelsStrip';
import CustomerReviews from '@/components/home/CustomerReviews';
import CustomerFaq from '@/components/home/CustomerFaq';
import StoreBlock from '@/components/home/StoreBlock';
import { homepageCategories as filterHomepageCategories } from '@/utils/categoryVisibility';

export default function HomePage() {
  const { categories, settings } = useSiteData();
  const homepageCategories = filterHomepageCategories(categories);
  const { trending, loading } = useHomepageData();
  const section = (key) => settings?.sections?.find((item) => item.key === key);
  const brandVideo = section('brand_video')?.videos?.[0];
  const customerContent = section('customer_content');
  const bridalReel = section('reels')?.videos?.find(({ video }) => video?.filename === 'reel-bridal.mp4');
  useGsapAnimations({ loading, settings, categories });

  return (
    <main>
      <HeroSlider banners={settings?.banners} />
      <StoriesStrip categories={homepageCategories} bridalImage={section('stories')?.media?.bridal} />
      <PosterStrip media={section('posters')?.media} />
      <BentoGrid categories={homepageCategories} items={section('bento')?.items} />
      <ProductRail
        id="trend"
        kick="Trending now"
        title="Bestsellers &amp; <em>new arrivals</em>"
        viewAllHref="/shop?tag=Bestseller"
        viewAllText="View all"
        products={trending}
        loading={loading}
      />
      <PromiseCards />
      <BrandVideo video={brandVideo?.video || bridalReel?.video} poster={brandVideo?.poster || (!brandVideo && bridalReel?.poster)} />
      <PromoDuo media={section('promo_duo')?.media} />
      <PromiseBand media={section('promise_band')?.media} />
      <FourCs cards={section('know_4cs')?.items} />
      <CustomerReviews links={customerContent?.rule} />
      <ReelsStrip videos={customerContent?.videos || section('reels')?.videos} instagramUrl={customerContent?.rule?.instagramUrl} />
      <CustomerFaq items={customerContent?.items} />
      <StoreBlock media={section('store_block')?.media} />
    </main>
  );
}
