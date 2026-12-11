const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getStoredToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data;
}

export const authApi = {
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
};

export const eventsApi = {
  getUpcoming: () => request('/events'),
  search: (filters) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        params.set(key, String(value).trim());
      }
    }
    const qs = params.toString();
    return request(qs ? `/events/search?${qs}` : '/events/search');
  },
  create: (payload) =>
    request('/events', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => request(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id, seats) =>
    request(`/events/${id}/add-seats`, { method: 'POST', body: JSON.stringify({ seats }) }),
  book: (id, tickets) =>
    request(`/events/${id}/book`, { method: 'POST', body: JSON.stringify({ tickets }) }),
};

export const bookingsApi = {
  getAll: () => request('/bookings'),
  getMine: () => request('/bookings/me'),
  cancel: (id) => request(`/bookings/${id}/cancel`, { method: 'POST' }),
};
