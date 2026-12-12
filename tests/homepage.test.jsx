import { describe, it, expect, vi } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HeroSlider from '../src/components/home/HeroSlider.jsx';
import StoriesStrip from '../src/components/home/StoriesStrip.jsx';
import BentoGrid from '../src/components/home/BentoGrid.jsx';
import ProductRail from '../src/components/home/ProductRail.jsx';
import PromoDuo from '../src/components/home/PromoDuo.jsx';
import PosterStrip from '../src/components/home/PosterStrip.jsx';
import PromiseBand from '../src/components/home/PromiseBand.jsx';
import PriceGrid from '../src/components/home/PriceGrid.jsx';
import UspCounters from '../src/components/home/UspCounters.jsx';
import FourCs from '../src/components/home/FourCs.jsx';
import ReelsStrip from '../src/components/home/ReelsStrip.jsx';
import StoreBlock from '../src/components/home/StoreBlock.jsx';

vi.mock('../src/api/client', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { success: true, data: [] } })),
  },
}));

const mockCategories = [
  { _id: '1', name: 'Rings', slug: 'rings', productCount: 30 },
  { _id: '2', name: 'Earrings', slug: 'earrings', productCount: 32 },
  { _id: '3', name: 'Jhumkas', slug: 'jhumkas', productCount: 10 },
];

describe('HeroSlider', () => {
  it('renders 3 slides with dots and arrows', () => {
    const { container } = render(
      <MemoryRouter><HeroSlider /></MemoryRouter>,
    );
    expect(container.querySelectorAll('.hslide').length).toBe(3);
    expect(container.querySelectorAll('.hdots button').length).toBe(3);
    expect(container.querySelectorAll('.harr button').length).toBe(2);
  });

  it('shows the first slide as active', () => {
    const { container } = render(
      <MemoryRouter><HeroSlider /></MemoryRouter>,
    );
    expect(container.querySelector('.hslide.on')).toBeInTheDocument();
    expect(screen.getByText(/Brilliance/)).toBeInTheDocument();
  });

  it('clicking next dot changes slide', () => {
    const { container } = render(
      <MemoryRouter><HeroSlider /></MemoryRouter>,
    );
    const dots = container.querySelectorAll('.hdots button');
    fireEvent.click(dots[1]);
    expect(dots[1].classList.contains('on')).toBe(true);
  });
});

describe('StoriesStrip', () => {
  it('renders category stories plus bridal', () => {
    const { container } = render(
      <MemoryRouter><StoriesStrip categories={mockCategories} /></MemoryRouter>,
    );
    const stories = container.querySelectorAll('.story');
    expect(stories.length).toBe(4); // 3 categories + bridal
    expect(screen.getByText('Bridal')).toBeInTheDocument();
  });

  it('returns null with no categories', () => {
    const { container } = render(
      <MemoryRouter><StoriesStrip categories={[]} /></MemoryRouter>,
    );
    expect(container.innerHTML).toBe('');
  });
});

describe('BentoGrid', () => {
  it('renders category tiles', () => {
    const { container } = render(
      <MemoryRouter><BentoGrid categories={mockCategories} /></MemoryRouter>,
    );
    expect(container.querySelectorAll('.bento a').length).toBe(3);
    expect(screen.getByText('Shop by')).toBeInTheDocument();
  });

  it('shows product counts from data', () => {
    render(
      <MemoryRouter><BentoGrid categories={mockCategories} /></MemoryRouter>,
    );
    expect(screen.getByText('30 designs →')).toBeInTheDocument();
    expect(screen.getByText('32 designs →')).toBeInTheDocument();
  });
});

