import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from './App';

const initialEvents = [
  {
    id: 'evt-1',
    eventCode: 'EVT-101',
    name: 'Sunburn Arena Live',
    venue: 'Navlakhi Ground, Vadodara',
    category: 'Music',
    dateTime: '2026-12-28T19:00:00.000Z',
    ticketPrice: 1500,
    seatsAvailable: 118,
  },
];

const initialBookings = [
  {
    id: 'bkg-1',
    userId: 'usr-1',
    eventId: 'evt-1',
    tickets: 2,
    totalPrice: 3000,
    bookedAt: '2026-12-11T10:00:00.000Z',
    status: 'confirmed',
    event: initialEvents[0],
  },
];

describe('My Bookings & Admin Dashboard UI', () => {
  let eventsStore: typeof initialEvents;
  let bookingsStore: typeof initialBookings;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    eventsStore = initialEvents.map((e) => ({ ...e }));
    bookingsStore = initialBookings.map((b) => ({ ...b, event: { ...b.event } }));

    fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.startsWith('/api/events') && method === 'GET') {
        return {
          ok: true,
          json: async () => eventsStore,
        } as Response;
      }

      if (url === '/api/bookings/me' && method === 'GET') {
        return {
          ok: true,
          json: async () => bookingsStore,
        } as Response;
      }

      if (url === '/api/bookings/bkg-1/cancel' && method === 'PATCH') {
        bookingsStore = bookingsStore.map((b) =>
          b.id === 'bkg-1' ? { ...b, status: 'cancelled' } : b
        );
        eventsStore = eventsStore.map((e) =>
          e.id === 'evt-1' ? { ...e, seatsAvailable: e.seatsAvailable + 2 } : e
        );
        return {
          ok: true,
          json: async () => bookingsStore[0],
        } as Response;
      }

      if (url === '/api/events' && method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        const created = {
          id: 'evt-new',
          ...body,
        };
        eventsStore = [...eventsStore, created];
        return {
          ok: true,
          status: 201,
          json: async () => created,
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

  it('fetches and displays a logged-in user’s bookings when clicking My Bookings', async () => {
    localStorage.setItem('eventbook_token', 'user-jwt');
    localStorage.setItem(
      'eventbook_user',
      JSON.stringify({
        id: 'usr-1',
        name: 'Aarav Patel',
        email: 'user@eventbook.com',
        role: 'USER',
      })
    );

    render(<App />);
    await screen.findByText('Sunburn Arena Live');

    fireEvent.click(screen.getByRole('button', { name: /my bookings/i }));

    expect(await screen.findByText(/2 tickets/i)).toBeInTheDocument();
    expect(screen.getByText(/₹3000/)).toBeInTheDocument();
    expect(screen.getByText(/confirmed/i)).toBeInTheDocument();

    const myBookingsCall = fetchSpy.mock.calls.find(
      ([url, init]: [unknown, RequestInit?]) =>
        String(url) === '/api/bookings/me' && (init?.method ?? 'GET') === 'GET'
    );
    expect(myBookingsCall).toBeDefined();
    expect((myBookingsCall?.[1]?.headers as Record<string, string>)?.Authorization).toBe(
      'Bearer user-jwt'
    );
  });

  it('cancels a confirmed booking via PATCH and updates its status to cancelled', async () => {
    localStorage.setItem('eventbook_token', 'user-jwt');
    localStorage.setItem(
      'eventbook_user',
      JSON.stringify({
        id: 'usr-1',
        name: 'Aarav Patel',
        email: 'user@eventbook.com',
        role: 'USER',
      })
    );

    render(<App />);
    await screen.findByText('Sunburn Arena Live');

    fireEvent.click(screen.getByRole('button', { name: /my bookings/i }));
    const cancelBtn = await screen.findByRole('button', { name: /cancel booking/i });
    fireEvent.click(cancelBtn);

    expect(await screen.findByText(/cancelled/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    });

    const cancelCall = fetchSpy.mock.calls.find(
      ([url, init]: [unknown, RequestInit?]) =>
        String(url) === '/api/bookings/bkg-1/cancel' && init?.method === 'PATCH'
    );
    expect(cancelCall).toBeDefined();
    expect((cancelCall?.[1]?.headers as Record<string, string>)?.Authorization).toBe(
      'Bearer user-jwt'
    );
  });

  it('hides the Admin Panel button from standard USER accounts', async () => {
    localStorage.setItem('eventbook_token', 'user-jwt');
    localStorage.setItem(
      'eventbook_user',
      JSON.stringify({
        id: 'usr-1',
        name: 'Aarav Patel',
        email: 'user@eventbook.com',
        role: 'USER',
      })
    );

    render(<App />);
    await screen.findByText('Sunburn Arena Live');

    expect(screen.queryByRole('button', { name: /admin panel/i })).not.toBeInTheDocument();
  });

  it('allows an ADMIN user to create a new event and see it in the catalog', async () => {
    localStorage.setItem('eventbook_token', 'admin-jwt');
    localStorage.setItem(
      'eventbook_user',
      JSON.stringify({
        id: 'adm-1',
        name: 'Admin User',
        email: 'admin@eventbook.com',
        role: 'ADMIN',
      })
    );

    render(<App />);
    await screen.findByText('Sunburn Arena Live');

    fireEvent.click(screen.getByRole('button', { name: /admin panel/i }));

    fireEvent.change(screen.getByLabelText(/event code/i), {
      target: { value: 'EVT-201' },
    });
    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'React Conf India' },
    });
    fireEvent.change(screen.getByLabelText(/venue/i), {
      target: { value: 'Bengaluru Tech Park' },
    });
    fireEvent.change(screen.getByLabelText(/^category$/i), {
      target: { value: 'Tech' },
    });
    fireEvent.change(screen.getByLabelText(/date & time/i), {
      target: { value: '2027-03-15T18:00' },
    });
    fireEvent.change(screen.getByLabelText(/ticket price/i), {
      target: { value: '1800' },
    });
    fireEvent.change(screen.getByLabelText(/seats available/i), {
      target: { value: '150' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText(/event created/i)).toBeInTheDocument();

    const createCall = fetchSpy.mock.calls.find(
      ([url, init]: [unknown, RequestInit?]) =>
        String(url) === '/api/events' && init?.method === 'POST'
    );
    expect(createCall).toBeDefined();
    expect((createCall?.[1]?.headers as Record<string, string>)?.Authorization).toBe(
      'Bearer admin-jwt'
    );
    const payload = JSON.parse(String(createCall?.[1]?.body));
    expect(payload).toMatchObject({
      eventCode: 'EVT-201',
      name: 'React Conf India',
      venue: 'Bengaluru Tech Park',
      category: 'Tech',
      ticketPrice: 1800,
      seatsAvailable: 150,
    });
    expect(payload.dateTime).toBeTruthy();

    // Switch back to catalog and confirm new event is listed
    fireEvent.click(screen.getByRole('button', { name: /^events$/i }));
    expect(await screen.findByText('React Conf India')).toBeInTheDocument();
  });
});