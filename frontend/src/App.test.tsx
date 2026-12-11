import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from './App';

const mockEvents = [
  {
    id: 'evt-1',
    eventCode: 'EVT-101',
    name: 'Sunburn Arena Live',
    venue: 'Navlakhi Ground, Vadodara',
    category: 'Music',
    dateTime: '2026-12-28T19:00:00.000Z',
    ticketPrice: 1500,
    seatsAvailable: 120,
  },
  {
    id: 'evt-2',
    eventCode: 'EVT-102',
    name: 'Full-Stack TypeScript Summit',
    venue: 'GIFT City Convention Center',
    category: 'Tech',
    dateTime: '2027-01-12T09:30:00.000Z',
    ticketPrice: 1200,
    seatsAvailable: 200,
  },
];

describe('Event Catalog UI', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);

      if (url.includes('category=Music')) {
        return {
          ok: true,
          json: async () => [mockEvents[0]],
        } as Response;
      }

      if (url.includes('search=TypeScript')) {
        return {
          ok: true,
          json: async () => [mockEvents[1]],
        } as Response;
      }

      return {
        ok: true,
        json: async () => mockEvents,
      } as Response;
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('fetches and displays the list of events with venue, price, and available seats', async () => {
    render(<App />);

    expect(await screen.findByText('Sunburn Arena Live')).toBeInTheDocument();
    expect(screen.getByText('Full-Stack TypeScript Summit')).toBeInTheDocument();
    expect(screen.getByText(/Navlakhi Ground, Vadodara/i)).toBeInTheDocument();
    expect(screen.getByText(/1500/)).toBeInTheDocument();
    expect(screen.getByText(/120 seats left/i)).toBeInTheDocument();
  });

  it('filters events when typing in the search bar', async () => {
    render(<App />);
    await screen.findByText('Sunburn Arena Live');

    const searchInput = screen.getByPlaceholderText(/search events/i);
    fireEvent.change(searchInput, { target: { value: 'TypeScript' } });

    await waitFor(() => {
      expect(screen.queryByText('Sunburn Arena Live')).not.toBeInTheDocument();
      expect(screen.getByText('Full-Stack TypeScript Summit')).toBeInTheDocument();
    });
  });

  it('filters events when selecting a category', async () => {
    render(<App />);
    await screen.findByText('Full-Stack TypeScript Summit');

    const categorySelect = screen.getByLabelText(/filter by category/i);
    fireEvent.change(categorySelect, { target: { value: 'Music' } });

    await waitFor(() => {
      expect(screen.getByText('Sunburn Arena Live')).toBeInTheDocument();
      expect(screen.queryByText('Full-Stack TypeScript Summit')).not.toBeInTheDocument();
    });
  });

  it('shows an empty state message when no events match', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    } as Response);

    render(<App />);

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });
});