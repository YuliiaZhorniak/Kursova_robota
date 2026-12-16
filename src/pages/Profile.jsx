import { useRef, useState } from 'react';
import { LogOut, Check, Camera, Trash2, ShieldCheck, Coins } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import PageHeader from '@/components/PageHeader';
import AccordionCard from '@/components/AccordionCard';
import UserAvatar from '@/components/UserAvatar';
import useCurrency from '@/hooks/useCurrency';
import { invalidateUserPhoto } from '@/hooks/useUserPhoto';
import { CURRENCIES } from '@/lib/format';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

export default function Profile() {
  const { user, checkUserAuth } = useAuth();
  const { toast } = useToast();
  const fileRef = useRef(null);
  const [name, setName] = useState(user?.display_name || user?.full_name || '');
  const [currency, setCurrency] = useState(useCurrency());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await base44.auth.updateMe({ display_name: name.trim(), currency });
      await checkUserAuth?.();
      toast({ title: 'Профіль збережено' });
    } catch (e) {
      toast({ title: 'Не вдалося зберегти профіль', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const pickPhoto = () => fileRef.current?.click();

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast({
        title: 'Непідтримуваний формат',
        description: 'Дозволені формати: JPG, PNG, WebP.',
        variant: 'destructive',
      });
      return;
    }
    if (file.size > MAX_SIZE) {
      toast({
        title: 'Файл завеликий',
        description: 'Максимальний розмір — 5 МБ.',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      if (user?.profile_photo) invalidateUserPhoto(user.profile_photo);
      await base44.auth.updateMe({ profile_photo: file_uri });
      await checkUserAuth?.();
      invalidateUserPhoto(file_uri);
      toast({ title: 'Фото профілю оновлено' });
    } catch (e) {
      toast({ title: 'Не вдалося завантажити фото', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoRemove = async () => {
    if (!user?.profile_photo) return;
    setUploading(true);
    try {
      const previous = user.profile_photo;
      await base44.auth.updateMe({ profile_photo: '' });
      await checkUserAuth?.();
      invalidateUserPhoto(previous);
      toast({ title: 'Фото профілю видалено' });
    } catch (e) {
      toast({ title: 'Не вдалося видалити фото', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = () => base44.auth.logout('/login');

  const displayName = user?.display_name || user?.full_name || 'Користувач';

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader eyebrow="Профіль" title="Особисті дані" subtitle="Фото, ім'я, основна валюта, безпека та завершення сеансу." />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="surface p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <UserAvatar user={user} size={72} className="ring-2 ring-brand-sand/70" />
              <button
                type="button"
                onClick={pickPhoto}
                disabled={uploading}
                aria-label="Змінити фото"
                className="focus-ring absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-brand-sand bg-brand-paper text-brand-deep shadow-sm transition-colors hover:bg-brand-soft disabled:opacity-60"
              >
                <Camera className="h-3.5 w-3.5" strokeWidth={1.8} />
              </button>
            </div>
            <div className="min-w-0">
              <p className="break-words text-[15px] font-semibold text-brand-deep">{displayName}</p>
              <p className="break-words text-[12.5px] text-brand-mid">{user?.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={pickPhoto}
                  disabled={uploading}
                  className="h-8 rounded-[10px] border-brand-sand bg-transparent px-3 text-[12px] text-brand-ink/70 hover:bg-brand-cream"
                >
                  {user?.profile_photo ? 'Змінити фото' : 'Додати фото'}
                </Button>
                {user?.profile_photo ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handlePhotoRemove}
                    disabled={uploading}
                    className="h-8 rounded-[10px] px-3 text-[12px] text-brand-ink/60 hover:bg-brand-cream hover:text-brand-deep"
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" strokeWidth={1.8} /> Видалити
                  </Button>
                ) : null}
                {uploading ? (
                  <span className="text-[11.5px] text-brand-mid">Завантаження…</span>
                ) : null}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-brand-ink/70">Ім'я</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Як до вас звертатися"
                maxLength={60}
                className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus-visible:ring-brand-mid/40"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-brand-ink/70">Електронна пошта</Label>
              <Input
                value={user?.email || ''}
                readOnly
                className="h-11 cursor-not-allowed rounded-[12px] border-brand-sand bg-brand-cream/50 text-[13px] text-brand-mid"
              />
              <p className="text-[11px] leading-relaxed text-brand-mid">
                Адресу авторизації не можна змінити тут — це захищає ваш вхід.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-brand-ink/70">Основна валюта</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger className="h-11 rounded-[12px] border-brand-sand bg-brand-paper text-[13px] focus:ring-brand-mid/40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[14px] border-brand-sand bg-brand-paper">
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.value} value={c.value} className="text-[13px]">
                      {c.label} ({c.symbol})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="pt-1">
              <Button
                type="submit"
                disabled={saving}
                className="h-11 rounded-[14px] bg-brand-emerald px-6 text-[13px] font-semibold text-brand-cream hover:bg-brand-deep"
              >
                <Check className="mr-1.5 h-4 w-4" strokeWidth={2} /> Зберегти зміни
              </Button>
            </div>
          </form>
        </section>

        <aside className="space-y-4">
          <AccordionCard icon={Coins} title="Валюта за замовчуванням">
            <p className="text-[12px] leading-relaxed text-brand-mid">
              Суми показуються в обраній валюті. Курс не конвертується автоматично.
            </p>
          </AccordionCard>

          <AccordionCard icon={ShieldCheck} title="Безпека та конфіденційність">
            <p className="text-[12px] leading-relaxed text-brand-mid">
              Ваші доходи, витрати, бюджети й цілі зберігаються на захищеному сервері Base44
              й доступні лише вашому обліковому запису та адміністраторам застосунку.
            </p>
            <ul className="mt-2.5 space-y-1.5 text-[12px] leading-relaxed text-brand-ink/70">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-mid" />
                Інші користувачі не бачать ваших фінансових даних.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-mid" />
                Фото профілю зберігається приватно та доступне лише після входу.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-mid" />
                Зміна пошти авторизації потребує підтвердження — її не змінити тут.
              </li>
            </ul>
          </AccordionCard>

          <div className="surface p-5">
            <p className="text-[13px] font-semibold text-brand-deep">Завершення сеансу</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-brand-mid">
              Вийдіть, щоб завершити сеанс на цьому пристрої.
            </p>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="mt-4 h-10 w-full rounded-[12px] border-brand-sand bg-transparent text-[13px] text-brand-ink/70 hover:bg-brand-cream"
            >
              <LogOut className="mr-1.5 h-4 w-4" strokeWidth={1.8} /> Вийти з акаунта
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}