import { Check, Droplets, Leaf, ShieldAlert, Split, Tractor, TrendingDown } from 'lucide-react';
import { useIsMutating } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { dosePctText } from '@/shared/lib/dosePct';
import { factText } from '../fact';
import { PiecePayBlock } from './PiecePayBlock';
import { formatDate, formatDateTime, formatMoney, formatQuantity } from '@/shared/lib/format';
import { Badge, Button, DialogClose, Modal } from '@/shared/ui';
import { formatFigure, formatRate, formatRows, STATUS_TONE } from '../format';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { useMachineName } from '../hooks/useMachineName';
import { useMaterialName } from '../hooks/useMaterialName';
import type { WorkEntry } from '../types';
import { EntryPhiBlock } from './EntryPhiBlock';
import { EntryWaterBlock } from './EntryWaterBlock';

type EntryDetailDialogProps = {
  entry: WorkEntry;
  lookups: FieldWorkLookups;
  onClose: () => void;
  onComplete: ((entry: WorkEntry) => void) | undefined;
  /** Writes or corrects the water fact of a completed irrigation line (Q30). */
  canWriteWater: boolean;
  /** Resolves or reopens a PHI harvest lot (Sahib, Q37). */
  canResolvePhi: boolean;
};

const caption = 'text-[11px] font-bold tracking-[0.04em] text-subtle';