describe('ProductRail', () => {
  it('renders skeleton when loading', () => {
    const { container } = render(
      <MemoryRouter>
        <ProductRail id="test" kick="Test" title="Test" products={[]} loading={true} />
      </MemoryRouter>,
    );
    expect(container.querySelectorAll('.sk').length).toBe(4);
  });

  it('renders products when loaded', () => {
    const products = [
      { _id: '1', sku: 'BD-R01', name: 'Test Ring', pricePaise: 4522400, tags: ['Bestseller'], images: [] },
    ];
    const { container } = render(
      <MemoryRouter>
        <ProductRail id="test" kick="Trending" title="Test" products={products} loading={false} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Test Ring')).toBeInTheDocument();
    expect(container.querySelectorAll('.rarr button').length).toBe(2);
  });
});

describe('PromoDuo', () => {
  it('renders two promo banners', () => {
    const { container } = render(
      <MemoryRouter><PromoDuo /></MemoryRouter>,
    );
    expect(container.querySelectorAll('.pb').length).toBe(2);
    expect(screen.getByText('Bridal 2026')).toBeInTheDocument();
    expect(screen.getByText('Dosham-free')).toBeInTheDocument();
  });
});

describe('PosterStrip', () => {
  it('renders the seven reference collections', () => {
    const { container } = render(
      <MemoryRouter><PosterStrip /></MemoryRouter>,
    );
    expect(container.querySelectorAll('.poster').length).toBe(7);
    expect(screen.getByText('The wedding vault')).toBeInTheDocument();
  });

  it('advances every five seconds and lets shoppers pause and resume', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(<MemoryRouter><PosterStrip /></MemoryRouter>);
      act(() => vi.advanceTimersByTime(4999));
      expect(screen.getByRole('heading', { name: 'The wedding vault' })).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));
      expect(screen.getByRole('heading', { name: 'Office to evening' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Pause carousel' }));
      act(() => vi.advanceTimersByTime(5000));
      expect(screen.getByRole('heading', { name: 'Office to evening' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Play carousel' }));
      act(() => vi.advanceTimersByTime(5000));
      expect(screen.getByRole('heading', { name: 'Diamond jhumkas' })).toBeInTheDocument();
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('PromiseBand', () => {
  it('renders promise section with 4 points', () => {
    const { container } = render(
      <MemoryRouter><PromiseBand /></MemoryRouter>,
    );
    expect(container.querySelector('.band')).toBeInTheDocument();
    expect(container.querySelectorAll('.pts > div').length).toBe(4);
    expect(screen.getByText('IGI certified')).toBeInTheDocument();
  });
});

describe('PriceGrid', () => {
  it('renders 5 price range links', () => {
    const { container } = render(
      <MemoryRouter><PriceGrid /></MemoryRouter>,
    );
    expect(container.querySelectorAll('.prices a').length).toBe(5);
    expect(screen.getByText('Shop by')).toBeInTheDocument();
  });
});

describe('UspCounters', () => {
  it('renders 4 USP items', () => {
    const { container } = render(<UspCounters />);
    expect(container.querySelectorAll('.usp > div').length).toBe(4);
    expect(screen.getByText('IGI certified diamonds')).toBeInTheDocument();
    expect(screen.getByText('Easy returns')).toBeInTheDocument();
  });
});

describe('FourCs', () => {
  it('renders 4 image cards', () => {
    const { container } = render(
      <MemoryRouter><FourCs cards={['cut', 'colour', 'clarity', 'carat'].map((label) => ({ label, image: label }))} /></MemoryRouter>,
    );
    expect(container.querySelectorAll('.know a').length).toBe(4);
    expect(screen.getByText('Know your diamond')).toBeInTheDocument();
  });
});

describe('ReelsStrip', () => {
  it('renders 6 reel videos', () => {
    const { container } = render(
      <MemoryRouter><ReelsStrip videos={Array.from({ length: 6 }, (_, i) => ({ _id: String(i), video: `video-${i}`, poster: `poster-${i}`, caption: i === 0 ? 'The Blumaq sparkle' : `Reel ${i}` }))} /></MemoryRouter>,
    );
    expect(container.querySelectorAll('.reel').length).toBe(6);
    expect(container.querySelectorAll('video').length).toBe(6);
    expect(screen.getByText('The Blumaq sparkle')).toBeInTheDocument();
  });
});

describe('StoreBlock', () => {
  it('renders store info with quick action grid', () => {
    const { container } = render(
      <MemoryRouter><StoreBlock /></MemoryRouter>,
    );
    expect(container.querySelector('.store')).toBeInTheDocument();
    expect(container.querySelectorAll('.qgrid a').length).toBe(4);
    expect(screen.getByText('Blumaq Diamonds, Anna Nagar')).toBeInTheDocument();
  });
});
