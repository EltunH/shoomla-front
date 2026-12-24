import { ChevronDown, Tractor, Wrench } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { FarmSummary } from '@/features/auth';
import { useEmployeesQuery } from '@/features/field-work';
import { formatMoney, formatUpTo } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Button, ErrorState, ListSkeleton } from '@/shared/ui';
import { useMachineList, useMachineTypeLabel } from '../api/useMachineryQueries';
import { CLASS_OF, type Machine, type MachineClass, type MachineTab } from '../schemas';
import { MachineCard } from './MachineCard';

type Props = {
  tab: MachineTab;
  farmIds: readonly string[];
  farms: readonly FarmSummary[];
  counts: Record<MachineClass, number | null>;
  canWrite: boolean;
  /** The empty box's add button opens the add modal (TX4). */
  onAdd: () => void;
  openId: string | null;
  onToggle: (id: string) => void;
  /** The opened card's props (TX2): the page-wide detail tab and the close a deleted card asks for. */
  card: Omit<ComponentProps<typeof MachineCard>, 'machine' | 'canWrite'>;
};

/** The open tab's machines (P:2529-2550, map §5): the empty boxes, the list rows; the backend's order. */
export function MachineList({
  tab,
  farmIds,
  farms,
  counts,
  canWrite,
  onAdd,
  openId,
  onToggle,
  card,
}: Props) {
  const { t } = useTranslation();
  const machineClass = CLASS_OF[tab];
  const list = useMachineList(farmIds, machineClass);
  const typeLabel = useMachineTypeLabel(farmIds);
  const other = counts[machineClass === 'IMPLEMENT' ? 'SELF_PROPELLED' : 'IMPLEMENT'];

  if (list.isError) return <ErrorState error={list.error} onRetry={list.refetch} />;
  if (!list.data || (list.data.length === 0 && other === null)) return <ListSkeleton />;
  if (list.data.length === 0 && other === 0) {
    // `mxEmpty` (P:2529-2536): the orchard has no machine of any class.
    return (
      <div className="rounded-[14px] border border-dashed border-[#cbd5e1] bg-surface p-[34px] text-center">
        <Tractor aria-hidden className="mx-auto size-[34px] text-subtle" />
        <p className="mt-2.5 text-[15px] font-bold text-ink">{t('machinery.empty.title')}</p>
        <p className="mt-[5px] text-[12.5px] leading-normal text-muted">
          {t('machinery.empty.text')}
        </p>
        {canWrite && (
          // `mxCanAdd` (P:2533): the add modal (TX4).
          <Button className="mt-[14px] px-[18px] py-2.5 text-control" onClick={onAdd}>
            {t(`machinery.emptyAdd.${tab}`)}
          </Button>
        )}
      </div>
    );
  }
  if (list.data.length === 0) {
    // P:2537: the orchard has machines, none of this class.
    return (
      <p className="rounded-[14px] border border-dashed border-[#cbd5e1] bg-surface p-[22px] text-center text-[13px] text-muted">
        {t(`machinery.emptyTab.${tab}`)}
      </p>
    );
  }
  const farmName = (id: string) => farms.find((farm) => farm.id === id)?.name ?? '';
  return (
    <ul className="overflow-hidden rounded-[14px] border border-border bg-surface">
      {list.data.map((machine) => (
        <MachineRow
          key={machine.id}
          machine={machine}
          farmName={farmName(machine.farmId)}
          typeName={typeLabel(machine.typeId)}
          isOpen={openId === machine.id}
          onToggle={() => onToggle(machine.id)}
        >
          {openId === machine.id && <MachineCard machine={machine} canWrite={canWrite} {...card} />}
        </MachineRow>
      ))}
    </ul>
  );
}

function Figure({ label, value }: { label: string; value: ReactNode }) {
  return (
    <span className="min-w-[92px]">
      <span className="block text-[10.5px] font-semibold text-muted">{label}</span>
      {value}
    </span>
  );
}

