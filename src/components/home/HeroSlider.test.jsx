import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HeroSlider from './HeroSlider.jsx';

vi.mock('@/stores/uiStore', () => ({
  default: (selector) => selector({ openModal: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HeroSlider', () => {
  it('renders admin banners as image only, without copy or CTA buttons', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    const { container } = render(
      <MemoryRouter>
        <HeroSlider banners={[{
          _id: 'hero-live',
          displayOrder: 0,
          smallTitle: 'Old small title',
          bigTitle: 'Old big title',
          description: 'Old description',
          image: { _id: 'desktop-image', width: 2000, height: 500 },
          button1: { name: 'Old button', link: '/shop' },
          layout: { theme: 'photo', objectPosition: '65% 35%' },
        }]} />
      </MemoryRouter>,
    );

    expect(container.querySelector('.hslide .tx')).toBeNull();
    expect(screen.queryByText('Old small title')).toBeNull();
    expect(screen.queryByText('Old description')).toBeNull();
    expect(screen.queryByRole('link', { name: /Old button/ })).toBeNull();
    const image = container.querySelector('.hslide.image-only .bg img');
    expect(image?.getAttribute('src')).toContain('/assets/desktop-image/original');
    expect(image?.style.objectPosition).toBe('65% 35%');
    expect(container.querySelector('.hs.image-only')?.style.getPropertyValue('--hero-banner-height')).toBe('25.000vw');
    expect(container.querySelectorAll('.hdots button')).toHaveLength(1);
  });

  it('uses the single banner image on small screens too', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    const { container } = render(
      <MemoryRouter>
        <HeroSlider banners={[{ _id: 'hero-live', image: { _id: 'desktop-image' }, mobileImage: { _id: 'mobile-image' } }]} />
      </MemoryRouter>,
    );
    expect(container.querySelector('.hslide .bg img')?.getAttribute('src')).toContain('/assets/desktop-image/l');
  });

  it('links the banner to its redirect location', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    const { container } = render(
      <MemoryRouter>
        <HeroSlider banners={[
          { _id: 'a', image: { _id: 'one' }, button1: { name: '', link: '/category/rings' } },
          { _id: 'b', image: { _id: 'two' }, button1: { name: '', link: '' } },
        ]} />
      </MemoryRouter>,
    );
    const links = container.querySelectorAll('.hslide-link');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('/category/rings');
  });
});
