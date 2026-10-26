import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { IconButton } from './IconButton';

const WIDTHS = {
  sm: 'md:max-w-[400px]',
  md: 'md:max-w-[420px]',
  lg: 'md:max-w-[460px]',
} as const;

type ModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Icon tile left of the title (delete modals use a red trash tile). */
  icon?: ReactNode;
  footer?: ReactNode;
  width?: keyof typeof WIDTHS;
  children?: ReactNode;
};

/**
 * Centred modal card on desktop, full-screen sheet on phones (backend spec 3.10.8: form = full-screen sheet).
 * Header and footer stay fixed while the body scrolls (prototype .agri-modal-card rule).
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  icon,
  footer,
  width = 'md',
  children,
}: ModalProps) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-60 animate-fade bg-overlay" />
        <Dialog.Content
          // Radix links a Description automatically; without one it expects an explicit opt-out.
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={cn(
            'fixed inset-0 z-60 flex animate-fade flex-col bg-surface',
            'md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[85vh] md:w-[calc(100vw-40px)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-modal md:shadow-modal',
            WIDTHS[width],
          )}
        >
          <div className="flex items-start gap-[10px] border-b border-divider px-5 pt-4 pb-[10px] md:px-6">
            {icon}
            <div className="min-w-0 flex-1">
              <Dialog.Title className="text-modal-title font-bold text-ink">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-compact text-muted">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <IconButton label={t('common.actions.close')} icon={<X className="size-[18px]" />} />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4 md:px-6">{children}</div>
          {footer && (
            <div className="flex flex-wrap items-center justify-end gap-[10px] border-t border-divider px-5 pt-[10px] pb-4 md:px-6">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
