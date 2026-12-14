import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import DefaultLayout from '../src/components/layout/DefaultLayout.jsx';
import Footer from '../src/components/layout/Footer.jsx';
import StoryPage from '../src/pages/StoryPage.jsx';
import api from '../src/api/client.js';

vi.mock('../src/api/client.js', () => ({ default: { get: vi.fn() } }));
vi.mock('../src/hooks/useSiteData.js', () => ({ default: () => ({ rates: { gold22: 13000, gold18: 10500 }, categories: [], announcements: [], settings: null }) }));
vi.mock('../src/hooks/useLenis.js', () => ({ default: () => {} }));
vi.mock('../src/hooks/useScrollReveal.js', () => ({ default: () => {} }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: { refresh: vi.fn() } }));
vi.mock('../src/stores/uiStore.js', () => ({
  default: selector => selector({ openModal() {}, showToast() {} }),
}));
vi.mock('../src/components/ui/Modal.jsx', () => ({ default: () => null }));
vi.mock('../src/components/ui/Toast.jsx', () => ({ default: () => null }));

const story = {
  text: {
    welcome: 'A story edited in Admin',
    ringTitle: 'Admin rings',
    ringText: 'Ring section copy.',
    weddingTitle: 'Wedding collection',
    weddingText: 'Wedding section copy.',
    aboutTitle: 'About the house',
    aboutText: 'Crafted by our family.',
    buybackTitle: 'Buy-back',
    buybackText: 'Buy-back copy.',
    goldTitle: 'Gold exchange',
    goldText: 'Gold copy.',
    solitaireTitle: 'Solitaire',
    solitaireText: 'Solitaire copy.',
    addressTitle: 'Office address',
    address: 'Madurai',
    phoneTitle: 'Phone',
    phone: '+91-8807360600',
    secondPhone: '+91-9791200916',
    emailTitle: 'Email',
    email: 'hello@example.test',
  },
  images: {
    banner: null,
    rings: 'rings-asset',
    wedding: null,
    gold: null,
    solitaire: null,
    pattern: null,
    gallery1: null,
    gallery2: null,
    gallery3: null,
    gallery4: null,
    gallery5: null,
    gallery6: null,
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  api.get.mockResolvedValue({ data: { success: true, data: story } });
});

afterEach(() => vi.restoreAllMocks());

describe('Our Story page', () => {
  it('opens from the footer and renders admin-managed text and GridFS images', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Footer />} />
          <Route element={<DefaultLayout showSeo={false} showFooter={false} />}>
            <Route path="/our-story" element={<StoryPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Our Story' }));

    expect(await screen.findByRole('heading', { name: 'A story edited in Admin' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'About the house' })).toBeInTheDocument();
    expect(screen.getByText('Crafted by our family.')).toBeInTheDocument();
    expect(screen.getByAltText('Admin rings').getAttribute('src')).toMatch(/\/api\/assets\/rings-asset\/l$/);
    expect(document.querySelector('.hdr')).toBeInTheDocument();
    expect(document.querySelectorAll('.ftr')).toHaveLength(1);
    expect(screen.getByText('Madurai')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /hello@example.test/ })).toHaveAttribute('href', 'mailto:hello@example.test');
    expect(api.get).toHaveBeenCalledWith(
      '/homepage/our-story',
      expect.objectContaining({ signal: expect.any(Object) }),
    );
  });
});
