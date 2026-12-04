import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import { Slot } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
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
        // The lot close and shipment confirm (P:4473, P:16244): #0f172a, grey while blocked.
        dark: 'bg-ink text-white disabled:bg-disabled',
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
    /**
     * A request is running (owner rule 2026-11-09): disabled, `aria-busy`, a spinner over the label. The label stays
     * (transparent) so the width does not jump and the accessible name is kept. Pair it with `useInFlight`.
     */
    loading?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), loading && 'relative', className);
  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      type={type ?? 'button'}
      className={classes}
      disabled={disabled === true || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      <LoadingLabel loading={loading}>{children}</LoadingLabel>
    </button>
  );
}

/**
 * The inside of a busy request control: the label kept under a spinner, transparent but not hidden, so the width and
 * the accessible name stay. For a plain `<button>` that cannot be a `Button`; the button itself needs `relative`,
 * `disabled` and `aria-busy`.
 */
export function LoadingLabel({ loading, children }: { loading: boolean; children: ReactNode }) {
  if (!loading) return children;
  return (
    <>
      <span data-label className="inline-flex opacity-0 items-center gap-[inherit]">
        {children}
      </span>
      <LoaderCircle
        data-spinner
        aria-hidden
        className="absolute inset-0 m-auto size-4 animate-spin text-current motion-reduce:animate-[spin_1.6s_linear_infinite]"
      />
    </>
  );
}
