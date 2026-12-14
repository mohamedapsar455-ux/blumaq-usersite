import { expect, it, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import useSiteData from '../src/hooks/useSiteData';
import useHomepageData from '../src/hooks/useHomepageData';
import useStoreRefresh from '../src/hooks/useStoreRefresh';
import api from '../src/api/client';
import { getHomepage } from '../src/api/siteRequests';

vi.mock('../src/api/client', () => ({ default: { get: vi.fn() } }));

it('shares one background refresh timer across consumers and refreshes on focus', () => {
  const hiddenDescriptor = Object.getOwnPropertyDescriptor(document, 'hidden');
  vi.useFakeTimers();
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  const timer = vi.spyOn(window, 'setInterval');
  const first = renderHook(useStoreRefresh);
  const second = renderHook(useStoreRefresh);

  try {
    expect(timer).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(60000));
    expect(first.result.current).toBe(1);
    expect(second.result.current).toBe(1);
    act(() => window.dispatchEvent(new Event('focus')));
    expect(first.result.current).toBe(2);
    expect(second.result.current).toBe(2);
  } finally {
    first.unmount();
    second.unmount();
    timer.mockRestore();
    vi.useRealTimers();
    if (hiddenDescriptor) Object.defineProperty(document, 'hidden', hiddenDescriptor);
    else delete document.hidden;
  }
});

it('allows another request after a failed read', async () => {
  api.get.mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce('retry');
  await expect(getHomepage()).rejects.toThrow('timeout');
  await expect(getHomepage()).resolves.toBe('retry');
});

it('shares startup reads and renders categories before slow homepage data', async () => {
  let finish;
  const home = new Promise(resolve => { finish = resolve; });
  api.get.mockClear().mockImplementation(path => path === '/homepage'
    ? home : Promise.resolve({ data: { data: [{ slug: 'rings' }] } }));
  const layout = renderHook(useSiteData);
  const page = renderHook(useSiteData);
  const rail = renderHook(useHomepageData);
  await waitFor(() => expect(layout.result.current.categories[0]?.slug).toBe('rings'));
  expect(page.result.current.categories[0].slug).toBe('rings');
  expect(layout.result.current.categoriesLoading).toBe(false);
  expect(layout.result.current.loading).toBe(true);
  await act(async () => finish({ data: { data: { trending: [{ sku: 'R1' }] } } }));
  expect(rail.result.current.trending[0].sku).toBe('R1');
  expect(layout.result.current.loading).toBe(false);
  expect(api.get.mock.calls.map(([path]) => path).sort()).toEqual(['/categories', '/homepage']);
});

it('refreshes visibility and configured images on focus', async () => {
  api.get.mockImplementation(path => Promise.resolve({ data: { data: path === '/categories'
    ? [{ slug: 'rings', showOnHome: false }] : { sections: [{ key: 'posters', media: { bridal: 'changed' } }] } } }));
  const page = renderHook(useSiteData);
  await act(async () => window.dispatchEvent(new Event('focus')));
  await waitFor(() => expect(page.result.current.categories[0]?.showOnHome).toBe(false));
  expect(page.result.current.settings.sections[0].media.bridal).toBe('changed');
});
