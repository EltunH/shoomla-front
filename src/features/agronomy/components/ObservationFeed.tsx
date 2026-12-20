import { Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { WorkEntry } from '@/features/field-work';
import { formatDate } from '@/shared/lib/format';
import { InfoTip } from '@/shared/ui';
import { useObservationFeed } from '../api/agronomyApi';
import { useParcelPlace } from './useParcelPlace';

/**
 * «Müşahidə lenti» (P:2300-2307, map §10): the latest results of the observation lines of the orchards on screen, for
 * every reader of the page, no row action. Hidden with no row and when the read fails (the list stays).
 */
export function ObservationFeed({ farmIds }: { farmIds: readonly string[] }) {
  const { t } = useTranslation();
  const rows = useObservationFeed(farmIds);
  if (!rows?.length) return null;
  return (
    <section
      aria-label={t('agronomy.feed.title')}
      className="mt-[18px] overflow-hidden rounded-card border border-border bg-surface"
    >
      {/* LT AGT-3: the caption in the «i» beside the title. */}
      <div className="flex flex-wrap items-center gap-2 border-b border-divider px-[18px] py-[13px]">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Eye aria-hidden className="size-[15px] text-view" />
          {t('agronomy.feed.title')}
        </h2>
        <InfoTip>{t('agronomy.feed.sub')}</InfoTip>
      </div>
      <ul>
        {rows.map((row) => (
          <FeedRow key={row.id} row={row} />
        ))}
      </ul>
    </section>
  );
}

/** «{date} · {Sİ-№} · {block}» and the finding (`note`), «—» without one (P:2304). */
function FeedRow({ row }: { row: WorkEntry }) {
  const place = useParcelPlace(row.farmId, row.parcelId);
  return (
    <li className="border-t border-canvas px-[18px] py-2.5">
      <p className="text-[11.5px] text-subtle tabular-nums">
        {[formatDate(row.businessDate), row.docNo, place].filter(Boolean).join(' · ')}
      </p>
      <p className="mt-[3px] text-[12.5px] leading-normal text-ink-2">{row.note || '—'}</p>
    </li>
  );
}
