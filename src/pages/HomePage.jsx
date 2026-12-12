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
import PriceGrid from '@/components/home/PriceGrid';
import RecommendedFeed from '@/components/home/RecommendedFeed';
import UspCounters from '@/components/home/UspCounters';
import FourCs from '@/components/home/FourCs';
import ReelsStrip from '@/components/home/ReelsStrip';
import StoreBlock from '@/components/home/StoreBlock';
import { homepageCategories as filterHomepageCategories } from '@/utils/categoryVisibility';

export default function HomePage() {
  const { categories, settings } = useSiteData();
  const homepageCategories = filterHomepageCategories(categories);
  const { trending, gifts, loading } = useHomepageData();
  const section = (key) => settings?.sections?.find((item) => item.key === key);
  const brandVideo = section('brand_video')?.videos?.[0];
  const bridalReel = section('reels')?.videos?.find(({ video }) => video?.filename === 'reel-bridal.mp4');
  useGsapAnimations({ loading, settings, categories });

  return (
    <main>
      <HeroSlider banners={settings?.banners} />
      <StoriesStrip categories={homepageCategories} bridalImage={section('stories')?.media?.bridal} />
      <PosterStrip media={section('posters')?.media} />
      <BrandVideo video={brandVideo?.video || bridalReel?.video} poster={brandVideo?.poster || (!brandVideo && bridalReel?.poster)} />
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
      <PromoDuo media={section('promo_duo')?.media} />
      <PromiseCards />
      <PromiseBand media={section('promise_band')?.media} />
      <PriceGrid />
      <ProductRail
        id="gifts"
        kick="Gifts they will treasure"
        title="Gifts <em>under ₹40K</em>"
        viewAllHref="/shop?price=u25"
        viewAllText="View all"
        products={gifts}
        loading={loading}
      />
      <RecommendedFeed categories={homepageCategories} />
      <UspCounters />
      <FourCs cards={section('know_4cs')?.items} />
      <ReelsStrip videos={section('reels')?.videos} />
      <StoreBlock media={section('store_block')?.media} />
    </main>
  );
}
