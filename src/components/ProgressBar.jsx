import { cn } from '@/lib/utils';

const TONE_STYLES = {
  ok: 'bg-brand-emerald',
  warn: 'bg-[#C89B5A]',
  over: 'bg-[#B2543F]',
  muted: 'bg-brand-mid/40',
};

export default function ProgressBar({ percent, tone = 'ok', className, height = 'h-2' }) {
  const width = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-brand-sand/50', height, className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-500', TONE_STYLES[tone] || TONE_STYLES.ok)}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}