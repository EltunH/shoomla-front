import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useParcelLabel, useProductName } from '@/features/land';
import { distinctVarietyIds, useActiveParcels, usePlantingsByParcel } from '@/features/plantings';
import {
  useEmployeesQuery,
  useTaskTypesQuery,
  useWorkerCategoriesQuery,
} from '../api/useFieldWorkQueries';
import type { WorkEntry } from '../types';

/**
 * Catalogues and names the field-work screens join by id: task types, worker categories, monthly staff, parcels,
 * planted varieties. Joining and labelling only - no arithmetic.
 */
export function useFieldWorkLookups(farmId: string) {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const parcelLabel = useParcelLabel();
  const productName = useProductName(farmId);
  const taskTypes = useTaskTypesQuery(farmId);
  const categories = useWorkerCategoriesQuery(farmId);
  const employees = useEmployeesQuery(farmId);
  const parcels = useActiveParcels(farmId);
  const plantings = usePlantingsByParcel(farmId);

  const parcelName = (parcelId: string, parcelNo: number | null = null) => {
    const parcel = parcels.parcels.find((item) => item.id === parcelId);
    // An archived parcel is no longer in the active list: the line keeps its position snapshot (PF F-r).
    if (!parcel) return parcelLabel({ position: parcelNo });
    return t('fieldWork.parcelName', {
      product: productName(parcel.productId),
      label: parcelLabel(parcel),
    });
  };
  const taskType = (id: string) => taskTypes.data?.find((item) => item.id === id);
  const employeeList = (employees.data ?? []).filter((item) => item.active);
  /**
   * «Məsul şəxs», «Tapşırıq verən», «Ödəyən»: the signed-in user first, then the farm's staff (P:13813). `canPayOut`:
   * may pay out of the kassa (R-53, AN-91); the signed-in user always stays a payer like the prototype (P:15231).
   */
  const people = [
    { id: me.id, name: me.name, isMe: true, canPayOut: true },
    ...employeeList.map((item) => ({
      id: item.id,
      name: item.name,
      isMe: false,
      canPayOut: item.canPayOut !== false,
    })),
  ];
  const personName = (id: string | null) =>
    id ? (people.find((person) => person.id === id)?.name ?? '—') : '—';
  const categoryName = (id: string) => categories.data?.find((item) => item.id === id)?.name ?? '—';
  /** Varieties planted on the parcel (the only ones a line or a harvest split may name, S6:74). */
  const plantedVarieties = (parcelId: string) =>
    distinctVarietyIds(plantings.plantingsOf(parcelId));
  /** «Həmyəlidən gələnlər 4 nəfər, Elşən Quliyev»: the brigade as the journal names it. */
  const crewText = (entry: Pick<WorkEntry, 'crew' | 'staffIds'>) =>
    [
      ...entry.crew.map((line) =>
        t('fieldWork.crewLine', { name: categoryName(line.categoryId), count: line.headcount }),
      ),
      ...entry.staffIds.map((id) => personName(id)),
    ].join(', ');

  const queries = [taskTypes, categories, employees];
  return {
    me,
    taskTypes: (taskTypes.data ?? []).filter((item) => item.active),
    categories: (categories.data ?? []).filter((item) => item.active && item.kind === 'DAILY'),
    employees: employeeList,
    /** «Sürücü» options: active staff marked as drivers (P:13971, AN-63). */
    drivers: employeeList.filter((item) => item.isDriver),
    parcels: parcels.parcels,
    /** The lake that irrigates the parcel (parcel `lakeId`, PL:34): the water fact's default lake. */
    servingLakeId: (parcelId: string) =>
      parcels.parcels.find((item) => item.id === parcelId)?.lakeId ?? null,
    people,
    taskType,
    taskName: (id: string) => taskType(id)?.name ?? '—',
    category: (id: string) => categories.data?.find((item) => item.id === id),
    categoryName,
    personName,
    parcelName,
    plantedVarieties,
    varietyName: plantings.varietyName,
    crewText,
    isPending: queries.some((query) => query.isPending) || parcels.isPending || plantings.isPending,
    error: queries.find((query) => query.isError)?.error ?? parcels.error ?? plantings.error,
    retry: () => {
      for (const query of queries) if (query.isError) void query.refetch();
      if (parcels.isError) void parcels.refetch();
      plantings.retry();
    },
  };
}

export type FieldWorkLookups = ReturnType<typeof useFieldWorkLookups>;
