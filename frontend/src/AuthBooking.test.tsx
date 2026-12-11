import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from './App';

const baseEvent = {
  id: 'evt-1',
  eventCode: 'EVT-101',
  name: 'Sunburn Arena Live',
  venue: 'Navlakhi Ground, Vadodara',
  category: 'Music',
  dateTime: '2026-12-28T19:00:00.000Z',
  ticketPrice: 1500,
  seatsAvailable: 120,
};

describe('Authentication & Ticket Booking UI', () => {
  let seatsRemaining: number;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    seatsRemaining = 120;

    fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.startsWith('/api/events') && method === 'GET') {
        return {
          ok: true,
          json: async () => [{ ...baseEvent, seatsAvailable: seatsRemaining }],
        } as Response;
      }

      if (url === '/api/auth/login' && method === 'POST') {
        return {
          ok: true,
          json: async () => ({
            token: 'fake-jwt-token',
            user: {
              id: 'usr-1',
              name: 'Aarav Patel',
              email: 'user@eventbook.com',
              role: 'USER',
            },
          }),
        } as Response;
      }

      if (url === '/api/auth/register' && method === 'POST') {
        return {
          ok: true,
          json: async () => ({
            token: 'fake-register-token',
            user: {
              id: 'usr-2',
              name: 'Riya Sharma',
              email: 'riya@example.com',
              role: 'USER',
            },
          }),
        } as Response;
      }

      if (url === '/api/bookings' && method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        seatsRemaining -= body.tickets;

        return {
          ok: true,
          status: 201,
          json: async () => ({
            id: 'bkg-1',
            userId: 'usr-1',
            eventId: body.eventId,
            tickets: body.tickets,
            totalPrice: body.tickets * baseEvent.ticketPrice,
            bookedAt: '2026-12-11T10:00:00.000Z',
            status: 'confirmed',
            event: { ...baseEvent, seatsAvailable: seatsRemaining },
          }),
        } as Response;
      }

      if (url === '/api/bookings/me' && method === 'GET') {
        return {
          ok: true,
          json: async () => [],
        } as Response;
      }

      return {
        ok: false,
        status: 404,
        json: async () => ({ message: 'Not found' }),
      } as Response;
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('allows an existing user to sign in and displays their name with a Logout button', async () => {
    render(<App />);
    await screen.findByText('Sunburn Arena Live');

    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'user@eventbook.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'user123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));

    expect(await screen.findByText(/Aarav Patel/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument();
  });

  it('allows a new user to switch to Register mode and create an account', async () => {
    render(<App />);
    await screen.findByText('Sunburn Arena Live');

    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    fireEvent.click(screen.getByRole('button', { name: /need an account\? register/i }));

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Riya Sharma' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'riya@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^create account$/i }));

    expect(await screen.findByText(/Riya Sharma/i)).toBeInTheDocument();
  });

  it('prompts unauthenticated users to sign in when clicking Book Now', async () => {
    render(<App />);
    await screen.findByText('Sunburn Arena Live');

    fireEvent.click(screen.getByRole('button', { name: /book now/i }));

    expect(await screen.findByRole('button', { name: /^log in$/i })).toBeInTheDocument();

    const bookingCalls = fetchSpy.mock.calls.filter(
      ([url, init]: [unknown, RequestInit?]) =>
        String(url) === '/api/bookings' && init?.method === 'POST'
    );
    expect(bookingCalls).toHaveLength(0);
  });

  it('books tickets for a logged-in user, sends the Bearer token, and updates seats left', async () => {
    render(<App />);
    await screen.findByText('Sunburn Arena Live');

    // Sign in first
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'user@eventbook.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'user123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));
    await screen.findByText(/Aarav Patel/i);

    // Select 2 tickets and book
    const ticketInput = screen.getByLabelText(/tickets/i);
    fireEvent.change(ticketInput, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /book now/i }));

    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/118 seats left/i)).toBeInTheDocument();
    });

    const bookingCall = fetchSpy.mock.calls.find(
      ([url, init]: [unknown, RequestInit?]) =>
        String(url) === '/api/bookings' && init?.method === 'POST'
    );
    expect(bookingCall).toBeDefined();
    expect((bookingCall?.[1]?.headers as Record<string, string>)?.Authorization).toBe(
      'Bearer fake-jwt-token'
    );
    expect(JSON.parse(String(bookingCall?.[1]?.body))).toEqual({
      eventId: 'evt-1',
      tickets: 2,
    });
  });
});