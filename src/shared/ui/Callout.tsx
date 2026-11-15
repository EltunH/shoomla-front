import { cva, type VariantProps } from 'class-variance-authority';
import { CircleAlert, Eye, Info, OctagonAlert, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

// Inline notes (PATTERNS.md section 14).
const calloutVariants = cva(
  'flex items-start gap-2 rounded-callout border px-[13px] py-[10px] text-compact leading-normal',
  {
    variants: {
      tone: {
        neutral: 'border-divider bg-canvas text-muted',
        info: 'border-info-border bg-info-tint text-info',
        success: 'border-brand-100 bg-brand-50 text-brand-800',
        warning: 'border-warning-border bg-warning-tint text-warning-strong',
        danger: 'border-danger-border bg-danger-tint text-danger-strong',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

const ICONS = {
  neutral: Eye,
  info: Info,
  success: CircleAlert,
  warning: TriangleAlert,
  danger: OctagonAlert,
} as const;

type CalloutProps = VariantProps<typeof calloutVariants> & {
  children: ReactNode;
  className?: string;
  /** Icon colour when it differs from the text (e.g. the registry delete states, P:4117, P:4129). */
  iconClassName?: string;
};

export function Callout({ tone, children, className, iconClassName }: CalloutProps) {
  const Icon = ICONS[tone ?? 'neutral'];
  return (
    <div className={cn(calloutVariants({ tone }), className)}>
      <Icon aria-hidden className={cn('mt-px size-[14px] shrink-0', iconClassName)} />
      <div>{children}</div>
    </div>
  );
}
