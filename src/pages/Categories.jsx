import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Tags } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import PageHeader from '@/components/PageHeader';
import CategoryFormDialog from '@/components/CategoryFormDialog';
import ConfirmDialog from '@/components/ConfirmDialog';
import CategoryIcon from '@/components/CategoryIcon';
import { fetchCategories, fetchTransactions } from '@/lib/financeApi';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function CategoryGroup({ title, type, categories, usage, onAdd, onEdit, onDelete }) {
  return (
    <section className="surface min-w-0 overflow-hidden p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] font-semibold text-brand-deep">{title}</h2>
          <span className="rounded-full bg-brand-cream px-2 py-0.5 text-[11px] font-semibold text-brand-mid">
            {categories.length}
          </span>
        </div>
        <button
          onClick={() => onAdd(type)}
          className="flex items-center gap-1 rounded-[10px] px-2.5 py-1.5 text-[12px] font-semibold text-brand-mid transition-colors hover:bg-brand-soft hover:text-brand-deep"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} /> Додати
        </button>
      </div>

      <div className="mt-4 space-y-1.5">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="group flex items-center gap-3 rounded-[14px] border border-transparent px-2.5 py-2.5 transition-colors hover:border-brand-sand/70 hover:bg-brand-cream/50"
          >
            <span
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                type === 'income' ? 'bg-brand-soft text-brand-deep' : 'bg-[#F6E9DF] text-[#8A5A3F]',
              )}
            >
              <CategoryIcon name={cat.icon} className="h-[17px] w-[17px]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold text-brand-deep">{cat.name}</p>
              <p className="text-[11.5px] text-brand-mid">{usage[cat.id] || 0} операцій</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                onClick={() => onEdit(cat)}
                aria-label="Редагувати"
                className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-brand-paper hover:text-brand-deep"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
              </button>
              <button
                onClick={() => onDelete(cat)}
                aria-label="Видалити"
                className="flex h-8 w-8 items-center justify-center rounded-[9px] text-brand-mid transition-colors hover:bg-[#F6E9DF] hover:text-[#A5543F]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
              </button>
            </div>
          </div>
        ))}
        {!categories.length ? (
          <p className="rounded-[14px] border border-dashed border-brand-sand px-4 py-8 text-center text-[12.5px] text-brand-mid">
            Категорій ще немає
          </p>
        ) : null}
      </div>
    </section>
  );
}

export default function Categories() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [defaultType, setDefaultType] = useState('expense');
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    const [cats, txs] = await Promise.all([fetchCategories(user?.id), fetchTransactions()]);
    setCategories(cats);
    setTransactions(txs);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const usage = useMemo(
    () =>
      transactions.reduce((acc, tx) => {
        if (!tx.category_id) return acc;
        acc[tx.category_id] = (acc[tx.category_id] || 0) + 1;
        return acc;
      }, {}),
    [transactions],
  );

  const expenseCategories = categories.filter((cat) => cat.type === 'expense');
  const incomeCategories = categories.filter((cat) => cat.type === 'income');

  const openAdd = (type) => {
    setEditing(null);
    setDefaultType(type);
    setDialogOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const used = usage[deleting.id] || 0;
    if (used > 0) {
      await base44.entities.Transaction.updateMany(
        { category_id: deleting.id },
        { $set: { category_id: '' } },
      );
    }
    await base44.entities.Budget.deleteMany({ category_id: deleting.id });
    await base44.entities.Category.delete(deleting.id);
    toast({
      title: 'Категорію видалено',
      description: used > 0 ? `${used} операцій залишились без категорії.` : undefined,
    });
    setDeleting(null);
    load();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Налаштування"
        title="Категорії"
        subtitle="Керуйте категоріями доходів і витрат — назва, тип та іконка."
        actions={
          <Button
            onClick={() => openAdd('expense')}
            className="h-11 w-full rounded-[14px] bg-brand-emerald px-5 text-[13.5px] font-semibold text-brand-cream hover:bg-brand-deep sm:w-auto"
          >
            <Plus className="mr-1.5 h-4 w-4" strokeWidth={2.2} /> Нова категорія
          </Button>
        }
      />

      {loading ? (
        <div className="surface flex h-[240px] items-center justify-center">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-sand border-t-brand-deep" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <CategoryGroup
            title="Витрати"
            type="expense"
            categories={expenseCategories}
            usage={usage}
            onAdd={openAdd}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
          <CategoryGroup
            title="Доходи"
            type="income"
            categories={incomeCategories}
            usage={usage}
            onAdd={openAdd}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        </div>
      )}

      <div className="surface flex items-start gap-3 p-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-deep">
          <Tags className="h-4 w-4" strokeWidth={1.8} />
        </span>
        <p className="text-[12.5px] leading-relaxed text-brand-mid">
          Якщо видалити категорію, яка використовується в операціях, записи не зникнуть — вони
          залишаться в історії без категорії, а ліміти бюджету для неї буде прибрано.
        </p>
      </div>

      <CategoryFormDialog
        open={dialogOpen}
        onOpenChange={(value) => {
          setDialogOpen(value);
          if (!value) setEditing(null);
        }}
        category={editing}
        defaultType={defaultType}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={deleting && usage[deleting.id] ? 'Категорія використовується' : 'Видалити категорію?'}
        description={
          deleting && usage[deleting.id]
            ? `Категорія «${deleting.name}» використовується в ${usage[deleting.id]} операціях. Після видалення ці операції залишаться в історії без категорії.`
            : `Категорію «${deleting?.name || ''}» буде видалено.`
        }
        confirmLabel="Видалити"
        onConfirm={handleDelete}
      />
    </div>
  );
}