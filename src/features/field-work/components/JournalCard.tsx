import {
  CalendarX,
  Check,
  ClipboardCheck,
  Droplets,
  Eye,
  Info,
  TrendingDown,
  TriangleAlert,
  X,
} from 'lucide-react';
import type { TFunction } from 'i18next';
import type { MouseEvent, ReactNode } from 'react';
import type { JournalView } from '../journalView';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatQuantity } from '@/shared/lib/format';
import { Badge, ErrorState, ListSkeleton } from '@/shared/ui';
import { useJournalQuery, useJournalTotalQuery } from '../api/useFieldWorkQueries';
import { factSearchText, factText } from '../fact';
import {
  crewTextOf,
  formatFigure,
  formatRate,
  formatRows,
  signedPct,
  STATUS_TONE,
} from '../format';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { useLakeName } from '../hooks/useLakeChoice';
import { useMaterialName } from '../hooks/useMaterialName';
import type { JournalFilters, TaskType, WorkEntry } from '../types';
import { isDone, needsWaterFact, waterLine } from '../water';

const STATUS_OPTIONS: Exclude<JournalFilters['status'], ''>[] = [
  'PENDING',
  'COMPLETED',
  'PARTIAL',
  'BELOW_NORM',
  'DOSE_DEVIATION',
  'PHI',
  'CANCELLED',
];
const GROUP_OPTIONS: TaskType['group'][] = ['GENERAL', 'IRRIGATION', 'SPRAY_FERT'];

// Filter controls of the journal header (P:1328-1334).
const filterControl =
  'rounded-control border border-border bg-surface px-[10px] py-[7px] text-compact text-ink outline-none focus-visible:border-brand-400 pointer-coarse:min-h-11';
const thClasses =
  'px-2 py-[9px] text-start text-caption font-bold tracking-[0.06em] whitespace-nowrap text-subtle uppercase';
const iconButton =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-chip border pointer-coarse:size-11';

type JournalCardProps = {
  /** null: «Bütün bağlar», one journal of every orchard in scope (P:8364, P:11005, audit FW-01). */
  farmId: string | null;
  /**
   * The orchards of the view (the header farm, or every farm of `/me`): the only ones with catalogues. Under «Bütün
   * bağlar» the read may answer a row of a farm the user reads no module on (a shared read, `allowsOn`); it is not
   * this screen's row (gate UPR2 G-6).
   */
  farmIds: string[];
  /** Catalogues of a row's own orchard. */
  lookupsOf: (farmId: string) => FieldWorkLookups;
  onOpen: (entry: WorkEntry) => void;
  onComplete: ((entry: WorkEntry) => void) | undefined;
  onCancel: ((entry: WorkEntry) => void) | undefined;
  /**
   * The filters and the search, kept by the page so a header farm change keeps them (P:8652, FW-01 G-3);
   * `filters.parcelId` holds the kvartal NAME (one name may be a kvartal on several orchards, P:11007).
   */
  view: JournalView;
  onView: (patch: Partial<JournalView>) => void;
};

// Every line of the view, for the kvartal options (`fwKvOpts` reads every date and status, P:11009).
const EVERY_LINE: JournalFilters = { from: '', to: '', parcelId: '', status: '', group: '' };

/** What a journal row reads of its orchard's catalogues. */
type RowLookups = Pick<
  FieldWorkLookups,
  'parcelName' | 'taskName' | 'taskType' | 'taskUnit' | 'taskUnitLabel' | 'varietyName'
>;
/**
 * A «Bütün bağlar» row whose orchard the answer does not name (the BR-05 extra absent, AN-297): its kvartal and task
 * «—», no catalogue read; the detail needs the orchard, so the row does not open.
 */
const NO_FARM: RowLookups = {
  parcelName: () => '—',
  taskName: () => '—',
  taskType: () => undefined,
  taskUnit: () => null,
  taskUnitLabel: () => null,
  varietyName: () => '—',
};

