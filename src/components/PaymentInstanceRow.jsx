import { Check } from 'lucide-react';
import CategoryIcon from '@/components/CategoryIcon';
import { formatMoney, formatDate } from '@/lib/format';
import { instanceStatus, STATUS_META } from '@/lib/recurringDates';
import { cn } from '@/lib/utils';

/**
 * Рядок екземпляра регулярного платежу зі статусом і кнопкою «Позначити оплаченим».
 * На мобільних — дворівневе компонування; на широких — один рядок.
 */
export default function PaymentInstanceRow({ instance, payment, category, currency, today, onMarkPaid, busy }) {
  const status = instanceStatus(instance, today);
  const meta = STATUS_META[status];
  const isIncome = (instance.type || payment?.type) === 'income';

  return (
    <div className="flex flex-col gap-2.5 rounded-[14px] border border-brand-sand/60 bg-brand-paper px-3.5 py-3 sm:flex-row sm:items-center sm:gap-2.5">
      <div className="flex items-start gap-2.5 sm:contents">
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
            isIncome ? 'bg-brand-soft text-brand-deep' : 'bg-[#F6E9DF] text-[#8A5A3F]',
          )}
        >
          <CategoryIcon name={category?.icon || 'repeat'} className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="break-words text-[13px] font-semibold leading-snug text-brand-deep">
            {instance.name || payment?.name}
          </p>
          <p className="text-[11.5px] text-brand-mid">{formatDate(instance.due_date)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2.5 sm:justify-end sm:shrink-0">
        <span className={cn('shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold', meta.badge)}>
          {meta.label}
        </span>
        <span
          className={cn(
            'shrink-0 whitespace-nowrap tabular-nums text-[13px] font-semibold',
            isIncome ? 'text-brand-deep' : 'text-[#8A5A3F]',
          )}
        >
          {isIncome ? '+' : '−'}{formatMoney(instance.amount, currency)}
        </span>
        {status === 'paid' ? (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-deep">
            <Check className="h-4 w-4" strokeWidth={2.2} />
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onMarkPaid(instance)}
            disabled={busy}
            aria-label="Позначити оплаченим"
            className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand-sand bg-brand-paper text-brand-deep transition-colors hover:bg-brand-soft disabled:opacity-60"
          >
            <Check className="h-4 w-4" strokeWidth={2.2} />
          </button>
        )}
      </div>
    </div>
  );
}