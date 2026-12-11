const CATEGORY_BADGE_STYLES = {
  concert: 'bg-purple-100 text-purple-800 border-purple-200',
  music: 'bg-purple-100 text-purple-800 border-purple-200',
  conference: 'bg-sky-100 text-sky-800 border-sky-200',
  tech: 'bg-sky-100 text-sky-800 border-sky-200',
  sports: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  theatre: 'bg-amber-100 text-amber-800 border-amber-200',
};

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export function getCategoryBadgeClass(category) {
  const key = String(category || '').trim().toLowerCase();
  return CATEGORY_BADGE_STYLES[key] || 'bg-slate-100 text-slate-800 border-slate-200';
}

export function formatDateTime(isoString) {
  if (!isoString) return '';
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(isoString)
    ? `${isoString.replace(' ', 'T')}Z`
    : isoString;
  const timestamp = Date.parse(normalized);
  if (Number.isNaN(timestamp)) return isoString || '';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}

export function formatPrice(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

export function isPastDateTime(isoString) {
  const timestamp = Date.parse(isoString);
  return Number.isNaN(timestamp) ? false : timestamp <= Date.now();
}

export function toDateTimeLocalValue(isoString) {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) return '';
  const d = new Date(timestamp);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
