import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { IconButton } from './IconButton';
import { DiscardAsk } from './Modal';
import { keepOpenOnToast } from './toast';
import { useCloseGuard } from './useCloseGuard';

const WIDTHS = {
  md: 'md:w-[min(80vw,560px)]',
  // Kassa operation drawer (P:8450 `odenisler`).
  kassa: 'md:w-[min(80vw,700px)]',
  // Materials and finance drawers (prototype P:8450).
  wide: 'md:w-[min(80vw,840px)]',
  // Planting drawer (prototype P:8450).
  ml: 'md:w-[min(80vw,950px)]',
  // Prototype drawer shell is 80vw (L44-55); its content column is centred at 1060px.
  lg: 'md:w-[80vw]',
  xl: 'md:w-[min(80vw,1150px)]',
} as const;

type DrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  width?: keyof typeof WIDTHS;
  /** false = Escape does not close it (kvartal wizard, owner OQ-18 b); a click outside still does. */
  closeOnEscape?: boolean;
  /**
   * The form differs from its start values: every close asks first (owner Q717 a, Q722 a). A drawer that keeps its
   * draft on close passes none (Q721 a).
   */
  dirty?: boolean;
  /** A request runs: nothing closes it (Escape, outside click, ×, a `DialogClose`). */
  busy?: boolean;
  children?: ReactNode;
};

/** Right-side create/edit drawer (PATTERNS.md section 10); full width on phones. */
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  footer,
  width = 'lg',
  closeOnEscape = true,
  dirty = false,
  busy = false,
  children,
}: DrawerProps) {
  const { t } = useTranslation();
  const guard = useCloseGuard(open, onOpenChange, dirty, busy);
  return (
    <Dialog.Root open={open} onOpenChange={guard.close}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-fade bg-overlay-drawer" />
        <Dialog.Content
          onInteractOutside={keepOpenOnToast}
          // Radix hears Escape on the document before the field does: an open search list takes the first Escape and
          // closes itself, the drawer stays (owner OQ-32 a); the wizard never closes on Escape (OQ-18 b).
          onEscapeKeyDown={(event: KeyboardEvent) => {
            const target = event.target instanceof Element ? event.target : null;
            if (!closeOnEscape || target?.closest('[role="combobox"][aria-expanded="true"]'))
              event.preventDefault();
          }}
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={cn(
            'fixed inset-y-0 end-0 z-50 flex w-full animate-drawer flex-col bg-surface shadow-drawer',
            WIDTHS[width],
          )}
        >
          <div className="flex items-center justify-between border-b border-divider px-6 py-5 lg:px-12">
            <div className="min-w-0">
              <Dialog.Title className="text-drawer-title font-bold text-ink">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-[3px] text-compact text-muted">
                  {description}
                </Dialog.Description>
              )}
            </div>
            {/* Icon #64748b like every prototype drawer head (P:4984). */}
            <Dialog.Close asChild>
              <IconButton
                label={t('common.actions.close')}
                icon={<X className="size-[19px] text-muted" />}
              />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-[22px] lg:px-12 lg:py-[30px]">
            <div className="mx-auto max-w-[1060px]">{children}</div>
          </div>
          {footer && (
            <div className="flex justify-end gap-[10px] border-t border-divider px-6 py-[18px] lg:px-12">
              {footer}
            </div>
          )}
          {guard.asking && <DiscardAsk onBack={guard.back} onConfirm={guard.confirm} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
