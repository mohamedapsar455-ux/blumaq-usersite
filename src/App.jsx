import PolicyPage from '@/pages/PolicyPage';
import BlogListPage from '@/pages/BlogListPage';
import BlogPostPage from '@/pages/BlogPostPage';
import { POLICY_PAGES } from '@/utils/policyPages';
import StoryPage from './pages/StoryPage';
import { Routes, Route } from 'react-router-dom';
import DefaultLayout from '@/components/layout/DefaultLayout';
import CartLayout from '@/components/layout/CartLayout';
import HomePage from '@/pages/HomePage';
import ShopPage from '@/pages/ShopPage';
import CategoryPage from '@/pages/CategoryPage';
import ProductPage from '@/pages/ProductPage';
import SearchPage from '@/pages/SearchPage';
import CartPage from '@/pages/CartPage';
import ContactPage from '@/pages/ContactPage';
import FaqPage from '@/pages/FaqPage';
import NotFoundPage from '@/pages/NotFoundPage';
import AccountPage from '@/pages/AccountPage';

export default function App() {
  return (
    <Routes>
      {/* Our Story uses the shared header and controls, with its own shared-style footer. */}
      <Route element={<DefaultLayout showSeo={false} showFooter={false} />}>
        <Route path="/our-story" element={<StoryPage />} />
        <Route path="/best-diamond-jewellery-shop-in-madurai" element={<StoryPage />} />
      </Route>
      <Route element={<DefaultLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/shop.html" element={<ShopPage />} />
        <Route path="/categories" element={<CategoryPage />} />
        <Route path="/category.html" element={<CategoryPage />} />
        <Route path="/category/:slug" element={<ShopPage />} />
        <Route path="/product/:code" element={<ProductPage />} />
        <Route path="/product.html" element={<ProductPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/search.html" element={<SearchPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/contact.html" element={<ContactPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/faq.html" element={<FaqPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/blogs" element={<BlogListPage />} />
        <Route path="/blog" element={<BlogListPage />} />
        <Route path="/blogs/:slug" element={<BlogPostPage />} />
        {Object.keys(POLICY_PAGES).map((path) => <Route key={path} path={path} element={<PolicyPage key={path} path={path} />} />)}
        <Route path="/index.html" element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Cart with checkout header (no main header/footer) */}
      <Route element={<CartLayout />}>
        <Route path="/cart" element={<CartPage />} />
        <Route path="/cart.html" element={<CartPage />} />
      </Route>
    </Routes>
  );
}
