import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

export const controlClasses =
  'w-full rounded-control border border-border bg-surface px-3 py-[10px] text-control text-ink placeholder:text-subtle disabled:bg-canvas disabled:text-muted aria-invalid:border-danger-input aria-invalid:bg-danger-tint pointer-coarse:min-h-11';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(controlClasses, className)} {...props} />;
}
