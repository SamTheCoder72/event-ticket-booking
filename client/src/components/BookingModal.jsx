import { useEffect, useId, useRef, useState } from 'react';
import { eventsApi } from '../services/api';
import { formatDateTime, formatPrice } from '../utils/formatters';

export default function BookingModal({ event, onClose, onBooked }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (event) {
      setTickets(1);
      setError('');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [event]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  if (!event) {
    return <dialog ref={dialogRef} className="hidden" />;
  }

  const parsedTickets = Number(tickets);
  const validTickets =
    Number.isInteger(parsedTickets) && parsedTickets >= 1 && parsedTickets <= event.seatsAvailable;
  const totalPrice = validTickets ? parsedTickets * event.ticketPrice : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validTickets) {
      setError(`Please enter a whole number between 1 and ${event.seatsAvailable}.`);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const booking = await eventsApi.book(event.id, parsedTickets);
      onBooked(booking);
      dialogRef.current?.close();
    } catch (err) {
      setError(err.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-xl text-slate-900"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              {event.eventCode}
            </span>
            <h1 id={titleId} className="text-xl font-bold text-slate-900 mt-0.5">
              Book Tickets — {event.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-sm text-slate-600 space-y-1 mb-5">
          <p><span className="font-medium text-slate-800">Venue:</span> {event.venue}</p>
          <p><span className="font-medium text-slate-800">Date & Time:</span> {formatDateTime(event.dateTime)}</p>
          <p><span className="font-medium text-slate-800">Price per ticket:</span> {formatPrice(event.ticketPrice)}</p>
          <p><span className="font-medium text-slate-800">Seats available:</span> {event.seatsAvailable}</p>
        </div>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700 font-medium"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="booking-tickets" className="block text-sm font-medium text-slate-700 mb-1">
              Number of tickets
            </label>
            <input
              id="booking-tickets"
              name="tickets"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              required
              autoFocus
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              className="w-full min-h-12 px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3">
            <span className="text-sm font-medium text-indigo-900">Total Price</span>
            <span className="text-xl font-bold text-indigo-700">
              {formatPrice(totalPrice)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !validTickets}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {submitting ? 'Booking...' : `Confirm Booking (${formatPrice(totalPrice)})`}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
