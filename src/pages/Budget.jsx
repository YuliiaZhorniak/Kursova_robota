import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Copy, PiggyBank } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import useCurrency from '@/hooks/useCurrency';
import PageHeader from '@/components/PageHeader';
import ProgressBar from '@/components/ProgressBar';
import Money from '@/components/Money';
import BudgetFormDialog from '@/components/BudgetFormDialog';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import CategoryIcon from '@/components/CategoryIcon';
import { fetchBudgets, fetchCategories, fetchTransactionsByRange } from '@/lib/financeApi';
import { budgetStatus, inRange, spentFor } from '@/lib/finance';
import { currentPeriod, formatMoney, monthRange, monthTitle, shiftMonth } from '@/lib/format';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function Budget() {
  const { user } = useAuth();
  const currency = useCurrency();
  const { toast } = useToast();

  const [period, setPeriod] = useState(currentPeriod());
  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, category: null, budget: null });
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    if (!user?.id) return;
    const range = monthRange(period.month, period.year);
    const [buds, txs, cats] = await Promise.all([
      fetchBudgets(period.month, period.year),
      fetchTransactionsByRange(range.start, range.end),
      fetchCategories(user.id),
    ]);
    setBudgets(buds);
    setTransactions(txs);
    setCategories(cats);
    setLoading(false);
  }, [period.month, period.year, user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const monthTxs = useMemo(
    () => inRange(transactions, monthRange(period.month, period.year).start, monthRange(period.month, period.year).end),
    [transactions, period.month, period.year],
  );

  const totalBudget = budgets.find((b) => !b.category_id);
  const totalSpent = spentFor(monthTxs, '');
  const totalStatus = budgetStatus(totalSpent, totalBudget?.amount || 0);
  const expenseCategories = categories.filter((cat) => cat.type === 'expense');

  const categoryRows = expenseCategories.map((cat) => {
    const budget = budgets.find((b) => b.category_id === cat.id);
    const spent = spentFor(monthTxs, cat.id);
    const status = budgetStatus(spent, budget?.amount || 0);
    return { cat, budget, spent, status };
  });

  const goPrev = () => setPeriod((p) => shiftMonth(p.month, p.year, -1));
  const goNext = () => setPeriod((p) => shiftMonth(p.month, p.year, 1));

  const openTotal = () => setDialog({ open: true, category: null, budget: totalBudget });
  const openCategory = (cat, budget) => setDialog({ open: true, category: cat, budget });

  const handleDelete = async () => {
    if (!deleting) return;
    await base44.entities.Budget.delete(deleting.id);
    toast({ title: 'Ліміт видалено' });
    setDeleting(null);
    load();
  };

  const copyFromPrevious = async () => {
    const prev = shiftMonth(period.month, period.year, -1);
    const prevBudgets = await fetchBudgets(prev.month, prev.year);
    const existingKeys = new Set(budgets.map((b) => b.category_id || 'total'));
    const toCreate = prevBudgets
      .filter((b) => !existingKeys.has(b.category_id || 'total'))
      .map((b) => ({
        amount: b.amount,
        month: period.month,
        year: period.year,
        category_id: b.category_id || '',
      }));
    if (!toCreate.length) {
      toast({ title: 'У попередньому місяці бюджетів не знайдено' });
      return;
    }
    await base44.entities.Budget.bulkCreate(toCreate);
    toast({ title: `Скопійовано лімітів: ${toCreate.length}` });
    load();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Планування"
        title="Бюджет"
        subtitle="Ліміти на місяць та категорії з попередженням про перевищення."
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="flex w-full items-center justify-between rounded-[14px] border border-brand-sand bg-brand-paper p-1 sm:w-auto">
              <button onClick={goPrev} aria-label="Попередній місяць" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-brand-mid hover:bg-brand-cream hover:text-brand-deep">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-0 flex-1 px-2 text-center text-[12.5px] font-semibold text-brand-deep sm:min-w-[120px] sm:flex-none">
                {monthTitle(period.month, period.year)}
              </span>
              <button onClick={goNext} aria-label="Наступний місяць" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-brand-mid hover:bg-brand-cream hover:text-brand-deep">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <Button
              onClick={copyFromPrevious}
              variant="outline"
              className="h-9 w-full rounded-[12px] border-brand-sand bg-transparent text-[12px] text-brand-ink/70 hover:bg-brand-cream sm:w-auto"
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" /> З попереднього
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="surface flex h-[240px] items-center justify-center">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-sand border-t-brand-deep" />
        </div>
      ) : (
        <>
          <section className="surface p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-emerald text-brand-cream">
                  <PiggyBank className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <div className="min-w-0">
                  <p className="label-muted">Загальний бюджет</p>
                  <div className="mt-1 font-display text-brand-deep">
                    {totalBudget ? <Money value={totalBudget.amount} currency={currency} base={26} min={15} /> : <span className="whitespace-nowrap text-[24px]">Не встановлено</span>}
                  </div>
                </div>
              </div>
              <Button
                onClick={openTotal}
                variant="outline"
                className="h-10 rounded-[12px] border-brand-sand bg-transparent text-[13px] text-brand-ink/70 hover:bg-brand-cream"
              >
                {totalBudget ? 'Змінити загальний бюджет' : 'Встановити загальний бюджет'}
              </Button>
            </div>

            {totalBudget ? (
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-[12px]">
                  <span className="text-brand-mid whitespace-nowrap">Витрачено {formatMoney(totalSpent, currency)}</span>
                  <span className={cn(
                    'font-semibold',
                    totalStatus.tone === 'over' ? 'text-[#A5543F]' : totalStatus.tone === 'warn' ? 'text-[#9A7B3F]' : 'text-brand-deep',
                  )}>
                    {totalStatus.percent}% {totalStatus.label && `· ${totalStatus.label}`}
                  </span>
                </div>
                <ProgressBar percent={totalStatus.percent} tone={totalStatus.tone} height="h-2.5" />
                <p className="mt-2 whitespace-nowrap text-[12px] text-brand-mid">
                  Залишилось {formatMoney(Math.max(0, totalBudget.amount - totalSpent), currency)}
                </p>
              </div>
            ) : null}
          </section>

          <section className="surface p-5 sm:p-6">
            <h2 className="text-[15px] font-semibold text-brand-deep">Ліміти за категоріями</h2>
            <p className="mt-0.5 text-[12.5px] text-brand-mid">{monthTitle(period.month, period.year)}</p>

            {!expenseCategories.length ? (
              <div className="mt-4">
                <EmptyState
                  icon={PiggyBank}
                  title="Немає категорій витрат"
                  description="Спочатку створіть категорії витрат, щоб встановлювати ліміти."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {categoryRows.map(({ cat, budget, spent, status }) => (
                  <div key={cat.id} className="rounded-[16px] border border-brand-sand/60 bg-brand-cream/40 p-3.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F6E9DF] text-[#8A5A3F]">
                        <CategoryIcon name={cat.icon} className="h-[17px] w-[17px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-brand-deep">{cat.name}</p>
                        <p className="text-[11.5px] text-brand-mid">
                           {budget ? `Ліміт ${formatMoney(budget.amount, currency)}` : 'Ліміт не встановлено'}
                         </p>
                        </div>
                        <span className="shrink-0 whitespace-nowrap text-[13px] font-semibold tabular-nums text-brand-deep">
                         {formatMoney(spent, currency)}
                        </span>
                      <div className="ml-auto flex shrink-0 gap-1 sm:ml-0">
                        <button
                          onClick={() => openCategory(cat, budget)}
                          aria-label="Редагувати ліміт"
                          className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-brand-paper hover:text-brand-deep"
                        >
                          {budget ? <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} /> : <Plus className="h-4 w-4" strokeWidth={2} />}
                        </button>
                        {budget ? (
                          <button
                            onClick={() => setDeleting(budget)}
                            aria-label="Видалити ліміт"
                            className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-[#F6E9DF] hover:text-[#A5543F]"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                    {budget ? (
                      <div className="mt-3">
                        <ProgressBar percent={status.percent} tone={status.tone} />
                        {status.label ? (
                          <p className={cn(
                            'mt-1.5 text-[11.5px] font-medium',
                            status.tone === 'over' ? 'text-[#A5543F]' : 'text-[#9A7B3F]',
                          )}>
                             <span className="whitespace-nowrap">{status.label}: {formatMoney(spent, currency)} з {formatMoney(budget.amount, currency)}</span>
                           </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <BudgetFormDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        budget={dialog.budget}
        category={dialog.category}
        month={period.month}
        year={period.year}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title="Видалити ліміт?"
        description="Витрати за категорією залишаться в історії, але без обмеження."
        confirmLabel="Видалити"
        onConfirm={handleDelete}
      />
    </div>
  );
}