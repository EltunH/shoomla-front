import { useEffect, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { toastStore, type ToastItem, type ToastKind } from './toast';

/** Accent of the card edge, icon and bar, and the icon glyph (P:7457). */
const KIND: Record<ToastKind, { edge: string; fill: string; glyph: string }> = {
  success: { edge: 'border-s-brand-600', fill: 'bg-brand-600', glyph: '✓' },
  error: { edge: 'border-s-danger', fill: 'bg-danger', glyph: '!' },
  warning: { edge: 'border-s-warning-accent', fill: 'bg-warning-accent', glyph: '!' },
};

/**
 * Toast stack like the prototype (PATTERNS.md section 13, P:3928, P:7457-7462): top-right, newest at the bottom, colour
 * by kind, a click anywhere closes, the bar runs down the toast's lifetime. `aria-live` also keeps the stack out of the
 * `aria-hidden` an open modal puts on the rest of the page.
 */
export function Toaster() {
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot);
  // Nothing outlives the app shell (a test's render, a remount).
  useEffect(() => toastStore.clear, []);

  return (
    <div
      aria-live="polite"
      data-toaster
      className="pointer-events-none fixed top-4 end-4 z-[130] flex w-[min(360px,calc(100vw-32px))] flex-col gap-[10px]"
    >
      {items.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </div>
  );
}

function ToastCard({ item }: { item: ToastItem }) {
  const { t } = useTranslation();
  const kind = KIND[item.kind];
  return (
    <div
      data-toast
      role={item.kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto relative flex animate-toast-in items-start gap-[10px] overflow-hidden rounded-[10px] border-s-4 bg-surface py-3 pe-[34px] pb-[14px] ps-3 shadow-toast',
        kind.edge,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex size-[22px] flex-none items-center justify-center rounded-full text-[13px] font-extrabold text-white',
          kind.fill,
        )}
      >
        {kind.glyph}
      </span>
      <span className="min-w-0 flex-1 text-[13px] leading-[1.45] font-semibold wrap-break-word text-ink">
        {item.message}
      </span>
      <span aria-hidden className="absolute top-2 end-[10px] text-[16px] leading-none text-subtle">
        ×
      </span>
      <span
        aria-hidden
        className={cn(
          'absolute inset-x-0 bottom-0 h-[3px] origin-left animate-toast-bar rtl:origin-right opacity-70',
          kind.fill,
        )}
        style={{ animationDuration: `${String(item.ms)}ms` }}
      />
      {/* The whole card closes it (P:7458); a button over it, so the keyboard reaches that too. */}
      <button
        type="button"
        onClick={() => toastStore.close(item.id)}
        aria-label={t('common.actions.close')}
        className="absolute inset-0 cursor-pointer"
      />
    </div>
  );
}
