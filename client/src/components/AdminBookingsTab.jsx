import { useCallback, useEffect, useMemo, useState } from 'react';
import { bookingsApi } from '../services/api';
import { formatDateTime, formatPrice } from '../utils/formatters';

export default function AdminBookingsTab({ isActive }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingsApi.getAll();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isActive) {
      loadBookings();
    }
  }, [isActive, loadBookings]);

  const summary = useMemo(() => {
    let confirmedCount = 0;
    let totalTicketsSold = 0;
    let totalRevenue = 0;

    for (const booking of bookings) {
      if (booking.status !== 'cancelled') {
        confirmedCount += 1;
        totalTicketsSold += Number(booking.tickets) || 0;
        totalRevenue += Number(booking.totalPrice) || 0;
      }
    }

    return {
      totalBookings: bookings.length,
      confirmedCount,
      totalTicketsSold,
      totalRevenue,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (statusFilter !== 'all' && booking.status !== statusFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const userEmail = String(booking.userEmail || '').toLowerCase();
      const eventTitle = String(booking.eventTitle || '').toLowerCase();
      return userEmail.includes(query) || eventTitle.includes(query);
    });
  }, [bookings, searchQuery, statusFilter]);

  const hasActiveFilters = searchQuery.trim() !== '' || statusFilter !== 'all';

  function handleClearFilters() {
    setSearchQuery('');
    setStatusFilter('all');
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Bookings
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{summary.totalBookings}</p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.confirmedCount} confirmed
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Tickets Sold
          </p>
          <p className="mt-2 text-3xl font-bold text-indigo-700">{summary.totalTicketsSold}</p>
          <p className="mt-1 text-xs text-slate-500">Across confirmed bookings</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Revenue
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {formatPrice(summary.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">From confirmed bookings</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            <div>
              <label
                htmlFor="admin-bookings-search"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Search Bookings
              </label>
              <input
                id="admin-bookings-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by user email or event name..."
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="admin-bookings-status"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Filter by Status
              </label>
              <select
                id="admin-bookings-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="min-h-11 px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={loadBookings}
              disabled={loading}
              className="min-h-11 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {loading && bookings.length === 0 ? (
        <div className="h-48 rounded-2xl bg-slate-200/70 animate-pulse" />
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
          <p className="text-lg font-semibold text-slate-900">No bookings yet</p>
          <p className="text-sm mt-1">
            Bookings submitted by users will appear here once created.
          </p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-600">
          <p className="text-base font-semibold text-slate-900">
            No bookings match your search or status filter
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-3 px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 px-1">
            <span>
              Showing {filteredBookings.length} of {bookings.length}{' '}
              {bookings.length === 1 ? 'booking' : 'bookings'}
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-bookings-caption"
            className="bookings-table-wrapper bg-white rounded-2xl border border-slate-200 shadow-xs"
          >
            <table className="bookings-table text-left text-sm">
              <caption id="admin-bookings-caption" className="sr-only">
                All event ticket bookings
              </caption>
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                <tr>
                  <th scope="col" className="px-4 py-3.5 border-b border-slate-200 whitespace-nowrap">
                    Booking ID
                  </th>
                  <th scope="col" className="px-4 py-3.5 border-b border-slate-200 whitespace-nowrap">
                    User Name
                  </th>
                  <th scope="col" className="px-4 py-3.5 border-b border-slate-200 whitespace-nowrap">
                    User Email
                  </th>
                  <th scope="col" className="px-4 py-3.5 border-b border-slate-200 whitespace-nowrap">
                    Event Name
                  </th>
                  <th scope="col" className="px-4 py-3.5 border-b border-slate-200 whitespace-nowrap">
                    Tickets
                  </th>
                  <th scope="col" className="px-4 py-3.5 border-b border-slate-200 whitespace-nowrap">
                    Total Price
                  </th>
                  <th scope="col" className="px-4 py-3.5 border-b border-slate-200 whitespace-nowrap">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3.5 border-b border-slate-200 whitespace-nowrap">
                    Booking Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredBookings.map((booking) => {
                  const isConfirmed = booking.status === 'confirmed';
                  return (
                    <tr key={booking.id} className="hover:bg-slate-50/70 transition-colors">
                      <th
                        scope="row"
                        className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap"
                      >
                        #{booking.id}
                      </th>
                      <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {booking.userName}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                        {booking.userEmail}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900">{booking.eventTitle}</div>
                        {booking.eventDate && (
                          <div className="text-xs text-slate-500">
                            {formatDateTime(booking.eventDate)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {booking.tickets}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {formatPrice(booking.totalPrice)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                            isConfirmed
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                        {formatDateTime(booking.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
