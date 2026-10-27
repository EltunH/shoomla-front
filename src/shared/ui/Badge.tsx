import { cva, type VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';

// Status badge helper of the prototype (PATTERNS.md section 7).
const badgeVariants = cva(
  'inline-block rounded-full px-[10px] py-[3px] text-badge font-semibold whitespace-nowrap',
  {
    variants: {
      tone: {
        success: 'bg-brand-100 text-brand-700',
        neutral: 'bg-divider text-ink-3',
        danger: 'bg-danger-soft text-danger-strong',
        pending: 'bg-pending-soft text-pending',
        progress: 'bg-progress-soft text-progress',
        info: 'bg-info-soft text-info',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

type BadgeProps = VariantProps<typeof badgeVariants> & { children: ReactNode };

export function Badge({ tone, children }: BadgeProps) {
  return <span className={badgeVariants({ tone })}>{children}</span>;
}
