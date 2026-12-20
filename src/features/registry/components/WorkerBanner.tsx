import { Trans } from 'react-i18next';

/**
 * The «Günəmuzd kateqoriyaları» note (P:2700-2705; live W-1), verbatim with «İşçilər» as bold text (owner Q321 a),
 * every role: the box of the staff note.
 * LT REG-6 (owner 2026-12-20): no box any more, the text of the «i» beside the page title (CatalogView).
 */
export function WorkerBanner() {
  return (
    <Trans
      i18nKey="registry.catalog.workers.banner"
      components={{ strong: <strong className="font-bold text-ink-2" /> }}
    />
  );
}
