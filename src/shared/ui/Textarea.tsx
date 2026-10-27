import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { controlClasses, controlSizeClasses, type ControlSize } from './controlClasses';

export function Textarea({
  className,
  rows = 3,
  controlSize,
  ...props
}: ComponentProps<'textarea'> & ControlSize) {
  return (
    <textarea
      rows={rows}
      className={cn(
        controlClasses,
        'resize-y leading-normal',
        controlSize && controlSizeClasses[controlSize],
        className,
      )}
      {...props}
    />
  );
}
