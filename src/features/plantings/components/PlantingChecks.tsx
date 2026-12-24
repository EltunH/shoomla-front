import { Info, Layers, OctagonAlert, Scale, Split, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { formatRowList, formatRowRanges } from '../format';
import type { TermVars } from '@/features/farm-scope';
import type { PlantingPreview } from '../types';

type Checks = NonNullable<PlantingPreview['checks']>;

// The four banner looks of the prototype (P:5063, P:5074, P:5092, P:5109).
const TONES = {
  warning: 'border-warning-border bg-warning-tint text-warning-strong [&>svg]:text-warning-accent',
  danger: 'border-danger-border bg-danger-tint text-[#991b1b] [&>svg]:text-danger',
  success: 'border-brand-200 bg-brand-50 text-brand-800 [&>svg]:text-brand-600',
  info: 'border-view-border bg-selected text-view-ink [&>svg]:text-view',
} as const;

function Banner({
  tone,
  icon: Icon,
  children,
}: {
  tone: keyof typeof TONES;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div
      role="note"
      data-tone={tone}
      className={cn(
        'flex items-start gap-2 rounded-[9px] border px-3 py-[9px] text-label leading-normal',
        TONES[tone],
      )}
    >
      <Icon aria-hidden className="mt-px size-[15px] flex-none" />
      <div className="flex min-w-0 flex-col gap-1">{children}</div>
    </div>
  );
}

type PlantingChecksProps = {
  /** null = no answer for this form yet: no banner. */
  checks: Checks | null;
  rowCount: number;
  /** The base sort as chosen or typed; '' = none. */
  sortName: string;
  inSection: boolean;
  /** The kvartal has sections (adds the «1-ci seksiyanın xanasında» sentence to «add», P:13410). */
  hasSections: boolean;
  /** The term variables of the drawer's orchard (owner Q128). */
  terms: TermVars;
};

/**
 * The pre-save banners between the strip and «Əkim tarixi» (P:5062-5119, logic P:13341-13417, map §5), in the
 * prototype's order. Every row class and figure is the backend preview's (AN-26); this only words them.
 */
export function PlantingChecks({
  checks,
  rowCount,
  sortName,
  inSection,
  hasSections,
  terms,
}: PlantingChecksProps) {
  const { t } = useTranslation();
  if (!checks) return null;
  const c = (key: string, options?: Record<string, unknown>) =>
    t(
      `plantings.drawer.checks.${key}` as never,
      { ...terms, ...options } as never,
    ) as unknown as string;
  const rowsOf = (run: { fromRow: number; toRow: number }) => formatRowRanges([run]);
  const line = (run: { fromRow: number; toRow: number }, text: string) => (
    <p key={run.fromRow}>
      <b>{c('rowLabel', { rows: rowsOf(run) })}</b> {text}
    </p>
  );

  return (
    <>
      {checks.needCount.length > 0 && (
        <Banner tone="warning" icon={Info}>
          {checks.needCount.map((run) =>
            line(
              run,
              c('needLine', {
                sorts: run.sorts.join(', ') || c('planted'),
                live: formatNumber(run.live),
                capacity: formatNumber(run.capacity),
                free: formatNumber(run.free),
                lost:
                  run.lost > 0
                    ? c('needLost', {
                        planted: formatNumber(run.planted),
                        lost: formatNumber(run.lost),
                      })
                    : '',
              }),
            ),
          )}
          <p className="font-bold">{c('needTail', { sort: sortName || '—' })}</p>
        </Banner>
      )}
      {checks.same.length > 0 && (
        <Banner tone="danger" icon={OctagonAlert}>
          <p>
            {c('same', {
              rows: formatRowList(checks.same),
              sort: sortName || c('sameAny'),
              where: c(inSection ? 'sameSection' : 'sameWhole'),
            })}
            {checks.sameZeroLive && c('sameZero')}
          </p>
        </Banner>
      )}
      {checks.rangeBad && (
        <Banner tone="danger" icon={OctagonAlert}>
          <p>{c('rangeBad', { count: rowCount })}</p>
        </Banner>
      )}
      {checks.mix.length > 0 && (
        <Banner tone="danger" icon={OctagonAlert}>
          <p>{t('plantings.drawer.errors.mix', { rows: formatRowList(checks.mix) })}</p>
        </Banner>
      )}
      {checks.add.length > 0 && (
        <Banner tone="success" icon={Layers}>
          <p>
            {c('add', {
              rows: formatRowList(checks.add),
              where: c(inSection ? 'addSection' : 'addWhole'),
              sort: sortName || c('addAny'),
            })}
            {!inSection && hasSections && c('addSections')}
          </p>
        </Banner>
      )}
      {checks.overCap.length > 0 && (
        <Banner tone="warning" icon={Scale}>
          {checks.overCap.map((run) =>
            line(
              run,
              c('overLine', {
                live: formatNumber(run.live),
                added: formatNumber(run.added),
                sum: formatNumber(run.sum),
                capacity: formatNumber(run.capacity),
              }),
            ),
          )}
          <p>{c('overTail')}</p>
        </Banner>
      )}
      {checks.carveRefused.length > 0 && (
        <Banner tone="danger" icon={OctagonAlert}>
          <p>{c('carveRefused', { rows: formatRowList(checks.carveRefused) })}</p>
        </Banner>
      )}
      {checks.carveRefused.length === 0 && checks.carve.length > 0 && (
        <Banner tone="info" icon={Split}>
          <p>{c('carve', { rows: formatRowList(checks.carve) })}</p>
        </Banner>
      )}
      {checks.clip.length > 0 && (
        <Banner tone="danger" icon={OctagonAlert}>
          <p>{c('clip', { rows: formatRowList(checks.clip) })}</p>
        </Banner>
      )}
      {checks.capped && <p className="text-badge font-semibold text-muted">{c('capped')}</p>}
    </>
  );
}
