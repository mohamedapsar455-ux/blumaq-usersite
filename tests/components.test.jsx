import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Icon } from '../src/components/icons/Icons.jsx';
import AnnouncementBar from '../src/components/layout/AnnouncementBar.jsx';
import RollingGoldRates from '../src/components/layout/RollingGoldRates.jsx';
import Footer from '../src/components/layout/Footer.jsx';
import MobileBottomNav from '../src/components/layout/MobileBottomNav.jsx';
import CheckoutHeader from '../src/components/layout/CheckoutHeader.jsx';
import SeoSection from '../src/components/layout/SeoSection.jsx';
import Breadcrumb from '../src/components/ui/Breadcrumb.jsx';
import SortDropdown from '../src/components/ui/SortDropdown.jsx';
import EmptyState from '../src/components/ui/EmptyState.jsx';
import ErrorState from '../src/components/ui/ErrorState.jsx';
import LoadingState from '../src/components/ui/LoadingState.jsx';
import MediaImage from '../src/components/ui/MediaImage.jsx';
import ProductCard from '../src/components/ui/ProductCard.jsx';
import { assetUrl, staticProductImage } from '../src/utils/assets.js';

describe('MediaImage', () => {
  it('uses a matching bundled original and thumbnail but keeps replaced assets on the API', () => {
    const file = '/assets/p/BD-R01-1-l.webp';
    const checksum = createHash('sha256').update(readFileSync('public' + file)).digest('hex');
    const asset = { _id: 'test', filename: 'bd-r01-1-l.webp', checksum };
    expect(assetUrl(asset, 'l')).toBe(file);
    expect(assetUrl(asset, 's')).toBe('/assets/p/BD-R01-1-s.webp');
    expect(assetUrl({ ...asset, checksum: 'changed' }, 's')).toContain('/api/assets/test/s');
  });

  it('uses its local fallback when a remote asset fails', () => {
    const { container } = render(<MediaImage asset="missing-asset-id" fallback="/assets/c/dia-1.webp" />);
    const image = container.querySelector('img');
    expect(image.src).toContain('/api/assets/missing-asset-id');

    fireEvent.error(image);

    expect(image.src).toContain('/assets/c/dia-1.webp');
  });

  it('builds a safe bundled product image path from a SKU', () => {
    expect(staticProductImage('BD-R07', 's')).toBe('/assets/p/BD-R07-1-s.webp');
    expect(staticProductImage('../secrets', 's')).toBe('');
  });
});

describe('ProductCard images', () => {
  it('prioritizes the first listing image and waits for a desktop hover before loading the alternate', () => {
    const matchMedia = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
    try {
      const { container } = render(
        <MemoryRouter>
          <ProductCard product={{ sku: 'fixture', name: 'Fixture ring', images: ['primary', 'alternate'] }} eagerImage />
        </MemoryRouter>,
      );
      const primary = screen.getByRole('img', { name: 'Fixture ring' });
      expect(primary).toHaveAttribute('loading', 'eager');
      expect(primary).toHaveAttribute('fetchpriority', 'high');
      expect(container.querySelector('.b')).toBeNull();

      const card = screen.getByRole('article');
      fireEvent.pointerOver(card, { pointerType: 'touch' });
      expect(container.querySelector('.b')).toBeNull();
      fireEvent.pointerOver(card, { pointerType: 'mouse' });
      const alternate = container.querySelector('img.b');
      expect(alternate).toHaveAttribute('src', expect.stringContaining('/api/assets/alternate/s'));
      expect(primary.parentElement).not.toHaveClass('has-hover-image');
      fireEvent.load(alternate);
      expect(primary.parentElement).toHaveClass('has-hover-image');
    } finally {
      matchMedia.mockRestore();
    }
  });
});

describe('Icon component', () => {
  it('renders an SVG with the correct icon path', () => {
    const { container } = render(<Icon name="heart" />);
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg.classList.contains('i')).toBe(true);
    expect(svg.innerHTML).toContain('M12 20.5');
  });

  it('applies className prop', () => {
    const { container } = render(<Icon name="search" className="s" />);
    const svg = container.querySelector('svg');
    expect(svg.classList.contains('s')).toBe(true);
  });

  it('returns null for unknown icon', () => {
    const { container } = render(<Icon name="nonexistent" />);
    expect(container.innerHTML).toBe('');
  });
});

describe('AnnouncementBar', () => {
  it('renders promo items', () => {
    const items = ['<b>Gold rate</b> ₹12,540/g', 'Free shipping'];
    const { container } = render(<AnnouncementBar items={items} />);
    expect(container.querySelector('.promo')).toBeInTheDocument();
    expect(container.querySelectorAll('.pi').length).toBe(2);
  });

  it('returns null with no items', () => {
    const { container } = render(<AnnouncementBar items={[]} />);
    expect(container.innerHTML).toBe('');
  });
});

