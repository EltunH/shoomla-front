import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { controlClasses } from './Input';

export function Textarea({ className, rows = 3, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={rows}
      className={cn(controlClasses, 'resize-y leading-normal', className)}
      {...props}
    />
  );
}
