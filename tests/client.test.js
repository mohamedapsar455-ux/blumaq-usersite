import { expect, it, vi } from 'vitest';
import api from '../src/api/client';

it.each([
  ['get', '/homepage', 'ECONNABORTED', 2],
  ['get', '/products', 'ERR_NETWORK', 2],
  ['get', '/categories', 'ERR_CANCELED', 1],
  ['post', '/products', 'ECONNABORTED', 1],
  ['get', '/account', 'ECONNABORTED', 1],
])('limits retries for %s %s on %s', async (method, url, code, count) => {
  const adapter = vi.fn(config => Promise.reject({ config, code }));
  await expect(api.request({ method, url, adapter })).rejects.toMatchObject({ code });
  expect(adapter).toHaveBeenCalledTimes(count);
  if (count === 2) expect(adapter.mock.calls[1][0].timeout).toBe(20000);
});
