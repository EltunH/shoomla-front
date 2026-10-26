import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

/** White bordered panel; cards have no shadow in the prototype (TOKENS.md section 5). */
export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      className={cn('overflow-hidden rounded-card border border-border bg-surface', className)}
      {...props}
    />
  );
}
