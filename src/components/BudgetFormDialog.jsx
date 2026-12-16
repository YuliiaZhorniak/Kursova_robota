import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { normalizeAmount } from '@/lib/format';

export default function BudgetFormDialog({ open, onOpenChange, budget, category, month, year, onSaved }) {
  const { toast } = useToast();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setAmount(budget ? String(budget.amount ?? '') : '');
  }, [open, budget]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const value = normalizeAmount(String(amount).replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      setError('Сума ліміту має бути більшою за нуль');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        amount: value,
        month,
        year,
        category_id: category?.id || '',
      };
      if (budget) await base44.entities.Budget.update(budget.id, payload);
      else await base44.entities.Budget.create(payload);
      toast({ title: budget ? 'Ліміт оновлено' : 'Ліміт встановлено' });
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      setError('Не вдалося зберегти ліміт.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] rounded-[22px] border-brand-sand bg-brand-paper">
        <DialogHeader>
          <DialogTitle className="text-[17px] text-brand-deep">
            {category ? `Ліміт: ${category.name}` : 'Загальний бюджет місяця'}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-brand-mid">
            {budget ? 'Змініть суму ліміту.' : 'Вкажіть суму, яку плануєте витратити.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="mt-2 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Сума, ₴</Label>
            <Input
              inputMode="decimal"
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              className="h-11 rounded-[12px] border-brand-sand bg-brand-paper font-display text-[17px] focus-visible:ring-brand-mid/40"
            />
          </div>
          {error ? <p className="text-[12.5px] font-medium text-[#A5543F]">{error}</p> : null}
          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-10 rounded-[12px] border-brand-sand bg-transparent text-[13px] text-brand-ink/70 hover:bg-brand-cream"
            >
              Скасувати
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="h-10 rounded-[12px] bg-brand-emerald px-5 text-[13px] font-semibold text-brand-cream hover:bg-brand-deep"
            >
              {saving ? 'Зберігаємо…' : 'Зберегти'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}