import { Trans } from 'react-i18next';

/**
 * The «İşçilər» note (P:2694-2699; live L-2), verbatim, every role: the same box as the tasks note (#f8fafc, border
 * #eef2f6, padding 10px 13px, margin-bottom 12; 12px #64748b, bold #334155).
 * LT REG-5 (owner 2026-12-20): no box any more, the text of the «i» beside the page title (CatalogView).
 */
export function StaffBanner() {
  return (
    <Trans
      i18nKey="registry.catalog.staff.banner"
      components={{ strong: <strong className="font-bold text-ink-2" /> }}
    />
  );
}