/** F4 «İş detalları» (P:4412-4566), read-only; figures as the backend sent them (money masked per role). */
export function EntryDetailDialog({
  entry,
  lookups,
  onClose,
  onComplete,
  canWriteWater,
  canResolvePhi,
}: EntryDetailDialogProps) {
  const { t } = useTranslation();
  const terms = termVars(useTerm(entry.farmId));
  // A water or PHI write of this line keeps the detail open, so its answer is said (Q74 a, gate G-2).
  const isWriting =
    useIsMutating({
      predicate: (mutation) =>
        (mutation.state.variables as { entry?: { id: string } } | undefined)?.entry?.id ===
        entry.id,
    }) > 0;
  // The inline water and PHI forms say when they hold an unsaved change (owner Q717 a).
  const [isPhiDirty, setPhiDirty] = useState(false);
  const [isWaterDirty, setWaterDirty] = useState(false);
  const unit = { text: lookups.taskUnit(entry), label: lookups.taskUnitLabel(entry) };
  // The material names the line keeps (BR-22 extra), else the catalogue's (BW8g1 G1-15).
  const materialName = useMaterialName(entry.farmId, [
    ...entry.materials,
    ...(entry.doseDeviation?.items ?? []),
  ]);
  // A backend list row or detail without the BR-48 crew extra reads the detail's `workers` (null: not sent).
  const crew = entry.crew ?? [];
  const rows = formatRows(entry.rowRanges);
  const varieties = entry.varietyIds
    .map((id) => lookups.varietyName(id, entry.names[id]))
    .join(', ');
  const place = [
    lookups.parcelName(entry.parcelId, entry.parcelNo),
    rows && t('fieldWork.rowsShort', { rows }),
    varieties && t('fieldWork.detail.onlyVarieties', { varieties }),
  ]
    .filter(Boolean)
    .join(' · ');
  // The journal's fact text, not split into parts (P:4541-4544: the split, note, no-material and cancel reasons are inside
  // it; audit FW-02, FW-03).
  const fact = factText(entry, unit, lookups.varietyName, t);
  const isPending = entry.status === 'PENDING';
  const isPiece = entry.payMode === 'PIECE';
  // «KİM» cells in the prototype's order (`detailPeople`, P:15262-15271); every name and time is the backend's (AN-162).
  const stampCell = (key: 'createdBy' | 'completedBy', stamp: WorkEntry['createdBy']) => ({
    key,
    label: t(`fieldWork.detail.people.${key}`),
    value: stamp?.name ?? '—',
    sub: stamp ? formatDateTime(stamp.at) : '',
  });
  const assigner = entry.financeRecords.find((record) => record.assignedByName)?.assignedByName;
  const people = [
    {
      key: 'responsible',
      label: t('fieldWork.detail.people.responsible'),
      value: lookups.responsibleName(entry) ?? t('fieldWork.detail.notSet'),
      sub: t('fieldWork.detail.responsibleSub'),
    },
    stampCell('createdBy', entry.createdBy),
    ...(entry.status === 'COMPLETED' || entry.status === 'PARTIAL'
      ? [stampCell('completedBy', entry.completedBy)]
      : []),
    ...(assigner
      ? [
          {
            key: 'assignedBy',
            label: t('fieldWork.detail.people.assignedBy'),
            value: assigner,
            sub: t('fieldWork.detail.assignedBySub'),
          },
        ]
      : []),
    // One cell per live finance record: the payee, the payment state and its doc (P:15269-15270); the wage amount is
    // left out when masked (Q120 a).
    ...entry.financeRecords.map((record) => {
      const kind = record.kind === 'DRIVER' ? 'driver' : 'wage';
      return {
        key: record.docNo,
        label:
          record.amount === null
            ? t(`fieldWork.detail.people.${kind}`)
            : t(`fieldWork.detail.people.${kind}Amount`, { amount: formatMoney(record.amount) }),
        value: record.party ?? '—',
        sub: record.paid
          ? t('fieldWork.detail.wageStatus.PAID', {
              name: record.paidByName ?? '—',
              docNo: record.docNo,
            })
          : t('fieldWork.detail.wageStatus.PAYABLE', { docNo: record.docNo }),
      };
    }),
  ];

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={isPhiDirty || isWaterDirty}
      busy={isWriting}
      width="detail"
      // Always five or more children: 880 from 960px up (P:4501, map Field Work Detail Logic.md card row).
      grows
      maxHeight="85vh"
      variant="confirm"
      title={
        <span className="flex items-start justify-between gap-[10px]">
          <span>
            {/* The line's stored task name (R-25, owner Q249 a); the unit still by id. */}
            {[entry.docNo, formatDate(entry.businessDate), lookups.taskName(entry)].join(' · ')}
          </span>
          <Badge tone={STATUS_TONE[entry.status]}>{t(`fieldWork.status.${entry.status}`)}</Badge>
        </span>
      }
      description={place}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={isWriting}>
              {t('common.actions.close')}
            </Button>
          </DialogClose>
          {isPending && onComplete && (
            <Button size="lg" onClick={() => onComplete(entry)}>
              <Check aria-hidden className="size-[15px]" />
              {t('fieldWork.journal.complete')}
            </Button>
          )}
        </>
      }
    >
      {/* «İŞƏ GÖRƏ ÖDƏNİŞ» sits above plan / fact (P:4506-4540; audit FW-04). */}
      {isPiece && <PiecePayBlock entry={entry} taskUnit={unit.label} />}
      {/* Plan / fact 16 below the piece block, 16 below the header without it (P:4541). */}
      <div className={cn('grid grid-cols-2 gap-[10px]', isPiece ? 'mt-4' : 'mt-1')}>
        <Box label={t('fieldWork.detail.plan')}>{entry.planText || '—'}</Box>
        <Box label={t('fieldWork.detail.fact')}>{fact}</Box>
      </div>

      <p className={`${caption} mt-[18px] mb-2`}>{t('fieldWork.detail.who')}</p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-px overflow-hidden rounded-card-sm border border-divider bg-surface">
        {people.map((person) => (
          <div
            key={person.key}
            className="flex min-w-0 flex-col gap-[3px] bg-surface px-[14px] py-[10px] shadow-[0_0_0_1px_var(--color-divider)]"
          >
            <span className="text-badge text-muted">{person.label}</span>
            <span className="text-[13.5px] font-bold [overflow-wrap:anywhere] text-ink">
              {person.value}
            </span>
            <span className="text-badge text-subtle">{person.sub}</span>
          </div>
        ))}
        <div className="col-span-full flex flex-col gap-1.5 bg-surface px-[14px] py-[10px] shadow-[0_0_0_1px_var(--color-divider)]">
          <span className="text-badge text-muted">{t('fieldWork.detail.workers')}</span>
          {crew.map((line, index) => (
            <div key={index} className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <span className="min-w-0 flex-[1_1_180px] text-[13.5px] font-bold text-ink">
                {lookups.categoryName(line.categoryId, entry.names)}
              </span>
              <span className="text-compact text-ink-3 tnum">
                {[
                  t('fieldWork.people', { count: line.headcount }),
                  line.gender && t(`fieldWork.gender.${line.gender}`),
                  line.rate !== null && t('fieldWork.perDay', { rate: formatRate(line.rate) }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              {line.total !== null && (
                <span className="min-w-14 text-end text-body font-bold text-brand-700 tnum">
                  {formatMoney(line.total)}
                </span>
              )}
            </div>
          ))}
          {/* An imported line's crew and head count; its money parts are left out (P:15259, owner Q191 a; gate IM G-3). */}
          {entry.importedCrew && (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <span className="min-w-0 flex-[1_1_180px] text-[13.5px] font-bold text-ink">
                {entry.importedCrew.name}
              </span>
              <span className="text-compact text-ink-3 tnum">
                {t('fieldWork.people', { count: entry.importedCrew.headcount })}
              </span>
            </div>
          )}
          {entry.staffIds.length > 0 && (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <span className="min-w-0 flex-[1_1_180px] text-[13.5px] font-bold text-ink">
                {entry.staffIds.map((id) => lookups.personName(id, entry.names)).join(', ')}
              </span>
              <span className="text-compact text-ink-3 tnum">
                {t('fieldWork.people', { count: entry.staffIds.length })} ·{' '}
                {t('fieldWork.detail.monthly')}
              </span>
            </div>
          )}
          {crew.length === 0 && entry.staffIds.length > 0 && (
            <p className="mt-2 text-badge text-subtle">{t('fieldWork.detail.monthlyNote')}</p>
          )}
          {entry.wageTotal !== null && crew.length > 0 && (
            <div className="mt-[10px] flex items-center justify-between border-t border-divider pt-[11px]">
              {/* Piece pay is this line's own amount, not a day wage split over the plan (AN-53). */}
              <span className="text-compact text-muted">
                {t(isPiece ? 'fieldWork.piece.byPiece' : 'fieldWork.dayWage')}
              </span>
              <span className="text-[16px] font-bold text-brand-700 tnum">
                {formatMoney(entry.wageTotal)}
              </span>
            </div>
          )}
          {!isPiece && (entry.planLineCount ?? 1) > 1 && entry.wageShare !== null && (
            <p className="mt-[9px] flex items-start gap-[7px] rounded-control border border-brand-100 bg-brand-50 px-[11px] py-[9px] text-[11.5px] text-brand-800">
              <Split aria-hidden className="mt-px size-[13px] shrink-0 text-brand-600" />
              <span>
                {t('fieldWork.detail.grouped', {
                  count: entry.planLineCount ?? 1,
                  share: formatMoney(entry.wageShare),
                  ...terms,
                })}
              </span>
            </p>
          )}
        </div>
      </div>

      <EntryPhiBlock entry={entry} canResolve={canResolvePhi} onDirtyChange={setPhiDirty} />
      {/* Re-entry reason stored at completion (AN-74): its own flag, not PHI, so no resolve (Q33). */}
      {entry.reEntry && (
        <p className="mt-3 flex items-start gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px] text-compact leading-normal text-warning-strong">
          <ShieldAlert aria-hidden className="mt-0.5 size-[15px] shrink-0 text-warning" />
          {t('fieldWork.reEntry.detail', {
            kind: t(`fieldWork.reEntry.detailKind.${entry.reEntry.kind}`),
            reason: entry.reEntry.reason,
          })}
        </p>
      )}
      {/* Recommendation diff stored at completion (AN-75); the recommendation card shows it too (agronomy module). */}
      {entry.agronomy && (
        <p className="mt-3 flex items-start gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px] text-compact leading-normal text-warning-strong">
          <Leaf aria-hidden className="mt-0.5 size-[15px] shrink-0 text-warning" />
          {entry.agronomy.kind === 'DIFF' && entry.agronomy.recommendationNo
            ? t('fieldWork.agronomy.detail', {
                no: entry.agronomy.recommendationNo,
                reason: entry.agronomy.reason,
              })
            : t('fieldWork.agronomy.detailNoRecommendation', { reason: entry.agronomy.reason })}
        </p>
      )}
      <EntryWaterBlock
        entry={entry}
        lookups={lookups}
        canWrite={canWriteWater}
        onDirtyChange={setWaterDirty}
      />
      {entry.machineId !== null && <MachineBox entry={entry} lookups={lookups} />}
      {entry.materials.length > 0 && (
        <div className="mt-3 rounded-[10px] border border-divider bg-canvas px-3 py-[10px]">
          <p className="mb-1.5 text-[11px] font-bold tracking-[0.03em] text-subtle">
            {t('fieldWork.detail.materials')}
          </p>
          {entry.materials.map((line, index) => (
            <p key={index} className="py-0.5 text-compact font-semibold text-ink-2 tnum">
              {t('fieldWork.detail.materialLine', {
                name: materialName(line.materialId, line.materialName),
                // The unit the line keeps (BR-22 extra); the catalogue's unit is by id (BW8h).
                quantity: formatQuantity(line.quantityMilli, line.unit),
              })}
            </p>
          ))}
        </div>
      )}
      {entry.belowNorm && (
        <BelowNormBox
          belowNorm={entry.belowNorm}
          unit={unit.label}
          isHarvest={lookups.taskType(entry.taskTypeId)?.systemKey === 'HARVEST'}
        />
      )}
      {entry.doseDeviation && (
        <p className="mt-3 flex items-start gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px] text-label leading-normal text-warning-strong">
          <Droplets aria-hidden className="mt-px size-[14px] shrink-0 text-warning" />
          <span className="tnum">
            {doseText(entry.doseDeviation, entry.solutionMilli, entry.tankCount, materialName, t)}
          </span>
        </p>
      )}
    </Modal>
  );
}

/**
 * «NƏTİCƏ NORMADAN AŞAĞIDIR» (P:4617-4629, P:15332-15357): the backend's figures row by row, rounded to 0.1. With the
 * totals asked for (BR-29, b3.md R-11) the heads, the totals and the shortfall, per head when the line has no head
 * count; the flag served today (BW8g1 G1-14) gives the per-head norm (set by hand, or the median of `sampleSize`
 * lines) and fact and the farm's limit, the shortfall «—».
 */
function BelowNormBox({
  belowNorm,
  unit: taskUnit,
  isHarvest: isHarvestTask,
}: {
  belowNorm: NonNullable<WorkEntry['belowNorm']>;
  unit: string | null;
  isHarvest: boolean;
}) {
  const { t } = useTranslation();
  const rows: [string, string][] = [];
  const unit = belowNorm.unit ?? taskUnit;
  const kind = (belowNorm.isHarvest ?? isHarvestTask) ? 'Harvest' : 'Work';
  const { heads, normTotalMilli, actualTotalMilli, shortfallMilli } = belowNorm;
  const shortfallPct = belowNorm.shortfallPct ?? 0;
  const source = t('fieldWork.detail.norm.source');
  const isManual = belowNorm.source === 'MANUAL';
  if (
    heads === undefined ||
    normTotalMilli === undefined ||
    actualTotalMilli === undefined ||
    shortfallMilli === undefined
  ) {
    rows.push(
      [
        t(`fieldWork.detail.norm.${isManual ? 'perHeadNormManual' : 'perHeadNorm'}`),
        formatFigure(belowNorm.medianPerHeadMilli, unit),
      ],
      [t(`fieldWork.detail.norm.perHead${kind}`), formatFigure(belowNorm.perHeadMilli, unit)],
      [t('fieldWork.detail.norm.shortfall'), '—'],
      [
        source,
        isManual
          ? t('fieldWork.detail.norm.sourceMANUAL')
          : t('fieldWork.detail.norm.sourceMEDIANCount', { count: belowNorm.sampleSize }),
      ],
      [
        t('fieldWork.detail.norm.threshold'),
        t('fieldWork.detail.norm.thresholdValue', { pct: belowNorm.thresholdPct }),
      ],
    );
  } else {
    const shortfall = (milli: number) => {
      const value = formatFigure(milli, unit);
      return shortfallPct > 0
        ? t('fieldWork.detail.norm.shortfallPct', { value, pct: shortfallPct })
        : value;
    };
    if (heads > 0) {
      const people = t('fieldWork.people', { count: heads });
      rows.push(
        [t('fieldWork.detail.norm.heads'), people],
        [
          t(`fieldWork.detail.norm.should${kind}`, {
            heads: people,
            norm: formatFigure(belowNorm.medianPerHeadMilli, unit),
          }),
          formatFigure(normTotalMilli, unit),
        ],
        [t(`fieldWork.detail.norm.actual${kind}`), formatFigure(actualTotalMilli, unit)],
        [t('fieldWork.detail.norm.shortfall'), shortfall(shortfallMilli)],
      );
    } else {
      rows.push(
        [t('fieldWork.detail.norm.perHeadNorm'), formatFigure(belowNorm.medianPerHeadMilli, unit)],
        [t(`fieldWork.detail.norm.perHead${kind}`), formatFigure(belowNorm.perHeadMilli, unit)],
        [t('fieldWork.detail.norm.shortfall'), shortfall(shortfallMilli)],
      );
    }
    rows.push([
      source,
      isManual
        ? t('fieldWork.detail.norm.sourceMANUAL')
        : belowNorm.sampleSize > 0
          ? t('fieldWork.detail.norm.sourceMEDIANCount', { count: belowNorm.sampleSize })
          : t('fieldWork.detail.norm.sourceMEDIAN'),
    ]);
  }
  return (
    <div className="mt-3 rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px]">
      <p className="mb-2 flex items-center gap-2 text-[11px] font-extrabold tracking-[0.04em] text-warning-strong">
        <TrendingDown aria-hidden className="size-[14px] text-warning" />
        {t('fieldWork.detail.belowNorm')}
      </p>
      {rows.length > 0 && (
        <dl className="mb-2 flex flex-col gap-[5px]">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-3 text-compact leading-[1.45] text-warning-strong"
            >
              <dt>{label}</dt>
              <dd className="font-bold whitespace-nowrap text-warning-ink tnum">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="border-t border-dashed border-warning-border pt-[7px] text-compact leading-[1.45] text-warning-strong">
        <span className="font-bold">{t('fieldWork.detail.reasonAtComplete')}</span>{' '}
        <span className="text-warning-ink">
          {belowNorm.reason || t('fieldWork.detail.norm.noReason')}
        </span>
      </p>
    </div>
  );
}

/** The dose line (P:4630-4632, P:15358-15359): the materials off the norm, the reason, the solution and tanks. */
function doseText(
  dose: NonNullable<WorkEntry['doseDeviation']>,
  solutionMilli: number | null,
  tankCount: number | null,
  materialName: (id: string, stored?: string | null) => string,
  t: TFunction,
) {
  const items = dose.items
    .map((item) =>
      t('fieldWork.detail.dose.item', {
        name: materialName(item.materialId, item.materialName),
        actual: formatFigure(item.actualMilli, null, 2),
        norm: formatFigure(item.normMilli, t(`fieldWork.doseUnit.${item.doseUnit}`), 2),
        pct: dosePctText(item.pct, t),
      }),
    )
    .join('; ');
  // The tank count only inside the solution text (P:15359).
  const solution =
    solutionMilli !== null && solutionMilli > 0
      ? t('fieldWork.detail.dose.solution', { litres: formatFigure(solutionMilli, 'L', 2) }) +
        (tankCount ? t('fieldWork.detail.dose.tanks', { count: tankCount }) : '')
      : '';
  return t('fieldWork.detail.dose.line', {
    limit: dose.thresholdPct,
    items: items || '—',
    reason: dose.reason || '—',
    solution,
  });
}

/**
 * «TEXNİKA» rows (P:4512-4522, P:15180-15188): machine with its motor-hours, fuel with the FIFO value, the driver; no
 * implement.
 */
function MachineBox({ entry, lookups }: { entry: WorkEntry; lookups: FieldWorkLookups }) {
  const { t } = useTranslation();
  // The names the line keeps (AN-62 extras), else the machine options and the staff list by id (BW8g4, gate BG4 G-15).
  const name = useMachineName(entry);
  const driverName =
    entry.driverName ?? (entry.driverId === null ? null : lookups.personName(entry.driverId));
  // One line per fuel issue; the value is left out when masked (AN-67).
  const fuel = entry.fuel.map((line) => {
    const options = { litres: formatQuantity(line.litresMilli, 'L'), docNo: line.docNo };
    return line.value === null
      ? t('fieldWork.detail.fuelLine', options)
      : t('fieldWork.detail.fuelLineValue', { ...options, value: formatMoney(line.value) });
  });
  const rows = [
    {
      key: t('fieldWork.detail.machineRow'),
      lines: [
        entry.machineHoursMilli === null
          ? t('fieldWork.detail.machineNoHours', { name })
          : t('fieldWork.detail.machineHours', {
              name,
              hours: formatQuantity(entry.machineHoursMilli, null),
            }),
      ],
    },
    {
      key: t('fieldWork.detail.fuelRow'),
      lines: fuel.length ? fuel : [t('fieldWork.detail.fuelNone')],
    },
  ];
  // «Sürücü» (P:15183-15184): the name, plus the backend's figures for an hourly driver with hours (AN-64); a role
  // without money read gets the amount without the rate (owner Q27 b, 2026-11-08).
  const pay = entry.driverPay;
  if (driverName) {
    // The line keeps no pay mode (b3.md R-3): the driver's card says whether the hours are what is paid.
    const mode = pay?.mode ?? (entry.driverId ? lookups.employee(entry.driverId)?.payMode : null);
    const hours = mode === 'HOURLY' ? pay?.hoursMilli || entry.machineHoursMilli || null : null;
    const options = { name: driverName, hours: formatQuantity(hours ?? 0, null) };
    const line = () => {
      if (hours === null) return driverName;
      if (pay?.amount == null) return t('fieldWork.detail.driverHoursMasked', options);
      if (pay.rate === null) {
        return t('fieldWork.detail.driverHoursAmount', {
          ...options,
          amount: formatMoney(pay.amount),
        });
      }
      return t('fieldWork.detail.driverHours', {
        ...options,
        rate: formatMoney(pay.rate),
        amount: formatMoney(pay.amount),
      });
    };
    rows.push({ key: t('fieldWork.detail.driverRow'), lines: [line()] });
  }
  return (
    <div className="mt-3 rounded-[10px] border border-divider bg-canvas px-3 py-[10px]">
      <p className="mb-1.5 flex items-center gap-[7px] text-[11px] font-bold tracking-[0.03em] text-subtle">
        <Tractor aria-hidden className="size-[14px] flex-none text-brand-600" />
        {t('fieldWork.detail.machineTitle')}
      </p>
      {rows.map((row) => (
        <div key={row.key} className="flex items-baseline justify-between gap-3 py-1">
          <span className="flex-none text-[11.5px] font-semibold text-muted">{row.key}</span>
          <span className="text-end text-compact leading-normal font-semibold text-ink tnum">
            {row.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

function Box({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-[10px] border border-divider bg-canvas px-[13px] py-[11px]">
      <div className="text-[11px] text-subtle">{label}</div>
      <div className="mt-[3px] text-body font-semibold text-ink-2">{children}</div>
    </div>
  );
}
