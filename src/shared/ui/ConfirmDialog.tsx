import { Check, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button } from './Button';
import { DialogClose } from './DialogClose';
import { Modal } from './Modal';

/**
 * The prototype's own confirm frames (docs/inventory/drafts/cf1-confirm-frame.md, variants B-F). A caller without a
 * `frame` keeps the registry delete frame (variant A, P:4106-4143).
 */
const FRAMES = {
  // Lot close / reopen (P:4463-4495): 440, sides 22 below 960, shadow, overlay .42, 38 tile 11 from the title, the
  // doc line under the title, 16 above the buttons.
  lot: {
    width: 'salaryStart',
    overlay: 'import',
    card: 'shadow-modal px-[22px]',
    tile: 'size-[38px] me-px',
    parts: { description: 'mt-0 text-badge font-normal text-subtle tnum', body: 'pb-4' },
    text: 'gap-0 leading-[normal]',
    button: '',
    cancelText: 'dismiss',
  },
  // Shipment close / reopen (P:4446-4458): the lot's card without a tile, 10 under the title, buttons 44 high.
  shipment: {
    width: 'salaryStart',
    overlay: 'import',
    card: 'shadow-modal px-[22px]',
    tile: null,
    parts: { body: 'pt-[10px] pb-0' },
    text: 'gap-0 leading-[normal]',
    button: 'min-h-11',
    cancelText: 'dismiss',
  },
  // The plain card of the salary start and the irrigation asks (P:4043, P:2418, P:2423, P:2445): no `.agri-modal-card`,
  // padding 20, radius 14, 12 between parts, no lines, 15px title, buttons 44 high 8 apart, cancel 0 16.
  card: {
    width: 'salaryStart',
    overlay: undefined,
    card: 'p-5 lg:p-5 rounded-card gap-3',
    tile: null,
    parts: {
      header: 'border-b-0 pb-0',
      title: 'text-card-title',
      body: 'py-0',
      footer: 'gap-2 border-t-0 pt-0',
    },
    text: 'text-body',
    button: 'min-h-11 py-0',
    cancelText: 'cancel',
  },
  // Lake delete / archive (P:3642-3654): 420, shadow, overlay .42, no tile, 12 between parts, 13px text, buttons 44.
  lake: {
    width: 'compact',
    overlay: 'import',
    card: 'shadow-modal',
    tile: null,
    parts: { body: 'pb-3' },
    text: 'text-body',
    button: 'min-h-11 py-0',
    cancelText: 'dismiss',
  },
  // The platform panel's modal frame (Super Admin P:439-441, P:500; platform ProfileModals `PROTO_FRAME`): 540, no tile,
  // 16 px title, buttons 44 high at the end (LIC2 gate A-4, the payment void).
  platform: {
    width: 'lock',
    overlay: undefined,
    card: '',
    tile: null,
    parts: { title: 'text-modal-title', footer: 'justify-end' },
    text: '',
    button: 'min-h-11',
    cancelText: 'cancel',
  },
  // Ziyan delete (P:6798-6813): 380, sides 22 below 960, overlay .44, 34 trash tile, 18 above the buttons.
  ziyan: {
    width: 'taraDelete',
    overlay: 'agri',
    card: 'px-[22px]',
    tile: 'size-[34px]',
    parts: { body: 'pb-[18px]' },
    text: 'gap-0 leading-[normal]',
    button: '',
    cancelText: 'dismiss',
  },
} as const;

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
  /**
   * `primary` for a confirm that restores rather than removes (e.g. back from the archive); `dark` the #0f172a confirm
   * of the lot close and the shipment (P:4473, P:16244).
   */
  tone?: 'danger' | 'primary' | 'dark';
  /**
   * The caller's prototype frame (FRAMES); none: the registry delete frame at 400 (P:4109), also for the confirms the
   * prototype does in one click (owner Q709 a).
   */
  frame?: keyof typeof FRAMES;
  /** A line under the title in the header (the lot's «LT-001 · Alma», P:4468). */
  description?: ReactNode;
  /**
   * Five or more children in the prototype card (registry delete, a reopen with its reason, a confirm with a field):
   * 880 from 960px up.
   */
  grows?: boolean;
  /** The confirm button's own extra classes (the plan delete «Sil» `padding:0 16px`, P:2421). */
  confirmClassName?: string;
  /** The typed reason or field differs from its start value: every close asks first (owner Q717 a, Q722 a). */
  dirty?: boolean;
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
  dirty = false,
  frame,
  description,
  grows = false,
  confirmClassName,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  const TileIcon = tone === 'danger' ? Trash2 : Check;
  const inFlight = useInFlight();
  const busy = isPending || inFlight.pending;
  const look = frame ? FRAMES[frame] : null;
  const tile = look ? look.tile : 'size-[34px]';
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      dirty={dirty}
      busy={busy}
      width={look ? look.width : 'doneAsk'}
      grows={grows}
      variant="confirm"
      returnFocus
      title={title}
      description={description}
      {...(look?.overlay ? { overlay: look.overlay } : {})}
      {...(look ? { className: look.card, classNames: look.parts } : {})}
      icon={
        tile && (
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-input',
              tile,
              frame === 'lot'
                ? tone === 'dark'
                  ? 'bg-divider'
                  : 'bg-warning-tint'
                : tone === 'danger'
                  ? 'bg-danger-tint text-danger'
                  : 'bg-brand-50 text-brand-600',
            )}
          >
            {icon ?? <TileIcon aria-hidden className="size-4" />}
          </span>
        )
      }
      footer={
        <>
          <DialogClose asChild>
            <Button
              variant="secondary"
              size="lg"
              className={cn(look?.button, frame === 'card' && 'px-4')}
              disabled={busy}
            >
              {cancelLabel ?? t(`common.actions.${look?.cancelText ?? 'cancel'}`)}
            </Button>
          </DialogClose>
          <Button
            variant={tone}
            size="lg"
            className={cn(look?.button, confirmClassName)}
            onClick={() => inFlight.run(onConfirm)}
            disabled={isBlocked}
            loading={busy}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={cn('flex flex-col gap-3 text-control leading-[1.55] text-ink-2', look?.text)}>
        {children}
      </div>
    </Modal>
  );
}
