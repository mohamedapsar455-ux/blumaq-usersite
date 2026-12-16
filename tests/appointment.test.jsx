import { afterEach, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import api from '../src/api/client';
import Modal from '../src/components/ui/Modal';
import useUiStore from '../src/stores/uiStore';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  useUiStore.getState().closeModal();
});

vi.mock('../src/api/client', () => ({ default: { post: vi.fn(() => Promise.resolve({ data: { data: { id: 'a1' } } })), get: vi.fn(() => Promise.resolve({ data: { data: [] } })), put: vi.fn(() => Promise.resolve({})) } }));

it('validates appointments, saves them for the admin and offers a WhatsApp copy', async () => {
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
  await act(async () => { fireEvent.click(button(/Confirm appointment/)); });
  expect(api.post).toHaveBeenCalledWith('/enquiries/appointment', { name: 'Test', phone: '9000000000', mode: 'virtual', channel: 'Google Meet', date: '2026-12-08', time: '11:00 AM', productCode: 'R123' });
  expect(screen.getByText(/Appointment requested, Test!/)).toBeInTheDocument();
  expect(open).not.toHaveBeenCalled();
  const message = new URL(screen.getByRole('link', { name: /Also send on WhatsApp/ }).getAttribute('href')).searchParams.get('text');
  expect(message).toContain('Google Meet');
  expect(message).toContain('2026-12-08 at 11:00 AM IST');
  expect(message).toContain('Ring R123');
});
