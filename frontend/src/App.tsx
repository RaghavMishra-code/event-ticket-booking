import { useEffect, useState } from 'react';
import type { EventItem } from './types';
import './App.css';

const CATEGORIES = ['All', 'Music', 'Tech', 'Comedy', 'Workshop', 'Sports'];

function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function App() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
            {events.map((event) => (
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
                    className={`seats-badge ${
                      event.seatsAvailable === 0 ? 'sold-out' : ''
                    }`}
                  >
                    {event.seatsAvailable === 0
                      ? 'Sold out'
                      : `${event.seatsAvailable} seats left`}
                  </span>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;