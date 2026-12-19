import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Customization from '../src/components/ui/Customization';
import api from '../src/api/client';

vi.mock('../src/api/client', () => ({ default: { post: vi.fn() } }));
const data = {
  name: 'Ring', code: 'R1', selection: { pur: '18 KT', size: '12', col: 'Rose', q: 'GH-SI' },
  sizes: ['12'], purities: ['18 KT'], solitaire: true,
};

it.each(['12', '12.5'])('submits the requested size %s with the quote', async requested => {
  api.post.mockClear();
  render(<Customization data={data} />);
  const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const dropdown = screen.getByLabelText(/Product size/);
  change(/Other product size/, '12.5');
  expect(dropdown.value).toBe('');
  if (requested === '12') {
    change(/Product size/, '12');
    expect(screen.getByLabelText(/Other product size/).value).toBe('');
  }
  change(/Gauge type/, 'Metal');
  change(/Diamond size/, '0.5');
  change(/Budget/, '25000');
  change(/Full name/, 'Test');
  change(/Mobile number/, '9876543210');
  change(/Email/, 'user@example.test');
  change(/City/, 'Madurai');
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByText('Request a quote'));
  await waitFor(() => expect(api.post).toHaveBeenCalledOnce());
  const [url, body] = api.post.mock.calls[0];
  expect(url).toBe('/enquiries/product');
  expect(body.message).toContain('18 KT Rose gold | GH-SI | Size ' + requested + ' | Metal gauge | 0.5 ct solitaire | Budget INR 25000 | Send online advance payment link');
  expect(await screen.findByText('Request received')).toBeInTheDocument();
});

it('omits sizing and carats for a regular pendant', () => {
  render(<Customization data={{ ...data, name: 'Pendant', sizes: [], solitaire: false }} />);
  expect(screen.queryByLabelText(/Product size|Gauge type|Diamond size/)).toBeNull();
});

it('lets the customer choose the metal, starting from the product page choice', async () => {
  api.post.mockClear();
  render(<Customization data={{ ...data, sizes: [], solitaire: false }} />);
  const metal = screen.getByLabelText(/^Metal/);
  expect(metal.value).toBe('Rose gold');
  expect([...metal.options].map(option => option.value)).toEqual(['Yellow gold', 'Rose gold', 'White gold']);
  const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change(/^Metal/, 'White gold');
  change(/Budget/, '25000');
  change(/Full name/, 'Test');
  change(/Mobile number/, '9876543210');
  change(/Email/, 'user@example.test');
  change(/City/, 'Madurai');
  fireEvent.click(screen.getByText('Request a quote'));
  await waitFor(() => expect(api.post).toHaveBeenCalledOnce());
  expect(api.post.mock.calls[0][1].message).toContain('18 KT White gold | GH-SI');
});
