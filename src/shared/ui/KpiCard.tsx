import type { ReactNode } from 'react';

type KpiCardProps = {
  icon: ReactNode;
  label: string;
  /** Already formatted by the caller; the value itself always comes from the backend. */
  value: string;
  hint?: string;
};

/** Small stat card (land KPI row P:719-734, measured): icon tile + label on one line, the value below. */
export function KpiCard({ icon, label, value, hint }: KpiCardProps) {
  return (
    <div className="rounded-[13px] border border-border bg-surface px-[15px] py-[13px]">
      <div className="flex items-center gap-2">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          {icon}
        </span>
        <span className="text-badge font-medium text-muted" title={hint}>
          {label}
        </span>
      </div>
      <p className="mt-[9px] text-[20px] leading-6 font-bold text-ink tnum">{value}</p>
    </div>
  );
}
