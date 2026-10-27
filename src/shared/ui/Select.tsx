import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { controlClasses, controlSizeClasses, type ControlSize } from './controlClasses';

/**
 * Native select, styled like inputs (the prototype uses native selects, PATTERNS.md 2.3). Unlike inputs it has
 * no 44px floor on desktop (prototype modal select: 41px), only on touch screens.
 */
export function Select({
  className,
  controlSize,
  ...props
}: ComponentProps<'select'> & ControlSize) {
  return (
    <select
      className={cn(
        controlClasses,
        'min-h-0 pointer-coarse:min-h-11',
        controlSize && controlSizeClasses[controlSize],
        className,
      )}
      {...props}
    />
  );
}
