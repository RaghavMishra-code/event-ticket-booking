import { useState, type FormEvent } from 'react';
import type { EventItem } from '../types';

interface AdminPanelProps {
  token: string;
  onEventCreated: (event: EventItem) => void;
}

const EVENT_CATEGORIES = ['Music', 'Tech', 'Comedy', 'Workshop', 'Sports'];

export function AdminPanel({ token, onEventCreated }: AdminPanelProps) {
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('Music');
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('');
  const [seatsAvailable, setSeatsAvailable] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventCode: eventCode.trim(),
          name: name.trim(),
          venue: venue.trim(),
          category,
          dateTime: new Date(dateTime).toISOString(),
          ticketPrice: Number(ticketPrice),
          seatsAvailable: Number(seatsAvailable),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Could not create event.');
        return;
      }

      onEventCreated(data);
      setSuccessMessage(`Event created: ${data.name} (${data.eventCode}).`);
      setEventCode('');
      setName('');
      setVenue('');
      setCategory('Music');
      setDateTime('');
      setTicketPrice('');
      setSeatsAvailable('');
    } catch {
      setError('Network error while creating event. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel-section" aria-label="Admin Panel">
      <div className="section-heading">
        <h2>Admin Panel</h2>
        <p>Publish new events directly to the live catalog.</p>
      </div>

      {successMessage && (
        <p className="status-banner success">{successMessage}</p>
      )}
      {error && <p className="status-banner error">{error}</p>}

      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="control-group">
            <label htmlFor="admin-event-code">Event Code</label>
            <input
              id="admin-event-code"
              type="text"
              required
              placeholder="EVT-201"
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
            />
          </div>

          <div className="control-group">
            <label htmlFor="admin-event-name">Event Name</label>
            <input
              id="admin-event-name"
              type="text"
              required
              placeholder="React Conf India"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="control-group">
            <label htmlFor="admin-venue">Venue</label>
            <input
              id="admin-venue"
              type="text"
              required
              placeholder="Bengaluru Tech Park"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
            />
          </div>

          <div className="control-group">
            <label htmlFor="admin-category">Category</label>
            <select
              id="admin-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="admin-datetime">Date &amp; Time</label>
            <input
              id="admin-datetime"
              type="datetime-local"
              required
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
            />
          </div>

          <div className="control-group">
            <label htmlFor="admin-price">Ticket Price</label>
            <input
              id="admin-price"
              type="number"
              min={0}
              required
              placeholder="1800"
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
            />
          </div>

          <div className="control-group">
            <label htmlFor="admin-seats">Seats Available</label>
            <input
              id="admin-seats"
              type="number"
              min={1}
              required
              placeholder="150"
              value={seatsAvailable}
              onChange={(e) => setSeatsAvailable(e.target.value)}
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Event'}
          </button>
        </div>
      </form>
    </section>
  );
}