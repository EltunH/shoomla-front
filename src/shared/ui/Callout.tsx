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
        // The view-only role banner of the shell (P:285-287, one banner on every module; gate AG G-6, NT-10): centred,
        // pad 9px 12px, border #e2e8f0, text #475569, line height normal, margin -6px 0 14px.
        readOnly:
          '-mt-1.5 mb-[14px] items-center border-border bg-canvas px-3 py-[9px] leading-[normal] text-ink-3',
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
  readOnly: Eye,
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
      <Icon
        aria-hidden
        className={cn(
          'shrink-0',
          // P:286: the eye is 15px #64748b, centred with the text.
          tone === 'readOnly' ? 'size-[15px] text-muted' : 'mt-px size-[14px]',
          iconClassName,
        )}
      />
      <div>{children}</div>
    </div>
  );
}
