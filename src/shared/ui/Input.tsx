import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

export const controlClasses =
  'min-h-11 w-full rounded-input border border-border bg-surface px-[13px] py-[11px] text-control text-ink outline-none placeholder:text-subtle focus-visible:border-brand-400 disabled:bg-canvas disabled:text-muted aria-invalid:border-danger-input aria-invalid:bg-danger-tint pointer-coarse:text-[16px]';

/** Login and drawer controls (prototype L106, L5287): 14px text, 9px radius, no 44px floor on desktop (40px). */
export const largeControlClasses = 'min-h-0 rounded-control text-input pointer-coarse:min-h-11';

/** `large` is set by `<Field size="large">` through the control props; a caller's className still merges on top. */
export type ControlSize = { controlSize?: 'large' | undefined };

export function Input({ className, controlSize, ...props }: ComponentProps<'input'> & ControlSize) {
  return (
    <input
      className={cn(controlClasses, controlSize === 'large' && largeControlClasses, className)}
      {...props}
    />
  );
}
