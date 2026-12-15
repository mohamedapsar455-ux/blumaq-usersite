import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import AnnouncementBar from './AnnouncementBar.jsx';

vi.mock('./RollingGoldRates', () => ({
  default: ({ rates }) => <span data-testid="gold-rate-date">Gold rate effective {rates.gold18Date}</span>,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AnnouncementBar mobile gold rate', () => {
  it('keeps the dated gold rate visible when the managed offers ticker is active', () => {
    const { container } = render(<AnnouncementBar
      items={[]}
      rates={{ gold18: 7200, gold22: 8800, gold18Date: '16 Dec 2026', gold22Date: '16 Dec 2026' }}
      ticker={{ enabled: true, intervalMs: 4000, messages: [{ text: 'New arrivals', enabled: true, displayOrder: 0 }] }}
    />);

    expect(container.querySelector('.promo-mobile-rate')).toBeTruthy();
    expect(container.querySelector('.promo-mobile-rate [data-testid="gold-rate-date"]')?.textContent).toContain('16 Dec 2026');
    expect(screen.getByText('New arrivals')).toBeTruthy();
  });

  it('continues showing the gold rate when the configured ticker is disabled', () => {
    const { container } = render(<AnnouncementBar
      items={[]}
      rates={{ gold18: 7200, gold22: 8800, gold18Date: '16 Dec 2026', gold22Date: '16 Dec 2026' }}
      ticker={{ enabled: false, messages: [] }}
    />);

    expect(container.querySelector('.promo-mobile-rate')).toBeTruthy();
    expect(container.querySelector('.promo-mobile-rate [data-testid="gold-rate-date"]')).toBeTruthy();
  });
});
