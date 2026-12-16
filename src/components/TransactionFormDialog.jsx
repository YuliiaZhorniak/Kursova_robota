import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { normalizeAmount, todayISO } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function TransactionFormDialog({ open, onOpenChange, categories, transaction, defaultType = 'expense', onSaved }) {
  const { toast } = useToast();
  const [type, setType] = useState(defaultType);
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (transaction) {
      setType(transaction.type || 'expense');
      setAmount(String(transaction.amount ?? ''));
      setCategoryId(transaction.category_id || '');
      setDate(transaction.date || todayISO());
      setDescription(transaction.description || '');
    } else {
      setType(defaultType);
      setAmount('');
      setCategoryId('');
      setDate(todayISO());
      setDescription('');
    }
  }, [open, transaction, defaultType]);

  const options = categories.filter((cat) => cat.type === type);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    const stillValid = categories.some((cat) => cat.id === categoryId && cat.type === nextType);
    if (!stillValid) setCategoryId('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const value = normalizeAmount(String(amount).replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      setError('Сума має бути більшою за нуль');
      return;
    }
    if (!categoryId) {
      setError('Оберіть категорію');
      return;
    }
    if (!date) {
      setError('Вкажіть дату операції');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      type,
      amount: value,
      category_id: categoryId,
      date,
      description: description.trim(),
    };
    try {
      if (transaction) await base44.entities.Transaction.update(transaction.id, payload);
      else await base44.entities.Transaction.create(payload);
      toast({ title: transaction ? 'Операцію оновлено' : 'Операцію додано' });
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      setError('Не вдалося зберегти операцію. Спробуйте ще раз.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px] rounded-[22px] border-brand-sand bg-brand-paper">
        <DialogHeader>
          <DialogTitle className="text-[17px] text-brand-deep">
            {transaction ? 'Редагувати операцію' : 'Нова операція'}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-brand-mid">
            Заповніть поля — сума має бути більшою за нуль.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-2 space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-[14px] bg-brand-cream p-1">
            {[
              { value: 'expense', label: 'Витрата' },
              { value: 'income', label: 'Дохід' },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleTypeChange(option.value)}
                className={cn(
                  'rounded-[11px] py-2 text-[13px] font-semibold transition-colors',
                  type === option.value
                    ? 'bg-brand-paper text-brand-deep shadow-sm'
                    : 'text-brand-mid hover:text-brand-deep',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Сума, ₴</Label>
            <Input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              className="h-11 rounded-[12px] border-brand-sand bg-brand-paper font-display text-[17px] text-brand-deep focus-visible:ring-brand-mid/40"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Категорія</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] text-brand-deep focus:ring-brand-mid/40">
                <SelectValue placeholder="Оберіть категорію" />
              </SelectTrigger>
              <SelectContent className="max-h-[260px] rounded-[14px] border-brand-sand bg-brand-paper">
                {options.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id} className="text-[13px]">
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Дата</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] text-brand-deep focus-visible:ring-brand-mid/40"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Опис (необов\u2019язково)</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Наприклад, обід у кафе"
              maxLength={120}
              className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] text-brand-deep focus-visible:ring-brand-mid/40"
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