/** Journal V1 (FIELD_WORK_SPEC 2.2, P:1321-1385): filters, counter, table in the server order (AN-50). */
export function JournalCard({
  farmId,
  farmIds,
  lookupsOf,
  onOpen,
  onComplete,
  onCancel,
  view,
  onView,
}: JournalCardProps) {
  const { t } = useTranslation();
  const terms = termVars(useTerm());
  const { filters, search } = view;
  const rowLookups = (entry: WorkEntry): RowLookups =>
    entry.farmId ? lookupsOf(entry.farmId) : NO_FARM;
  const open = (entry: WorkEntry) => {
    if (entry.farmId) onOpen(entry);
  };
  const setSearch = (value: string) => onView({ search: value });
  // Options: the distinct kvartal names of every line of the view, sorted (P:11009, `kvOptsSorted` P:7765-7766);
  // equal names of several orchards are one option that filters all of them (FW-01 G-4).
  const ofView = (entries: WorkEntry[] | undefined) =>
    entries?.filter((entry) => !entry.farmId || farmIds.includes(entry.farmId));
  const everyLine = useJournalQuery(farmId, EVERY_LINE);
  const idsByName = (ofView(everyLine.data) ?? []).reduce((names, entry) => {
    // An imported line without a kvartal («—», owner Q173 a) gives no option.
    if (entry.parcelId === null) return names;
    const name = rowLookups(entry).parcelName(entry.parcelId, entry.parcelNo);
    names.set(name, new Set([...(names.get(name) ?? []), entry.parcelId]));
    return names;
  }, new Map<string, Set<string>>());
  const parcelOptions = [...idsByName.keys()].toSorted((a, b) =>
    a.localeCompare(b, 'az', { numeric: true }),
  );
  // A kept kvartal name waits for the names (no false empty while they load, FW-01a G-15); a name no line of this
  // view has filters to nothing without a read, like the prototype's in-memory text match (G-16).
  const nameIds = filters.parcelId ? idsByName.get(filters.parcelId) : undefined;
  const isNameHeld = Boolean(filters.parcelId) && !everyLine.isSuccess;
  const isNameAbsent = Boolean(filters.parcelId) && everyLine.isSuccess && !nameIds;
  const journal = useJournalQuery(
    farmId,
    nameIds ? { ...filters, parcelId: [...nameIds].join(',') } : filters,
    !isNameHeld && !isNameAbsent,
  );
  const lines = isNameAbsent ? [] : ofView(journal.data);
  const total = useJournalTotalQuery(farmId);
  const setFilter = (patch: Partial<JournalFilters>) =>
    onView({ filters: { ...filters, ...patch } });
  const clear = () => onView({ filters: EVERY_LINE, search: '' });

  // Text search is the prototype's client filter over the loaded lines (P:10855); the backend has none (F-20).
  const query = search.trim().toLocaleLowerCase('az');
  // FAKT as the prototype writes it (P:15240, P:14825; audit FW-02, FW-03), shared with the detail.
  const factOf = (entry: WorkEntry) =>
    factText(
      entry,
      {
        text: rowLookups(entry).taskUnit(entry),
        label: rowLookups(entry).taskUnitLabel(entry),
      },
      rowLookups(entry).varietyName,
      t,
    );
  const rows = (lines ?? []).filter(
    (entry) =>
      !query ||
      [
        entry.docNo,
        rowLookups(entry).taskName(entry),
        rowLookups(entry).parcelName(entry.parcelId, entry.parcelNo),
        crewTextOf(entry, t),
        entry.planText,
        factSearchText(entry, factOf(entry)),
      ]
        .join(' ')
        .toLocaleLowerCase('az')
        .includes(query),
  );
  const hasFilter = Boolean(
    filters.from || filters.to || filters.parcelId || filters.status || filters.group || query,
  );
  const isRangeReversed = Boolean(filters.from && filters.to && filters.from > filters.to);
  const stop = (action: () => void) => (event: MouseEvent) => {
    event.stopPropagation();
    action();
  };

  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-[9px] border-b border-divider px-5 py-[15px]">
        <ClipboardCheck aria-hidden className="size-[18px] text-brand-600" />
        <h2 className="text-card-title font-semibold text-ink">{t('fieldWork.journal.title')}</h2>
        <span className="text-label text-muted">{t('fieldWork.journal.note')}</span>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={t('fieldWork.journal.search', terms)}
            placeholder={t('fieldWork.journal.search', terms)}
            className={cn(filterControl, 'min-w-[190px] rounded-control px-[10px] py-2 text-ink-2')}
          />
          <span className="text-badge font-semibold text-subtle">
            {t('fieldWork.journal.date')}
          </span>
          <input
            type="date"
            value={filters.from}
            onChange={(event) => setFilter({ from: event.target.value, keepPending: false })}
            aria-label={t('fieldWork.journal.from')}
            className={cn(filterControl, 'rounded-[8px] tnum')}
          />
          <span className="text-label text-muted">—</span>
          <input
            type="date"
            value={filters.to}
            onChange={(event) => setFilter({ to: event.target.value, keepPending: false })}
            aria-label={t('fieldWork.journal.to')}
            className={cn(filterControl, 'rounded-[8px] tnum')}
          />
          <select
            value={filters.parcelId}
            onChange={(event) => setFilter({ parcelId: event.target.value })}
            aria-label={t('fieldWork.journal.allParcels', terms)}
            className={cn(filterControl, 'max-w-[190px] rounded-[8px] px-2 text-label')}
          >
            <option value="">{t('fieldWork.journal.allParcels', terms)}</option>
            {parcelOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(event) =>
              setFilter({ status: event.target.value as JournalFilters['status'] })
            }
            aria-label={t('fieldWork.journal.allStatuses')}
            className={cn(filterControl, 'rounded-[8px] px-2 text-label')}
          >
            <option value="">{t('fieldWork.journal.allStatuses')}</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {t(`fieldWork.statusFilter.${status}`)}
              </option>
            ))}
          </select>
          <select
            value={filters.group}
            onChange={(event) =>
              setFilter({ group: event.target.value as JournalFilters['group'] })
            }
            aria-label={t('fieldWork.journal.allGroups')}
            className={cn(filterControl, 'rounded-[8px] px-2 text-label')}
          >
            <option value="">{t('fieldWork.journal.allGroups')}</option>
            {GROUP_OPTIONS.map((group) => (
              <option key={group} value={group}>
                {t(`fieldWork.groups.${group}`)}
              </option>
            ))}
          </select>
          {isRangeReversed && (
            <span
              role="status"
              className="inline-flex items-center gap-[5px] rounded-chip border border-danger-border bg-danger-tint px-[10px] py-[5px] text-badge font-bold text-danger-strong"
            >
              <TriangleAlert aria-hidden className="size-3" />
              {t('fieldWork.journal.rangeReversed')}
            </span>
          )}
          {hasFilter && (
            <>
              <span className="rounded-chip border border-brand-100 bg-brand-50 px-[10px] py-[5px] text-badge font-bold text-brand-700 tnum">
                {t('fieldWork.journal.counter', {
                  shown: rows.length,
                  total: total.data ?? '…',
                })}
              </span>
              <button
                type="button"
                onClick={clear}
                className="flex items-center gap-[5px] rounded-chip border border-border bg-surface px-[10px] py-1.5 text-badge font-semibold text-ink-3 hover:brightness-[0.955]"
              >
                <X aria-hidden className="size-3" />
                {t('common.actions.clear')}
              </button>
            </>
          )}
        </div>
      </div>

      {isNameHeld && everyLine.isError ? (
        <div className="p-5">
          <ErrorState error={everyLine.error} onRetry={() => void everyLine.refetch()} />
        </div>
      ) : isNameHeld || (!isNameAbsent && journal.isPending) ? (
        <div className="p-5">
          <ListSkeleton rows={5} />
        </div>
      ) : !isNameAbsent && journal.isError ? (
        <div className="p-5">
          <ErrorState error={journal.error} onRetry={() => void journal.refetch()} />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] table-fixed border-collapse">
              <thead>
                <tr className="bg-canvas">
                  <th scope="col" className={cn(thClasses, 'w-28 ps-5')}>
                    {t('fieldWork.journal.columns.date')}
                  </th>
                  <th scope="col" className={cn(thClasses, 'w-[140px]')}>
                    {t('fieldWork.journal.columns.task')}
                  </th>
                  <th scope="col" className={cn(thClasses, 'w-[170px]')}>
                    {t('fieldWork.journal.columns.parcel', terms)}
                  </th>
                  <th scope="col" className={cn(thClasses, 'w-[190px]')}>
                    {t('fieldWork.journal.columns.crew')}
                  </th>
                  <th scope="col" className={thClasses}>
                    {t('fieldWork.journal.columns.plan')}
                  </th>
                  <th scope="col" className={thClasses}>
                    {t('fieldWork.journal.columns.fact')}
                  </th>
                  <th scope="col" className={cn(thClasses, 'w-32 text-center')}>
                    {t('fieldWork.journal.columns.status')}
                  </th>
                  <th
                    scope="col"
                    // Pinned from 820 px only; on the phone it scrolls with the table (P:63, audit FW-18).
                    className={cn(
                      thClasses,
                      'w-[184px] bg-canvas pe-4 text-end md:sticky md:end-0',
                    )}
                  >
                    {t('fieldWork.journal.columns.actions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((entry) => {
                  const lookups = rowLookups(entry);
                  const isPending = entry.status === 'PENDING';
                  const isCancelled = entry.status === 'CANCELLED';
                  const rowsText = formatRows(entry.rowRanges);
                  const varieties = entry.varietyIds
                    .map((id) => lookups.varietyName(id, entry.names[id]))
                    .join(', ');
                  const sub = [rowsText && t('fieldWork.rowsShort', { rows: rowsText }), varieties]
                    .filter(Boolean)
                    .join(' · ');
                  // The name the line was written with (R-25, owner Q249 a), else the list's; the group by id.
                  const taskName = lookups.taskName(entry);
                  // « · fertiqasiya» on an irrigation line, never on the legacy task (P:11043).
                  const taskType = lookups.taskType(entry.taskTypeId);
                  const task =
                    entry.fertigation &&
                    taskType?.group === 'IRRIGATION' &&
                    taskType.systemKey !== 'LEGACY_FERTIGATION'
                      ? t('fieldWork.withFertigation', { task: taskName })
                      : taskName;
                  const parcel = lookups.parcelName(entry.parcelId, entry.parcelNo);
                  return (
                    <tr
                      key={entry.id}
                      onClick={() => open(entry)}
                      className={cn(
                        'cursor-pointer border-t border-divider',
                        isPending && 'bg-pending-row',
                        isCancelled && 'opacity-55',
                      )}
                    >
                      <td className="py-[10px] pe-2 ps-5 align-top">
                        <div className="text-compact whitespace-nowrap text-muted tnum">
                          {formatDate(entry.businessDate)}
                        </div>
                        <div className="mt-0.5 text-caption font-bold text-subtle tnum">
                          {entry.docNo}
                        </div>
                      </td>
                      <td className="px-2 py-[10px] align-top">
                        <span
                          title={task}
                          className="block truncate text-compact font-semibold text-ink"
                        >
                          {task}
                        </span>
                      </td>
                      <td className="px-2 py-[10px] align-top">
                        <span
                          title={parcel}
                          className="block truncate text-compact font-bold text-ink"
                        >
                          {parcel}
                        </span>
                        {sub && (
                          <span
                            title={sub}
                            className="mt-0.5 block truncate text-caption font-semibold text-variety tnum"
                          >
                            {sub}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-[10px] align-top text-label text-ink-3">
                        {/* The crew text built from the line's crew (AN-190, FF-X-4); '' without a crew. */}
                        {crewTextOf(entry, t)}
                        <WageLines entry={entry} workUnit={lookups.taskUnitLabel(entry)} />
                      </td>
                      <td className="px-2 py-[10px] align-top text-label text-ink-3">
                        {entry.planText || '—'}
                      </td>
                      <td className="px-2 py-[10px] align-top text-label text-ink">
                        {factOf(entry)}
                        <WaterLine entry={entry} taskType={lookups.taskType(entry.taskTypeId)} />
                      </td>
                      <td className="px-2 py-[10px] text-center align-top">
                        <div className="flex flex-col items-center gap-1">
                          <Badge tone={STATUS_TONE[entry.status]}>
                            {t(`fieldWork.status.${entry.status}`)}
                          </Badge>
                          {entry.belowNorm && (
                            <FlagChip
                              icon={<TrendingDown aria-hidden className="size-[11px]" />}
                              label={t('fieldWork.flags.belowNorm')}
                              title={belowNormTip(entry.belowNorm, lookups.taskUnitLabel(entry), t)}
                            />
                          )}
                          {entry.doseDeviation && (
                            <DoseChip farmId={entry.farmId} dose={entry.doseDeviation} />
                          )}
                          {entry.phi && (
                            <PhiChip
                              farmId={entry.farmId}
                              phi={entry.phi}
                              onOpen={stop(() => open(entry))}
                            />
                          )}
                        </div>
                      </td>
                      <td
                        className={cn(
                          'border-s border-divider py-2 pe-4 ps-2 align-top md:sticky md:end-0',
                          isPending ? 'bg-pending-row' : 'bg-surface',
                        )}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="inline-flex w-24 flex-none justify-end">
                            {isPending && onComplete && (
                              <button
                                type="button"
                                onClick={stop(() => onComplete(entry))}
                                className="inline-flex items-center gap-[5px] rounded-chip bg-brand-600 px-[11px] py-1.5 text-label font-semibold text-white hover:bg-brand-700 pointer-coarse:min-h-11"
                              >
                                <Check aria-hidden className="size-[13px]" />
                                {t('fieldWork.journal.complete')}
                              </button>
                            )}
                          </span>
                          <span className="inline-flex w-[26px] flex-none justify-center">
                            <button
                              type="button"
                              onClick={stop(() => open(entry))}
                              title={t('fieldWork.journal.view')}
                              aria-label={t('fieldWork.journal.viewEntry', { docNo: entry.docNo })}
                              className={cn(iconButton, 'border-view-border bg-selected text-view')}
                            >
                              <Eye aria-hidden className="size-[13px]" />
                            </button>
                          </span>
                          <span className="inline-flex w-[26px] flex-none justify-center">
                            {isPending && onCancel && (
                              <button
                                type="button"
                                onClick={stop(() => onCancel(entry))}
                                title={t('fieldWork.journal.cancel')}
                                aria-label={t('fieldWork.journal.cancelEntry', {
                                  docNo: entry.docNo,
                                })}
                                className={cn(
                                  iconButton,
                                  'border-danger-border bg-surface text-danger',
                                )}
                              >
                                <X aria-hidden className="size-[13px]" />
                              </button>
                            )}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {rows.length === 0 && (
            <div className="flex flex-col items-center gap-[9px] px-5 py-[34px]">
              <CalendarX aria-hidden className="size-8 text-disabled" />
              <p className="text-body font-semibold text-muted">{t('fieldWork.journal.empty')}</p>
              {hasFilter && (
                <button
                  type="button"
                  onClick={clear}
                  className="rounded-[8px] border border-border bg-surface px-[14px] py-[7px] text-compact font-semibold text-ink-3 hover:brightness-[0.955]"
                >
                  {t('fieldWork.journal.clearFilter')}
                </button>
              )}
            </div>
          )}
        </>
      )}
      <p className="flex items-start gap-2 border-t border-divider px-5 py-[13px] text-label text-muted">
        <Info aria-hidden className="mt-px size-[14px] shrink-0" />
        {t('fieldWork.journal.footer')}
      </p>
    </section>
  );
}

/**
 * «norma altı» chip title (P:11045-11046): the backend's figures rounded to 0.1, the unit after the norm only. With the
 * mock's BR-29 extras (AN-163) the totals over the heads, or per head without a head count; the backend's flag alone
 * gives the per-head norm (the median of `sampleSize` lines), the per-head fact and the farm's limit (BW8g1 G1-14).
 */
function belowNormTip(
  belowNorm: NonNullable<WorkEntry['belowNorm']>,
  unit: string | null,
  t: TFunction,
) {
  const reason = belowNorm.reason || '—';
  const { heads, normTotalMilli, actualTotalMilli, shortfallMilli } = belowNorm;
  if (
    heads === undefined ||
    normTotalMilli === undefined ||
    actualTotalMilli === undefined ||
    shortfallMilli === undefined
  ) {
    return t('fieldWork.flags.belowNormTipMedian', {
      norm: formatFigure(belowNorm.medianPerHeadMilli, unit, 2),
      actual: formatFigure(belowNorm.perHeadMilli, null, 2),
      count: belowNorm.sampleSize,
      pct: belowNorm.thresholdPct,
      reason,
    });
  }
  const stored = belowNorm.unit ?? unit;
  const shortfall = formatFigure(shortfallMilli, null);
  return heads > 0
    ? t('fieldWork.flags.belowNormTip', {
        heads: t('fieldWork.people', { count: heads }),
        norm: formatFigure(normTotalMilli, stored),
        actual: formatFigure(actualTotalMilli, null),
        shortfall,
        reason,
      })
    : t('fieldWork.flags.belowNormTipPerHead', {
        norm: formatFigure(belowNorm.medianPerHeadMilli, stored, 2),
        actual: formatFigure(belowNorm.perHeadMilli, null, 2),
        shortfall,
        reason,
      });
}

/**
 * «doza kənarı» chip (P:11048): its title names each material off the norm (the name the line keeps, else the
 * catalogue's, BW8g1 G1-15) with its signed %, then the reason.
 */
function DoseChip({
  farmId,
  dose,
}: {
  farmId: string;
  dose: NonNullable<WorkEntry['doseDeviation']>;
}) {
  const { t } = useTranslation();
  const materialName = useMaterialName(farmId, dose.items);
  return (
    <FlagChip
      icon={<Droplets aria-hidden className="size-[11px]" />}
      label={t('fieldWork.flags.dose')}
      title={t('fieldWork.flags.doseTip', {
        limit: dose.thresholdPct,
        items: dose.items
          .map(
            (item) => `${materialName(item.materialId, item.materialName)} ${signedPct(item.pct)}`,
          )
          .join(', '),
        reason: dose.reason || '—',
      })}
    />
  );
}

function FlagChip({ icon, label, title }: { icon: ReactNode; label: string; title: string }) {
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1 rounded-[6px] border border-warning-border bg-warning-tint px-2 py-0.5 text-caption font-bold text-warning"
    >
      {icon}
      {label}
    </span>
  );
}

/**
 * PHI chip of a harvest inside the waiting time (P:1364, P:10892): amber «PHI» while open, grey «PHI · həll edildi»
 * once the Sahib resolved the lot; a click opens the detail.
 */
function PhiChip({
  farmId,
  phi,
  onOpen,
}: {
  farmId: string;
  phi: NonNullable<WorkEntry['phi']>;
  onOpen: (event: MouseEvent) => void;
}) {
  const { t } = useTranslation();
  const materialName = useMaterialName(farmId, [phi]);
  const where = {
    name: materialName(phi.materialId, phi.materialName),
    sprayed: formatDate(phi.sprayedOn),
    safe: formatDate(phi.safeFrom),
  };
  return (
    <button
      type="button"
      onClick={onOpen}
      title={
        phi.resolved
          ? t('fieldWork.flags.phiTipResolved', { ...where, resolved: phi.resolved.reason })
          : t('fieldWork.flags.phiTip', { ...where, reason: phi.reason })
      }
      className={cn(
        'inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-caption',
        phi.resolved
          ? 'border-border bg-canvas font-semibold text-muted'
          : 'border-warning-border bg-warning-tint font-bold text-warning',
      )}
    >
      {phi.resolved ? (
        <Check aria-hidden className="size-[11px]" />
      ) : (
        <TriangleAlert aria-hidden className="size-[11px]" />
      )}
      {t(phi.resolved ? 'fieldWork.flags.phiResolved' : 'fieldWork.flags.phi')}
    </button>
  );
}

/**
 * Water line under the fact (P:1363, P:10887-10888): the backend's water fact, or «Su yazılmayıb» in amber for a
 * completed / partial irrigation line without one. Hours only, no m³ tail (Q26).
 */
function WaterLine({ entry, taskType }: { entry: WorkEntry; taskType: TaskType | undefined }) {
  const { t } = useTranslation();
  // The lake's name by `waterLakeId` from the row's own orchard (also under «Bütün bağlar»).
  const lakeName = useLakeName(entry.farmId, Boolean(entry.water?.lakeId));
  if (entry.water) {
    return (
      <div className="mt-0.5 text-[11px] font-semibold text-info tnum">
        {waterLine(entry.water, lakeName(entry.water.lakeId), t)}
      </div>
    );
  }
  if (!isDone(entry) || !needsWaterFact(entry, taskType)) return null;
  return (
    <div className="mt-0.5 text-[11px] font-semibold text-warning">
      {t('fieldWork.water.missing')}
    </div>
  );
}

/** Wage lines of the BRİQADA cell (P:10896-10901): every figure is the backend's; masked roles see none. */
function WageLines({ entry, workUnit }: { entry: WorkEntry; workUnit: string | null }) {
  const { t } = useTranslation();
  const terms = termVars(useTerm(entry.farmId));
  const staff = entry.staffIds.length;
  if (entry.payMode === 'PIECE') {
    // «İşə görə» until completed, then the paid amount (P:10899-10901): the backend's `pieceWage`, left out for a role
    // without the finance read (then «İşə görə» and the quantity, BW8g1 G1-17).
    const unit = entry.pieceUnit === 'TREE' ? t('fieldWork.piece.tree') : (workUnit ?? '');
    const amount = entry.piece?.amount ?? null;
    const sub = [
      entry.pieceRate !== null &&
        t('fieldWork.piece.rateShort', { rate: formatRate(entry.pieceRate), unit }),
      entry.piece &&
        entry.piece.payQuantityMilli > 0 &&
        formatQuantity(entry.piece.payQuantityMilli, unit),
      entry.piece?.rows.length &&
        t('fieldWork.piece.splitEach', { count: entry.piece.rows.length }),
    ]
      .filter(Boolean)
      .join(' · ');
    return (
      <>
        <div className="mt-[3px] text-[13.5px] font-bold text-brand-700 tnum">
          {amount === null ? t('fieldWork.piece.byPiece') : formatMoney(amount)}
        </div>
        {sub && <div className="mt-px text-[11px] text-subtle tnum">{sub}</div>}
      </>
    );
  }
  // A backend row has no crew lines (BR-48, AN-55 / AN-58): the row's share only, nothing computed (BW8g1 G1-8). A
  // share of 0 is a row nobody worked or one worked only by monthly staff; the list DTO cannot tell, and the prototype's
  // «Aylıq maaşlı» needs a worker (P:11039-11040 `_allMon`), so no line, not «0 ₼» (gate BG4 G-18, G-35).
  if (entry.crew === null) {
    return entry.wageShare === null || entry.wageShare === 0 ? null : (
      <div className="mt-[3px] text-[13.5px] font-bold text-brand-700 tnum">
        {formatMoney(entry.wageShare)}
      </div>
    );
  }
  if (entry.crew.length === 0) {
    if (staff === 0) return null;
    return (
      <>
        <div className="mt-[3px] text-[13.5px] font-bold text-subtle">
          {t('fieldWork.monthlyPaid')}
        </div>
        <div className="mt-px text-[11px] text-subtle tnum">
          {t('fieldWork.monthlyCount', { count: staff })}
        </div>
      </>
    );
  }
  if (entry.wageTotal === null) return null;
  const isSplit = (entry.planLineCount ?? 1) > 1;
  const rates = entry.crew
    .map((line) =>
      line.rate === null ? null : `${String(line.headcount)}×${formatRate(line.rate)}`,
    )
    .filter(Boolean)
    .join(' + ');
  const sub = [
    rates && `${rates} ₼`,
    staff > 0 && t('fieldWork.monthlyCount', { count: staff }),
    isSplit &&
      t('fieldWork.splitNote', {
        total: formatMoney(entry.wageTotal),
        count: entry.planLineCount ?? 1,
        ...terms,
      }),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <>
      <div className="mt-[3px] text-[13.5px] font-bold text-brand-700 tnum">
        {formatMoney(isSplit ? (entry.wageShare ?? 0) : entry.wageTotal)}
      </div>
      <div className="mt-px text-[11px] text-subtle tnum">{sub}</div>
    </>
  );
}
