import { monthKey, normalizeAmount, shiftMonth, shortMonth, todayISO } from '@/lib/format';

export function inRange(transactions, start, end) {
  return transactions.filter((tx) => {
    const date = String(tx.date || '').slice(0, 10);
    return date >= start && date <= end;
  });
}

export function totals(transactions) {
  let income = 0;
  let expense = 0;
  transactions.forEach((tx) => {
    const amount = normalizeAmount(tx.amount);
    if (tx.type === 'income') income += amount;
    else expense += amount;
  });
  return {
    income: normalizeAmount(income),
    expense: normalizeAmount(expense),
    balance: normalizeAmount(income - expense),
  };
}

export function sumByType(transactions, type) {
  return normalizeAmount(
    transactions
      .filter((tx) => tx.type === type)
      .reduce((sum, tx) => sum + normalizeAmount(tx.amount), 0),
  );
}

export function groupByCategory(transactions, type = 'expense') {
  const map = new Map();
  transactions
    .filter((tx) => tx.type === type)
    .forEach((tx) => {
      const key = tx.category_id || 'none';
      const current = map.get(key) || { category_id: key, value: 0, count: 0 };
      current.value = normalizeAmount(current.value + normalizeAmount(tx.amount));
      current.count += 1;
      map.set(key, current);
    });
  return [...map.values()].sort((a, b) => b.value - a.value);
}

export function expensesByCategory(transactions, categories) {
  const byId = categories.reduce((acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  }, {});
  return groupByCategory(transactions, 'expense').map((row) => ({
    ...row,
    name: byId[row.category_id]?.name || 'Без категорії',
    icon: byId[row.category_id]?.icon || 'tag',
  }));
}

/** Last `count` months ending with the current one, with income/expense sums. */
export function monthlySeries(transactions, count = 6) {
  const [year, month] = todayISO().split('-').map(Number);
  const buckets = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const period = shiftMonth(month, year, -i);
    buckets.push({ ...period, label: shortMonth(period.month, period.year), income: 0, expense: 0 });
  }
  const index = new Map(buckets.map((bucket) => [`${bucket.year}-${String(bucket.month).padStart(2, '0')}`, bucket]));
  transactions.forEach((tx) => {
    const key = monthKey(tx.date);
    const bucket = index.get(key);
    if (!bucket) return;
    const amount = normalizeAmount(tx.amount);
    if (tx.type === 'income') bucket.income = normalizeAmount(bucket.income + amount);
    else bucket.expense = normalizeAmount(bucket.expense + amount);
  });
  return buckets;
}

/** Spent amount for a category (or every expense when categoryId is empty). */
export function spentFor(transactions, categoryId) {
  return normalizeAmount(
    transactions
      .filter((tx) => tx.type === 'expense' && (!categoryId || tx.category_id === categoryId))
      .reduce((sum, tx) => sum + normalizeAmount(tx.amount), 0),
  );
}

export function budgetStatus(spent, limit) {
  if (!limit || limit <= 0) return { percent: 0, tone: 'muted', label: '' };
  const percent = Math.round((spent / limit) * 100);
  if (percent >= 100) return { percent, tone: 'over', label: 'Перевищено' };
  if (percent >= 85) return { percent, tone: 'warn', label: 'Близько до ліміту' };
  return { percent, tone: 'ok', label: '' };
}