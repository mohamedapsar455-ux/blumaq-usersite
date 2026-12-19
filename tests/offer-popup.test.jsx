import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render as rtlRender, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import OfferPopup from '../src/components/home/OfferPopup.jsx';

const base = { _id: 'popup1', version: 2, enabled: true, ctaLink: '/category/rings', delaySeconds: 3, startsAt: null, endsAt: null, image: '/assets/popup-desktop.jpg', mobileImage: '/assets/popup-mobile.jpg' };
const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>);

describe('OfferPopup', () => {
  beforeEach(() => { vi.useFakeTimers(); window.sessionStorage.clear(); });
  afterEach(() => { vi.useRealTimers(); });

  it('opens after the delay as an image that links to the redirect location', () => {
    render(<OfferPopup config={base} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View offer' }).getAttribute('href')).toBe('/category/rings');
    expect(screen.getByRole('img', { name: 'Special offer' }).getAttribute('src')).toBe('/assets/popup-desktop.jpg');
    // One landscape image on every screen: no separate phone image.
    expect(document.querySelector('source')).toBeNull();
  });

  it('shows an older mobile-only image, opens nowhere without a link, and needs an image to open', () => {
    const { unmount } = render(<OfferPopup config={{ ...base, image: null, ctaLink: '' }} />);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByRole('img', { name: 'Special offer' }).getAttribute('src')).toBe('/assets/popup-mobile.jpg');
    expect(screen.queryByRole('link')).toBeNull();
    unmount(); window.sessionStorage.clear();
    render(<OfferPopup config={{ ...base, image: null, mobileImage: null, version: 9 }} />);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('stays hidden when disabled or expired', () => {
    const { unmount } = render(<OfferPopup config={{ ...base, enabled: false }} />);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.queryByRole('dialog')).toBeNull();
    unmount();
    render(<OfferPopup config={{ ...base, endsAt: new Date(Date.now() - 1000).toISOString() }} />);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows once per session, and again after the admin saves a new version', () => {
    const { unmount } = render(<OfferPopup config={base} />);
    act(() => { vi.advanceTimersByTime(3000); });
    unmount();
    const again = render(<OfferPopup config={base} />);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.queryByRole('dialog')).toBeNull();
    again.unmount();
    render(<OfferPopup config={{ ...base, version: 3 }} />);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
