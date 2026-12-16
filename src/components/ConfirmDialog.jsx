import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Підтвердити',
  cancelLabel = 'Скасувати',
  onConfirm,
  destructive = true,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[430px] rounded-[22px] border-brand-sand bg-brand-paper">
        <DialogHeader>
          <DialogTitle className="text-[17px] text-brand-deep">{title}</DialogTitle>
          {description ? (
            <DialogDescription className="text-[13px] leading-relaxed text-brand-mid">{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        <DialogFooter className="mt-4 gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-10 rounded-[12px] border-brand-sand bg-transparent text-[13px] text-brand-ink/70 hover:bg-brand-cream"
          >
            {cancelLabel}
          </Button>
          <Button
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
            className={
              destructive
                ? 'h-10 rounded-[12px] bg-[#A5543F] text-[13px] font-semibold text-white hover:bg-[#8F4835]'
                : 'h-10 rounded-[12px] bg-brand-emerald text-[13px] font-semibold text-brand-cream hover:bg-brand-deep'
            }
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}