import { Info } from 'lucide-react';
import { Trans } from 'react-i18next';

/**
 * The «Əməliyyatlar» note (P:2688-2693; live L-1): #f8fafc box, #eef2f6 border, radius 10, padding 10px 13px, gap 8,
 * margin-bottom 12; `info` 14px #94a3b8; 12px #64748b, line 18px; bold #334155. It names the real button «+ Yeni
 * əməliyyat» (owner Q243 b, planned; the prototype says «+ Yeni qeyd»).
 */
export function TaskBanner() {
  return (
    <div className="mb-3 flex items-start gap-2 rounded-callout border border-[#eef2f6] bg-canvas px-[13px] py-[10px]">
      <Info aria-hidden className="mt-px size-[14px] shrink-0 text-subtle" />
      <span className="text-label leading-[18px] text-muted">
        <Trans
          i18nKey="registry.catalog.tasks.banner"
          components={{ br: <br />, strong: <strong className="font-bold text-ink-2" /> }}
        />
      </span>
    </div>
  );
}