const figureValue = 'block text-[13px] font-bold tabular-nums';
/** Hours × 1000 as «3 208,5» (prototype S1): the backend's thousandths, no trailing zeros. */
const hours = (milli: number) => formatUpTo(milli / 1000, 2);

function MachineRow({
  machine,
  farmName,
  typeName,
  isOpen,
  onToggle,
  children,
}: {
  machine: Machine;
  farmName: string;
  typeName: string | null;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const employees = useEmployeesQuery(machine.farmId);
  const driver = employees.data?.find((person) => person.id === machine.driverId)?.name;
  const { figures } = machine;
  const self = machine.machineClass === 'SELF_PROPELLED';
  // P:11102 «{nov ∨ 'Texnika'}[ {model}] · {orchard}[ · {driver}]»; a type not read names «Texnika» (TX1-49, AN-370).
  const kind = [typeName ?? t('machinery.row.fallbackType'), machine.model]
    .filter(Boolean)
    .join(' ');
  const sub = [kind, farmName, driver].filter(Boolean).join(' · ');
  const target = self ? machine.nextServiceMilli : null;

  return (
    <li className="border-t border-[#f1f5f9] first:border-t-0">
      {/* The prototype's head is a `div` (P:2541): the app's head is a button so the keyboard reaches a card. */}
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? `machine-card-${machine.id}` : undefined}
        onClick={onToggle}
        className="flex min-h-11 w-full cursor-pointer flex-wrap items-center gap-3 px-4 py-3 text-start focus-visible:-outline-offset-2"
      >
        <span className="flex size-[34px] flex-none items-center justify-center rounded-control bg-brand-50">
          <Tractor aria-hidden className="size-[18px] text-brand-600" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-[7px]">
            <span className="text-[14px] font-bold text-ink">{machine.name}</span>
            {figures.serviceDue && (
              <span className="inline-flex items-center gap-1 rounded-[6px] border border-warning-border bg-warning-tint px-[7px] py-px text-[10px] font-bold text-warning-strong">
                <Wrench aria-hidden className="size-2.5" />
                {t('machinery.row.due')}
              </span>
            )}
          </span>
          <span className="mt-px block text-[11.5px] text-muted">{sub}</span>
        </span>
        <span className="flex flex-wrap gap-4">
          {self ? (
            <Figure
              label={t('machinery.row.motorHours')}
              value={
                <span className={cn(figureValue, 'text-ink')}>
                  {t('machinery.row.hours', { value: hours(figures.counterMilli ?? 0) })}
                </span>
              }
            />
          ) : (
            <Figure
              label={t('machinery.row.repair')}
              value={
                <span className={cn(figureValue, 'text-ink')}>
                  {figures.repairValue === undefined ? '—' : formatMoney(figures.repairValue)}
                </span>
              }
            />
          )}
          <Figure
            label={t('machinery.row.nextService')}
            value={
              target === null ? (
                <span className={cn(figureValue, 'text-ink-2')}>{t('machinery.row.noTarget')}</span>
              ) : (
                <span
                  className={cn(figureValue, figures.serviceDue ? 'text-warning' : 'text-ink-2')}
                >
                  {t(figures.serviceDue ? 'machinery.row.dueHours' : 'machinery.row.hours', {
                    value: hours(target),
                  })}
                </span>
              )
            }
          />
          {self ? (
            <Figure
              label={t('machinery.row.costPerHour')}
              value={
                <span className={cn(figureValue, 'text-brand-700')}>
                  {figures.costPerHour == null
                    ? '—'
                    : t('machinery.row.perHour', { value: formatMoney(figures.costPerHour) })}
                </span>
              }
            />
          ) : (
            <Figure
              label={t('machinery.row.residual')}
              value={
                <span className={cn(figureValue, 'text-brand-700')}>
                  {figures.depreciation ? formatMoney(figures.depreciation.residual) : '—'}
                </span>
              }
            />
          )}
        </span>
        {/* P:2548: the chevron does not turn when the card is open. */}
        <ChevronDown aria-hidden className="size-4 flex-none text-subtle" />
      </button>
      {children}
    </li>
  );
}
