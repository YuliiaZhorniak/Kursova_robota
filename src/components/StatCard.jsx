import { cn } from '@/lib/utils';
import Money from '@/components/Money';

const TONES = {
  hero: 'bg-gradient-to-br from-brand-deep via-brand-deep to-[#245444] text-white border-brand-deep/30',
  deep: 'bg-brand-emerald text-white border-brand-deep/30',
  emerald: 'bg-brand-emerald text-white border-brand-emerald/30',
  soft: 'bg-brand-soft text-brand-deep border-brand-soft/60',
  paper: 'bg-brand-paper text-brand-deep border-brand-sand/70',
  sage: 'bg-brand-cream text-brand-deep border-brand-sand/70',
  clay: 'bg-brand-claySoft text-[#7A4536] border-brand-clay/20',
  warm: 'bg-brand-claySoft text-[#7A4536] border-brand-clay/20',
};

export default function StatCard({ label, value, hint, icon: Icon, tone = 'paper', currency, valueClassName, moneyBase = 30, moneyMin = 13, accent }) {
  const dark = tone === 'hero' || tone === 'deep' || tone === 'emerald';
  const isMoney = typeof value === 'number';
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[24px] border p-4 transition-all duration-300 sm:p-5 lg:p-6',
        dark
          ? 'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22),0_26px_56px_-30px_rgba(23,63,53,0.85)]'
          : 'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.85),0_18px_40px_-32px_rgba(23,63,53,0.40)] hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_22px_46px_-30px_rgba(23,63,53,0.45)] hover:-translate-y-0.5',
        TONES[tone] || TONES.paper,
      )}
    >
      {dark ? (
        <>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-[24px] bg-gradient-to-b from-white/15 to-transparent" />
          <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
          <span className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-brand-emerald/25 blur-3xl" />
        </>
      ) : null}
      <div className="relative flex items-start justify-between gap-3">
        <span className={cn('min-w-0 break-words text-[11px] font-semibold uppercase leading-snug tracking-[0.14em]', dark ? 'text-white/70' : 'text-brand-mid')}>
          {label}
        </span>
        {Icon ? (
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
              dark ? 'bg-white/12 text-white' : accent === 'emerald' ? 'bg-brand-emerald/12 text-brand-emerald' : 'bg-brand-soft text-brand-deep',
            )}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
          </span>
        ) : null}
      </div>
      <div className={cn('relative mt-3 min-w-0 font-heading leading-tight tracking-tight', valueClassName)}>
        {isMoney ? (
          <Money value={value} currency={currency} base={moneyBase} min={moneyMin} className={dark ? 'text-white' : 'text-brand-ink'} />
        ) : (
          <span className="block whitespace-nowrap text-[18px] sm:text-[26px] lg:text-[30px]">{value}</span>
        )}
      </div>
      {hint ? (
        <p className={cn('relative mt-2.5 break-words text-[12.5px] leading-snug', dark ? 'text-white/65' : 'text-brand-mid')}>{hint}</p>
      ) : null}
    </div>
  );
}