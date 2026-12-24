import { useQueryClient } from '@tanstack/react-query';
import { Fuel, Pencil, Trash2, Wrench } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAccess, useTerm } from '@/features/farm-scope';
import { financePermissions } from '@/features/finance';
import { useParcelLabel } from '@/features/land';
import { isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatUpTo } from '@/shared/lib/format';
import { ErrorState, InfoTip, ListSkeleton, LoadingLabel } from '@/shared/ui';
import { HISTORY_PAGE, machineryKeys } from '../api/machineryApi';
import { voidsMachinery } from '../permissions';
import { MachineFormDialog } from './MachineFormDialog';
import {
  useMachineDetail,
  useMachineHistory,
  useMachineServices,
} from '../api/useMachineryQueries';
import {
  DETAIL_TABS,
  HISTORY_PERIODS,
  type DetailTab,
  type HistoryPeriod,
  type Machine,
  type MachineDetail,
  type MachineWork,
} from '../schemas';

// TX5's dialogs load on first open (the card itself left the shared finance chunk with gate TX G-7).
const MachineServiceDialog = lazy(() =>
  import('./MachineServiceDialog').then((module) => ({ default: module.MachineServiceDialog })),
);
const MachineDeleteDialog = lazy(() =>
  import('./MachineDeleteDialog').then((module) => ({ default: module.MachineDeleteDialog })),
);

type Props = {
  machine: Machine;
  /** The machinery writes on the header's orchard (TX1 `machineryPermissions`): none for a reader or «Bütün bağlar». */
  canWrite: boolean;
  /** «Bütün bağlar»: no write and no «Xərc yaz» (OQ-2 c). */
  isAllFarms: boolean;
  detailTab: DetailTab;
  onDetailTab: (tab: DetailTab) => void;
  /** The «İş tarixçəsi» period, page-wide like the detail tab (P:11258 `s.mxHistPer`, TX3-11). */
  historyPeriod: HistoryPeriod;
  onHistoryPeriod: (period: HistoryPeriod) => void;
  onClose: () => void;
};

/** Hours (or litres) × 1000 as «3 208,5»: the backend's thousandths, no trailing zeros. */
const milli = (value: number) => formatUpTo(value / 1000, 2);
/** P:11223: under 20 engine hours the cost an hour is not yet reliable (a display threshold on `usedMilli`). */
const FEW_HOURS_MILLI = 20_000;
/** P:11216: the target is near when what is left is 15 % of the span or less. */
const NEAR_SHARE = 0.15;

/**
 * The opened machine card (P:2551-2594, map wiki/prototype/Machinery Logic.md §6): the due box, the KPIs, the detail
 * tabs with the buttons, the tab body, the delete link. Every figure is the backend's (`GET /v1/machines/{id}`); the card
 * formats and picks texts only. «İş tarixçəsi» (TX3) reads its own route; the service modal and the delete confirm are
 * TX5, the edit modal TX4.
 */
