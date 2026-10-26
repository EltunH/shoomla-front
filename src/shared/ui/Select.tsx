import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { controlClasses } from './Input';

/** Native select, styled like inputs (the prototype uses native selects, PATTERNS.md 2.3). */
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(controlClasses, className)} {...props} />;
}
