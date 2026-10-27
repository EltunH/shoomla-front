import type { ReactNode } from 'react';

type KpiCardProps = {
  icon: ReactNode;
  label: string;
  /** Already formatted by the caller; the value itself always comes from the backend. */
  value: string;
  hint?: string;
};

/** Small stat card (PATTERNS.md section 8, land KPI row P:719-734): icon tile, label, tabular value. */
export function KpiCard({ icon, label, value, hint }: KpiCardProps) {
  return (
    <div className="flex items-center gap-3 rounded-card border border-border bg-surface px-4 py-[13px]">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-badge text-muted" title={hint}>
          {label}
        </p>
        <p className="text-[20px] font-bold text-ink tnum">{value}</p>
      </div>
    </div>
  );
}
