import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useEmployeesQuery, useTaskTypesQuery } from '@/features/field-work';
import { lakesQueryOptions, useParcelLabel, useProductName } from '@/features/land';
import { useActiveParcels } from '@/features/plantings';

/**
 * The names one farm's journal rows and the log dialog join by id: kvartals, lakes (archived ones too: a row keeps its
 * lake's name), task types, people. Joining and labelling only. Called per row under «Bütün bağlar» (each row its own
 * farm); the reads are shared through the query cache.
 */
export function useFarmLookups(farmId: string) {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const parcelLabel = useParcelLabel(farmId);
  const productName = useProductName(farmId);
  const parcels = useActiveParcels(farmId);
  const lakes = useQuery(lakesQueryOptions(farmId));
  const taskTypes = useTaskTypesQuery(farmId);
  const employees = useEmployeesQuery(farmId);

  /** «Alma bağı · 1-ci kvartal»; a kvartal no longer active keeps its number (PF F-r). */
  const parcelName = (parcelId: string, parcelNo: number | null) => {
    const parcel = parcels.parcels.find((item) => item.id === parcelId);
    if (!parcel) return parcelLabel({ position: parcelNo });
    return t('fieldWork.parcelName', {
      product: productName(parcel.productId, parcel.productName),
      label: parcelLabel(parcel),
    });
  };
  /**
   * The signed-in user and the farm's staff by id; else the name the row keeps (a deleted person, AN-325, Q463 b);
   * another user «—» (no user-name read, AN-299).
   */
  const personName = (userId: string | null, employeeId: string | null, stored?: string | null) => {
    if (userId !== null) return userId === me.id ? me.name : stored || '—';
    return employees.data?.find((person) => person.id === employeeId)?.name ?? (stored || '—');
  };
  return {
    me,
    parcels: parcels.parcels,
    parcelName,
    productName,
    activeLakes: (lakes.data ?? []).filter((lake) => lake.active),
    lakes: lakes.data ?? [],
    lakeName: (lakeId: string) => lakes.data?.find((lake) => lake.id === lakeId)?.name ?? '—',
    taskName: (taskTypeId: string | null, stored?: string | null) =>
      taskTypes.data?.find((type) => type.id === taskTypeId)?.name ?? (stored || '—'),
    employees: (employees.data ?? []).filter((person) => person.active),
    personName,
  };
}

export type FarmLookups = ReturnType<typeof useFarmLookups>;
