import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Розгортний блок-акордеон: заголовок з іконкою, назвою та стрілочкою,
 * що плавно розгортає вміст. Незалежний від інших акордеонів на сторінці.
 */
export default function AccordionCard({ icon: Icon, title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="surface p-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="focus-ring flex w-full items-center gap-3 text-left"
      >
        {Icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-deep">
            <Icon className="h-4 w-4" strokeWidth={1.8} />
          </span>
        ) : null}
        <span className="min-w-0 flex-1 text-[13px] font-semibold text-brand-deep">{title}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-brand-mid transition-transform duration-200',
            open && 'rotate-180',
          )}
          strokeWidth={2}
        />
      </button>

      <div
        className={cn(
          'grid transition-all duration-200 ease-out',
          open ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">{children}</div>
      </div>
    </div>
  );
}