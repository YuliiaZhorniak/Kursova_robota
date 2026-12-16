import { useCallback, useEffect, useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, Wallet, PieChart as PieIcon, CalendarRange } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import useCurrency from '@/hooks/useCurrency';
import PageHeader from '@/components/PageHeader';
import FlowChart from '@/components/dashboard/FlowChart';
import CategoryDonut from '@/components/dashboard/CategoryDonut';
import EmptyState from '@/components/EmptyState';
import { fetchCategories, fetchTransactions } from '@/lib/financeApi';
import { expensesByCategory, inRange, totals } from '@/lib/finance';
import {
  currentPeriod, formatMoney, monthRange, normalizeAmount, shiftMonth, shortMonth, todayISO,
} from '@/lib/format';
import { Input } from '@/components/ui/input';
import Money from '@/components/Money';
import { cn } from '@/lib/utils';

const PRESETS = [
  { value: 'month', label: 'Місяць' },
  { value: 'quarter', label: 'Квартал' },
  { value: 'year', label: 'Рік' },
  { value: 'custom', label: 'Довільний' },
];

function quarterRange(month, year) {
  const startMonth = Math.floor((month - 1) / 3) * 3 + 1;
  const endMonth = startMonth + 2;
  const start = `${year}-${String(startMonth).padStart(2, '0')}-01`;
  const end = `${year}-${String(endMonth).padStart(2, '0')}-${String(new Date(year, endMonth, 0).getDate()).padStart(2, '0')}`;
  return { start, end };
}

