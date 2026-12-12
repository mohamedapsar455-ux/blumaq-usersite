import CustomerFaq from '@/components/home/CustomerFaq';
import useSiteData from '@/hooks/useSiteData';

export default function FaqPage() {
  const { settings } = useSiteData();
  const content = settings?.sections?.find(({ key }) => key === 'customer_content');
  return <main><CustomerFaq items={content?.items} full /></main>;
}
