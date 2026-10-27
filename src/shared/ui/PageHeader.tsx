import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
};

/**
 * Page title row (PATTERNS.md section 9): stacked on phones, title left / actions right on desktop. On phones the
 * actions share the width and the last one (the primary action) takes a double share, like the prototype. The 28px
 * basis reproduces the prototype's content-box buttons, whose padding + border sit outside the 0% flex basis.
 */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="mb-[18px] flex flex-col gap-[13px] md:mb-[22px] md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-page-title font-bold tracking-[-0.02em] text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-control text-muted">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap gap-[10px] *:grow *:basis-7 md:*:flex-none max-md:*:last:grow-2">
          {actions}
        </div>
      )}
    </div>
  );
}
