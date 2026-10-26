import { Toaster as SonnerToaster } from 'sonner';

/** Toast stack, top-right, max 4 visible (PATTERNS.md section 13). */
export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      visibleToasts={4}
      toastOptions={{
        classNames: {
          toast:
            'rounded-callout border-l-4 bg-surface font-sans text-body font-semibold text-ink shadow-toast',
          success: 'border-l-brand-600',
          error: 'border-l-danger',
          warning: 'border-l-warning-accent',
        },
      }}
    />
  );
}
