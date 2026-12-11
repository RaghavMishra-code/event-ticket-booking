import { useEffect, useState } from 'react';
import type { BookingItem } from '../types';

interface MyBookingsProps {
  token: string;
  onBookingCancelled: () => void;
}

function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function MyBookings({ token, onBookingCancelled }: MyBookingsProps) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadBookings() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch('/api/bookings/me', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to load bookings');
        }

        const data: BookingItem[] = await response.json();
        if (!isCancelled) {
          setBookings(data);
        }
      } catch {
        if (!isCancelled) {
          setError('Could not load your bookings. Please try again.');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadBookings();

    return () => {
      isCancelled = true;
    };
  }, [token]);

  async function handleCancel(bookingId: string) {
    setError('');
    setCancellingId(bookingId);

    try {
      const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Could not cancel booking.');
        return;
      }

      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: data.status ?? 'cancelled' }
            : booking
        )
      );
      onBookingCancelled();
    } catch {
      setError('Network error while cancelling booking. Please try again.');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="panel-section" aria-label="My Bookings">
      <div className="section-heading">
        <h2>My Bookings</h2>
        <p>Review your reserved tickets or cancel upcoming bookings.</p>
      </div>

      {error && <p className="status-banner error">{error}</p>}

      {loading ? (
        <p className="status-banner">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <h3>No bookings yet</h3>
          <p>Browse the Events catalog to reserve your first ticket.</p>
        </div>
      ) : (
        <div className="bookings-list">
          {bookings.map((booking) => (
            <article key={booking.id} className="booking-card">
              <div className="booking-main">
                <div className="booking-top">
                  <h3>{booking.event.name}</h3>
                  <span className={`status-pill ${booking.status}`}>
                    {booking.status}
                  </span>
                </div>
                <p className="booking-meta">
                  {booking.event.venue} &bull; {formatDate(booking.event.dateTime)}
                </p>
                <p className="booking-summary">
                  {booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`} &bull;{' '}
                  <strong>₹{booking.totalPrice}</strong>
                </p>
              </div>

              {booking.status === 'confirmed' && (
                <button
                  type="button"
                  className="danger-btn"
                  disabled={cancellingId === booking.id}
                  onClick={() => handleCancel(booking.id)}
                >
                  {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}