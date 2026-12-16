import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { normalizeAmount } from '@/lib/format';

export default function GoalDepositDialog({ open, onOpenChange, goal, currency = 'UAH', onSaved }) {
  const { toast } = useToast();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setAmount('');
  }, [open]);

  const apply = async (direction) => {
    const value = normalizeAmount(String(amount).replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      setError('Введіть суму більше нуля');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const current = normalizeAmount(goal?.current_amount || 0);
      const next = direction === 'add' ? current + value : Math.max(0, current - value);
      const target = normalizeAmount(goal?.target_amount || 0);
      const status = target > 0 && next >= target ? 'achieved' : 'active';
      await base44.entities.FinancialGoal.update(goal.id, {
        current_amount: normalizeAmount(next),
        status,
      });
      toast({ title: direction === 'add' ? 'Ціль поповнено' : 'Засоби знято' });
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      setError('Не вдалося оновити ціль.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] rounded-[22px] border-brand-sand bg-brand-paper">
        <DialogHeader>
          <DialogTitle className="text-[17px] text-brand-deep">Поповнити ціль</DialogTitle>
          <DialogDescription className="text-[13px] text-brand-mid">
            «{goal?.name}» — внесіть або зніміть суму.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Сума, {currency}</Label>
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
              type="button"
              disabled={saving}
              onClick={() => apply('remove')}
              className="h-10 rounded-[12px] border-brand-sand bg-brand-paper px-4 text-[13px] font-semibold text-[#8A5A3F] hover:bg-[#F6E9DF]"
            >
              Зняти
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={() => apply('add')}
              className="h-10 rounded-[12px] bg-brand-emerald px-5 text-[13px] font-semibold text-brand-cream hover:bg-brand-deep"
            >
              Поповнити
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}