function yearRange(year) {
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

function monthlyBuckets(transactions, start, end) {
  const [sy, sm] = start.split('-').map(Number);
  const [ey, em] = end.split('-').map(Number);
  const buckets = [];
  let y = sy;
  let m = sm;
  let guard = 0;
  while ((y < ey || (y === ey && m <= em)) && guard < 48) {
    buckets.push({ month: m, year: y, label: shortMonth(m, y), income: 0, expense: 0 });
    const next = shiftMonth(m, y, 1);
    m = next.month;
    y = next.year;
    guard += 1;
  }
  const index = new Map(buckets.map((b) => [`${b.year}-${String(b.month).padStart(2, '0')}`, b]));
  transactions.forEach((tx) => {
    const key = String(tx.date || '').slice(0, 7);
    const bucket = index.get(key);
    if (!bucket) return;
    const amount = normalizeAmount(tx.amount);
    if (tx.type === 'income') bucket.income = normalizeAmount(bucket.income + amount);
    else bucket.expense = normalizeAmount(bucket.expense + amount);
  });
  return buckets;
}

export default function Statistics() {
  const { user } = useAuth();
  const currency = useCurrency();
  const { month, year } = currentPeriod();
  const [preset, setPreset] = useState('month');
  const [custom, setCustom] = useState({ from: `${year}-${String(month).padStart(2, '0')}-01`, to: todayISO() });
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [txs, cats] = await Promise.all([fetchTransactions(), fetchCategories(user?.id)]);
    setTransactions(txs);
    setCategories(cats);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const range = useMemo(() => {
    if (preset === 'month') return monthRange(month, year);
    if (preset === 'quarter') return quarterRange(month, year);
    if (preset === 'year') return yearRange(year);
    return { start: custom.from, end: custom.to };
  }, [preset, custom, month, year]);

  const periodTxs = useMemo(() => inRange(transactions, range.start, range.end), [transactions, range]);
  const summary = useMemo(() => totals(periodTxs), [periodTxs]);
  const donut = useMemo(() => expensesByCategory(periodTxs, categories), [periodTxs, categories]);
  const series = useMemo(() => monthlyBuckets(periodTxs, range.start, range.end), [periodTxs, range]);
  const topCategories = donut.slice(0, 5);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Аналітика"
        title="Статистика"
        subtitle="Динаміка доходів і витрат за обраний період."
      />

      <div className="surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex rounded-[12px] bg-brand-cream p-1">
          {PRESETS.map((option) => (
            <button
              key={option.value}
              onClick={() => setPreset(option.value)}
              className={cn(
                'flex-1 min-w-0 rounded-[9px] px-2 py-1.5 text-[11.5px] font-semibold transition-colors sm:flex-none sm:px-3 sm:text-[12px]',
                preset === option.value ? 'bg-brand-paper text-brand-deep shadow-sm' : 'text-brand-mid',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {preset === 'custom' ? (
          <div className="flex items-center gap-2">
            <CalendarRange className="h-4 w-4 shrink-0 text-brand-mid" />
            <Input
              type="date"
              value={custom.from}
              onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))}
              className="h-9 min-w-0 flex-1 rounded-[10px] border-brand-sand bg-brand-paper text-[12.5px]"
            />
            <span className="shrink-0 text-[12px] text-brand-mid">—</span>
            <Input
              type="date"
              value={custom.to}
              onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
              className="h-9 min-w-0 flex-1 rounded-[10px] border-brand-sand bg-brand-paper text-[12.5px]"
            />
          </div>
        ) : (
          <p className="text-[12.5px] text-brand-mid">
            {range.start} — {range.end}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          { label: 'Доходи', value: summary.income, icon: TrendingUp, tone: 'text-brand-deep' },
          { label: 'Витрати', value: summary.expense, icon: TrendingDown, tone: 'text-[#8A5A3F]' },
          { label: 'Баланс', value: summary.balance, icon: Wallet, tone: 'text-brand-deep' },
          {
            label: 'Операцій',
            value: periodTxs.length,
            icon: PieIcon,
            tone: 'text-brand-deep',
            raw: true,
          },
        ].map((item) => (
          <div key={item.label} className="surface px-4 py-4">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-brand-mid">{item.label}</span>
              <item.icon className="h-4 w-4 shrink-0 text-brand-mid" strokeWidth={1.8} />
            </div>
            <p className={cn('mt-2 min-w-0 font-display leading-tight', item.tone)}>
              {item.raw ? (
                <span className="block whitespace-nowrap text-[18px] sm:text-[22px]">{item.value}</span>
              ) : (
                <Money value={item.value} currency={currency} base={22} min={12} />
              )}
            </p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="surface flex h-[260px] items-center justify-center">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-sand border-t-brand-deep" />
        </div>
      ) : !periodTxs.length ? (
        <div className="surface p-5">
          <EmptyState
            icon={PieIcon}
            title="Немає даних за період"
            description="Оберіть інший період або додайте операції, щоб побачити статистику."
          />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="surface p-5 sm:p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-semibold text-brand-deep">Динаміка за місяцями</h2>
                <p className="mt-0.5 text-[12.5px] text-brand-mid">Доходи та витрати</p>
              </div>
              <div className="flex items-center gap-4 text-[11.5px] text-brand-mid">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-deep" /> Доходи</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-sand" /> Витрати</span>
              </div>
            </div>
            <div className="mt-5">
              <FlowChart data={series} />
            </div>
          </section>

          <section className="surface p-5 sm:p-6">
            <h2 className="text-[15.5px] font-semibold text-brand-deep">Витрати за категоріями</h2>
            <p className="mt-0.5 text-[12.5px] text-brand-mid">За обраний період</p>
            <div className="mt-5">
              {donut.length ? (
                <CategoryDonut items={donut} total={summary.expense} currency={currency} />
              ) : (
                <p className="py-10 text-center text-[13px] text-brand-mid">Витрат за період немає.</p>
              )}
            </div>
          </section>

          {topCategories.length ? (
            <section className="surface p-5 sm:p-6 lg:col-span-3">
              <h2 className="text-[15.5px] font-semibold text-brand-deep">Найбільші категорії витрат</h2>
              <p className="mt-0.5 text-[12.5px] text-brand-mid">Топ-5 за сумою</p>
              <div className="mt-4 space-y-2.5">
                {topCategories.map((item, index) => {
                  const share = summary.expense > 0 ? Math.round((item.value / summary.expense) * 100) : 0;
                  return (
                    <div key={item.category_id} className="flex items-start gap-3">
                      <span className="w-5 shrink-0 pt-0.5 text-right text-[12px] font-semibold text-brand-mid">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="break-words text-[13px] font-semibold text-brand-deep">{item.name}</span>
                          <span className="shrink-0 whitespace-nowrap text-[12.5px] font-semibold tabular-nums text-brand-deep">
                            {formatMoney(item.value, currency)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-brand-sand/50">
                          <div className="h-full rounded-full bg-brand-mid" style={{ width: `${share}%` }} />
                        </div>
                      </div>
                      <span className="w-9 text-right text-[11.5px] text-brand-mid">{share}%</span>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}