describe('Footer', () => {
  it('renders footer columns', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    expect(screen.getByText('Shop')).toBeInTheDocument();
    expect(screen.getByText('Collections')).toBeInTheDocument();
    expect(screen.getByText('Help')).toBeInTheDocument();
    expect(screen.getByText('Our promise')).toBeInTheDocument();
  });

  it('renders payment methods', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    expect(screen.getByText('UPI')).toBeInTheDocument();
    expect(screen.getByText('VISA')).toBeInTheDocument();
  });
});

describe('MobileBottomNav', () => {
  it('renders 4 navigation items', () => {
    render(
      <MemoryRouter>
        <MobileBottomNav />
      </MemoryRouter>,
    );
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Shop')).toBeInTheDocument();
    expect(screen.getByText('Search')).toBeInTheDocument();
    expect(screen.getByText('Category')).toBeInTheDocument();
  });
});

describe('CheckoutHeader', () => {
  it('renders checkout steps', () => {
    render(
      <MemoryRouter>
        <CheckoutHeader step={0} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Cart')).toBeInTheDocument();
    expect(screen.getByText('Delivery')).toBeInTheDocument();
    expect(screen.getByText('Place order')).toBeInTheDocument();
    expect(screen.getByText('No payment collected')).toBeInTheDocument();
  });
});

describe('SeoSection', () => {
  it('renders SEO links', () => {
    render(
      <MemoryRouter>
        <SeoSection />
      </MemoryRouter>,
    );
    expect(screen.getByText('Diamond jewellery in Madurai')).toBeInTheDocument();
    expect(screen.getByText('About Blumaq Diamonds')).toBeInTheDocument();
  });
});

describe('Breadcrumb', () => {
  it('renders breadcrumb trail', () => {
    render(
      <MemoryRouter>
        <Breadcrumb items={[{ label: 'Shop', to: '/shop' }, { label: 'Rings' }]} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Shop')).toBeInTheDocument();
    expect(screen.getByText('Rings')).toBeInTheDocument();
  });
});

describe('SortDropdown', () => {
  it('renders sort options', () => {
    const onChange = vi.fn();
    render(<SortDropdown value="pop" onChange={onChange} />);
    expect(screen.getByText('Featured')).toBeInTheDocument();
    expect(screen.getByText('Price: low to high')).toBeInTheDocument();
  });

  it('calls onChange', () => {
    const onChange = vi.fn();
    render(<SortDropdown value="pop" onChange={onChange} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'lo' } });
    expect(onChange).toHaveBeenCalledWith('lo');
  });
});

describe('State components', () => {
  it('EmptyState renders message', () => {
    render(
      <MemoryRouter>
        <EmptyState title="No results" message="Try a different search" />
      </MemoryRouter>,
    );
    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('ErrorState renders with retry', () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Network error" onRetry={onRetry} />);
    expect(screen.getByText('Network error')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Try again'));
    expect(onRetry).toHaveBeenCalled();
  });

  it('shows dated 18K and 22K rates with rolling number columns', () => {
    const { container } = render(<AnnouncementBar items={[]} rates={{
      gold18: 10265, gold22: 12540, gold18Date: '03 Dec', gold22Date: '03 Dec',
    }} />);
    expect(screen.getByText('Gold 18K')).toBeInTheDocument();
    expect(screen.getByText('Gold 22K')).toBeInTheDocument();
    expect(screen.getAllByText(/03 Dec/)).toHaveLength(2);
    expect(container.querySelectorAll('.rolling-digit-strip').length).toBeGreaterThan(8);
  });

  it('duplicates the rate line for continuous scrolling only when it overflows', async () => {
    const clientWidth = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function () {
      return this.classList?.contains('rolling-gold-rates') ? 180 : 0;
    });
    const scrollWidth = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function () {
      return this.classList?.contains('rolling-gold-set') ? 360 : 0;
    });

    try {
      const { container } = render(<RollingGoldRates rates={{
        gold18: 10265, gold22: 12540, gold18Date: '03 Dec', gold22Date: '03 Dec',
      }} />);

      await waitFor(() => {
        expect(container.querySelector('.rolling-gold-rates')).toHaveClass('is-overflowing');
      });
      expect(container.querySelectorAll('.rolling-gold-set')).toHaveLength(2);
      expect(container.querySelector('.rolling-gold-rates')).toHaveAttribute('tabindex', '0');
    } finally {
      clientWidth.mockRestore();
      scrollWidth.mockRestore();
    }
  });

  it('LoadingState renders skeleton cards', () => {
    const { container } = render(<LoadingState count={3} />);
    expect(container.querySelectorAll('.sk').length).toBe(3);
  });
});
