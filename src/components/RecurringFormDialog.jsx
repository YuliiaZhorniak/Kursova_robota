import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { FREQUENCIES, frequencyLabel, normalizeAmount, todayISO } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function RecurringFormDialog({ open, onOpenChange, categories, payment, onSaved }) {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [frequency, setFrequency] = useState('monthly');
  const [startDate, setStartDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (payment) {
      setName(payment.name || '');
      setType(payment.type || 'expense');
      setAmount(String(payment.amount ?? ''));
      setCategoryId(payment.category_id || '');
      setFrequency(payment.frequency || 'monthly');
      setStartDate(payment.start_date || todayISO());
      setNote(payment.note || '');
      setIsActive(payment.is_active !== false);
    } else {
      setName('');
      setType('expense');
      setAmount('');
      setCategoryId('');
      setFrequency('monthly');
      setStartDate(todayISO());
      setNote('');
      setIsActive(true);
    }
  }, [open, payment]);

  const options = categories.filter((cat) => cat.type === type);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    const stillValid = categories.some((cat) => cat.id === categoryId && cat.type === nextType);
    if (!stillValid) setCategoryId('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const value = normalizeAmount(String(amount).replace(',', '.'));
    if (name.trim().length < 2) {
      setError('Введіть назву платежу');
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError('Сума має бути більшою за нуль');
      return;
    }
    if (!startDate) {
      setError('Вкажіть дату першого платежу');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        type,
        amount: value,
        category_id: categoryId,
        frequency,
        start_date: startDate,
        next_due_date: startDate,
        is_active: isActive,
        note: note.trim(),
      };
      if (payment) await base44.entities.RecurringPayment.update(payment.id, payload);
      else await base44.entities.RecurringPayment.create(payload);
      toast({ title: payment ? 'Платіж оновлено' : 'Платіж додано' });
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      setError('Не вдалося зберегти платіж.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px] rounded-[22px] border-brand-sand bg-brand-paper">
        <DialogHeader>
          <DialogTitle className="text-[17px] text-brand-deep">
            {payment ? 'Редагувати платіж' : 'Новий регулярний платіж'}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-brand-mid">
            Платіж буде автоматично планувати оплату за розкладом.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="mt-2 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Назва</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Наприклад, Оренда квартири"
              maxLength={80}
              className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus-visible:ring-brand-mid/40"
            />
          </div>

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
                  type === option.value ? 'bg-brand-paper text-brand-deep shadow-sm' : 'text-brand-mid',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-brand-ink/70">Сума, ₴</Label>
              <Input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="h-11 rounded-[12px] border-brand-sand bg-brand-paper font-display text-[15px] focus-visible:ring-brand-mid/40"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-brand-ink/70">Періодичність</Label>
              <Select value={frequency} onValueChange={setFrequency}>
                <SelectTrigger className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus:ring-brand-mid/40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[14px] border-brand-sand bg-brand-paper">
                  {FREQUENCIES.map((f) => (
                    <SelectItem key={f.value} value={f.value} className="text-[13px]">{f.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Категорія</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus:ring-brand-mid/40">
                <SelectValue placeholder="Без категорії" />
              </SelectTrigger>
              <SelectContent className="max-h-[240px] rounded-[14px] border-brand-sand bg-brand-paper">
                {options.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id} className="text-[13px]">{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Дата першого платежу</Label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus-visible:ring-brand-mid/40"
            />
            <p className="text-[11px] leading-relaxed text-brand-mid">
              Наступні дати визначатимуться автоматично ({frequencyLabel(frequency).toLowerCase()}).
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Примітка (необов'язково)</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Деталі платежу або підписки"
              maxLength={300}
              className="min-h-[72px] rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus-visible:ring-brand-mid/40"
            />
          </div>

          <label className="flex items-center justify-between rounded-[12px] border border-brand-sand/70 bg-brand-cream/50 px-3.5 py-3">
            <span className="text-[13px] font-semibold text-brand-deep">Активний</span>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
          </label>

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