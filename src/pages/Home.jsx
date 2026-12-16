import { useCallback, useEffect, useMemo, useState } from 'react';
import { Wallet, TrendingUp, TrendingDown, PiggyBank, Plus, ArrowRight, CalendarClock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import useCurrency from '@/hooks/useCurrency';
import StatCard from '@/components/StatCard';
import Money from '@/components/Money';
import TransactionRow from '@/components/TransactionRow';
import FlowChart from '@/components/dashboard/FlowChart';
import CategoryDonut from '@/components/dashboard/CategoryDonut';
import EmptyState from '@/components/EmptyState';
import TransactionFormDialog from '@/components/TransactionFormDialog';
import { fetchBudgets, fetchCategories, fetchTransactions } from '@/lib/financeApi';
import { fetchInstances, refreshRecurringInstances } from '@/lib/recurringApi';
import { instanceStatus } from '@/lib/recurringDates';
import { expensesByCategory, inRange, monthlySeries, totals } from '@/lib/finance';
import {
  addDaysToDate, currentPeriod, formatDate, formatMoney, formatTodayLong, greeting, monthRange, monthTitle, todayISO,
} from '@/lib/format';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function Home() {
  const { user } = useAuth();
  const currency = useCurrency();
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [instances, setInstances] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { month, year } = currentPeriod();

  const load = useCallback(async () => {
    const [txs, cats, buds, insts] = await Promise.all([
      fetchTransactions(),
      fetchCategories(user?.id),
      fetchBudgets(month, year),
      fetchInstances(),
    ]);
    setTransactions(txs);
    setCategories(cats);
    setBudgets(buds);
    setInstances(insts);
    setLoading(false);
  }, [user?.id, month, year]);

  useEffect(() => {
    load();
    refreshRecurringInstances().catch(() => {});
  }, [load]);

  const today = todayISO();
  const weekAhead = addDaysToDate(today, 7);
  const upcomingPayments = useMemo(() => {
    return instances
      .filter((i) => {
        const d = String(i.due_date || '').slice(0, 10);
        return d >= today && d <= weekAhead && instanceStatus(i, today) !== 'paid';
      })
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)))
      .slice(0, 5);
  }, [instances, today, weekAhead]);

  const categoryById = useMemo(
    () => categories.reduce((acc, cat) => ({ ...acc, [cat.id]: cat }), {}),
    [categories],
  );

  const stats = useMemo(() => {
    const all = totals(transactions);
    const range = monthRange(month, year);
    const monthTxs = inRange(transactions, range.start, range.end);
    const monthTotals = totals(monthTxs);
    const totalBudget = budgets.find((b) => !b.category_id)?.amount || 0;
    return {
      balance: all.balance,
      income: monthTotals.income,
      expense: monthTotals.expense,
      totalBudget,
      budgetLeft: totalBudget ? totalBudget - monthTotals.expense : 0,
      series: monthlySeries(transactions, 6),
      donut: expensesByCategory(monthTxs, categories),
      monthExpense: monthTotals.expense,
    };
  }, [transactions, categories, budgets, month, year]);

  const firstName = (user?.display_name || user?.full_name || '').split(' ')[0];
  const recent = transactions.slice(0, 5);
  const hasData = transactions.length > 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-muted first-letter:uppercase">{formatTodayLong()}</p>
          <h1 className="page-title mt-2.5">
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-brand-mid">
            Ось ваш фінансовий огляд за {monthTitle(month, year)}. Тримайте баланс під контролем.
          </p>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          className="h-11 w-full rounded-[14px] bg-brand-emerald px-5 text-[13.5px] font-semibold text-white shadow-soft transition-all hover:bg-brand-deep active:scale-[0.98] sm:w-auto"
        >
          <Plus className="mr-1.5 h-4 w-4" strokeWidth={2.2} /> Додати операцію
        </Button>
      </div>

      {/* Bento overview */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="col-span-2">
          <StatCard
            label="Загальний баланс"
            value={loading ? '—' : stats.balance}
            currency={currency}
            hint="Усі доходи мінус витрати за весь час"
            icon={Wallet}
            tone="hero"
            moneyBase={40}
            moneyMin={20}
          />
        </div>
        <StatCard
          label="Доходи"
          value={loading ? '—' : stats.income}
          currency={currency}
          hint="За поточний місяць"
          icon={TrendingUp}
          tone="sage"
          accent="emerald"
        />
        <StatCard
          label="Витрати"
          value={loading ? '—' : stats.expense}
          currency={currency}
          hint="За поточний місяць"
          icon={TrendingDown}
          tone="clay"
        />
        <div className="col-span-2 lg:col-span-2">
          <StatCard
            label="Залишок бюджету"
            value={loading ? '—' : stats.totalBudget ? stats.budgetLeft : 'Не задано'}
            currency={currency}
            hint={stats.totalBudget ? `З ${formatMoney(stats.totalBudget, currency)} запланованих` : 'Встановіть бюджет на місяць'}
            icon={PiggyBank}
            tone="soft"
          />
        </div>

        {/* Upcoming payments bento tile */}
        <section className="surface-glass col-span-2 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-emerald/12 text-brand-emerald">
                <CalendarClock className="h-[18px] w-[18px]" strokeWidth={1.7} />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold text-brand-ink">Найближчі платежі</h2>
                <p className="mt-0.5 text-[12px] text-brand-mid">На наступні 7 днів</p>
              </div>
            </div>
            <Link
              to="/recurring"
              className="flex items-center gap-1 text-[12px] font-semibold text-brand-emerald transition-colors hover:text-brand-deep"
            >
              Усі <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>
          </div>
          <div className="mt-3.5 space-y-2">
            {upcomingPayments.length ? (
              upcomingPayments.map((i) => {
                const isIncome = i.type === 'income';
                return (
                  <div
                    key={i.id}
                    className="flex items-center gap-2.5 rounded-[13px] border border-brand-sand/60 bg-white/60 px-3.5 py-2.5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-[13px] font-semibold text-brand-ink">{i.name}</span>
                      <span className="text-[11.5px] text-brand-mid">{formatDate(i.due_date)}</span>
                    </span>
                    <span className={cn('shrink-0 whitespace-nowrap text-[13px] font-semibold tabular-nums', isIncome ? 'text-brand-emerald' : 'text-brand-clay')}>
                      {isIncome ? '+' : '−'}{formatMoney(i.amount, currency)}
                    </span>
                  </div>
                );
              })
            ) : (
              <p className="py-4 text-center text-[13px] text-brand-mid">На найближчі 7 днів запланованих платежів немає.</p>
            )}
          </div>
        </section>
      </div>

      {loading ? (
        <div className="surface flex h-[280px] items-center justify-center">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-sand border-t-brand-deep" />
        </div>
      ) : !hasData ? (
        <div className="surface p-5 sm:p-6">
          <EmptyState
            icon={Wallet}
            title="Ще немає жодної операції"
            description="Додайте перший дохід або витрату — і тут з'являться баланс, графіки та залишок бюджету."
            action={
              <Button
                onClick={() => setDialogOpen(true)}
                className="h-10 rounded-[12px] bg-brand-emerald px-5 text-[13px] font-semibold text-white hover:bg-brand-deep"
              >
                <Plus className="mr-1.5 h-4 w-4" /> Додати першу операцію
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <section className="surface p-5 sm:p-6 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15.5px] font-semibold text-brand-ink">Динаміка доходів і витрат</h2>
                  <p className="mt-0.5 text-[12.5px] text-brand-mid">Останні 6 місяців</p>
                </div>
                <div className="flex items-center gap-4 text-[11.5px] text-brand-mid">
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-emerald" /> Доходи</span>
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-olive" /> Витрати</span>
                </div>
              </div>
              <div className="mt-5">
                <FlowChart data={stats.series} />
              </div>
            </section>

            <section className="surface p-5 sm:p-6">
              <h2 className="text-[15.5px] font-semibold text-brand-ink">Витрати за категоріями</h2>
              <p className="mt-0.5 text-[12.5px] text-brand-mid">{monthTitle(month, year)}</p>
              <div className="mt-5">
                {stats.donut.length ? (
                  <CategoryDonut items={stats.donut} total={stats.monthExpense} currency={currency} />
                ) : (
                  <p className="py-10 text-center text-[13px] text-brand-mid">Цього місяця витрат ще немає.</p>
                )}
              </div>
            </section>
          </div>

          <section className="surface p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[15.5px] font-semibold text-brand-ink">Останні операції</h2>
                <p className="mt-0.5 text-[12.5px] text-brand-mid">Найновіші записи</p>
              </div>
              <Link
                to="/transactions"
                className="flex items-center gap-1 text-[12.5px] font-semibold text-brand-emerald transition-colors hover:text-brand-deep"
              >
                Усі операції <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </div>
            <div className="mt-3 divide-y divide-brand-sand/50">
              {recent.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  category={categoryById[tx.category_id]}
                  currency={currency}
                />
              ))}
            </div>
          </section>
        </>
      )}

      <TransactionFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categories={categories}
        onSaved={load}
      />
    </div>
  );
}