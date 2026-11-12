import type { ReactNode } from 'react';

type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
};

/** Dashed empty card (PATTERNS.md section 15). */
export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-[10px] rounded-card border border-dashed border-disabled bg-surface px-[22px] py-[34px] text-center">
      {icon && (
        <span className="flex size-[46px] items-center justify-center rounded-card-sm bg-brand-50 text-brand-600">
          {icon}
        </span>
      )}
      <p className="text-card-title font-bold text-ink">{title}</p>
      {description && (
        <p className="max-w-[420px] text-compact leading-[1.55] text-muted">{description}</p>
      )}
      {action}
    </div>
  );
}
