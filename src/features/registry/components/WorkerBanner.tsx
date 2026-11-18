import { Info } from 'lucide-react';
import { Trans } from 'react-i18next';

/**
 * The «Günəmuzd kateqoriyaları» note (P:2700-2705; live W-1), verbatim with «İşçilər» as bold text (owner Q321 a),
 * every role: the box of the staff note.
 */
export function WorkerBanner() {
  return (
    <div className="mb-3 flex items-start gap-2 rounded-callout border border-[#eef2f6] bg-canvas px-[13px] py-[10px]">
      <Info aria-hidden className="mt-px size-[14px] shrink-0 text-subtle" />
      <span className="text-label leading-[18px] text-muted">
        <Trans
          i18nKey="registry.catalog.workers.banner"
          components={{ strong: <strong className="font-bold text-ink-2" /> }}
        />
      </span>
    </div>
  );
}
