import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RollingGoldRates from './RollingGoldRates.jsx';

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('RollingGoldRates', () => {
  it('rotates Gold 22K, then Gold 18K, then each diamond rate, then back to 22K', () => {
    vi.useFakeTimers();
    render(<RollingGoldRates rates={{ gold22: 11700, gold18: 9580, gold22Date: '17 Dec 2026', gold18Date: '17 Dec 2026', diamonds: [{ quality: 'EF-VVS', ratePerCt: 85000, date: '17 Dec 2026' }] }} />);
    expect(screen.getByText('Gold 22K')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText('Gold 18K')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText('Diamond EF-VVS')).toBeTruthy();
    expect(screen.getByText('/ct')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText('Gold 22K')).toBeTruthy();
  });

  it('rotates only the two gold rates when no diamond rate exists', () => {
    vi.useFakeTimers();
    render(<RollingGoldRates rates={{ gold22: 11700, gold18: 9580 }} />);
    act(() => { vi.advanceTimersByTime(10000); });
    expect(screen.getByText('Gold 22K')).toBeTruthy();
    expect(screen.queryByText(/Diamond/)).toBeNull();
  });
});
