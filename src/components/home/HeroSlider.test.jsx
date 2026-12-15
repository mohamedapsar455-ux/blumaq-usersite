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
  it('renders published hero copy, CTA, and media from the homepage API', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    const { container } = render(
      <MemoryRouter>
        <HeroSlider banners={[{
          _id: 'hero-live',
          displayOrder: 0,
          smallTitle: 'New collection',
          bigTitle: 'A <em>live</em> hero title',
          description: 'Copy set in Admin',
          image: { _id: 'desktop-image' },
          button1: { name: 'Explore live', link: '/shop?tag=New' },
          layout: { theme: 'photo', objectPosition: '65% 35%' },
        }]} />
      </MemoryRouter>,
    );

    expect(screen.getByText('New collection')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'A live hero title' }).querySelector('em')?.textContent).toBe('live');
    expect(screen.getByText('Copy set in Admin')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Explore live/ }).getAttribute('href')).toBe('/shop?tag=New');
    expect(container.querySelector('.hslide .bg img')?.getAttribute('src')).toContain('/assets/desktop-image/l');
    expect(container.querySelector('.hslide .bg img')?.style.objectPosition).toBe('65% 35%');
    expect(container.querySelectorAll('.hdots button')).toHaveLength(1);
  });
});
