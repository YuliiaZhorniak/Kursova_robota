import { base44 } from '@/api/base44Client';
import { DEFAULT_CATEGORIES } from '@/lib/defaultCategories';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isRateLimitError(err) {
  const text = `${err?.message || ''} ${err?.details || ''}`;
  return /Rate limit exceeded/i.test(text) || err?.status === 429 || err?.statusCode === 429;
}

function retrySeconds(err) {
  const text = `${err?.message || ''} ${err?.details || ''}`;
  const match = text.match(/Retry after (\d+)s/i);
  return match ? parseInt(match[1], 10) : 2;
}

async function fetchPage(entityName, query, params) {
  try {
    return await base44.entities[entityName].filter(query, params);
  } catch (err) {
    if (isRateLimitError(err)) {
      await sleep((retrySeconds(err) + 1) * 1000);
      return base44.entities[entityName].filter(query, params);
    }
    throw err;
  }
}

/** In-flight de-duplication: identical concurrent list calls share one request. */
const inflight = new Map();

/** Fetch every page of an entity, newest-first by default. */
export async function listAll(entityName, query = {}, options = {}) {
  const key = JSON.stringify({ entityName, query, options });
  const existing = inflight.get(key);
  if (existing) return existing;

  const run = (async () => {
    const items = [];
    let cursor;
    for (let i = 0; i < 20; i += 1) {
      const params = { limit: 500, ...options };
      if (cursor) params.cursor = cursor;
      const page = await fetchPage(entityName, query, params);
      const batch = Array.isArray(page) ? page : page?.items || [];
      items.push(...batch);
      if (Array.isArray(page) || !page?.has_more || !page?.next_cursor) break;
      cursor = page?.next_cursor;
    }
    return items;
  })();

  inflight.set(key, run);
  try {
    return await run;
  } finally {
    inflight.delete(key);
  }
}

export function fetchTransactions() {
  return listAll('Transaction', {}, { sort: '-date' });
}

/** Fetch transactions within an inclusive date range (start/end are YYYY-MM-DD). */
export function fetchTransactionsByRange(start, end) {
  return listAll('Transaction', { date: { $gte: start, $lte: end } }, { sort: '-date' });
}

export async function fetchCategories(userId) {
  const storageKey = userId ? `skarbnychka_categories_ready_${userId}` : null;
  let items = await listAll('Category', {}, { sort: 'name' });
  if (!items.length && (!storageKey || !localStorage.getItem(storageKey))) {
    await base44.entities.Category.bulkCreate(DEFAULT_CATEGORIES);
    items = await listAll('Category', {}, { sort: 'name' });
  }
  if (items.length && storageKey) localStorage.setItem(storageKey, '1');
  return items;
}

export function fetchBudgets(month, year) {
  return listAll('Budget', { month, year });
}

export function fetchGoals() {
  return listAll('FinancialGoal', {}, { sort: '-created_date' });
}

export function fetchRecurring() {
  return listAll('RecurringPayment', {}, { sort: 'next_due_date' });
}

export async function processRecurringPayments() {
  const response = await base44.functions.invoke('processRecurringPayments', {});
  return response.data;
}

export function categoryMap(categories) {
  return categories.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {});
}