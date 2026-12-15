import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import CustomJewelleryPromo from './CustomJewelleryPromo';

const { get, openModal } = vi.hoisted(() => ({ get: vi.fn(), openModal: vi.fn() }));
vi.mock('@/api/client', () => ({ default: { get } }));
vi.mock('@/stores/uiStore', () => ({ default: (selector) => selector({ openModal }) }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('CustomJewelleryPromo', () => {
  it('renders the active configured promo and opens customization from its CTA', async () => {
    get.mockResolvedValue({ data: { data: { banner: {
      enabled: true, heading: 'Customize Your Diamond Jewellery', highlightWord: 'Diamond',
      eyebrow: 'Bespoke Jewellery', tagline: 'Designed around you', description: 'Personal design service',
      ctaText: 'Customize Now', ctaColor: '#c39a5c', backgroundStart: '#0c1b2f', backgroundEnd: '#f7efe1',
      textColor: '#fff', overlayOpacity: 0.12, animationEnabled: true,
      trustPoints: [{ icon: 'certificate', text: 'Certified Diamonds', displayOrder: 0 }],
      slides: [{ enabled: true, displayOrder: 0, focalPosition: 'center' }],
    } } } });
    const { container } = render(<CustomJewelleryPromo fallbackMedia={{ bridal: 'https://images.example.test/bridal-jewellery.webp' }} />);
    expect(await screen.findByRole('button', { name: /Customize Your Diamond Jewellery/ })).toBeTruthy();
    expect(screen.getByText('Certified Diamonds')).toBeTruthy();
    expect(container.querySelector('.custom-jewellery-promo-media img')?.getAttribute('src')).toBe('https://images.example.test/bridal-jewellery.webp');
    fireEvent.click(screen.getByRole('button', { name: 'Customize Now' }));
    await waitFor(() => expect(openModal).toHaveBeenCalledWith('custom', expect.objectContaining({ name: 'Custom diamond jewellery' })));
  });

  it('does not render a disabled or unavailable promotion', async () => {
    get.mockResolvedValue({ data: { data: { banner: { enabled: false, slides: [] } } } });
    const { container } = render(<CustomJewelleryPromo />);
    await waitFor(() => expect(get).toHaveBeenCalledWith('/custom-jewellery/settings'));
    expect(container.querySelector('.custom-jewellery-promo')).toBeNull();
  });
});
