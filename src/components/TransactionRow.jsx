import CategoryIcon from '@/components/CategoryIcon';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function TransactionRow({ transaction, category, currency = 'UAH', onClick }) {
  const isIncome = transaction.type === 'income';
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-[16px] px-2 py-2.5 text-left transition-colors hover:bg-brand-cream/70"
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
          isIncome ? 'bg-brand-soft text-brand-deep' : 'bg-[#F6E9DF] text-[#8A5A3F]',
        )}
      >
        <CategoryIcon name={category?.icon || 'tag'} className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-semibold text-brand-deep">
          {transaction.description?.trim() || category?.name || 'Операція'}
        </p>
        <p className="mt-0.5 truncate text-[11.5px] text-brand-mid">
          {category?.name || 'Без категорії'} · {formatDate(transaction.date)}
        </p>
      </div>
      <span
        className={cn(
          'shrink-0 whitespace-nowrap text-[13.5px] font-semibold tabular-nums',
          isIncome ? 'text-brand-deep' : 'text-[#8A5A3F]',
        )}
      >
        {isIncome ? '+' : '−'}
        {formatMoney(transaction.amount, currency)}
      </span>
    </button>
  );
}