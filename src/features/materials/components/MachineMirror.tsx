import { ChevronRight, Tractor } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useSelectedFarm } from '@/features/farm-scope';
import { useMachineRegister, useMachineTypeLabel } from '@/features/machinery';
import { cn } from '@/shared/lib/cn';
import { MODULE_PATHS } from '@/shared/config/routes';
import { ErrorState, InfoTip, ListSkeleton } from '@/shared/ui';
import type { MachineClass } from '../types';

/**
 * «Reyestrə güzgü» (P:2921-2938, P:11125-11133, map `Materials Stock Logic.md` §6): the machines of one kind in the farm
 * scope, read from the machinery register per orchard (`GET /v1/machines?farmId&machineClass`, TX1; AN-176 closed); the
 * type by its label, the orchard by name. Not stock: a row opens the machinery view, no machine picked.
 */
export function MachineMirror({
  farmId,
  machineClass,
}: {
  farmId: string | null;
  machineClass: MachineClass;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const { farms } = useSelectedFarm();
  const farmIds = farmId ? [farmId] : farms.map((farm) => farm.id);
  const machines = useMachineRegister(farmIds, machineClass);
  const typeLabel = useMachineTypeLabel(farmIds);
  const farmName = (id: string) => farms.find((farm) => farm.id === id)?.name;
  const rows = machines.data ?? [];

  return (
    <section
      aria-labelledby={titleId}
      className="mb-4 overflow-hidden rounded-card border border-border bg-surface"
    >
      <div className="flex items-center gap-[10px] border-b border-divider bg-warning-tint px-[18px] py-[13px]">
        <Tractor aria-hidden className="size-[17px] flex-none text-warning" />
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <h2 id={titleId} className="text-input font-bold text-ink">
            {t(`materials.stock.categories.${machineClass}.label`)}
          </h2>
          {/* LT (owner 2026-12-20): the mirror rule sits in the «i». */}
          <InfoTip>{t('materials.stock.mirror.subtitle')}</InfoTip>
        </div>
      </div>
      {machines.isError ? (
        <div className="p-4">
          <ErrorState error={machines.error} onRetry={machines.refetch} />
        </div>
      ) : !machines.data ? (
        <div className="p-4">
          <ListSkeleton rows={2} />
        </div>
      ) : rows.length === 0 ? (
        <p className="p-[22px] text-center text-compact text-muted">
          {t('materials.stock.mirror.empty')}
        </p>
      ) : (
        rows.map((machine) => (
          <Link
            key={machine.id}
            to={MODULE_PATHS.machinery}
            // The card clips overflow: the focus ring goes inside the row (gate B10b G-4).
            className="flex items-center gap-3 border-t border-divider px-[18px] py-[13px] hover:bg-canvas focus-visible:-outline-offset-2"
          >
            <span className="flex size-[34px] flex-none items-center justify-center rounded-control bg-brand-50">
              <Tractor aria-hidden className="size-[17px] text-brand-600" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-[7px]">
                <span className="text-control font-semibold text-ink">{machine.name}</span>
                <span
                  className={cn(
                    'inline-flex flex-none items-center gap-1 rounded-full px-[9px] py-0.5 text-caption font-bold',
                    machine.machineClass === 'IMPLEMENT'
                      ? 'bg-warning-soft text-warning-strong'
                      : 'bg-brand-100 text-brand-700',
                  )}
                >
                  {t(`materials.stock.mirror.kinds.${machine.machineClass}`)}
                </span>
              </span>
              <span className="block text-[11px] text-subtle">
                {[typeLabel(machine.typeId), machine.model, farmName(machine.farmId)]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
            <span className="inline-flex flex-none items-center gap-[5px] text-badge font-semibold text-info">
              {t('materials.stock.mirror.open')}
              <ChevronRight aria-hidden className="size-[14px]" />
            </span>
          </Link>
        ))
      )}
    </section>
  );
}