export function MachineCard({
  machine,
  canWrite,
  isAllFarms,
  detailTab,
  onDetailTab,
  historyPeriod,
  onHistoryPeriod,
  onClose,
}: Props) {
  const { t } = useTranslation();
  const access = useAccess();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const detail = useMachineDetail(machine.farmId, machine.id);
  const [isEditing, setEditing] = useState(false);
  const [isServicing, setServicing] = useState(false);
  const [isDeleting, setDeleting] = useState(false);
  const serviceButton = useRef<HTMLButtonElement>(null);
  const self = machine.machineClass === 'SELF_PROPELLED';
  // Deleted elsewhere (TX2-44): the backend still answers the card, with `deletedAt`; the list is read again, it closes.
  const isGone =
    Boolean(detail.data?.deletedAt) || (isApiError(detail.error) && detail.error.status === 404);
  useEffect(() => {
    if (!isGone) return;
    onClose();
    void queryClient.invalidateQueries({
      queryKey: machineryKeys.list(machine.farmId, machine.machineClass),
    });
  }, [isGone, onClose, queryClient, machine.farmId, machine.machineClass]);

  // «Baxım yaz» on a self-propelled machine only (the backend refuses an implement, 422 3.12.5-service; questions
  // tx.md «sual olmayanlar»); «Redaktə» self-propelled only as the prototype (P:11267); delete by the VOID right.
  const canService = canWrite && self;
  const canEdit = canWrite && self;
  const canDelete = canWrite && voidsMachinery(access);
  // «Xərc yaz» is a finance write (Sahib, Mühasib), not a machinery one (TX2-24).
  const canExpense = !isAllFarms && financePermissions(access).canWrite;

  return (
    <div
      id={`machine-card-${machine.id}`}
      role="region"
      aria-label={machine.name}
      className="px-4 pb-4"
    >
      <div className="flex flex-col gap-[14px] border-t border-divider pt-[14px]">
        {detail.isError && !isGone && (
          <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
        )}
        {!detail.data && !detail.isError && <ListSkeleton />}
        {detail.data && (
          <>
            {detail.data.figures.serviceDue && detail.data.nextServiceMilli !== null && (
              <p className="flex items-center gap-2 rounded-[8px] border border-warning-border bg-warning-tint px-3 py-2 text-[12.5px] font-bold text-warning-strong">
                <Wrench aria-hidden className="size-[14px] flex-none text-warning" />
                {t('machinery.card.dueBox', {
                  next: milli(detail.data.nextServiceMilli),
                  counter: milli(detail.data.figures.counterMilli ?? 0),
                })}
              </p>
            )}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-2.5">
              {self ? <SelfKpis data={detail.data} /> : <ImplementKpis data={detail.data} />}
            </div>
          </>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" aria-label={machine.name} className="flex flex-wrap gap-1">
            {DETAIL_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={detailTab === tab}
                onClick={() => onDetailTab(tab)}
                className={cn(
                  'min-h-11 cursor-pointer border-b-2 px-3 text-[13px]',
                  detailTab === tab
                    ? 'border-brand-600 font-bold text-ink'
                    : 'border-transparent font-medium text-muted',
                )}
              >
                {t(`machinery.detailTabs.${tab}`)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {canService && (
              // The service modal (TX5) prefills from the card read: its counter and target.
              <button
                ref={serviceButton}
                type="button"
                className={GHOST}
                disabled={!detail.data}
                onClick={() => setServicing(true)}
              >
                <Wrench aria-hidden className="size-[14px]" />
                {t('machinery.actions.service')}
              </button>
            )}
            {canEdit && (
              // The edit modal (TX4) on the card read: its five fields and `updatedAt`.
              <button
                type="button"
                className={GHOST}
                disabled={!detail.data}
                onClick={() => setEditing(true)}
              >
                <Pencil aria-hidden className="size-[14px]" />
                {t('machinery.actions.edit')}
              </button>
            )}
            {canExpense && (
              <button
                type="button"
                // Maliyyə › Məsrəf with the drawer on this machine and its orchard (P:11111, TX2-22).
                onClick={() =>
                  void navigate(`${MODULE_PATHS.finance}?tab=opex`, {
                    state: {
                      expenseFor: { kind: 'MACHINE', id: machine.id, farmId: machine.farmId },
                    },
                  })
                }
                className={cn(GHOST, 'border-brand-200 bg-brand-50 text-brand-700')}
              >
                <Fuel aria-hidden className="size-[14px]" />
                {t('machinery.actions.expense')}
              </button>
            )}
          </div>
        </div>
        <div role="tabpanel" aria-label={t(`machinery.detailTabs.${detailTab}`)}>
          {detailTab === 'history' && (
            <HistoryTab machine={machine} period={historyPeriod} onPeriod={onHistoryPeriod} />
          )}
          {detailTab === 'costs' && detail.data && <CostsTab data={detail.data} />}
          {detailTab === 'value' && detail.data && <ValueTab data={detail.data} />}
          {detailTab === 'service' && <ServiceTab machine={machine} />}
        </div>
        {canDelete && (
          <div className="flex justify-end border-t border-divider pt-2">
            <button
              type="button"
              onClick={() => setDeleting(true)}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 px-1.5 text-[12px] font-semibold text-danger-strong"
            >
              <Trash2 aria-hidden className="size-[13px]" />
              {t('machinery.actions.delete')}
            </button>
          </div>
        )}
      </div>
      {isEditing && detail.data && (
        <MachineFormDialog
          farmId={machine.farmId}
          machineClass={machine.machineClass}
          machine={detail.data}
          onClose={() => setEditing(false)}
        />
      )}
      <Suspense fallback={null}>
        {isServicing && detail.data && (
          <MachineServiceDialog
            machine={detail.data}
            onClose={() => setServicing(false)}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              serviceButton.current?.focus();
            }}
          />
        )}
        {isDeleting && (
          <MachineDeleteDialog
            machine={machine}
            onClose={() => setDeleting(false)}
            onDeleted={() => {
              setDeleting(false);
              onClose();
            }}
          />
        )}
      </Suspense>
    </div>
  );
}

const GHOST =
  'inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[8px] border border-border bg-surface px-[14px] text-[12.5px] font-semibold text-ink-2';

function Kpi({
  label,
  value,
  valueClass = 'text-ink',
  sub,
  tip,
  children,
}: {
  label: string;
  value: string;
  valueClass?: string;
  sub?: ReactNode;
  tip?: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-[12px] border border-[#eef2f6] bg-canvas px-[14px] py-3">
      <p
        data-kpi-label
        className={cn('text-[11.5px] font-semibold text-muted', tip && 'flex items-center gap-1')}
      >
        {label}
        {/* -my-1: the 18 px «i» keeps the label line, so the values stay level with the other tiles. */}
        {tip && <InfoTip className="-my-1">{tip}</InfoTip>}
      </p>
      <p className={cn('mt-1 text-[20px] font-bold tabular-nums', valueClass)}>{value}</p>
      {children}
      {sub && <div className="mt-1 text-[11.5px] text-muted">{sub}</div>}
    </div>
  );
}

function SelfKpis({ data }: { data: MachineDetail }) {
  const { t } = useTranslation();
  const { figures } = data;
  const counter = figures.counterMilli ?? 0;
  const target = data.nextServiceMilli;
  // Display arithmetic on served numbers (map §12): left to the target, the span since the last service reading.
  const last = data.lastService?.atHoursMilli ?? data.baseHoursMilli;
  const left = target === null ? 0 : target - counter;
  const span = target === null ? 1 : Math.max(1000, target - last);
  const band = left <= 0 ? 'due' : left <= span * NEAR_SHARE ? 'near' : 'ok';
  const done =
    left <= 0 ? 100 : Math.min(100, Math.max(0, Math.round(((counter - last) / span) * 100)));
  const rate = figures.fuelPerHourMilli;
  const used = figures.usedMilli;
  const isFew = used > 0 && used < FEW_HOURS_MILLI;
  const fuelSub =
    rate === null
      ? t('machinery.kpi.noIssue')
      : data.fuelNormMilli === null
        ? t('machinery.kpi.noNorm')
        : t(figures.fuelNormExceeded ? 'machinery.kpi.normOver' : 'machinery.kpi.norm', {
            value: milli(data.fuelNormMilli),
          });

  return (
    <>
      <Kpi
        label={t('machinery.kpi.motorHours')}
        value={t('machinery.row.hours', { value: milli(counter) })}
        sub={
          used > 0
            ? t('machinery.kpi.usedFromWork', { value: milli(used) })
            : t('machinery.kpi.noWorkHours')
        }
      />
      {target === null ? (
        <Kpi
          label={t('machinery.kpi.nextService')}
          value={t('machinery.kpi.noTarget')}
          valueClass="text-muted"
          sub={t('machinery.kpi.noTargetHint')}
        />
      ) : (
        <Kpi
          label={t('machinery.kpi.nextService')}
          value={
            left <= 0
              ? t('machinery.kpi.dueNow')
              : t('machinery.kpi.leftHours', { value: milli(left) })
          }
          valueClass={BAND_TEXT[band]}
          sub={
            <>
              {t('machinery.kpi.target', { value: milli(target) })}
              {left < 0 && (
                <span className="font-semibold text-warning">
                  {' · '}
                  {t('machinery.kpi.overBy', { value: milli(-left) })}
                </span>
              )}
            </>
          }
        >
          <div
            role="progressbar"
            aria-label={t('machinery.kpi.nextService')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={done}
            className="mt-2 h-1.5 overflow-hidden rounded-[3px] bg-border"
          >
            <div
              className={cn('h-full rounded-[3px]', BAND_FILL[band])}
              style={{ width: `${String(done)}%` }}
            />
          </div>
        </Kpi>
      )}
      <Kpi
        label={t('machinery.kpi.fuelRate')}
        value={rate === null ? '—' : t('machinery.kpi.litresPerHour', { value: milli(rate) })}
        valueClass={figures.fuelNormExceeded ? 'text-warning' : 'text-ink'}
        sub={
          <span className={cn(figures.fuelNormExceeded && 'font-semibold text-warning')}>
            {fuelSub}
          </span>
        }
      />
      <Kpi
        label={t('machinery.kpi.costPerHour')}
        value={used === 0 ? '—' : moneyText(figures.costPerHour)}
        valueClass={isFew ? 'text-warning' : 'text-brand-700'}
        tip={t('machinery.kpi.costFormula')}
        sub={
          used === 0 ? (
            t('machinery.kpi.noHours')
          ) : isFew ? (
            <span className="font-semibold text-warning">
              {t('machinery.kpi.fewHours', { value: milli(used) })}
            </span>
          ) : undefined
        }
      />
    </>
  );
}

/** Money the role may not see is left out of the answer: «—». */
const moneyText = (value: number | null | undefined) => (value == null ? '—' : formatMoney(value));

const BAND_TEXT = { due: 'text-danger', near: 'text-warning', ok: 'text-brand-700' } as const;
const BAND_FILL = { due: 'bg-danger', near: 'bg-warning', ok: 'bg-brand-700' } as const;

function ImplementKpis({ data }: { data: MachineDetail }) {
  const { t } = useTranslation();
  const { figures } = data;
  return (
    <>
      <Kpi
        label={t('machinery.kpi.workHours')}
        value={t('machinery.row.hours', { value: milli(figures.usedMilli) })}
        tip={t('machinery.kpi.fromTractor')}
      />
      <Kpi
        label={t('machinery.kpi.costs')}
        // The card total is the backend's, never repair + other added here.
        value={moneyText(figures.runningValue)}
        tip={t('machinery.kpi.repairOther')}
      />
      <Kpi
        label={t('machinery.kpi.residual')}
        value={moneyText(figures.depreciation?.residual)}
        sub={t('machinery.kpi.bought', { value: moneyText(data.buyPrice) })}
      />
    </>
  );
}

function Rows({
  rows,
}: {
  rows: {
    key: string;
    label: string;
    value: string;
    strong?: boolean;
    tone?: string;
    tip?: string;
  }[];
}) {
  return (
    <dl>
      {rows.map((row) => (
        <div
          key={row.key}
          className={cn(
            'flex min-h-11 items-center justify-between gap-3 border-t border-divider px-[14px] py-2.5',
            row.strong && 'bg-canvas',
          )}
        >
          <dt className={cn('text-[13px] text-ink-3', row.tip && 'flex items-center gap-1.5')}>
            {row.label}
            {row.tip && <InfoTip>{row.tip}</InfoTip>}
          </dt>
          <dd
            className={cn(
              'text-end tabular-nums',
              row.strong ? 'text-[14px] font-bold' : 'text-[13px] font-semibold',
              row.tone ?? 'text-ink',
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostsTab({ data }: { data: MachineDetail }) {
  const { t } = useTranslation();
  const { figures } = data;
  const self = data.machineClass === 'SELF_PROPELLED';
  const fuel = moneyText(figures.fuelValue);
  const rows = [
    ...(self
      ? [
          {
            key: 'fuel',
            label: t('machinery.costs.fuel'),
            value:
              figures.fuelMilli > 0
                ? t('machinery.costs.fuelWithLitres', {
                    value: fuel,
                    litres: milli(figures.fuelMilli),
                  })
                : fuel,
          },
        ]
      : []),
    { key: 'repair', label: t('machinery.costs.repair'), value: moneyText(figures.repairValue) },
    { key: 'other', label: t('machinery.costs.other'), value: moneyText(figures.otherValue) },
    {
      key: 'total',
      label: t('machinery.costs.total'),
      tip: t('machinery.costs.note'),
      value: moneyText(figures.runningValue),
      strong: true,
    },
    ...(self
      ? [
          {
            key: 'perHour',
            label: t('machinery.costs.perHour'),
            value:
              figures.costPerHour == null
                ? '—'
                : t('machinery.row.perHour', { value: formatMoney(figures.costPerHour) }),
            tone: 'text-brand-700',
          },
        ]
      : []),
  ];
  return (
    <>
      <Rows rows={rows} />
    </>
  );
}

function ValueTab({ data }: { data: MachineDetail }) {
  const { t } = useTranslation();
  const money = (
    pick: (value: { yearly: number; accumulated: number; residual: number }) => number,
  ) => (data.figures.depreciation ? formatMoney(pick(data.figures.depreciation)) : '—');
  return (
    <>
      <Rows
        rows={[
          {
            key: 'year',
            label: t('machinery.value.buyYear'),
            value: data.buyYear === null ? '—' : String(data.buyYear),
          },
          { key: 'price', label: t('machinery.value.buyPrice'), value: moneyText(data.buyPrice) },
          {
            key: 'life',
            label: t('machinery.value.life'),
            value: t('machinery.value.lifeYears', { n: data.lifeYears }),
          },
          {
            key: 'yearly',
            label: t('machinery.value.yearly'),
            tip: t('machinery.value.note'),
            value: money((d) => d.yearly),
          },
          {
            key: 'accumulated',
            label: t('machinery.value.accumulated'),
            value: money((d) => d.accumulated),
          },
          {
            key: 'residual',
            label: t('machinery.value.residual'),
            value: money((d) => d.residual),
            strong: true,
          },
        ]}
      />
    </>
  );
}

/** P:2572: the 1280 history grid (≥ 820 px). */
const HISTORY_GRID = 'grid grid-cols-[96px_1.3fr_1.3fr_1fr_86px_72px] items-center gap-3';

/**
 * «İş tarixçəsi» (P:2564-2580, map §6): the sum line and the period chips, the 1280 table and the phone rows, «Daha …».
 * Rows and the sum are the server's; it asks the field-work read right too (403: said in the tab).
 */
function HistoryTab({
  machine,
  period,
  onPeriod,
}: {
  machine: Machine;
  period: HistoryPeriod;
  onPeriod: (period: HistoryPeriod) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const parcelLabel = useParcelLabel(machine.farmId);
  const term = useTerm(machine.farmId).level2;
  const history = useMachineHistory(machine.farmId, machine.id, period);
  const isForbidden = isApiError(history.error) && history.error.status === 403;
  const first = history.data?.pages[0]?.meta;
  const rows = history.data?.pages.flatMap((page) => page.items) ?? [];
  const rest = first ? first.total - rows.length : 0;

  const pick = (next: HistoryPeriod) => {
    if (next === period) return;
    // A period change starts at the first page (P:11258): an earlier read of that period is dropped, not shown paged.
    queryClient.removeQueries({
      queryKey: machineryKeys.history(machine.farmId, machine.id, next),
    });
    onPeriod(next);
  };
  const sumText = () => {
    if (!first) return '';
    const { sum } = first;
    return [
      t('machinery.history.sum', { done: sum.doneCount, hours: milli(sum.hoursMilli) }),
      ...(sum.fuelMilli > 0
        ? [t('machinery.history.sumFuel', { value: milli(sum.fuelMilli) })]
        : []),
      ...(sum.pendingCount > 0 ? [t('machinery.history.sumPending', { n: sum.pendingCount })] : []),
    ].join(' · ');
  };
  const place = (row: MachineWork) =>
    row.parcelId === null
      ? '—'
      : row.productName
        ? t('fieldWork.parcelName', {
            product: row.productName,
            label: parcelLabel({ position: row.parcelNo }),
          })
        : parcelLabel({ position: row.parcelNo });
  // This card is the row's implement: the tractor that pulled it (P:2573; on the phone too, Q704 a).
  const tractor = (row: MachineWork) =>
    row.machineId === machine.id ? null : t('machinery.history.tractor', { name: row.machineName });
  const hours = (row: MachineWork) =>
    row.status === 'PENDING' ? (
      <span className="font-bold text-warning">{t('machinery.history.pending')}</span>
    ) : row.machineHoursMilli === null ? (
      '—'
    ) : (
      <span className="text-[12.5px] font-bold">
        {t('machinery.row.hours', { value: milli(row.machineHoursMilli) })}
      </span>
    );
  const litres = (row: MachineWork) =>
    row.fuelMilli > 0 ? (
      <span className="font-semibold text-brand-700">
        {t('machinery.history.litres', { value: milli(row.fuelMilli) })}
      </span>
    ) : (
      '—'
    );

  return (
    <div className="flex flex-col gap-3 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink tabular-nums">{sumText()}</p>
        <div
          role="radiogroup"
          aria-label={t('machinery.history.period')}
          className="inline-flex overflow-hidden rounded-[9px] border border-border"
        >
          {HISTORY_PERIODS.map((item) => (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={period === item}
              onClick={() => pick(item)}
              className={cn(
                'min-h-9 cursor-pointer px-3 text-[12px] font-semibold',
                period === item ? 'bg-ink text-white' : 'bg-surface text-ink-2',
              )}
            >
              {t(`machinery.history.periods.${item}`)}
            </button>
          ))}
        </div>
      </div>
      {isForbidden && (
        <p className="px-[14px] py-3 text-[13px] text-muted">{t('machinery.history.noAccess')}</p>
      )}
      {history.isError && !isForbidden && (
        <ErrorState error={history.error} onRetry={() => void history.refetch()} />
      )}
      {!history.data && !history.isError && <ListSkeleton />}
      {history.data && rows.length === 0 && (
        <p className="rounded-[10px] border border-dashed border-border px-3 py-[18px] text-center text-[12.5px] text-muted">
          {t('machinery.history.empty')}
        </p>
      )}
      {rows.length > 0 && (
        <div className="overflow-hidden rounded-[10px] border border-border">
          <div
            role="table"
            aria-label={t('machinery.detailTabs.history')}
            className="hidden md:block"
          >
            <div
              role="row"
              className={cn(
                HISTORY_GRID,
                'bg-canvas px-[14px] py-[9px] text-[11px] font-bold tracking-[.04em] text-muted uppercase',
              )}
            >
              <span role="columnheader">{t('machinery.history.head.date')}</span>
              <span role="columnheader">{t('machinery.history.head.task')}</span>
              <span role="columnheader">{term}</span>
              <span role="columnheader">{t('machinery.history.head.driver')}</span>
              <span role="columnheader" className="text-end">
                {t('machinery.history.head.hours')}
              </span>
              <span role="columnheader" className="text-end">
                {t('machinery.history.head.fuel')}
              </span>
            </div>
            {rows.map((row) => (
              <div
                key={row.id}
                role="row"
                className={cn(
                  HISTORY_GRID,
                  'border-t border-divider px-[14px] py-2.5 text-[13px] text-ink',
                )}
              >
                <span role="cell">
                  {formatDate(row.workDate)}
                  <span className="block text-[11px] text-subtle">{row.docNo}</span>
                </span>
                <span role="cell">
                  {row.taskName}
                  {tractor(row) && (
                    <span className="block text-[11px] text-subtle">{tractor(row)}</span>
                  )}
                </span>
                <span role="cell" className="text-ink-2">
                  {place(row)}
                </span>
                <span role="cell" className="text-ink-2">
                  {row.driverName ?? '—'}
                </span>
                <span role="cell" className="text-end">
                  {hours(row)}
                </span>
                <span role="cell" className="text-end">
                  {litres(row)}
                </span>
              </div>
            ))}
          </div>
          <ul aria-label={t('machinery.detailTabs.history')} className="md:hidden">
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex justify-between gap-3 border-t border-divider px-[14px] py-2.5 first:border-t-0"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">{row.taskName}</p>
                  {tractor(row) && <p className="text-[11px] text-subtle">{tractor(row)}</p>}
                  <p className="text-[12px] text-ink-3">{place(row)}</p>
                  <p className="text-[11px] text-subtle">
                    {[formatDate(row.workDate), row.docNo, row.driverName ?? '—'].join(' · ')}
                  </p>
                </div>
                <div className="flex flex-none flex-col items-end text-[13px] text-ink">
                  <span>{hours(row)}</span>
                  <span>{litres(row)}</span>
                </div>
              </li>
            ))}
          </ul>
          {rest > 0 && (
            <button
              type="button"
              disabled={history.isFetchingNextPage}
              aria-busy={history.isFetchingNextPage || undefined}
              onClick={() => void history.fetchNextPage()}
              className="relative min-h-11 w-full cursor-pointer border-t border-divider bg-canvas text-[12.5px] font-semibold text-ink-2"
            >
              <LoadingLabel loading={history.isFetchingNextPage}>
                {t('machinery.history.more', { n: Math.min(HISTORY_PAGE, rest), rest })}
              </LoadingLabel>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ServiceTab({ machine }: { machine: Machine }) {
  const { t } = useTranslation();
  const services = useMachineServices(machine.farmId, machine.id, true);
  if (services.isError)
    return <ErrorState error={services.error} onRetry={() => void services.refetch()} />;
  if (!services.data) return <ListSkeleton />;
  if (services.data.length === 0)
    return <p className="px-[14px] py-3 text-[13px] text-muted">{t('machinery.service.empty')}</p>;
  const head = 'px-[14px] py-2 text-start text-[11px] font-bold uppercase text-muted';
  const hoursText = (value: number | null) =>
    value === null ? '—' : t('machinery.row.hours', { value: milli(value) });
  return (
    <div className="overflow-x-auto">
      {/* The backend's order: newest day first, then newest written (machine-service.repo.ts:44-48). */}
      <table className="w-full border-collapse">
        <thead className="bg-canvas">
          <tr>
            <th className={head}>{t('machinery.service.date')}</th>
            <th className={head}>{t('machinery.service.note')}</th>
            <th className={head}>{t('machinery.service.atHours')}</th>
            <th className={head}>{t('machinery.service.next')}</th>
          </tr>
        </thead>
        <tbody>
          {services.data.map((line) => (
            <tr key={line.id} className="border-t border-divider">
              <td className="px-[14px] py-2.5 text-[13px] text-ink">
                {formatDate(line.serviceOn)}
              </td>
              <td className="px-[14px] py-2.5 text-[13px] text-ink-2">{line.note}</td>
              <td className="px-[14px] py-2.5 text-[12.5px] text-ink-3">
                {hoursText(line.atHoursMilli)}
              </td>
              <td className="px-[14px] py-2.5 text-[12.5px]">
                {line.nextServiceMilli === null ? (
                  '—'
                ) : (
                  <span className="font-bold text-brand-700">
                    {hoursText(line.nextServiceMilli)}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
