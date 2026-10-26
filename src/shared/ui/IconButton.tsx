import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

const iconButtonVariants = cva(
  'inline-flex shrink-0 items-center justify-center transition-colors pointer-coarse:size-11',
  {
    variants: {
      variant: {
        ghost: 'rounded-lg bg-transparent text-ink-3 hover:bg-divider',
        outline: 'rounded-control border border-border bg-surface text-ink-3 hover:bg-canvas',
        row: 'rounded-chip border border-border bg-surface text-ink-3 hover:bg-canvas',
      },
      size: {
        sm: 'size-8',
        md: 'size-[34px]',
        lg: 'size-9',
      },
    },
    defaultVariants: { variant: 'ghost', size: 'md' },
  },
);

type IconButtonProps = Omit<ComponentProps<'button'>, 'children' | 'aria-label'> &
  VariantProps<typeof iconButtonVariants> & {
    /** Accessible name; icon-only buttons have no visible text. */
    label: string;
    icon: ReactNode;
  };

export function IconButton({
  label,
  icon,
  variant,
  size,
  className,
  type,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type ?? 'button'}
      aria-label={label}
      title={label}
      className={cn(iconButtonVariants({ variant, size }), className)}
      {...props}
    >
      {icon}
    </button>
  );
}
