import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { MILLI, toScaled, useEmployeesQuery } from '@/features/field-work';
import {
  allParcelsQueryOptions,
  useParcelLabel,
  useProductName,
  type Parcel,
} from '@/features/land';
import { partyNamesQuery } from '@/features/registry';
import { formatMoney, formatNumber } from '@/shared/lib/format';
import { machineryApi, machineryKeys } from '../api/machineryApi';
import { useMachineRegister } from '../api/useMachineryQueries';
import type { FuelMove } from '../fuelSchemas';

/** Litres × 1000 → «72,5» (the app's number format, TX6-12). */
export const litres = (milli: number) => formatNumber(milli / 1000);

/** Typed litres as the API's milli (TX8 forms), null when not a positive decimal. */
export function litresMilliOf(value: string) {
  const trimmed = value.trim();
  if (!/^\d+([.,]\d+)?$/.test(trimmed)) return null;
  const result = toScaled(trimmed, MILLI);
  return result > 0 ? result : null;
}

/** «{product} bağı · 1-ci kvartal» (P:11368, the other screens' kvartal label, e.g. `useParcelPlace`). */
export function useKvartalLabel(farmId: string) {
  const { t } = useTranslation();
  const parcelLabel = useParcelLabel(farmId);
  const productName = useProductName(farmId);
  return (parcel: Pick<Parcel, 'position' | 'productId' | 'productName'>) =>
    t('machinery.fuel.parcel', {
      product: productName(parcel.productId, parcel.productName),
      label: parcelLabel(parcel),
    });
}

/**
 * The names a movement points at, read from the orchard's own lists (cached per orchard): machines (a deleted one by its
 * card, TX5-33), employees, parties (switched-off ones too), parcels of both statuses. A name not read is null.
 */
export function useMoveNames(move: FuelMove) {
  const { farmId, machineId, parcelId } = move;
  const machines = useMachineRegister([farmId], null).data;
  const listed = machineId ? machines?.find((machine) => machine.id === machineId) : undefined;
  // A machine gone from the register (soft delete, M-5) keeps its card readable.
  const card = useQuery({
    queryKey: machineryKeys.detail(farmId, machineId ?? ''),
    queryFn: ({ signal }) => machineryApi.detail(farmId, machineId ?? '', signal),
    enabled: machineId !== null && machines !== undefined && listed === undefined,
  });
  const employees = useEmployeesQuery(farmId).data;
  const parties = useQuery(partyNamesQuery(farmId)).data;
  const parcels = useQuery({ ...allParcelsQueryOptions(farmId, 'ACTIVE'), select: undefined }).data;
  const parcelLabel = useKvartalLabel(farmId);
  const employee = (id: string | null) =>
    (id && employees?.find((item) => item.id === id)?.name) || null;
  const parcel = parcelId ? parcels?.find((item) => item.id === parcelId) : undefined;
  return {
    machine: listed?.name ?? card.data?.name ?? null,
    party: (move.partyId && parties?.find((item) => item.id === move.partyId)?.name) || null,
    parcel: parcel ? parcelLabel(parcel) : null,
    employee,
  };
}

export type MoveNames = ReturnType<typeof useMoveNames>;

/** The count's difference as served: `+batchMilli` (surplus) or `−takenMilli` (shortfall), «0» when equal. */
export function countDiff(move: FuelMove) {
  if (move.takenMilli > 0) return `-${litres(move.takenMilli)}`;
  if ((move.batchMilli ?? 0) > 0) return `+${litres(move.batchMilli ?? 0)}`;
  return '0';
}

/** The journal row's detail text per kind (P:11304-11307). */
export function moveText(t: TFunction, move: FuelMove, names: MoveNames) {
  const qty = litres(move.litresMilli ?? 0);
  if (move.kind === 'PURCHASE') {
    const head = t('machinery.fuel.text.purchase', {
      litres: qty,
      price: formatMoney(move.unitPrice ?? 0),
      amount: formatMoney(move.amount ?? 0),
    });
    return [head, names.party].filter(Boolean).join(' · ');
  }
  if (move.kind === 'ISSUE') {
    const to =
      move.target === 'EXTERNAL'
        ? t('machinery.fuel.text.external', { party: names.party ?? '—' })
        : move.target === 'MACHINE'
          ? (names.machine ?? '—')
          : (move.objectName ?? t('machinery.fuel.text.object'));
    const driver = names.employee(move.driverId);
    return [
      t('machinery.fuel.text.issue', { litres: qty, to }),
      driver && t('machinery.fuel.text.driver', { name: driver }),
      move.takenValue > 0 && t('machinery.fuel.text.fifo', { value: formatMoney(move.takenValue) }),
      move.workEntryId && t('machinery.fuel.text.viaEntry'),
      names.parcel,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (move.kind === 'RETURN') {
    return t('machinery.fuel.text.return', { litres: qty, party: names.party ?? '—' });
  }
  return [
    t('machinery.fuel.text.count', {
      counted: litres(move.countedMilli ?? 0),
      expected: litres(move.expectedMilli ?? 0),
      diff: countDiff(move),
    }),
    move.takenValue > 0 && t('machinery.fuel.text.loss', { value: formatMoney(move.takenValue) }),
    move.reason,
  ]
    .filter(Boolean)
    .join(' · ');
}
