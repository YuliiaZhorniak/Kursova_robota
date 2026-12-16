import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

function todayInKyiv() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Kyiv',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function parse(dateStr) {
  return new Date(`${String(dateStr).slice(0, 10)}T12:00:00Z`);
}

function toISO(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateStr, days) {
  const base = parse(dateStr);
  base.setUTCDate(base.getUTCDate() + days);
  return toISO(base);
}

const MONTH_STEP = { monthly: 1, quarterly: 3, yearly: 12 };

// Дата index-го повторення від початку з preservation anchor day (UTC-логіка).
function dueAt(startDate, frequency, index) {
  const base = parse(startDate);
  if (frequency === 'weekly') {
    const d = new Date(base);
    d.setUTCDate(d.getUTCDate() + 7 * index);
    return toISO(d);
  }
  const step = MONTH_STEP[frequency] || 1;
  const totalMonths = base.getUTCMonth() + step * index;
  const year = base.getUTCFullYear() + Math.floor(totalMonths / 12);
  const month = ((totalMonths % 12) + 12) % 12;
  const anchorDay = base.getUTCDate();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(anchorDay, lastDay);
  return toISO(new Date(Date.UTC(year, month, day, 12)));
}

// Орієнтовний індекс першого повторення не раніше fromISO.
function firstIndex(startDate, frequency, fromISO) {
  const start = parse(startDate);
  const from = parse(fromISO);
  const diffMs = from.getTime() - start.getTime();
  if (diffMs <= 0) return 0;
  const days = diffMs / 86400000;
  if (frequency === 'weekly') return Math.floor(days / 7);
  if (frequency === 'yearly') return Math.max(0, Math.floor(days / 365));
  if (frequency === 'quarterly') return Math.max(0, Math.floor(days / 91));
  return Math.max(0, Math.floor(days / 30));
}

function daysBetween(aISO, bISO) {
  return Math.round((parse(bISO).getTime() - parse(aISO).getTime()) / 86400000);
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const today = todayInKyiv();
    const horizon = addDays(today, 60);
    const pastWindow = addDays(today, -30);

    const page = await base44.entities.RecurringPayment.filter({ is_active: true }, { limit: 200 });
    const payments = page?.items || (Array.isArray(page) ? page : []);

    let createdInstances = 0;
    let updatedPayments = 0;

    for (const payment of payments) {
      if (!payment.start_date) continue;
      const amount = Number(payment.amount);
      if (!Number.isFinite(amount)) continue;
      const freq = payment.frequency || 'monthly';

      // Генеруємо екземпляри у вікні [pastWindow, horizon].
      let idx = Math.max(0, firstIndex(payment.start_date, freq, pastWindow) - 1);
      let due = dueAt(payment.start_date, freq, idx);
      let guard = 0;
      while (due < pastWindow && guard < 200) {
        idx += 1;
        due = dueAt(payment.start_date, freq, idx);
        guard += 1;
      }

      while (due <= horizon && guard < 400) {
        const existing = await base44.entities.PaymentInstance.filter(
          { recurring_payment_id: payment.id, due_date: due },
          { limit: 1 },
        );
        const found = existing?.items || (Array.isArray(existing) ? existing : []);
        if (!found.length) {
          let status = 'scheduled';
          if (due < today) status = daysBetween(due, today) > 7 ? 'missed' : 'overdue';
          await base44.entities.PaymentInstance.create({
            recurring_payment_id: payment.id,
            name: payment.name,
            type: payment.type,
            amount: Math.round(amount * 100) / 100,
            category_id: payment.category_id || '',
            due_date: due,
            status,
            note: payment.note || '',
          });
          createdInstances += 1;
        }
        idx += 1;
        due = dueAt(payment.start_date, freq, idx);
        guard += 1;
      }

      // Зсуваємо next_due_date до першого повторення після сьогодні.
      let nIdx = firstIndex(payment.start_date, freq, today);
      let nDue = dueAt(payment.start_date, freq, nIdx);
      let nGuard = 0;
      while (nDue <= today && nGuard < 6) {
        nIdx += 1;
        nDue = dueAt(payment.start_date, freq, nIdx);
        nGuard += 1;
      }
      if (nDue && nDue !== String(payment.next_due_date || '').slice(0, 10)) {
        await base44.entities.RecurringPayment.update(payment.id, { next_due_date: nDue });
        updatedPayments += 1;
      }
    }

    return Response.json({
      ok: true,
      created_instances: createdInstances,
      updated_payments: updatedPayments,
      today,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}