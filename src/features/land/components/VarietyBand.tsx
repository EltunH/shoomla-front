import type { Parcel } from '../types';

/**
 * Variety band of a list row (P:803, P:839): one segment per backend run, as wide as its rows (`flex:{rows} 1 0`); a
 * run without a colour (no planting) is grey #e2e8f0. Nothing while the backend sends no runs (AN-19, AN-40).
 */
export function VarietyBand({
  runs,
  className,
}: {
  runs: Parcel['varietyBand'];
  className: string;
}) {
  if (!runs?.length) return null;
  return (
    <span
      data-testid="variety-band"
      className={`flex overflow-hidden rounded border border-hairline ${className}`}
    >
      {runs.map((run) => (
        <span
          key={run.fromRow}
          className={run.color === null ? 'bg-border' : undefined}
          style={{
            flexGrow: run.toRow - run.fromRow + 1,
            flexShrink: 1,
            flexBasis: 0,
            backgroundColor: run.color ?? undefined,
          }}
        />
      ))}
    </span>
  );
}
