import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { controlClasses, controlSizeClasses, type ControlSize } from './controlClasses';

export function Input({ className, controlSize, ...props }: ComponentProps<'input'> & ControlSize) {
  return (
    <input
      className={cn(controlClasses, controlSize && controlSizeClasses[controlSize], className)}
      {...props}
    />
  );
}
