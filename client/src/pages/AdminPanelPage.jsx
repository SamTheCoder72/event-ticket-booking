import { useCallback, useEffect, useRef, useState } from 'react';
import { eventsApi } from '../services/api';
import AdminBookingsTab from '../components/AdminBookingsTab';
import {
  EVENT_CATEGORIES,
  formatDateTime,
  formatPrice,
  getCategoryBadgeClass,
  toDateTimeLocalValue,
} from '../utils/formatters';

const EMPTY_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export default function AdminPanelPage() {
  const [activeTab, setActiveTab] = useState('events');
  const tabRefs = useRef([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [seatInputs, setSeatInputs] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await eventsApi.search({});
      setEvents(data);
    } catch (err) {
      setError(err.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  function startEdit(event) {
    setEditingId(event.id);
    setError('');
    setSuccess('');
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category.toLowerCase(),
      dateTime: toDateTimeLocalValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const isoDate = new Date(form.dateTime).toISOString();
      const payload = {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: isoDate,
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      };

      if (editingId) {
        const updated = await eventsApi.update(editingId, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === editingId ? updated : ev)));
        setSuccess(`Updated event "${updated.name}".`);
        resetForm();
      } else {
        const created = await eventsApi.create(payload);
        setEvents((prev) => [...prev, created]);
        setSuccess(`Created event "${created.name}".`);
        resetForm();
      }
    } catch (err) {
      setError(err.message || 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    setError('');
    setSuccess('');
    try {
      await eventsApi.remove(id);
      setEvents((prev) => prev.filter((ev) => ev.id !== id));
      setConfirmDeleteId(null);
      if (editingId === id) resetForm();
      setSuccess('Event deleted.');
    } catch (err) {
      setError(err.message || 'Failed to delete event');
    }
  }

  async function handleAddSeats(id) {
    setError('');
    setSuccess('');
    const seats = Number(seatInputs[id]);
    if (!Number.isInteger(seats) || seats <= 0) {
      setError('Please enter a positive whole number of seats to add.');
      return;
    }

    try {
      const updated = await eventsApi.addSeats(id, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === id ? updated : ev)));
      setSeatInputs((prev) => ({ ...prev, [id]: '' }));
      setSuccess(`Added ${seats} seats to "${updated.name}".`);
    } catch (err) {
      setError(err.message || 'Failed to add seats');
    }
  }

  function handleTabKeyDown(e, index) {
    const tabs = ['events', 'bookings'];
    let nextIndex = null;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = tabs.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      setActiveTab(tabs[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Admin Panel</h1>
          <p className="text-slate-600 mt-1">
            Create, edit, delete events, manage seat inventory, and view all bookings.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Admin sections"
          className="flex flex-nowrap overflow-x-auto gap-1 border-b border-slate-200 sm:border-b-0"
        >
          <button
            ref={(el) => {
              tabRefs.current[0] = el;
            }}
            id="admin-tab-events"
            type="button"
            role="tab"
            aria-selected={activeTab === 'events'}
            tabIndex={activeTab === 'events' ? 0 : -1}
            onClick={() => setActiveTab('events')}
            onKeyDown={(e) => handleTabKeyDown(e, 0)}
            className={`flex-none px-4 py-2.5 text-sm font-semibold rounded-t-lg transition-colors cursor-pointer ${
              activeTab === 'events'
                ? 'text-indigo-700 bg-indigo-50/70'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Events
          </button>
          <button
            ref={(el) => {
              tabRefs.current[1] = el;
            }}
            id="admin-tab-bookings"
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookings'}
            tabIndex={activeTab === 'bookings' ? 0 : -1}
            onClick={() => setActiveTab('bookings')}
            onKeyDown={(e) => handleTabKeyDown(e, 1)}
            className={`flex-none px-4 py-2.5 text-sm font-semibold rounded-t-lg transition-colors cursor-pointer ${
              activeTab === 'bookings'
                ? 'text-indigo-700 bg-indigo-50/70'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Bookings
          </button>
        </div>
      </div>

      <div
        role="tabpanel"
        id="admin-panel-events"
        aria-labelledby="admin-tab-events"
        hidden={activeTab !== 'events'}
        className="space-y-8"
      >
        {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {success}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            {editingId ? 'Edit Event' : 'Add New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="evt-code" className="block text-sm font-medium text-slate-700 mb-1">
              Event Code
            </label>
            <input
              id="evt-code"
              name="eventCode"
              type="text"
              required
              value={form.eventCode}
              onChange={(e) => setForm((f) => ({ ...f, eventCode: e.target.value }))}
              placeholder="EVT-2027-01"
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="evt-name" className="block text-sm font-medium text-slate-700 mb-1">
              Event Name
            </label>
            <input
              id="evt-name"
              name="name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Summer Music Festival"
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="evt-venue" className="block text-sm font-medium text-slate-700 mb-1">
              Venue
            </label>
            <input
              id="evt-venue"
              name="venue"
              type="text"
              required
              value={form.venue}
              onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
              placeholder="Central Stadium"
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="evt-category" className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              id="evt-category"
              name="category"
              required
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="evt-datetime" className="block text-sm font-medium text-slate-700 mb-1">
              Date & Time
            </label>
            <input
              id="evt-datetime"
              name="dateTime"
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => setForm((f) => ({ ...f, dateTime: e.target.value }))}
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="evt-price" className="block text-sm font-medium text-slate-700 mb-1">
                Price ($)
              </label>
              <input
                id="evt-price"
                name="ticketPrice"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.ticketPrice}
                onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
                placeholder="49.99"
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="evt-seats" className="block text-sm font-medium text-slate-700 mb-1">
                Seats
              </label>
              <input
                id="evt-seats"
                name="seatsAvailable"
                type="number"
                min="0"
                step="1"
                required
                value={form.seatsAvailable}
                onChange={(e) => setForm((f) => ({ ...f, seatsAvailable: e.target.value }))}
                placeholder="100"
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {submitting ? 'Saving...' : editingId ? 'Update Event' : 'Add Event'}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Manage Events</h2>

        {loading ? (
          <div className="h-40 rounded-2xl bg-slate-200/70 animate-pulse" />
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-600">
            No events created yet.
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <article
                key={event.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-slate-400">{event.eventCode}</span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border capitalize ${getCategoryBadgeClass(
                        event.category
                      )}`}
                    >
                      {event.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{event.name}</h3>
                  </div>

                  <p className="text-sm text-slate-600">
                    {event.venue} · {formatDateTime(event.dateTime)} ·{' '}
                    <strong className="text-slate-800">{formatPrice(event.ticketPrice)}</strong> ·{' '}
                    <strong className="text-indigo-700">{event.seatsAvailable} seats</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor={`add-seats-${event.id}`} className="sr-only">
                      Seats to add for {event.name}
                    </label>
                    <input
                      id={`add-seats-${event.id}`}
                      type="number"
                      min="1"
                      step="1"
                      placeholder="+ Seats"
                      value={seatInputs[event.id] || ''}
                      onChange={(e) =>
                        setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                      }
                      className="w-24 min-h-9 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSeats(event.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white cursor-pointer"
                    >
                      Add Seats
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => startEdit(event)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Edit
                  </button>

                  {confirmDeleteId === event.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(event.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(event.id)}
                      className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      </div>

      <div
        role="tabpanel"
        id="admin-panel-bookings"
        aria-labelledby="admin-tab-bookings"
        hidden={activeTab !== 'bookings'}
      >
        <AdminBookingsTab isActive={activeTab === 'bookings'} />
      </div>
    </section>
  );
}
