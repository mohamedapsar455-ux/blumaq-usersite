import useSiteData from '@/hooks/useSiteData';
import useHomepageData from '@/hooks/useHomepageData';
import useGsapAnimations from '@/hooks/useGsapAnimations';
import HeroSlider from '@/components/home/HeroSlider';
import OfferPopup from '@/components/home/OfferPopup';
import StoriesStrip from '@/components/home/StoriesStrip';
import BentoGrid from '@/components/home/BentoGrid';
import TagCollections from '@/components/home/TagCollections';
import ProductRail from '@/components/home/ProductRail';
import PromoDuo from '@/components/home/PromoDuo';
import PosterStrip from '@/components/home/PosterStrip';
import CustomJewelleryPromo from '@/components/home/CustomJewelleryPromo';
import BrandVideo from '@/components/home/BrandVideo';
import PromiseBand from '@/components/home/PromiseBand';
import FourCs from '@/components/home/FourCs';
import ReelsStrip from '@/components/home/ReelsStrip';
import CustomerReviews from '@/components/home/CustomerReviews';
import CustomerFaq from '@/components/home/CustomerFaq';
import StoreBlock from '@/components/home/StoreBlock';
import { homepageCategories as filterHomepageCategories } from '@/utils/categoryVisibility';

export default function HomePage() {
  const { categories, tags = [], settings } = useSiteData();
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
      <OfferPopup config={settings?.offerPopup} />
      <StoriesStrip categories={homepageCategories} bridalImage={section('stories')?.media?.bridal} />
      <PosterStrip media={section('posters')?.media} items={section('posters')?.items} />
      <CustomJewelleryPromo fallbackMedia={section('posters')?.media} />
      <ReelsStrip icon={section('promo_strip')?.media?.reelIcon} videos={customerContent?.videos || section('reels')?.videos} instagramUrl={customerContent?.rule?.instagramUrl} heading={customerContent?.reelsHeading} description={customerContent?.reelsDescription} />
      <BentoGrid categories={homepageCategories} items={section('bento')?.items} />
      <TagCollections tags={tags} homeOnly posterMedia={section('posters')?.media} kicker="Collections" />
      <ProductRail
        id="trend"
        kick="Trending now"
        title="Bestsellers &amp; <em>new arrivals</em>"
        viewAllHref="/shop?tag=Bestseller"
        viewAllText="View all"
        products={trending}
        loading={loading}
      />
      <BrandVideo video={brandVideo?.video || bridalReel?.video} poster={section('brand_video')?.media?.cover || brandVideo?.poster || (!brandVideo && bridalReel?.poster)} />
      <PromoDuo media={section('promo_duo')?.media} />
      <PromiseBand media={section('promise_band')?.media} />
      <FourCs media={section('know_4cs')?.media} cards={section('know_4cs')?.items} />
      <CustomerReviews summary={settings?.reviewSummary} links={customerContent?.rule} />
      <CustomerFaq items={customerContent?.items} />
      <StoreBlock media={section('store_block')?.media} />
    </main>
  );
}
