import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Wallet, RotateCcw } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import useCurrency from '@/hooks/useCurrency';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import Money from '@/components/Money';
import TransactionRow from '@/components/TransactionRow';
import TransactionFormDialog from '@/components/TransactionFormDialog';
import ConfirmDialog from '@/components/ConfirmDialog';
import CategoryIcon from '@/components/CategoryIcon';
import { fetchCategories, fetchTransactions } from '@/lib/financeApi';
import { totals } from '@/lib/finance';
import { formatDate, formatMoney } from '@/lib/format';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

const SORT_OPTIONS = [
  { value: 'date_desc', label: 'Спочатку нові' },
  { value: 'date_asc', label: 'Спочатку старі' },
  { value: 'amount_desc', label: 'Сума: більші' },
  { value: 'amount_asc', label: 'Сума: менші' },
];

export default function Transactions() {
  const { user } = useAuth();
  const currency = useCurrency();
  const { toast } = useToast();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(15);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [filters, setFilters] = useState({ type: 'all', category: 'all', from: '', to: '', search: '' });
  const [sort, setSort] = useState('date_desc');

  const load = useCallback(async () => {
    const [txs, cats] = await Promise.all([fetchTransactions(), fetchCategories(user?.id)]);
    setTransactions(txs);
    setCategories(cats);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const categoryById = useMemo(
    () => categories.reduce((acc, cat) => ({ ...acc, [cat.id]: cat }), {}),
    [categories],
  );

  const filtered = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (filters.type !== 'all' && tx.type !== filters.type) return false;
      if (filters.category !== 'all' && tx.category_id !== filters.category) return false;
      const date = String(tx.date || '').slice(0, 10);
      if (filters.from && date < filters.from) return false;
      if (filters.to && date > filters.to) return false;
      if (term) {
        const haystack = `${tx.description || ''} ${categoryById[tx.category_id]?.name || ''}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sort === 'date_asc') return String(a.date).localeCompare(String(b.date));
      if (sort === 'amount_desc') return Number(b.amount) - Number(a.amount);
      if (sort === 'amount_asc') return Number(a.amount) - Number(b.amount);
      return String(b.date).localeCompare(String(a.date));
    });
  }, [transactions, filters, sort, categoryById]);

  const summary = useMemo(() => totals(filtered), [filtered]);
  const activeFilters = filters.type !== 'all' || filters.category !== 'all' || filters.from || filters.to || filters.search.trim();

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (tx) => {
    setEditing(tx);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await base44.entities.Transaction.delete(deleting.id);
    toast({ title: 'Операцію видалено' });
    setDeleting(null);
    load();
  };

  const resetFilters = () => {
    setFilters({ type: 'all', category: 'all', from: '', to: '', search: '' });
    setSort('date_desc');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Облік"
        title="Доходи та витрати"
        subtitle="Повна історія ваших операцій з пошуком, фільтрами та сортуванням."
        actions={
          <Button
            onClick={openNew}
            className="h-11 w-full rounded-[14px] bg-brand-emerald px-5 text-[13.5px] font-semibold text-brand-cream hover:bg-brand-deep sm:w-auto"
          >
            <Plus className="mr-1.5 h-4 w-4" strokeWidth={2.2} /> Додати операцію
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { label: 'Доходи', value: summary.income, tone: 'text-brand-deep', span: false },
          { label: 'Витрати', value: summary.expense, tone: 'text-[#8A5A3F]', span: false },
          { label: 'Баланс', value: summary.balance, tone: 'text-brand-deep', span: true },
        ].map((item) => (
          <div
            key={item.label}
            className={cn('surface-flat px-4 py-3.5', item.span && 'col-span-2 sm:col-span-1')}
          >
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-brand-mid">{item.label}</p>
            <p className={cn('mt-1.5 min-w-0 font-display leading-tight', item.tone)}>
              <Money value={item.value} currency={currency} base={18} min={12} />
            </p>
          </div>
        ))}
      </div>

      <section className="surface overflow-hidden">
        <div className="space-y-3 border-b border-brand-sand/60 p-4 sm:p-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-mid" />
            <Input
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Пошук за назвою або описом"
              className="h-10 w-full rounded-[12px] border-brand-sand bg-brand-cream/50 pl-9 text-[13px] focus-visible:ring-brand-mid/40"
            />
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex w-full rounded-[12px] bg-brand-cream p-1 sm:w-[190px]">
              {[
                { value: 'all', label: 'Всі' },
                { value: 'income', label: 'Доходи' },
                { value: 'expense', label: 'Витрати' },
              ].map((option) => (
                <button
                  key={option.value}
                  onClick={() => setFilters((f) => ({ ...f, type: option.value }))}
                  className={cn(
                    'flex-1 min-w-0 rounded-[9px] px-2 py-1.5 text-[12px] font-semibold transition-colors',
                    filters.type === option.value ? 'bg-brand-paper text-brand-deep shadow-sm' : 'text-brand-mid',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="h-10 w-full rounded-[12px] border-brand-sand bg-brand-paper text-[12.5px] sm:w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[14px] border-brand-sand bg-brand-paper">
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-[13px]">{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Select
              value={filters.category}
              onValueChange={(value) => setFilters((f) => ({ ...f, category: value }))}
            >
              <SelectTrigger className="h-10 w-full rounded-[12px] border-brand-sand bg-brand-paper text-[12.5px] sm:w-[230px]">
                <SelectValue placeholder="Усі категорії" />
              </SelectTrigger>
              <SelectContent className="max-h-[280px] rounded-[14px] border-brand-sand bg-brand-paper">
                <SelectItem value="all" className="text-[13px]">Усі категорії</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id} className="text-[13px]">{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={filters.from}
                onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
                className="h-10 min-w-0 flex-1 rounded-[12px] border-brand-sand bg-brand-paper text-[12.5px]"
              />
              <span className="shrink-0 text-[12px] text-brand-mid">—</span>
              <Input
                type="date"
                value={filters.to}
                onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
                className="h-10 min-w-0 flex-1 rounded-[12px] border-brand-sand bg-brand-paper text-[12.5px]"
              />
            </div>
            {activeFilters ? (
              <button
                onClick={resetFilters}
                className="flex items-center gap-1.5 self-start rounded-[10px] px-2 py-1.5 text-[11.5px] font-semibold text-brand-mid transition-colors hover:text-brand-deep"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Скинути
              </button>
            ) : null}
          </div>
        </div>

        {loading ? (
          <div className="flex h-[260px] items-center justify-center">
            <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-sand border-t-brand-deep" />
          </div>
        ) : !transactions.length ? (
          <div className="p-5">
            <EmptyState
              icon={Wallet}
              title="Операцій поки немає"
              description="Додайте свій перший дохід або витрату, щоб почати облік."
              action={
                <Button
                  onClick={openNew}
                  className="h-10 rounded-[12px] bg-brand-emerald px-5 text-[13px] font-semibold text-brand-cream hover:bg-brand-deep"
                >
                  <Plus className="mr-1.5 h-4 w-4" /> Додати операцію
                </Button>
              }
            />
          </div>
        ) : !filtered.length ? (
          <div className="p-5">
            <EmptyState
              icon={Search}
              title="Нічого не знайдено"
              description="Спробуйте змінити пошуковий запит або фільтри."
              action={
                <Button
                  variant="outline"
                  onClick={resetFilters}
                  className="h-10 rounded-[12px] border-brand-sand bg-transparent text-[13px] text-brand-ink/70 hover:bg-brand-cream"
                >
                  Скинути фільтри
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden items-center gap-3 border-b border-brand-sand/40 px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-brand-mid sm:flex">
              <span className="w-10" />
              <span className="flex-1">Опис</span>
              <span className="w-28 text-right">Дата</span>
              <span className="w-32 text-right">Сума</span>
              <span className="w-16 text-right">Дії</span>
            </div>

            <div className="divide-y divide-brand-sand/40">
              {filtered.slice(0, visibleCount).map((tx) => {
                const category = categoryById[tx.category_id];
                const isIncome = tx.type === 'income';
                return (
                  <div key={tx.id}>
                    <div className="hidden items-center gap-3 px-5 py-3 transition-colors hover:bg-brand-cream/50 sm:flex">
                      <span
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                          isIncome ? 'bg-brand-soft text-brand-deep' : 'bg-[#F6E9DF] text-[#8A5A3F]',
                        )}
                      >
                        <CategoryIcon name={category?.icon || 'tag'} className="h-[18px] w-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-brand-deep">
                          {tx.description?.trim() || (isIncome ? 'Дохід' : 'Витрата')}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-brand-mid">
                          {category?.name || 'Без категорії'}
                        </p>
                      </div>
                      <span className="w-28 text-right text-[12px] text-brand-mid">
                        {formatDate(tx.date, { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </span>
                      <span
                        className={cn(
                          'w-32 shrink-0 whitespace-nowrap text-right text-[13.5px] font-semibold tabular-nums',
                          isIncome ? 'text-brand-deep' : 'text-[#8A5A3F]',
                        )}
                      >
                        {isIncome ? '+' : '−'}{formatMoney(tx.amount, currency)}
                      </span>
                      <div className="flex w-16 justify-end gap-1">
                        <button
                          onClick={() => openEdit(tx)}
                          aria-label="Редагувати"
                          className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-brand-soft hover:text-brand-deep"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </button>
                        <button
                          onClick={() => setDeleting(tx)}
                          aria-label="Видалити"
                          className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-[#F6E9DF] hover:text-[#A5543F]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 px-2 sm:hidden">
                      <div className="min-w-0 flex-1">
                        <TransactionRow transaction={tx} category={category} currency={currency} onClick={() => openEdit(tx)} />
                      </div>
                      <button
                        onClick={() => setDeleting(tx)}
                        aria-label="Видалити"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:text-[#A5543F]"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filtered.length > visibleCount ? (
              <div className="border-t border-brand-sand/40 p-4 text-center">
                <Button
                  variant="outline"
                  onClick={() => setVisibleCount((count) => count + 20)}
                  className="h-10 rounded-[12px] border-brand-sand bg-transparent text-[12.5px] text-brand-ink/70 hover:bg-brand-cream"
                >
                  Показати ще ({filtered.length - visibleCount})
                </Button>
              </div>
            ) : null}
          </>
        )}
      </section>

      <TransactionFormDialog
        open={dialogOpen}
        onOpenChange={(value) => {
          setDialogOpen(value);
          if (!value) setEditing(null);
        }}
        categories={categories}
        transaction={editing}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title="Видалити операцію?"
        description="Цю дію не можна скасувати. Операція зникне з балансу та статистики."
        confirmLabel="Видалити"
        onConfirm={handleDelete}
      />
    </div>
  );
}