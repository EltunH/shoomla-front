import { Trans } from 'react-i18next';

/**
 * The «Əməliyyatlar» note (P:2688-2693; live L-1): #f8fafc box, #eef2f6 border, radius 10, padding 10px 13px, gap 8,
 * margin-bottom 12; `info` 14px #94a3b8; 12px #64748b, line 18px; bold #334155. It names the real button «+ Yeni
 * əməliyyat» (owner Q243 b, planned; the prototype says «+ Yeni qeyd»).
 * LT REG-7 (owner 2026-12-20): no box any more, the text of the «i» beside the page title (CatalogView).
 */
export function TaskBanner() {
  return (
    <Trans
      i18nKey="registry.catalog.tasks.banner"
      components={{ br: <br />, strong: <strong className="font-bold text-ink-2" /> }}
    />
  );
}
