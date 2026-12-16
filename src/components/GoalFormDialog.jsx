import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { normalizeAmount } from '@/lib/format';

export default function GoalFormDialog({ open, onOpenChange, goal, onSaved }) {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (goal) {
      setName(goal.name || '');
      setTarget(String(goal.target_amount ?? ''));
      setCurrent(String(goal.current_amount ?? ''));
      setDeadline(goal.deadline || '');
      setDescription(goal.description || '');
    } else {
      setName('');
      setTarget('');
      setCurrent('');
      setDeadline('');
      setDescription('');
    }
  }, [open, goal]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const targetValue = normalizeAmount(String(target).replace(',', '.'));
    if (name.trim().length < 2) {
      setError('Введіть назву цілі (мін. 2 символи)');
      return;
    }
    if (!Number.isFinite(targetValue) || targetValue <= 0) {
      setError('Цільова сума має бути більшою за нуль');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        target_amount: targetValue,
        current_amount: normalizeAmount(String(current).replace(',', '.') || 0),
        deadline: deadline || '',
        description: description.trim(),
      };
      if (goal) await base44.entities.FinancialGoal.update(goal.id, payload);
      else await base44.entities.FinancialGoal.create(payload);
      toast({ title: goal ? 'Ціль оновлено' : 'Ціль створено' });
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      setError('Не вдалося зберегти ціль.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px] rounded-[22px] border-brand-sand bg-brand-paper">
        <DialogHeader>
          <DialogTitle className="text-[17px] text-brand-deep">{goal ? 'Редагувати ціль' : 'Нова ціль'}</DialogTitle>
          <DialogDescription className="text-[13px] text-brand-mid">
            Поставте ціль та відстежуйте накопичення.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="mt-2 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Назва</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Наприклад, Відпустка в Карпатах"
              maxLength={80}
              className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus-visible:ring-brand-mid/40"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-brand-ink/70">Цільова сума, ₴</Label>
              <Input
                inputMode="decimal"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="0,00"
                className="h-11 rounded-[12px] border-brand-sand bg-brand-paper font-display text-[15px] focus-visible:ring-brand-mid/40"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-brand-ink/70">Вже накопичено, ₴</Label>
              <Input
                inputMode="decimal"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                placeholder="0,00"
                className="h-11 rounded-[12px] border-brand-sand bg-brand-paper font-display text-[15px] focus-visible:ring-brand-mid/40"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Дедлайн (необов'язково)</Label>
            <Input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus-visible:ring-brand-mid/40"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Опис (необов'язково)</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Коротка нотатка про ціль"
              maxLength={300}
              className="min-h-[72px] rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus-visible:ring-brand-mid/40"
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