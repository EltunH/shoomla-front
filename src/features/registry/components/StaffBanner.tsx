import { Info } from 'lucide-react';
import { Trans } from 'react-i18next';

/**
 * The «İşçilər» note (P:2694-2699; live L-2), verbatim, every role: the same box as the tasks note (#f8fafc, border
 * #eef2f6, padding 10px 13px, margin-bottom 12; 12px #64748b, bold #334155).
 */
export function StaffBanner() {
  return (
    <div className="mb-3 flex items-start gap-2 rounded-callout border border-[#eef2f6] bg-canvas px-[13px] py-[10px]">
      <Info aria-hidden className="mt-px size-[14px] shrink-0 text-subtle" />
      <span className="text-label leading-[18px] text-muted">
        <Trans
          i18nKey="registry.catalog.staff.banner"
          components={{ strong: <strong className="font-bold text-ink-2" /> }}
        />
      </span>
    </div>
  );
}
