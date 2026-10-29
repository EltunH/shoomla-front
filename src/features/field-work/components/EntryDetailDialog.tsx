import { Check, Droplets, Leaf, ShieldAlert, Split, Tractor, TrendingDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatKg, formatMoney, formatQuantity } from '@/shared/lib/format';
import { Badge, Button, Callout, Modal } from '@/shared/ui';
import { formatRate, formatRows, STATUS_TONE } from '../format';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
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
  const taskType = lookups.taskType(entry.taskTypeId);
  const unit = taskType?.unit ?? null;
  const rows = formatRows(entry.rowRanges);
  const varieties = entry.varietyIds.map(lookups.varietyName).join(', ');
  const place = [
    lookups.parcelName(entry.parcelId, entry.parcelNo),
    rows && t('fieldWork.rowsShort', { rows }),
    varieties && t('fieldWork.detail.onlyVarieties', { varieties }),
  ]
    .filter(Boolean)
    .join(' · ');
  const fact =
    entry.actualMilli !== null
      ? formatQuantity(entry.actualMilli, unit)
      : entry.status === 'COMPLETED' || entry.status === 'PARTIAL'
        ? t(`fieldWork.outcome.${entry.status}`)
        : '—';
  const isPending = entry.status === 'PENDING';
  const isPiece = entry.payMode === 'PIECE';
  const people: { key: 'responsible' | 'assignedBy' | 'wage'; value: string; sub: string }[] = [
    {
      key: 'responsible',
      value: entry.responsibleName ?? t('fieldWork.detail.notSet'),
      sub: t('fieldWork.detail.responsibleSub'),
    },
  ];
  if (entry.assignedById) {
    people.push({
      key: 'assignedBy',
      value: lookups.personName(entry.assignedById),
      sub: t('fieldWork.detail.assignedBySub'),
    });
  }
  if (entry.wageStatus) {
    people.push({
      key: 'wage',
      // Prototype «İş haqqı · 135 ₼» card: the brigade as the payee, the payment state below (P:15086).
      value: lookups.crewText(entry),
      sub:
        entry.wageStatus === 'PAID'
          ? t('fieldWork.detail.wageStatus.PAID', { name: lookups.personName(entry.paidById) })
          : t('fieldWork.detail.wageStatus.PAYABLE'),
    });
  }

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="detail"
      variant="confirm"
      title={
        <span className="flex items-start justify-between gap-[10px]">
          <span>
            {[entry.docNo, formatDate(entry.businessDate), taskType?.name ?? '—'].join(' · ')}
          </span>
          <Badge tone={STATUS_TONE[entry.status]}>{t(`fieldWork.status.${entry.status}`)}</Badge>
        </span>
      }
      description={place}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('common.actions.close')}
          </Button>
          {isPending && onComplete && (
            <Button size="lg" onClick={() => onComplete(entry)}>
              <Check aria-hidden className="size-[15px]" />
              {t('fieldWork.journal.complete')}
            </Button>
          )}
        </>
      }
    >
      <div className="grid grid-cols-2 gap-[10px]">
        <Box label={t('fieldWork.detail.plan')}>{entry.planText || '—'}</Box>
        <Box label={t('fieldWork.detail.fact')}>
          {fact}
          {entry.harvest.map((row) => (
            <span key={row.varietyId} className="block text-label font-medium text-ink-3 tnum">
              {lookups.varietyName(row.varietyId)} — {formatKg(row.quantityGram)}
            </span>
          ))}
        </Box>
      </div>

      <p className={`${caption} mt-[18px] mb-2`}>{t('fieldWork.detail.who')}</p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-px overflow-hidden rounded-card-sm border border-divider bg-surface">
        {people.map((person) => (
          <div
            key={person.key}
            className="flex min-w-0 flex-col gap-[3px] bg-surface px-[14px] py-[10px] shadow-[0_0_0_1px_var(--color-divider)]"
          >
            <span className="text-badge text-muted">
              {person.key === 'wage' && entry.wageShare !== null
                ? t('fieldWork.detail.people.wageAmount', { amount: formatMoney(entry.wageShare) })
                : t(`fieldWork.detail.people.${person.key}`)}
            </span>
            <span className="text-[13.5px] font-bold [overflow-wrap:anywhere] text-ink">
              {person.value}
            </span>
            <span className="text-badge text-subtle">{person.sub}</span>
          </div>
        ))}
        <div className="col-span-full flex flex-col gap-1.5 bg-surface px-[14px] py-[10px] shadow-[0_0_0_1px_var(--color-divider)]">
          <span className="text-badge text-muted">{t('fieldWork.detail.workers')}</span>
          {entry.crew.map((line, index) => (
            <div key={index} className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <span className="min-w-0 flex-[1_1_180px] text-[13.5px] font-bold text-ink">
                {lookups.categoryName(line.categoryId)}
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
                <span className="min-w-14 text-right text-body font-bold text-brand-700 tnum">
                  {formatMoney(line.total)}
                </span>
              )}
            </div>
          ))}
          {entry.staffIds.length > 0 && (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <span className="min-w-0 flex-[1_1_180px] text-[13.5px] font-bold text-ink">
                {entry.staffIds.map((id) => lookups.personName(id)).join(', ')}
              </span>
              <span className="text-compact text-ink-3 tnum">
                {t('fieldWork.people', { count: entry.staffIds.length })} ·{' '}
                {t('fieldWork.detail.monthly')}
              </span>
            </div>
          )}
          {entry.crew.length === 0 && entry.staffIds.length > 0 && (
            <p className="mt-2 text-badge text-subtle">{t('fieldWork.detail.monthlyNote')}</p>
          )}
          {entry.wageTotal !== null && entry.crew.length > 0 && (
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
          {!isPiece && entry.planLineCount > 1 && entry.wageShare !== null && (
            <p className="mt-[9px] flex items-start gap-[7px] rounded-control border border-brand-100 bg-brand-50 px-[11px] py-[9px] text-[11.5px] text-brand-800">
              <Split aria-hidden className="mt-px size-[13px] shrink-0 text-brand-600" />
              <span>
                {t('fieldWork.detail.grouped', {
                  count: entry.planLineCount,
                  share: formatMoney(entry.wageShare),
                })}
              </span>
            </p>
          )}
        </div>
      </div>

      <EntryPhiBlock entry={entry} canResolve={canResolvePhi} />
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
      <EntryWaterBlock entry={entry} lookups={lookups} canWrite={canWriteWater} />
      {entry.machineId !== null && <MachineBox entry={entry} />}
      {entry.materials.length > 0 && (
        <div className="mt-3 rounded-[10px] border border-divider bg-canvas px-3 py-[10px]">
          <p className="mb-1.5 text-[11px] font-bold tracking-[0.03em] text-subtle">
            {t('fieldWork.detail.materials')}
          </p>
          {entry.materials.map((line, index) => (
            <p key={index} className="py-0.5 text-compact font-semibold text-ink-2 tnum">
              {t('fieldWork.detail.materialLine', {
                name: line.materialName,
                quantity: formatQuantity(line.quantityMilli, line.unit),
              })}
            </p>
          ))}
        </div>
      )}
      {entry.belowNorm && (
        <div className="mt-3 rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px]">
          <p className="mb-2 flex items-center gap-2 text-[11px] font-extrabold tracking-[0.04em] text-warning-strong">
            <TrendingDown aria-hidden className="size-[14px] text-warning" />
            {t('fieldWork.detail.belowNorm')}
          </p>
          <p className="border-t border-dashed border-warning-border pt-[7px] text-compact text-warning-strong">
            <span className="font-bold">{t('fieldWork.detail.reasonAtComplete')}</span>{' '}
            {entry.belowNorm.reason}
          </p>
        </div>
      )}
      {entry.doseDeviation && (
        <p className="mt-3 flex items-start gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px] text-label text-warning-strong">
          <Droplets aria-hidden className="mt-px size-[14px] shrink-0 text-warning" />
          {t('fieldWork.flags.reason', { reason: entry.doseDeviation.reason })}
        </p>
      )}
      {entry.noMaterialReason && (
        <Callout tone="neutral" className="mt-3">
          {t('fieldWork.detail.noMaterial', { reason: entry.noMaterialReason })}
        </Callout>
      )}
      {entry.cancelReason && (
        <Callout tone="danger" className="mt-3">
          {t('fieldWork.detail.cancelReason', { reason: entry.cancelReason })}
        </Callout>
      )}
      {entry.note && (
        <Callout tone="neutral" className="mt-3">
          {t('fieldWork.detail.note', { note: entry.note })}
        </Callout>
      )}
    </Modal>
  );
}

/**
 * «TEXNİKA» rows (P:4512-4522, P:15180-15188): machine with its motor-hours, fuel with the FIFO value, the driver; no
 * implement.
 */
function MachineBox({ entry }: { entry: WorkEntry }) {
  const { t } = useTranslation();
  const name = entry.machineName ?? '—';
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
  // «Sürücü» (P:15186-15188): the name, plus the backend's figures for an hourly driver with hours (AN-64); the rate
  // and the amount are left out when masked.
  const pay = entry.driverPay;
  if (entry.driverName) {
    const hours = pay?.mode === 'HOURLY' && pay.hoursMilli ? pay.hoursMilli : null;
    const options = { name: entry.driverName, hours: formatQuantity(hours ?? 0, null) };
    rows.push({
      key: t('fieldWork.detail.driverRow'),
      lines: [
        hours === null
          ? entry.driverName
          : pay?.rate == null || pay.amount === null
            ? t('fieldWork.detail.driverHoursMasked', options)
            : t('fieldWork.detail.driverHours', {
                ...options,
                rate: formatMoney(pay.rate),
                amount: formatMoney(pay.amount),
              }),
      ],
    });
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
          <span className="text-right text-compact leading-normal font-semibold text-ink tnum">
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
