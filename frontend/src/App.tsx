import { useEffect, useState } from 'react';
import type { EventItem, User } from './types';
import { AuthModal } from './components/AuthModal';
import './App.css';

const CATEGORIES = ['All', 'Music', 'Tech', 'Comedy', 'Workshop', 'Sports'];
const TOKEN_KEY = 'eventbook_token';
const USER_KEY = 'eventbook_user';

function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function App() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(readStoredUser);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [ticketCounts, setTicketCounts] = useState<Record<string, number>>({});
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingEventId, setBookingEventId] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadEvents() {
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (category) params.set('category', category);

        const queryString = params.toString();
        const url = queryString ? `/api/events?${queryString}` : '/api/events';

        const response = await fetch(url);
        if (!response.ok) {
          throw new Error('Failed to load events');
        }

        const data: EventItem[] = await response.json();
        if (!isCancelled) {
          setEvents(data);
        }
      } catch {
        if (!isCancelled) {
          setError('Could not load events. Please try again.');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadEvents();

    return () => {
      isCancelled = true;
    };
  }, [search, category]);

  function handleAuthSuccess(newToken: string, newUser: User) {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setShowAuthModal(false);
    setAuthNotice('');
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setBookingMessage('');
    setBookingError('');
  }

  async function handleBookEvent(event: EventItem) {
    setBookingMessage('');
    setBookingError('');

    if (!token || !user) {
      setAuthNotice('Please sign in to book tickets.');
      setShowAuthModal(true);
      return;
    }

    const tickets = ticketCounts[event.id] ?? 1;
    setBookingEventId(event.id);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ eventId: event.id, tickets }),
      });

      const data = await response.json();

      if (!response.ok) {
        setBookingError(data.message || 'Could not complete booking.');
        return;
      }

      const updatedSeats =
        typeof data.event?.seatsAvailable === 'number'
          ? data.event.seatsAvailable
          : Math.max(0, event.seatsAvailable - tickets);

      setEvents((prev) =>
        prev.map((item) =>
          item.id === event.id ? { ...item, seatsAvailable: updatedSeats } : item
        )
      );
      setTicketCounts((prev) => ({ ...prev, [event.id]: 1 }));
      setBookingMessage(
        `Booking confirmed! Reserved ${tickets} ticket(s) for ${event.name}.`
      );
    } catch {
      setBookingError('Network error while booking tickets. Please try again.');
    } finally {
      setBookingEventId(null);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-badge">ET</span>
          <div>
            <h1>EventBook</h1>
            <p className="brand-subtitle">Discover &amp; reserve live experiences</p>
          </div>
        </div>

        <div className="header-actions">
          {user ? (
            <>
              <span className="user-greeting">
                {user.name} ({user.role})
              </span>
              <button type="button" className="secondary-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                setAuthNotice('');
                setShowAuthModal(true);
              }}
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main className="main-content">
        <section className="controls-bar" aria-label="Event filters">
          <div className="control-group search-group">
            <label htmlFor="event-search">Search</label>
            <input
              id="event-search"
              type="text"
              placeholder="Search events by name, venue, or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="control-group">
            <label htmlFor="category-filter">Filter by Category</label>
            <select
              id="category-filter"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat === 'All' ? '' : cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </section>

        {bookingMessage && (
          <p className="status-banner success">{bookingMessage}</p>
        )}
        {bookingError && <p className="status-banner error">{bookingError}</p>}
        {error && <p className="status-banner error">{error}</p>}

        {loading ? (
          <p className="status-banner">Loading events...</p>
        ) : events.length === 0 ? (
          <div className="empty-state">
            <h2>No events found</h2>
            <p>Try adjusting your search term or selecting a different category.</p>
          </div>
        ) : (
          <section className="event-grid" aria-label="Available events">
            {events.map((event) => {
              const selectedTickets = ticketCounts[event.id] ?? 1;
              const isSoldOut = event.seatsAvailable === 0;

              return (
                <article key={event.id} className="event-card">
                  <div className="card-header">
                    <span className="category-pill">{event.category}</span>
                    <span className="event-code">{event.eventCode}</span>
                  </div>

                  <h2 className="event-title">{event.name}</h2>

                  <div className="event-meta">
                    <p className="event-venue">{event.venue}</p>
                    <p className="event-date">{formatDate(event.dateTime)}</p>
                  </div>

                  <div className="card-footer">
                    <span className="event-price">₹{event.ticketPrice}</span>
                    <span
                      className={`seats-badge ${isSoldOut ? 'sold-out' : ''}`}
                    >
                      {isSoldOut
                        ? 'Sold out'
                        : `${event.seatsAvailable} seats left`}
                    </span>
                  </div>

                  <div className="booking-controls">
                    <label
                      htmlFor={`tickets-${event.id}`}
                      className="ticket-label"
                    >
                      Tickets
                    </label>
                    <input
                      id={`tickets-${event.id}`}
                      type="number"
                      min={1}
                      max={Math.max(1, event.seatsAvailable)}
                      disabled={isSoldOut}
                      value={selectedTickets}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        setTicketCounts((prev) => ({
                          ...prev,
                          [event.id]: val,
                        }));
                      }}
                    />
                    <button
                      type="button"
                      className="primary-btn"
                      disabled={isSoldOut || bookingEventId === event.id}
                      onClick={() => handleBookEvent(event)}
                    >
                      {bookingEventId === event.id ? 'Booking...' : 'Book Now'}
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {showAuthModal && (
        <AuthModal
          initialNotice={authNotice}
          onClose={() => {
            setShowAuthModal(false);
            setAuthNotice('');
          }}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}

export default App;