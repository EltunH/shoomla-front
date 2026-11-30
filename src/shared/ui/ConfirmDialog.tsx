import { Check, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button } from './Button';
import { Modal } from './Modal';

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  /** The ghost button's text; «Ləğv et» by default (the salary start month says «Geri», P:4046). */
  cancelLabel?: string;
  /** Return the request's promise (`mutateAsync`) so the button stays busy until it settles. */
  onConfirm: () => unknown;
  isPending?: boolean;
  /** Blocked confirms keep the dialog open for reading but disable the action (e.g. open balance). */
  isBlocked?: boolean;
  /** Tile icon; by default a trash (danger) or a check (primary). */
  icon?: ReactNode;
  /** `primary` for a confirm that restores rather than removes (e.g. back from the archive). */
  tone?: 'danger' | 'primary';
  /** The card width; `wide` by default (the confirm frame); `compact` 420 at every width (the lake dialogs, P:3644). */
  width?: 'wide' | 'salaryStart' | 'compact';
  /** false: Escape and an outside click keep it open, like a prototype dialog without an overlay handler. */
  dismissible?: boolean;
};

/**
 * Confirmation of a cancel, delete, undo, deactivate or restore (owner rule 2026-10-29: never one click; PATTERNS.md
 * section 12): icon tile, ghost cancel, red (or green) confirm. While the request runs it cannot be dismissed, so its
 * outcome is always seen in the dialog's own flow. One request at a time: a second click while it runs sends nothing
 * (owner rule 2026-11-09).
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  isPending = false,
  isBlocked = false,
  icon,
  tone = 'danger',
  dismissible = true,
  width = 'wide',
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  const TileIcon = tone === 'danger' ? Trash2 : Check;
  const inFlight = useInFlight();
  const busy = isPending || inFlight.pending;
  return (
    <Modal
      open={open}
      onOpenChange={(next) => !busy && onOpenChange(next)}
      dismissible={dismissible}
      width={width}
      variant="confirm"
      title={title}
      icon={
        <span
          className={cn(
            'flex size-[34px] shrink-0 items-center justify-center rounded-input',
            tone === 'danger' ? 'bg-danger-tint text-danger' : 'bg-brand-50 text-brand-600',
          )}
        >
          {icon ?? <TileIcon aria-hidden className="size-4" />}
        </span>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={() => onOpenChange(false)} disabled={busy}>
            {cancelLabel ?? t('common.actions.cancel')}
          </Button>
          <Button
            variant={tone}
            size="lg"
            onClick={() => inFlight.run(onConfirm)}
            disabled={isBlocked}
            loading={busy}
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
