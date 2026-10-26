import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
};

/** Page title row (PATTERNS.md section 9): stacked on phones, title left / actions right on desktop. */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="mb-[18px] flex flex-col gap-[13px] md:mb-[22px] md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-page-title font-bold tracking-[-0.02em] text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-control text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-[10px] *:flex-1 md:*:flex-none">{actions}</div>}
    </div>
  );
}
