import { afterEach, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import Modal from '../src/components/ui/Modal';
import useUiStore from '../src/stores/uiStore';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  useUiStore.getState().closeModal();
});

it('validates appointments and prepares a product-specific WhatsApp request', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-07T12:00:00+05:30'));
  const open = vi.spyOn(window, 'open').mockImplementation(() => null);
  useUiStore.getState().openModal('vcall', { name: 'Ring', code: 'R123', pricePaise: 4522400, image: '/ring.jpg' });
  render(<Modal />);
  const button = name => screen.getByRole('button', { name });
  expect(screen.getByText('Ring')).toBeInTheDocument();
  expect(screen.getByText(/R123.*45,224/)).toBeInTheDocument();
  expect(document.querySelector('.pv img')).toHaveAttribute('src', '/ring.jpg');
  expect(button('Virtual')).toHaveAttribute('aria-pressed', 'true');
  expect(button('11:00 AM')).toBeDisabled();
  fireEvent.click(button('In store'));
  expect(screen.queryByText('Google Meet')).toBeNull();
  fireEvent.click(button('Virtual'));
  fireEvent.click(button('Google Meet'));
  const days = within(screen.getByRole('group', { name: 'Choose a date' })).getAllByRole('button');
  expect(days).toHaveLength(7);
  fireEvent.click(button('3:00 PM'));
  fireEvent.click(days[1]);
  fireEvent.click(button(/Confirm appointment/));
  expect(screen.getByRole('alert')).toHaveTextContent('Choose a future time');
  expect(open).not.toHaveBeenCalled();
  fireEvent.click(button('11:00 AM'));
  fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: 'Test' } });
  fireEvent.change(screen.getByLabelText(/Mobile number/), { target: { value: '9000000000' } });
  fireEvent.click(button(/Confirm appointment/));
  const message = new URL(open.mock.calls[0][0]).searchParams.get('text');
  expect(message).toContain('Google Meet');
  expect(message).toContain('2026-12-08 at 11:00 AM IST');
  expect(message).toContain('Ring R123');
});
