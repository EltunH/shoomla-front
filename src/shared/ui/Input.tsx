import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

export const controlClasses =
  'min-h-11 w-full rounded-input border border-border bg-surface px-[13px] py-[11px] text-control text-ink outline-none placeholder:text-subtle focus-visible:border-brand-400 disabled:bg-canvas disabled:text-muted aria-invalid:border-danger-input aria-invalid:bg-danger-tint pointer-coarse:text-[16px]';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(controlClasses, className)} {...props} />;
}
