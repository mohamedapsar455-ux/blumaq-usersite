import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import api from '../src/api/client';
import CustomerReviews from '../src/components/home/CustomerReviews';

vi.mock('../src/api/client', () => ({ default: { get: vi.fn() } }));

beforeEach(() => {
  api.get.mockReset();
  api.get.mockResolvedValue({ data: { data: [] } });
});

it('shows ratings and feedback on load and collapses without navigation', async () => {
  api.get.mockResolvedValueOnce({ data: { data: [{ author: 'Fixture', rating: 4, feedback: 'Test feedback' }] } });
  render(<CustomerReviews />);
  expect(api.get).toHaveBeenCalledWith('/homepage/reviews');
  expect(await screen.findByText('Test feedback')).toBeVisible();
  expect(screen.getByRole('img', { name: '4 out of 5 stars' })).toHaveTextContent('★★★★☆');
  const button = screen.getByRole('button', { name: 'Hide reviews' });
  fireEvent.click(button);
  expect(screen.getByText('Test feedback')).not.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Read reviews' }));
  expect(screen.getByText('Test feedback')).toBeVisible();
});

it('keeps the store link available when the provider fails', async () => {
  api.get.mockRejectedValueOnce(new Error('offline'));
  render(<CustomerReviews />);
  expect(await screen.findByText(/Individual reviews/)).toBeVisible();
  expect(screen.getByText(/View all reviews/).href).toContain('Blumaq+Diamonds');
});

it('shows the overall rating alongside the featured reviews', async () => {
  render(<CustomerReviews summary={{ rating: 4.9, checkedOn: '2026-12-14' }} />);
  expect(screen.getByText('4.9 / 5')).toBeVisible();
  expect(screen.getByText(/Overall Google rating/)).toBeVisible();
  expect(await screen.findByText(/Individual reviews/)).toBeVisible();
});
