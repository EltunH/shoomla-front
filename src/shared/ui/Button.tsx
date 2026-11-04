import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

// Prototype buttons (docs/design/PATTERNS.md section 1): primary green, secondary outline, danger red.
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-[7px] rounded-control font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed pointer-coarse:min-h-11',
  {
    variants: {
      variant: {
        primary:
          'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-disabled disabled:hover:bg-disabled',
        secondary:
          'border border-border bg-surface text-ink-2 hover:brightness-[0.955] disabled:text-subtle',
        danger:
          'bg-danger text-white hover:bg-danger-strong disabled:bg-disabled disabled:hover:bg-disabled',
        dangerOutline:
          'border border-danger-border bg-surface text-danger-strong hover:bg-danger-tint disabled:text-subtle',
        link: 'p-0 text-muted hover:text-ink-2',
      },
      size: {
        sm: 'px-3 py-[7px] text-label',
        md: 'px-[14px] py-2 text-body',
        // Page-header actions grow to 10px vertical padding on phones (prototype R.pageActionBtn / pagePrimaryBtn).
        page: 'px-[14px] py-2 text-body max-md:py-[10px]',
        lg: 'px-[18px] py-[10px] text-input',
        block: 'w-full p-3 text-card-title',
      },
    },
    compoundVariants: [{ variant: 'link', className: 'p-0' }],
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Render the child element (e.g. a router Link) with button styles. */
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) return <Slot.Root className={classes} {...props} />;
  return <button type={type ?? 'button'} className={classes} {...props} />;
}
