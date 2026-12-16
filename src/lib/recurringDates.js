import { parseISO, toISODate } from '@/lib/format';

// Періодичності регулярних платежів.
export const RECURRING_PERIODS = [
  { value: 'weekly', label: 'Щотижня' },
  { value: 'monthly', label: 'Щомісяця' },
  { value: 'quarterly', label: 'Щокварталу' },
  { value: 'yearly', label: 'Щороку' },
];

const MONTH_STEP = { monthly: 1, quarterly: 3, yearly: 12 };

/**
 * Дата index-го (з 0) повторення платежу від дати початку.
 * Щомісячні/щоквартальні/щорічні платежі зберігають початковий день повторення,
 * обмежуючись останнім днем місяця, коли їх не вистачає (це стосується й 29 лютого
 * у високосні роки).
 */
export function dueAt(startDate, frequency, index) {
  const base = parseISO(startDate);
  if (frequency === 'weekly') {
    const d = new Date(base);
    d.setDate(d.getDate() + 7 * index);
    return toISODate(d);
  }
  const step = MONTH_STEP[frequency] || 1;
  const totalMonths = base.getMonth() + step * index;
  const year = base.getFullYear() + Math.floor(totalMonths / 12);
  const month = ((totalMonths % 12) + 12) % 12;
  const anchorDay = base.getDate();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const day = Math.min(anchorDay, lastDay);
  return toISODate(new Date(year, month, day, 12));
}

/** Найближча дата платежу після afterDate (невключно). */
export function nextDueAfter(startDate, frequency, afterDate) {
  const base = parseISO(startDate);
  const after = parseISO(afterDate);
  const diffDays = Math.max(0, (after - base) / 86400000);
  let idx;
  if (frequency === 'weekly') idx = Math.ceil(diffDays / 7);
  else {
    const step = MONTH_STEP[frequency] || 1;
    idx = Math.ceil(diffDays / (30 * step));
  }
  idx = Math.max(0, idx);
  let guard = 0;
  let due = dueAt(startDate, frequency, idx);
  const afterISO = String(afterDate || '').slice(0, 10);
  while (due <= afterISO && guard < 6) {
    idx += 1;
    due = dueAt(startDate, frequency, idx);
    guard += 1;
  }
  return due;
}

/** Кількість днів між двома ISO-датами (from → to). */
export function daysBetween(fromISO, toISO) {
  return Math.round((parseISO(toISO) - parseISO(fromISO)) / 86400000);
}

/**
 * Актуальний статус екземпляра платежу з урахуванням збереженого стану та дати.
 *   scheduled — заплановано на майбутнє;
 *   paid      — сплачено (є транзакція);
 *   overdue   — прострочено (до 7 днів);
 *   missed    — пропущено (понад 7 днів без оплати).
 */
export function instanceStatus(instance, today) {
  if (!instance) return 'scheduled';
  if (instance.status === 'paid' || instance.transaction_id) return 'paid';
  const due = String(instance.due_date || '').slice(0, 10);
  if (!due) return 'scheduled';
  if (due >= today) return 'scheduled';
  return daysBetween(due, today) > 7 ? 'missed' : 'overdue';
}

export const STATUS_META = {
  scheduled: { label: 'Очікується', badge: 'bg-brand-soft text-brand-deep' },
  paid: { label: 'Оплачено', badge: 'bg-brand-deep text-brand-cream' },
  overdue: { label: 'Прострочено', badge: 'bg-[#F6E9DF] text-[#8A5A3F]' },
  missed: { label: 'Пропущено', badge: 'bg-brand-sand/70 text-brand-ink/60' },
};