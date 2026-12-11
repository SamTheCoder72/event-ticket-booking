import { useCallback, useEffect, useState } from 'react';
import { eventsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import BookingModal from '../components/BookingModal';
import {
  EVENT_CATEGORIES,
  formatDateTime,
  formatPrice,
  getCategoryBadgeClass,
  isPastDateTime,
} from '../utils/formatters';

const INITIAL_FILTERS = {
  q: '',
  category: '',
  fromDate: '',
  toDate: '',
  minPrice: '',
  maxPrice: '',
};

export default function DashboardPage({ onRequireAuth }) {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [isFiltered, setIsFiltered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [toast, setToast] = useState('');

  const loadUpcoming = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await eventsApi.getUpcoming();
      setEvents(data);
      setIsFiltered(false);
    } catch (err) {
      setError(err.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming]);

  async function handleSearch(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const hasAnyFilter = Object.values(filters).some((v) => String(v).trim() !== '');
      if (!hasAnyFilter) {
        const data = await eventsApi.getUpcoming();
        setEvents(data);
        setIsFiltered(false);
      } else {
        const data = await eventsApi.search(filters);
        setEvents(data);
        setIsFiltered(true);
      }
    } catch (err) {
      setError(err.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  function handleResetFilters() {
    setFilters(INITIAL_FILTERS);
    loadUpcoming();
  }

  function handleBookClick(event) {
    if (!user) {
      onRequireAuth('Please sign in to book event tickets.');
      return;
    }
    setSelectedEvent(event);
  }

  function handleBooked(booking) {
    setToast(`Booking confirmed (#${booking.id}) for ${booking.tickets} ticket(s)!`);
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === booking.eventId
          ? { ...ev, seatsAvailable: Math.max(0, ev.seatsAvailable - booking.tickets) }
          : ev
      )
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Upcoming Events
          </h1>
          <p className="text-slate-600 mt-1">
            Discover concerts, conferences, sports, and theatre near you.
          </p>
        </div>
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800"
          >
            {toast}
          </div>
        )}
      </div>

      <search className="block bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5">
        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 items-end">
          <div className="lg:col-span-2">
            <label htmlFor="search-q" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Event or Venue
            </label>
            <input
              id="search-q"
              name="q"
              type="search"
              enterKeyHint="search"
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="Search by name or venue..."
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="search-category" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Category
            </label>
            <select
              id="search-category"
              name="category"
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="search-from" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
              From Date
            </label>
            <input
              id="search-from"
              name="fromDate"
              type="date"
              value={filters.fromDate}
              onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))}
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="search-to" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
              To Date
            </label>
            <input
              id="search-to"
              name="toDate"
              type="date"
              value={filters.toDate}
              onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))}
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="search-min-price" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Min $
              </label>
              <input
                id="search-min-price"
                name="minPrice"
                type="number"
                min="0"
                step="0.01"
                value={filters.minPrice}
                onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
                placeholder="0"
                className="w-full min-h-11 px-2.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="search-max-price" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Max $
              </label>
              <input
                id="search-max-price"
                name="maxPrice"
                type="number"
                min="0"
                step="0.01"
                value={filters.maxPrice}
                onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
                placeholder="Any"
                className="w-full min-h-11 px-2.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-6 flex items-center justify-end gap-2 pt-1">
            {isFiltered && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Reset
              </button>
            )}
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Search Events
            </button>
          </div>
        </form>
      </search>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
          <p className="text-lg font-semibold text-slate-900">No events found</p>
          <p className="text-sm mt-1">
            {isFiltered
              ? 'Try adjusting or clearing your search filters.'
              : 'No upcoming events are scheduled yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((event) => {
            const soldOut = event.seatsAvailable === 0;
            const past = isPastDateTime(event.dateTime);
            const disabled = soldOut || past;

            return (
              <article
                key={event.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${getCategoryBadgeClass(
                        event.category
                      )}`}
                    >
                      {event.category}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{event.eventCode}</span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 leading-snug mb-2">
                    {event.name}
                  </h2>

                  <dl className="space-y-1.5 text-sm text-slate-600">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Venue</dt>
                      <dd className="font-medium text-slate-800 text-right">{event.venue}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Date & Time</dt>
                      <dd className="font-medium text-slate-800 text-right">
                        {formatDateTime(event.dateTime)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Seats Available</dt>
                      <dd>
                        {soldOut ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-xs font-semibold">
                            Sold Out
                          </span>
                        ) : (
                          <span className="font-semibold text-emerald-700">
                            {event.seatsAvailable} left
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-xs text-slate-500">Ticket Price</span>
                    <span className="text-xl font-bold text-slate-900">
                      {formatPrice(event.ticketPrice)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleBookClick(event)}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-sm font-semibold text-white transition-colors cursor-pointer"
                  >
                    {soldOut ? 'Sold Out' : past ? 'Event Ended' : 'Book'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
    </section>
  );
}
