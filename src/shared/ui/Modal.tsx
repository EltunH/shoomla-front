import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from './Button';
import { DialogClose } from './DialogClose';
import { keepOpenOnToast } from './toast';
import { useCloseGuard } from './useCloseGuard';

/**
 * The ask over a dirty Modal or Drawer (owner Q717 a): «Formaya qayıt» closes only the ask, «Bəli, bağla» the dialog.
 * Escape or a click outside the ask is «Formaya qayıt»: Radix gives Escape and outside clicks to the top layer only.
 * The shell mounts it only while it asks (`useCloseGuard`), inside its own content.
 */
export function DiscardAsk({ onBack, onConfirm }: { onBack: () => void; onConfirm: () => void }) {
  const { t } = useTranslation();
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onBack()}
      variant="confirm"
      width="doneAsk"
      returnFocus
      // The prototype's plain ask card (ConfirmDialog `card` frame, P:4043, P:2418): no lines; the question is the title.
      className="gap-3 rounded-card p-5 lg:p-5"
      classNames={{
        header: 'border-b-0 pb-0',
        title: 'text-card-title',
        body: 'hidden',
        footer: 'gap-2 border-t-0 pt-0',
      }}
      title={t('common.discard.title')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg">
              {t('common.discard.back')}
            </Button>
          </DialogClose>
          <Button variant="danger" size="lg" onClick={onConfirm}>
            {t('common.discard.confirm')}
          </Button>
        </>
      }
    />
  );
}

// Prototype `.agri-modal-card` (agri FMS.dc.html L38-59): 420px by default; content-rich modals (the prototype's
// ":has(> *:nth-child(5))" rule) widen to min(880px, 92vw) from 960px up.
const WIDTHS = {
  compact: 'max-w-[420px]',
  // Season reopen / close cards (P:1012, P:988) are plain fixed-width cards, not `.agri-modal-card`.
  medium: 'max-w-[480px]',
  // Field-work cancel card (P:6059) and the work detail card (P:4415).
  narrow: 'max-w-[430px]',
  detail: 'max-w-[460px]',
  large: 'max-w-[520px]',
  // Cashbook movement detail (P:3311).
  movement: 'max-w-[440px]',
  // Kassa party / nisyə detail (P:3273, P:3288).
  partyBalance: 'max-w-[470px]',
  // Məsrəf «Veriləcəklər — tam siyahı» (P:1751).
  list: 'max-w-[640px]',
  // Finance record detail (P:3358).
  record: 'max-w-[700px]',
  // Saxlama lotu form (P:4183).
  lot: 'max-w-[560px]',
  // Finance period lock (P:3331).
  lock: 'max-w-[540px]',
  // The import modal «S6» (P:4643; with `grows` 880 from 960px up).
  import: 'max-w-[720px]',
  // Tara «{type} — harada nə qədər» (P:3535).
  taraPlaces: 'max-w-[500px]',
  // Tara «Tara qəbzi — {id}» (P:6428).
  taraReceipt: 'max-w-[580px]',
  // Tara «Tara sayımı» (P:6296; with `grows` 880 from 960px up).
  taraCount: 'max-w-[440px]',
  // Tara type form (P:6334; with `grows` 880 from 960px up).
  taraType: 'max-w-[430px]',
  // Tara ««{name}» silinsin?» (P:6464).
  taraDelete: 'max-w-[380px]',
  wide: 'max-w-[420px] lg:w-[min(880px,92vw)] lg:max-w-[min(880px,92vw)]',
  // «Maaş uçotunun başlanğıc ayı» confirm (P:4043 `max-width:440px`).
  salaryStart: 'max-w-[440px]',
  // «Audit qeydinin təfsilatı» (P:449 `max-width:880px` on every screen width).
  audit: 'max-w-[880px]',
  // Aqronomluq «Tövsiyə görülüb?» (P:3602 `max-width:400px`); the registry delete confirm (P:4109, CF1b).
  doneAsk: 'max-w-[400px]',
} as const;

// Both below live only until the current task ends, so a later modal never reads a stale element (gate CF1 G-1).

/**
 * The control of the click being handled. A click that does not focus its button (Safari / Firefox on macOS, a
 * dispatched click) leaves the focus on the body, so a modal it opens takes its opener from here.
 */
let clicked: HTMLElement | null = null;
if (typeof document !== 'undefined')
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const control =
        target?.closest<HTMLElement>('button, a[href], input, select, textarea, [tabindex]') ??
        null;
      clicked = control;
      setTimeout(() => {
        if (clicked === control) clicked = null;
      }, 0);
    },
    true,
  );

/**
 * The opener of a modal that closed in this task. A confirm that replaces another modal in the same update (the registry
 * detail's «Sil» opens the delete confirm in its place) goes back to that modal's opener when its own is gone.
 */
let replaced: HTMLElement | null = null;

/** The prototype widens a card with five or more children to min(880px, 92vw) from 960px up (L59). */
const GROWS = 'lg:w-[min(880px,92vw)] lg:max-w-[min(880px,92vw)]';

type ModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Icon tile left of the title (delete modals use a red trash tile). */
  icon?: ReactNode;
  /** A control beside the close button (the month of the salary modal, P:3968). */
  headerAction?: ReactNode;
  footer?: ReactNode;
  width?: keyof typeof WIDTHS;
  /** Five or more children in the prototype card: the base width, and 880px from 960px up (`wide` = compact + this). */
  grows?: boolean;
  /**
   * form: 17px title, close button, buttons on the left (catAdd L4140). confirm: icon tile + 16px title, no close
   * button, buttons on the right (regDelOpen L4021). list: 16px title, close button, 6px under the header, buttons on
   * the right (bulk price P:3933-3952). card: the plain fixed cards of the seasons (P:1008-1060): overlay .45 with
   * 16px padding, 20px card padding, no lines under the title or above the buttons, 14px between parts, 16px title,
   * buttons on the right, no close button.
   */
  variant?: 'form' | 'confirm' | 'list' | 'card';
  /**
   * `85vh`: the cap of the field-work detail card (P:4501 `max-height:85vh`); `88vh` the import modal (P:4643); `90vh`
   * the Tara receipt form (P:6200); `86vh` the role modal (P:4148).
   */
  maxHeight?: '85vh' | '86vh' | '88vh' | '90vh';
  /** Extra card classes, e.g. a card whose own side padding differs from the frame's 24px (Tara cards: 22px). */
  className?: string;
  /** Extra classes per part, merged over the variant's (the prototype confirm frames of `ConfirmDialog`, CF1a). */
  classNames?: {
    header?: string;
    title?: string;
    description?: string;
    body?: string;
    footer?: string;
  };
  /**
   * `agri`: the .44 overlay of the Əkmələr loss, replant and delete cards (P:6640, P:6698, P:6928); `import`: the .42
   * of the import modal (P:4642).
   */
  overlay?: 'agri' | 'import';
  /** false: Escape and an outside click keep it open; the close button and the footer still close it (P:4050). */
  dismissible?: boolean;
  /** The form differs from its start values: every close asks first (owner Q717 a, Q722 a). */
  dirty?: boolean;
  /** A request runs: nothing closes it (Escape, outside click, ×, a `DialogClose`). */
  busy?: boolean;
  /** false: no × in the head of a form / list card (the finance record detail, P:3445); Escape and the footer close. */
  closeButton?: boolean;
  /**
   * The Tara detail cards (P:6383-6447): no card padding; header 18px 22px 12px, body 8px 22px 14px, footer 12px 22px
   * 16px, each strip with its own divider (gate B11c G-5).
   */
  sections?: boolean;
  /** false: opening focuses the card itself, not its first field (a touch screen opens no keyboard, owner Q96 b). */
  focusField?: boolean;
  /** Where focus goes on close (Radix `onCloseAutoFocus`); without it Radix focuses a `Dialog.Trigger`, here none. */
  onCloseAutoFocus?: (event: Event) => void;
  /**
   * Back to the element that had focus when the modal opened (the confirms, CF1-B7). Not for every modal: a quick-add
   * form opened from a search field would refocus that field and reopen its list over the picked value.
   */
  returnFocus?: boolean;
  children?: ReactNode;
};

