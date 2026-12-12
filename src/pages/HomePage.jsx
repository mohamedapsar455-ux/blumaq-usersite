import useSiteData from '@/hooks/useSiteData';
import useHomepageData from '@/hooks/useHomepageData';
import useGsapAnimations from '@/hooks/useGsapAnimations';
import HeroSlider from '@/components/home/HeroSlider';
import StoriesStrip from '@/components/home/StoriesStrip';
import BentoGrid from '@/components/home/BentoGrid';
import ProductRail from '@/components/home/ProductRail';
import PromoDuo from '@/components/home/PromoDuo';
import PosterStrip from '@/components/home/PosterStrip';
import PromiseBand from '@/components/home/PromiseBand';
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
  useGsapAnimations({ loading, settings, categories });

  return (
    <main>
      <HeroSlider banners={settings?.banners} />
      <StoriesStrip categories={homepageCategories} bridalImage={section('stories')?.media?.bridal} />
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
      <PosterStrip media={section('posters')?.media} />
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
