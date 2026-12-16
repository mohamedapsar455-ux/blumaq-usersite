import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App.jsx';

vi.mock('../src/api/client', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { success: true, data: [] } })),
  },
}));

describe('App routing', () => {
  it('renders homepage at /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Brilliance/)).toBeInTheDocument();
  });

  it('renders 404 for unknown routes', () => {
    render(
      <MemoryRouter initialEntries={['/unknown']}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByText('404')).toBeInTheDocument();
  });

  it('renders cart page at /cart', () => {
    render(
      <MemoryRouter initialEntries={['/cart']}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
  });

  it('renders shop page at /shop', () => {
    render(
      <MemoryRouter initialEntries={['/shop']}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'All Jewellery' })).toBeInTheDocument();
  });
});
