export const APP_TIMEZONE = 'Europe/Kyiv';

export const CURRENCIES = [
  { value: 'UAH', symbol: '₴', label: 'Гривня' },
  { value: 'USD', symbol: '$', label: 'Долар США' },
  { value: 'EUR', symbol: '€', label: 'Євро' },
  { value: 'PLN', symbol: 'zł', label: 'Злотий' },
];

export function normalizeAmount(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

export function formatMoney(value, currency = 'UAH') {
  const amount = normalizeAmount(value);
  const symbol = currencySymbol(currency);
  try {
    const formatted = new Intl.NumberFormat('uk-UA', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return `${formatted}\u00A0${symbol}`;
  } catch (e) {
    return `${amount.toFixed(2)}\u00A0${symbol}`;
  }
}

export function formatPlain(value) {
  return new Intl.NumberFormat('uk-UA', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(normalizeAmount(value));
}

export function currencySymbol(currency = 'UAH') {
  return CURRENCIES.find((c) => c.value === currency)?.symbol || '₴';
}

/** Today in Europe/Kyiv as YYYY-MM-DD */
export function todayISO() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return parts;
}

export function monthKey(dateStr) {
  return String(dateStr || '').slice(0, 7);
}

export function parseISO(dateStr) {
  return new Date(`${String(dateStr || '').slice(0, 10)}T12:00:00`);
}

export function formatDate(dateStr, opts = {}) {
  if (!dateStr) return '—';
  const options = { day: '2-digit', month: 'short', ...opts };
  return new Intl.DateTimeFormat('uk-UA', options).format(parseISO(dateStr));
}

export function formatFullDate(dateStr) {
  return formatDate(dateStr, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatTodayLong() {
  return new Intl.DateTimeFormat('uk-UA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: APP_TIMEZONE,
  }).format(new Date());
}

const MONTH_NAMES = [
  'січень', 'лютий', 'березень', 'квітень', 'травень', 'червень',
  'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень',
];

export function monthLabel(monthIndex) {
  return MONTH_NAMES[monthIndex] || '';
}

export function monthTitle(month, year) {
  const idx = Number(month) - 1;
  return `${MONTH_NAMES[idx] || ''} ${year}`;
}

export function shortMonth(month, year) {
  const idx = Number(month) - 1;
  const name = MONTH_NAMES[idx] || '';
  return `${name.slice(0, 3)}${year ? ` ${String(year).slice(2)}` : ''}`;
}

export function monthRange(month, year) {
  const m = Number(month);
  const y = Number(year);
  const start = `${y}-${String(m).padStart(2, '0')}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const end = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

export function currentPeriod() {
  const [y, m] = String(todayISO()).split('-');
  return { month: Number(m), year: Number(y) };
}

export function shiftMonth(month, year, delta) {
  const date = new Date(year, month - 1 + delta, 1);
  return { month: date.getMonth() + 1, year: date.getFullYear() };
}

export function addMonthsToDate(dateStr, months) {
  const date = parseISO(dateStr);
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const day = Math.min(date.getDate(), lastDay);
  const result = new Date(target.getFullYear(), target.getMonth(), day, 12);
  return toISODate(result);
}

export function addDaysToDate(dateStr, days) {
  const date = parseISO(dateStr);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function nextDueDate(startDate, frequency, fromDate = null) {
  const base = fromDate || startDate;
  if (frequency === 'weekly') return addDaysToDate(base, 7);
  if (frequency === 'yearly') return addMonthsToDate(base, 12);
  return addMonthsToDate(base, 1);
}

export const FREQUENCIES = [
  { value: 'weekly', label: 'Щотижня' },
  { value: 'monthly', label: 'Щомісяця' },
  { value: 'quarterly', label: 'Щокварталу' },
  { value: 'yearly', label: 'Щороку' },
];

export function frequencyLabel(value) {
  return FREQUENCIES.find((f) => f.value === value)?.label || '—';
}

export function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: APP_TIMEZONE }).format(new Date()),
  );
  if (hour < 5) return 'Доброї ночі';
  if (hour < 12) return 'Доброго ранку';
  if (hour < 18) return 'Доброго дня';
  return 'Доброго вечора';
}

export function initials(name, email) {
  const source = (name || email || 'К').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}