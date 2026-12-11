import { useCallback, useEffect, useState } from 'react';
import { bookingsApi } from '../services/api';
import { formatDateTime, formatPrice, isPastDateTime } from '../utils/formatters';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingsApi.getMine();
      setBookings(data);
    } catch (err) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleCancel(bookingId) {
    setError('');
    setStatusMessage('');
    setCancellingId(bookingId);
    try {
      const updated = await bookingsApi.cancel(bookingId);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: updated.status } : b))
      );
      setStatusMessage(`Booking #${bookingId} has been cancelled and seats were restored.`);
    } catch (err) {
      setError(err.message || 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Bookings</h1>
          <p className="text-slate-600 mt-1">
            Review your ticket reservations or cancel upcoming confirmed bookings.
          </p>
        </div>

        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800"
          >
            {statusMessage}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
          <p className="text-lg font-semibold text-slate-900">No bookings yet</p>
          <p className="text-sm mt-1">Browse upcoming events to book your first ticket.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'confirmed';
            const eventStarted = isPastDateTime(booking.dateTime);
            const canCancel = isConfirmed && !eventStarted;

            return (
              <article
                key={booking.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-lg font-bold text-slate-900">
                      {booking.eventName || `Event #${booking.eventId}`}
                    </h2>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                        isConfirmed
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.eventCode && (
                      <span className="text-xs font-mono text-slate-400">
                        {booking.eventCode}
                      </span>
                    )}
                  </div>

                  <div className="text-sm text-slate-600 flex flex-wrap gap-x-5 gap-y-1">
                    {booking.venue && <span>Venue: <strong className="text-slate-800">{booking.venue}</strong></span>}
                    {booking.dateTime && (
                      <span>Event Date: <strong className="text-slate-800">{formatDateTime(booking.dateTime)}</strong></span>
                    )}
                    <span>Tickets: <strong className="text-slate-800">{booking.tickets}</strong></span>
                    <span>Total Price: <strong className="text-slate-900">{formatPrice(booking.totalPrice)}</strong></span>
                  </div>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="self-start sm:self-center px-4 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-sm font-semibold text-rose-700 transition-colors cursor-pointer"
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
