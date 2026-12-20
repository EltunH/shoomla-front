import type { ReactNode } from 'react';
import { InfoTip } from './InfoTip';

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  /** A note shown in the click «i» beside the title (LT). */
  info?: ReactNode;
  actions?: ReactNode;
};

/**
 * Page title row (PATTERNS.md section 9): stacked on phones, title left / actions right on desktop. On phones the last
 * action (the primary, `flex:2` in R.pagePrimaryBtn, P:8457) takes the free width; the others keep their own width
 * like the prototype's İmport / İxrac, unless they grow themselves (land «Filtr»: `max-md:grow max-md:basis-7`). The
 * 28px basis reproduces the prototype's content-box buttons, whose padding sits outside the 0% flex basis.
 */
export function PageHeader({ title, subtitle, info, actions }: PageHeaderProps) {
  return (
    <div className="mb-[18px] flex flex-col gap-[13px] md:mb-[22px] md:flex-row md:items-end md:justify-between">
      <div>
        {info ? (
          <div className="flex items-center gap-2">
            <h1 className="text-page-title font-bold tracking-[-0.02em] text-ink">{title}</h1>
            <InfoTip>{info}</InfoTip>
          </div>
        ) : (
          <h1 className="text-page-title font-bold tracking-[-0.02em] text-ink">{title}</h1>
        )}
        {subtitle && <p className="mt-1 text-control text-muted">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap gap-[10px] md:*:flex-none max-md:*:last:grow-2 max-md:*:last:basis-7">
          {actions}
        </div>
      )}
    </div>
  );
}
