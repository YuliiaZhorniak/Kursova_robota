import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { CATEGORY_ICONS } from '@/lib/categoryIcons';
import { cn } from '@/lib/utils';

const ICON_KEYS = Object.keys(CATEGORY_ICONS);

export default function CategoryFormDialog({ open, onOpenChange, category, defaultType = 'expense', onSaved }) {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [type, setType] = useState(defaultType);
  const [icon, setIcon] = useState('tag');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (category) {
      setName(category.name || '');
      setType(category.type || 'expense');
      setIcon(category.icon || 'tag');
    } else {
      setName('');
      setType(defaultType);
      setIcon('tag');
    }
  }, [open, category, defaultType]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Введіть назву категорії (мін. 2 символи)');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = { name: name.trim(), type, icon };
      if (category) await base44.entities.Category.update(category.id, payload);
      else await base44.entities.Category.create(payload);
      toast({ title: category ? 'Категорію оновлено' : 'Категорію створено' });
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      setError('Не вдалося зберегти категорію.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[460px] rounded-[22px] border-brand-sand bg-brand-paper">
        <DialogHeader>
          <DialogTitle className="text-[17px] text-brand-deep">{category ? 'Редагувати категорію' : 'Нова категорія'}</DialogTitle>
          <DialogDescription className="text-[13px] text-brand-mid">Назва, тип та іконка категорії.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="mt-2 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Назва</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Наприклад, Кава"
              maxLength={60}
              className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus-visible:ring-brand-mid/40"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Тип</Label>
            <div className="grid grid-cols-2 gap-2 rounded-[14px] bg-brand-cream p-1">
              {[
                { value: 'expense', label: 'Витрата' },
                { value: 'income', label: 'Дохід' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setType(option.value)}
                  className={cn(
                    'rounded-[11px] py-2 text-[13px] font-semibold transition-colors',
                    type === option.value ? 'bg-brand-paper text-brand-deep shadow-sm' : 'text-brand-mid',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px] font-semibold text-brand-ink/70">Іконка</Label>
            <div className="grid max-h-[164px] grid-cols-7 gap-1.5 overflow-y-auto rounded-[14px] border border-brand-sand/70 p-2">
              {ICON_KEYS.map((key) => {
                const Icon = CATEGORY_ICONS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIcon(key)}
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-[10px] transition-colors',
                      icon === key ? 'bg-brand-emerald text-brand-cream' : 'bg-brand-cream text-brand-mid hover:text-brand-deep',
                    )}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.8} />
                  </button>
                );
              })}
            </div>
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