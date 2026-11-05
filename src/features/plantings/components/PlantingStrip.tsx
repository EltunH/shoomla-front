import { useTranslation } from 'react-i18next';
import type { PlantingPreview } from '../types';

type PlantingStripProps = {
  /** Rows of the kvartal; 0 with no kvartal. */
  rowCount: number;
  strip: PlantingPreview['strip'];
};

/** Rows the save refuses (P:13430), other plantings and the chosen rows in their sort colour, free rows (P:13433). */
const colorOf = (segment: PlantingPreview['strip'][number]) => {
  if (segment.state === 'CONFLICT') return '#dc2626';
  if (segment.state === 'FREE') return '#e2e8f0';
  return segment.color ?? '#cbd5e1';
};

/**
 * The row strip under the ranges (P:5056-5061, P:13428-13436): one segment per run of rows, as wide as its row count,
 * titled «cərgə 4–9»; the axis «cərgə 1» … «cərgə N». The runs and their states come from the backend preview (AN-26).
 */
export function PlantingStrip({ rowCount, strip }: PlantingStripProps) {
  const { t } = useTranslation();
  // The prototype joins neighbouring rows of one colour, whatever made them that colour (P:13434).
  const runs: { fromRow: number; toRow: number; color: string }[] = [];
  for (const segment of strip) {
    const color = colorOf(segment);
    const last = runs.at(-1);
    if (last?.color === color && last.toRow === segment.fromRow - 1) last.toRow = segment.toRow;
    else runs.push({ fromRow: segment.fromRow, toRow: segment.toRow, color });
  }
  return (
    <div>
      <ul
        aria-label={t('plantings.drawer.stripLabel')}
        className="flex h-[14px] overflow-hidden rounded-[5px] border border-[#eef2f6]"
      >
        {runs.map((segment) => {
          const rows =
            segment.fromRow === segment.toRow
              ? String(segment.fromRow)
              : `${String(segment.fromRow)}–${String(segment.toRow)}`;
          const title = t('plantings.drawer.stripSegment', { rows });
          return (
            <li
              key={segment.fromRow}
              title={title}
              aria-label={title}
              style={{
                flex: `${String(segment.toRow - segment.fromRow + 1)} 1 0`,
                backgroundColor: segment.color,
              }}
            />
          );
        })}
      </ul>
      <p className="mt-1 flex justify-between text-[10px] text-disabled">
        <span>{t('plantings.drawer.axisFrom')}</span>
        <span>{t('plantings.drawer.axisTo', { count: rowCount })}</span>
      </p>
    </div>
  );
}
