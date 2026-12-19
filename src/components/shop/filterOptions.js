export const PRICE_RANGES = [
  { key: 'u25', label: 'Under ₹25,000' },
  { key: '25-50', label: '₹25,000 – ₹50,000' },
  { key: '50-1l', label: '₹50,000 – ₹1 Lakh' },
  { key: '1l-2l', label: '₹1 – 2 Lakh' },
  { key: '2l', label: 'Above ₹2 Lakh' },
];

// Gold purity and metal type filters; the backend matches products by the karats and metal types they can be
// ordered in. Choosing a karat and a type shows products that match both.
export const METALS = ['18KT', '22KT', 'Yellow Gold', 'Rose Gold', 'White Gold'];
export const TAGS = ['Bestseller', 'New', 'Bridal', 'Signature', 'Gift', 'For Him'];

// Tags the admin switched on for the header and shop ("Show in header & shop"), in admin order; empty tags are hidden.
export const featuredTags = (tags = []) => tags.filter((tag) => tag?.name && tag.showInNav && tag.productCount !== 0);
export const tagHref = (name) => `/shop?tag=${encodeURIComponent(name)}`;
