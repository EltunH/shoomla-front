import { Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Modal } from './Modal';

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  isPending?: boolean;
  /** Blocked confirms keep the dialog open for reading but disable the action (e.g. open balance). */
  isBlocked?: boolean;
};

/** Destructive confirmation (PATTERNS.md section 12): red trash tile, ghost cancel, red confirm. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel,
  onConfirm,
  isPending = false,
  isBlocked = false,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      width="wide"
      variant="confirm"
      title={title}
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-input bg-danger-tint">
          <Trash2 aria-hidden className="size-4 text-danger" />
        </span>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={() => onOpenChange(false)}>
            {t('common.actions.cancel')}
          </Button>
          <Button
            variant="danger"
            size="lg"
            onClick={onConfirm}
            disabled={isPending || isBlocked}
            aria-busy={isPending}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-control leading-[1.55] text-ink-2">{children}</div>
    </Modal>
  );
}
