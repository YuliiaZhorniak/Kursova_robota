import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Play, Pause, RefreshCw, Repeat, CalendarClock, Wallet } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import useCurrency from '@/hooks/useCurrency';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import ConfirmDialog from '@/components/ConfirmDialog';
import RecurringFormDialog from '@/components/RecurringFormDialog';
import Money from '@/components/Money';
import PaymentInstanceRow from '@/components/PaymentInstanceRow';
import CategoryIcon from '@/components/CategoryIcon';
import { fetchCategories, fetchRecurring } from '@/lib/financeApi';
import { fetchInstances, refreshRecurringInstances, markInstancePaid } from '@/lib/recurringApi';
import { instanceStatus } from '@/lib/recurringDates';
import { formatMoney, formatDate, frequencyLabel, todayISO, currentPeriod, monthRange } from '@/lib/format';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function Recurring() {
  const { user } = useAuth();
  const currency = useCurrency();
  const { toast } = useToast();

  const [payments, setPayments] = useState([]);
  const [instances, setInstances] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingId, setMarkingId] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const today = todayISO();
  const { month, year } = currentPeriod();
  const range = monthRange(month, year);

  const load = useCallback(async () => {
    const [items, cats, insts] = await Promise.all([
      fetchRecurring(),
      fetchCategories(user?.id),
      fetchInstances(),
    ]);
    setPayments(items);
    setCategories(cats);
    setInstances(insts);
    setLoading(false);
  }, [user?.id]);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      await refreshRecurringInstances();
      await load();
      if (!silent) toast({ title: 'Розклад платежів оновлено' });
    } catch (e) {
      if (!silent) toast({ title: 'Не вдалося оновити розклад', variant: 'destructive' });
    } finally {
      setRefreshing(false);
    }
  }, [load, toast]);

  useEffect(() => {
    refresh(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categoryById = useMemo(
    () => categories.reduce((acc, cat) => ({ ...acc, [cat.id]: cat }), {}),
    [categories],
  );
  const paymentById = useMemo(
    () => payments.reduce((acc, p) => ({ ...acc, [p.id]: p }), {}),
    [payments],
  );
  const instancesByPayment = useMemo(() => {
    const acc = {};
    instances.forEach((i) => {
      if (!acc[i.recurring_payment_id]) acc[i.recurring_payment_id] = [];
      acc[i.recurring_payment_id].push(i);
    });
    return acc;
  }, [instances]);

  const summary = useMemo(() => {
    const activeSubscriptions = payments.filter((p) => p.is_active).length;
    const monthInstances = instances.filter((i) => {
      const d = String(i.due_date || '').slice(0, 10);
      const inMonth = d >= range.start && d <= range.end;
      const status = instanceStatus(i, today);
      const isExpense = (i.type || paymentById[i.recurring_payment_id]?.type) !== 'income';
      return inMonth && status !== 'paid' && isExpense;
    });
    const plannedTotal = monthInstances.reduce((s, i) => s + Number(i.amount || 0), 0);
    const upcoming = instances
      .filter((i) => instanceStatus(i, today) !== 'paid' && String(i.due_date || '').slice(0, 10) >= today)
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
    return { activeSubscriptions, plannedTotal, nearest: upcoming[0] };
  }, [payments, instances, range, today, paymentById]);

  const overdueCount = instances.filter((i) => {
    const s = instanceStatus(i, today);
    return s === 'overdue' || s === 'missed';
  }).length;

  const handleMarkPaid = async (instance) => {
    const payment = paymentById[instance.recurring_payment_id];
    setMarkingId(instance.id);
    try {
      const result = await markInstancePaid(instance, payment);
      if (result?.skipped) {
        toast({ title: 'Платіж уже оплачено' });
      } else {
        toast({ title: 'Платіж позначено оплаченим' });
      }
      await load();
    } catch (e) {
      toast({ title: 'Не вдалося позначити оплату', variant: 'destructive' });
    } finally {
      setMarkingId(null);
    }
  };

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (payment) => {
    setEditing(payment);
    setDialogOpen(true);
  };

  const toggleActive = async (payment) => {
    await base44.entities.RecurringPayment.update(payment.id, { is_active: !payment.is_active });
    toast({ title: payment.is_active ? 'Платіж призупинено' : 'Платіж відновлено' });
    load();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await base44.entities.RecurringPayment.delete(deleting.id);
    toast({ title: 'Платіж видалено' });
    setDeleting(null);
    load();
  };

  const sortedInstances = useMemo(() => {
    const order = { overdue: 0, missed: 1, scheduled: 2 };
    return instances
      .filter((i) => instanceStatus(i, today) !== 'paid')
      .sort((a, b) => {
        const sa = instanceStatus(a, today);
        const sb = instanceStatus(b, today);
        if (order[sa] !== order[sb]) return order[sa] - order[sb];
        return String(a.due_date).localeCompare(String(b.due_date));
      });
  }, [instances, today]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Автоматизація"
        title="Регулярні платежі"
        subtitle="Підписки та регулярні витрати з автоматичним розкладом і нагадуваннями."
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              onClick={() => refresh()}
              disabled={refreshing}
              variant="outline"
              className="h-11 rounded-[14px] border-brand-sand bg-transparent text-[13px] text-brand-ink/70 hover:bg-brand-cream"
            >
              <RefreshCw className={cn('mr-1.5 h-4 w-4', refreshing && 'animate-spin')} strokeWidth={1.8} /> Оновити
            </Button>
            <Button
              onClick={openNew}
              className="h-11 rounded-[14px] bg-brand-emerald px-5 text-[13.5px] font-semibold text-brand-cream hover:bg-brand-deep"
            >
              <Plus className="mr-1.5 h-4 w-4" strokeWidth={2.2} /> Новий платіж
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="surface p-4 sm:p-5">
          <div className="flex items-center gap-2 text-brand-mid">
            <Wallet className="h-4 w-4" strokeWidth={1.8} />
            <span className="label-muted">Заплановано за місяць</span>
          </div>
          <p className="mt-2 font-display text-brand-deep">
            <Money value={summary.plannedTotal} currency={currency} base={24} min={15} />
          </p>
          <p className="mt-0.5 text-[11.5px] text-brand-mid">
            Витрати, що очікують оплати у {range.start.slice(5)}–{range.end.slice(5)}
          </p>
        </div>

        <div className="surface p-4 sm:p-5">
          <div className="flex items-center gap-2 text-brand-mid">
            <Repeat className="h-4 w-4" strokeWidth={1.8} />
            <span className="label-muted">Активних підписок</span>
          </div>
          <p className="mt-2 font-display text-[22px] text-brand-deep">{summary.activeSubscriptions}</p>
          <p className="mt-0.5 text-[11.5px] text-brand-mid">Регулярних платежів увімкнено</p>
        </div>

        <div className="surface p-4 sm:p-5">
          <div className="flex items-center gap-2 text-brand-mid">
            <CalendarClock className="h-4 w-4" strokeWidth={1.8} />
            <span className="label-muted">Найближчий платіж</span>
          </div>
          {summary.nearest ? (
            <>
              <p className="mt-2 break-words text-[15px] font-semibold text-brand-deep">
                {summary.nearest.name || paymentById[summary.nearest.recurring_payment_id]?.name}
              </p>
              <p className="mt-0.5 whitespace-nowrap text-[11.5px] text-brand-mid">
                {formatDate(summary.nearest.due_date)} · {formatMoney(summary.nearest.amount, currency)}
              </p>
            </>
          ) : (
            <p className="mt-2 text-[13px] text-brand-mid">Немає запланованих платежів</p>
          )}
        </div>
      </div>

      {overdueCount > 0 ? (
        <div className="surface flex items-start gap-3 border-l-4 border-l-[#C89B5A] bg-[#FBF3E3]/60 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#C89B5A] text-white">
            <CalendarClock className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <div className="flex-1">
            <p className="text-[13px] font-semibold text-brand-deep">
              {overdueCount} {overdueCount === 1 ? 'платіж прострочено або пропущено' : 'платежів прострочено або пропущено'}
            </p>
            <p className="mt-0.5 text-[12px] text-brand-mid">
              Позначте їх оплаченими — це створить операцію та оновить баланс.
            </p>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="surface flex h-[200px] items-center justify-center">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-sand border-t-brand-deep" />
        </div>
      ) : !payments.length ? (
        <div className="surface p-5">
          <EmptyState
            icon={Repeat}
            title="Регулярних платежів немає"
            description="Додайте підписку чи регулярний платіж — система сама розкладе дати та нагадає про оплату."
            action={
              <Button
                onClick={openNew}
                className="h-10 rounded-[12px] bg-brand-emerald px-5 text-[13px] font-semibold text-brand-cream hover:bg-brand-deep"
              >
                <Plus className="mr-1.5 h-4 w-4" /> Додати платіж
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <section className="surface p-5 sm:p-6">
            <div>
              <h2 className="text-[15.5px] font-semibold text-brand-deep">Заплановані платежі</h2>
              <p className="mt-0.5 text-[12.5px] text-brand-mid">
                Позначайте оплачені — операція та баланс оновляться автоматично
              </p>
            </div>
            <div className="mt-4 space-y-2.5">
              {sortedInstances.length ? (
                sortedInstances.slice(0, 12).map((i) => (
                  <PaymentInstanceRow
                    key={i.id}
                    instance={i}
                    payment={paymentById[i.recurring_payment_id]}
                    category={categoryById[i.category_id || paymentById[i.recurring_payment_id]?.category_id]}
                    currency={currency}
                    today={today}
                    onMarkPaid={handleMarkPaid}
                    busy={markingId === i.id}
                  />
                ))
              ) : (
                <p className="py-6 text-center text-[13px] text-brand-mid">
                  Усі заплановані платежі оплачено.
                </p>
              )}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-[15.5px] font-semibold text-brand-deep">Мої регулярні платежі</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {payments.map((payment) => {
                const category = categoryById[payment.category_id];
                const isIncome = payment.type === 'income';
                return (
                  <div key={payment.id} className={cn('surface flex flex-col p-5', !payment.is_active && 'opacity-60')}>
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                          isIncome ? 'bg-brand-soft text-brand-deep' : 'bg-[#F6E9DF] text-[#8A5A3F]',
                        )}
                      >
                        <CategoryIcon name={category?.icon || 'repeat'} className="h-[18px] w-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-[13.5px] font-semibold leading-snug text-brand-deep">{payment.name}</p>
                        <p className="text-[11.5px] text-brand-mid">
                          {frequencyLabel(payment.frequency)}
                          {payment.next_due_date ? ` · наст. ${formatDate(payment.next_due_date)}` : ''}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          payment.is_active ? 'bg-brand-soft text-brand-deep' : 'bg-brand-sand/60 text-brand-ink/60',
                        )}
                      >
                        {payment.is_active ? 'Активний' : 'Призупинено'}
                      </span>
                    </div>

                    <div className={cn('mt-4 font-display', isIncome ? 'text-brand-deep' : 'text-[#8A5A3F]')}>
                      <Money value={payment.amount} currency={currency} sign={isIncome ? '+' : '−'} base={22} min={14} />
                    </div>

                    {payment.note ? (
                      <p className="mt-2 break-words text-[11.5px] leading-relaxed text-brand-mid">{payment.note}</p>
                    ) : null}

                    <div className="mt-4 flex shrink-0 items-center justify-end gap-1 border-t border-brand-sand/50 pt-3">
                      <button
                        onClick={() => openEdit(payment)}
                        aria-label="Редагувати"
                        className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-brand-cream hover:text-brand-deep"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </button>
                      <button
                        onClick={() => toggleActive(payment)}
                        aria-label={payment.is_active ? 'Призупинити' : 'Відновити'}
                        className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-brand-cream hover:text-brand-deep"
                      >
                        {payment.is_active ? <Pause className="h-3.5 w-3.5" strokeWidth={1.8} /> : <Play className="h-3.5 w-3.5" strokeWidth={1.8} />}
                      </button>
                      <button
                        onClick={() => setDeleting(payment)}
                        aria-label="Видалити"
                        className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-[#F6E9DF] hover:text-[#A5543F]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      <RecurringFormDialog
        open={dialogOpen}
        onOpenChange={(value) => {
          setDialogOpen(value);
          if (!value) setEditing(null);
        }}
        categories={categories}
        payment={editing}
        onSaved={load}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title="Видалити платіж?"
        description={`Платіж «${deleting?.name || ''}» буде видалено. Заплановані екземпляри залишаться в історії.`}
        confirmLabel="Видалити"
        onConfirm={handleDelete}
      />
    </div>
  );
}