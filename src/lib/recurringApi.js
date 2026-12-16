import { base44 } from '@/api/base44Client';
import { todayISO } from '@/lib/format';
import { nextDueAfter } from '@/lib/recurringDates';
import { listAll } from '@/lib/financeApi';

/** Усі екземпляри регулярних платежів користувача, відсортовані за датою. */
export async function fetchInstances() {
  return listAll('PaymentInstance', {}, { sort: 'due_date' });
}

/** Актуалізація розкладу платежів на сервері (без створення транзакцій). */
export async function refreshRecurringInstances() {
  const response = await base44.functions.invoke('processRecurringPayments', {});
  return response?.data || response;
}

/**
 * Позначає екземпляр платежу оплаченим:
 *  - перевіряє, чи вже не сплачено (захист від повторного/одночасного натискання);
 *  - шукає існуючу транзакцію для цього платежу й дати (захист від дублювання);
 *  - інакше створює транзакцію з фактичною датою оплати;
 *  - позначає екземпляр сплаченим і зсуває дату наступного платежу.
 */
export async function markInstancePaid(instance, payment) {
  // 1. Свіжий стан екземпляра — захист від повторного натискання.
  const fresh = await base44.entities.PaymentInstance.get(instance.id);
  if (fresh?.status === 'paid' || fresh?.transaction_id) {
    return { skipped: 'already-paid' };
  }

  const today = todayISO();
  const paymentId = instance.recurring_payment_id || payment?.id;
  const type = instance.type || payment?.type || 'expense';
  const amount = Math.round(Number(instance.amount || payment?.amount || 0) * 100) / 100;
  const categoryId = instance.category_id || payment?.category_id || '';
  const note = instance.note || payment?.note || '';
  const description = payment?.name || instance.name || 'Регулярний платіж';

  // 2. Захист від дублювання: чи не існує вже транзакція для цього платежу та дати.
  const existing = await base44.entities.Transaction.filter(
    { recurring_payment_id: paymentId, date: String(instance.due_date || '').slice(0, 10) },
    { limit: 1 },
  );
  const found = existing?.items?.[0] || (Array.isArray(existing) ? existing[0] : null);

  let transactionId;
  let paidDate;
  if (found) {
    transactionId = found.id;
    paidDate = found.date;
  } else {
    const tx = await base44.entities.Transaction.create({
      type,
      amount,
      category_id: categoryId,
      date: today,
      description: note ? `${description} — ${note}` : description,
      recurring_payment_id: paymentId,
    });
    transactionId = tx.id;
    paidDate = today;
  }

  // 3. Позначаємо екземпляр оплаченим.
  await base44.entities.PaymentInstance.update(instance.id, {
    status: 'paid',
    paid_date: paidDate,
    transaction_id: transactionId,
  });

  // 4. Зсуваємо дату наступного платежу.
  if (payment?.start_date && payment?.frequency) {
    const next = nextDueAfter(payment.start_date, payment.frequency, instance.due_date);
    if (next) {
      await base44.entities.RecurringPayment.update(paymentId, { next_due_date: next });
    }
  }

  return { transactionId, paidDate };
}