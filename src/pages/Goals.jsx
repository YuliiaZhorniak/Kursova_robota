import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Target, Trophy, Coins } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import ProgressBar from '@/components/ProgressBar';
import Money from '@/components/Money';
import GoalFormDialog from '@/components/GoalFormDialog';
import GoalDepositDialog from '@/components/GoalDepositDialog';
import ConfirmDialog from '@/components/ConfirmDialog';
import { fetchGoals } from '@/lib/financeApi';
import { formatDate, formatMoney, normalizeAmount } from '@/lib/format';
import useCurrency from '@/hooks/useCurrency';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function Goals() {
  const currency = useCurrency();
  const { toast } = useToast();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deposit, setDeposit] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    const items = await fetchGoals();
    setGoals(items);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const active = goals.filter((g) => g.status !== 'achieved');
  const achieved = goals.filter((g) => g.status === 'achieved');

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (goal) => {
    setEditing(goal);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await base44.entities.FinancialGoal.delete(deleting.id);
    toast({ title: 'Ціль видалено' });
    setDeleting(null);
    load();
  };

  const renderGoal = (goal) => {
    const target = normalizeAmount(goal.target_amount || 0);
    const current = normalizeAmount(goal.current_amount || 0);
    const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    const remaining = Math.max(0, target - current);
    const isAchieved = goal.status === 'achieved' || (target > 0 && current >= target);

    return (
      <div key={goal.id} className="surface flex flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full',
                isAchieved ? 'bg-brand-soft text-brand-deep' : 'bg-brand-emerald text-brand-cream',
              )}
            >
              {isAchieved ? <Trophy className="h-[18px] w-[18px]" strokeWidth={1.8} /> : <Target className="h-[18px] w-[18px]" strokeWidth={1.8} />}
            </span>
            <div>
              <p className="text-[14px] font-semibold text-brand-deep">{goal.name}</p>
              {goal.deadline ? (
                <p className="mt-0.5 text-[11.5px] text-brand-mid">До {formatDate(goal.deadline, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              ) : (
                <p className="mt-0.5 text-[11.5px] text-brand-mid">Без дедлайну</p>
              )}
            </div>
          </div>
          <div className="flex gap-1">
            <button onClick={() => openEdit(goal)} aria-label="Редагувати" className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-brand-cream hover:text-brand-deep">
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
            <button onClick={() => setDeleting(goal)} aria-label="Видалити" className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-[#F6E9DF] hover:text-[#A5543F]">
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {goal.description ? (
          <p className="mt-3 text-[12.5px] leading-relaxed text-brand-mid">{goal.description}</p>
        ) : null}

        <div className="mt-4">
          <div className="mb-2">
            <div className="font-display text-brand-deep">
              <Money value={current} currency={currency} base={22} min={14} />
            </div>
            <span className="mt-0.5 block whitespace-nowrap text-[12px] text-brand-mid">з {formatMoney(target, currency)}</span>
          </div>
          <ProgressBar percent={percent} tone={isAchieved ? 'ok' : 'ok'} height="h-2.5" />
          <div className="mt-2 flex items-center justify-between text-[11.5px]">
            <span className="text-brand-mid">{percent}% виконано</span>
            {isAchieved ? (
              <span className="font-semibold text-brand-deep">Ціль досягнуто</span>
            ) : (
              <span className="text-brand-mid whitespace-nowrap">Залишилось {formatMoney(remaining, currency)}</span>
            )}
          </div>
        </div>

        {!isAchieved ? (
          <Button
            onClick={() => setDeposit(goal)}
            className="mt-4 h-10 rounded-[12px] bg-brand-emerald text-[13px] font-semibold text-brand-cream hover:bg-brand-deep"
          >
            <Coins className="mr-1.5 h-4 w-4" strokeWidth={1.8} /> Поповнити
          </Button>
        ) : null}
      </div>
    );
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Накопичення"
        title="Фінансові цілі"
        subtitle="Ставте цілі, відстежуйте прогрес та досягайте їх."
        actions={
          <Button
            onClick={openNew}
            className="h-11 w-full rounded-[14px] bg-brand-emerald px-5 text-[13.5px] font-semibold text-brand-cream hover:bg-brand-deep sm:w-auto"
          >
            <Plus className="mr-1.5 h-4 w-4" strokeWidth={2.2} /> Нова ціль
          </Button>
        }
      />

      {loading ? (
        <div className="surface flex h-[240px] items-center justify-center">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-sand border-t-brand-deep" />
        </div>
      ) : !goals.length ? (
        <div className="surface p-5">
          <EmptyState
            icon={Target}
            title="Ще немає цілей"
            description="Поставте першу фінансову ціль — наприклад, накопичити на подорож або резервний фонд."
            action={
              <Button onClick={openNew} className="h-10 rounded-[12px] bg-brand-emerald px-5 text-[13px] font-semibold text-brand-cream hover:bg-brand-deep">
                <Plus className="mr-1.5 h-4 w-4" /> Створити ціль
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {active.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{active.map(renderGoal)}</div>
          ) : null}
          {achieved.length ? (
            <>
              <h2 className="mt-2 flex items-center gap-2 text-[14px] font-semibold text-brand-deep">
                <Trophy className="h-4 w-4 text-brand-mid" strokeWidth={1.8} /> Досягнуті
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{achieved.map(renderGoal)}</div>
            </>
          ) : null}
        </>
      )}

      <GoalFormDialog
        open={formOpen}
        onOpenChange={(value) => {
          setFormOpen(value);
          if (!value) setEditing(null);
        }}
        goal={editing}
        onSaved={load}
      />
      <GoalDepositDialog
        open={!!deposit}
        onOpenChange={(value) => !value && setDeposit(null)}
        goal={deposit}
        currency={currency}
        onSaved={load}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title="Видалити ціль?"
        description={`Ціль «${deleting?.name || ''}» буде видалено без можливості відновлення.`}
        confirmLabel="Видалити"
        onConfirm={handleDelete}
      />
    </div>
  );
}