/**
 * Centred modal card on every screen size, as in the prototype. Header and button strip stay put while the middle
 * scrolls (owner request 11.08, prototype L36-40); buttons sit left, primary first.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  icon,
  headerAction,
  footer,
  width = 'compact',
  grows = false,
  variant = 'form',
  overlay,
  maxHeight,
  dismissible = true,
  dirty = false,
  busy = false,
  closeButton = true,
  sections = false,
  focusField = true,
  onCloseAutoFocus,
  returnFocus = false,
  className,
  classNames,
  children,
}: ModalProps) {
  const isConfirm = variant === 'confirm';
  const isList = variant === 'list';
  const isCard = variant === 'card';
  const { t } = useTranslation();
  const opener = useRef<HTMLElement | null>(null);
  /** The opener of the modal this one replaced, when one closed in the same update. */
  const replacedOpener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    // Closing (or unmounting): runs before the effects that open a modal in its place in the same update. Only a real
    // opener is handed on: the StrictMode re-run of a just-mounted modal (none yet) must not wipe it.
    return () => {
      const mine = opener.current;
      if (!mine) return;
      replaced = mine;
      setTimeout(() => {
        if (replaced === mine) replaced = null;
      }, 0);
    };
  }, [open]);
  const guard = useCloseGuard(open, onOpenChange, dirty, busy);
  return (
    <Dialog.Root open={open} onOpenChange={guard.close}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            'fixed inset-0 z-60 flex animate-fade items-center justify-center',
            isCard
              ? 'bg-overlay p-4'
              : overlay === 'agri'
                ? 'bg-overlay-agri p-5'
                : overlay === 'import'
                  ? 'bg-overlay-import p-5'
                  : 'bg-overlay-modal p-5',
          )}
        >
          <Dialog.Content
            onOpenAutoFocus={(event) => {
              // Focus has not moved yet: the opener is the clicked control, else the focused one (none when the modal
              // replaced another or opened by itself).
              const active = document.activeElement;
              opener.current = clicked?.isConnected
                ? clicked
                : active instanceof HTMLElement && active !== document.body
                  ? active
                  : null;
              replacedOpener.current = replaced;
              if (focusField) return;
              event.preventDefault();
              if (event.target instanceof HTMLElement) event.target.focus();
            }}
            {...(onCloseAutoFocus
              ? { onCloseAutoFocus }
              : returnFocus
                ? {
                    onCloseAutoFocus: (event: Event) => {
                      event.preventDefault();
                      const target = opener.current?.isConnected
                        ? opener.current
                        : replacedOpener.current?.isConnected
                          ? replacedOpener.current
                          : null;
                      target?.focus();
                    },
                  }
                : {})}
            onInteractOutside={(event) => {
              if (!dismissible) event.preventDefault();
              else keepOpenOnToast(event);
            }}
            // An open search list takes the first Escape and closes itself; the dialog stays (owner OQ-32 a).
            onEscapeKeyDown={(event: KeyboardEvent) => {
              const target = event.target instanceof Element ? event.target : null;
              if (!dismissible || target?.closest('[role="combobox"][aria-expanded="true"]'))
                event.preventDefault();
            }}
            // Radix links a Description automatically; without one it expects an explicit opt-out.
            {...(description ? {} : { 'aria-describedby': undefined })}
            className={cn(
              'flex w-full animate-fade flex-col rounded-modal bg-surface',
              isCard
                ? 'max-h-[calc(100vh-32px)] overflow-y-auto p-5'
                : cn(
                    maxHeight === '85vh'
                      ? 'max-h-[85vh]'
                      : maxHeight === '86vh'
                        ? 'max-h-[86vh]'
                        : maxHeight === '88vh'
                          ? 'max-h-[88vh]'
                          : maxHeight === '90vh'
                            ? 'max-h-[90vh]'
                            : 'max-h-[calc(100vh-40px)]',
                    // The sectioned card keeps the card frame: 16px top / bottom, from 960 px 26px 34px (P:37-39, P:56).
                    sections
                      ? 'overflow-hidden py-4 lg:px-[34px] lg:py-[26px]'
                      : 'overflow-hidden px-6 py-4 lg:px-[34px] lg:py-[26px]',
                  ),
              WIDTHS[width],
              grows && GROWS,
              className,
            )}
          >
            <div
              className={cn(
                'flex justify-between gap-[10px]',
                // A card's side button stays at the top of a long text (P:3329 `align-items:flex-start`).
                isCard ? 'items-start' : 'items-center border-b border-hairline pb-[10px]',
                sections && 'px-[22px] pt-[18px] pb-[10px]',
                classNames?.header,
              )}
            >
              {icon}
              <div className="min-w-0 flex-1">
                <Dialog.Title
                  className={cn(
                    'font-bold text-ink',
                    isConfirm || isList || isCard ? 'text-modal-title' : 'text-drawer-title',
                    classNames?.title,
                  )}
                >
                  {title}
                </Dialog.Title>
                {description && (
                  <Dialog.Description
                    className={cn(
                      'mt-[3px] text-muted',
                      // The sort modal's figures line (P:1010): 12px, tabular figures.
                      isCard ? 'text-[12px] tnum' : 'text-[11px] font-medium',
                      classNames?.description,
                    )}
                  >
                    {description}
                  </Dialog.Description>
                )}
              </div>
              {headerAction}
              {!isConfirm && !isCard && closeButton && (
                <Dialog.Close
                  aria-label={t('common.actions.close')}
                  className="flex size-7 shrink-0 items-center justify-center rounded-[7px] text-subtle hover:brightness-[0.955]"
                >
                  <X aria-hidden className="size-[17px]" />
                </Dialog.Close>
              )}
            </div>
            {/* Confirm dialogs sit 12px under the header and 20px above the buttons; lists 6 / 16, forms 16 / 16. */}
            <div
              className={cn(
                '-mx-1 flex-1 px-1',
                !isCard && 'overflow-y-auto',
                isCard
                  ? footer
                    ? 'py-[14px]'
                    : 'pt-[14px]'
                  : isConfirm
                    ? 'pt-3 pb-5'
                    : isList
                      ? 'pt-[6px] pb-4'
                      : 'pt-4 pb-4',
                sections && 'mx-0 px-[22px] pt-2 pb-[14px]',
                classNames?.body,
              )}
            >
              {children}
            </div>
            {footer && (
              // No items-center: like the prototype, buttons stretch to the tallest one in the row.
              <div
                className={cn(
                  'flex flex-wrap gap-[10px]',
                  !isCard && 'border-t border-hairline pt-[10px]',
                  (isConfirm || isList || isCard) && 'justify-end',
                  sections && 'px-[22px] pt-[10px] pb-4',
                  classNames?.footer,
                )}
              >
                {footer}
              </div>
            )}
            {/* Mounted only while it asks: the ask is a Modal too, so an always-mounted one would recurse. */}
            {guard.asking && <DiscardAsk onBack={guard.back} onConfirm={guard.confirm} />}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
