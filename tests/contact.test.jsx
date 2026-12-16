import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ContactPage from '../src/pages/ContactPage.jsx';
import api from '../src/api/client';

vi.mock('../src/api/client', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { success: true, data: [] } })),
    post: vi.fn(() => Promise.resolve({ data: { success: true, data: { id: 'test-enquiry' } } })),
  },
}));

describe('ContactPage', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('renders store name and address', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByText('Blumaq Diamonds')).toBeInTheDocument();
    expect(screen.getByText(/323, AK Towers/)).toBeInTheDocument();
  });

  it('renders phone numbers', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByText('+91 88073 60600')).toBeInTheDocument();
    expect(screen.getByText('+91 97912 00916')).toBeInTheDocument();
  });

  it('renders email', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByText('blumaqdiamonds@gmail.com')).toBeInTheDocument();
  });

  it('renders quick action buttons', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByText('Call')).toBeInTheDocument();
    expect(screen.getAllByText('WhatsApp').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Directions')).toBeInTheDocument();
    expect(screen.getByText('Video call')).toBeInTheDocument();
  });

  it('renders enquiry form fields', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByText('Send an enquiry')).toBeInTheDocument();
    expect(screen.getByLabelText('Full name *')).toBeInTheDocument();
    expect(screen.getByLabelText('Mobile number *')).toBeInTheDocument();
    expect(screen.getByLabelText('Email *')).toBeInTheDocument();
    expect(screen.getByLabelText('Location *')).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByText('Submit enquiry')).toBeInTheDocument();
  });

  it('shows validation errors on empty submit', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    fireEvent.click(screen.getByText('Submit enquiry'));
    expect(screen.getByText('Name is required')).toBeInTheDocument();
  });

  it('shows thank-you after valid submit', async () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Full name *'), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByLabelText('Mobile number *'), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByLabelText('Email *'), { target: { value: 'test@test.com' } });
    fireEvent.change(screen.getByLabelText('Location *'), { target: { value: 'Madurai' } });
    fireEvent.click(screen.getByText('Submit enquiry'));
    await waitFor(() => {
      expect(screen.getByText(/Thank you, Test!/)).toBeInTheDocument();
    });
    expect(api.post).toHaveBeenCalledWith('/enquiries/general', { name: 'Test User', phone: '9876543210', email: 'test@test.com', location: 'Madurai', message: '', source: 'contact' });
    expect(screen.getByText(/We'll call you on/)).toBeInTheDocument();
  });

  it('does not report success when the enquiry API fails', async () => {
    api.post.mockRejectedValueOnce({ response: { data: { error: { message: 'Enquiry service unavailable' } } } });
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Full name *'), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByLabelText('Mobile number *'), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByLabelText('Email *'), { target: { value: 'test@test.com' } });
    fireEvent.change(screen.getByLabelText('Location *'), { target: { value: 'Madurai' } });
    fireEvent.click(screen.getByText('Submit enquiry'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Enquiry service unavailable');
    expect(screen.queryByText(/Thank you, Test!/)).not.toBeInTheDocument();
  });

  it('renders USP section', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByText('IGI certified diamonds')).toBeInTheDocument();
    expect(screen.getByText('Lifetime')).toBeInTheDocument();
  });

  it('renders Google Maps iframe', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByTitle('Blumaq Diamonds on Google Maps')).toBeInTheDocument();
  });

  it('renders breadcrumb', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByText('Home')).toBeInTheDocument();
  });
});
