import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useParcelLabel, useProductName } from '@/features/land';
import { distinctVarietyIds, useActiveParcels, usePlantingsByParcel } from '@/features/plantings';
import {
  useEmployeesQuery,
  useTaskTypesQuery,
  useWorkerCategoriesQuery,
} from '../api/useFieldWorkQueries';

/**
 * Catalogues and names the field-work screens join by id: task types, worker categories, monthly staff, parcels,
 * planted varieties. Joining and labelling only - no arithmetic.
 */
export function useFieldWorkLookups(farmId: string) {
  const { t } = useTranslation();
  const me = useCurrentUser();
  // The orchard's own term («kvartal», «parsel»): under «Bütün bağlar» each row names its kvartal its way (FW-01 G-1).
  const parcelLabel = useParcelLabel(farmId);
  const productName = useProductName(farmId);
  const taskTypes = useTaskTypesQuery(farmId);
  const categories = useWorkerCategoriesQuery(farmId);
  const employees = useEmployeesQuery(farmId);
  const parcels = useActiveParcels(farmId);
  const plantings = usePlantingsByParcel(farmId);

  const parcelName = (parcelId: string | null, parcelNo: number | null = null) => {
    // An imported line without a kvartal (owner Q173 a, AN-201).
    if (parcelId === null) return '—';
    const parcel = parcels.parcels.find((item) => item.id === parcelId);
    // An archived parcel is no longer in the active list: the line keeps its position snapshot (PF F-r).
    if (!parcel) return parcelLabel({ position: parcelNo });
    return t('fieldWork.parcelName', {
      product: productName(parcel.productId, parcel.productName),
      label: parcelLabel(parcel),
    });
  };
  /** The product of the kvartal as the lists name it; `stored` (the backend's name) when the kvartal is not listed. */
  const parcelProductName = (parcelId: string | null, stored: string) => {
    const parcel = parcels.parcels.find((item) => item.id === parcelId);
    return parcel ? productName(parcel.productId, stored) : stored;
  };
  const taskType = (id: string) => taskTypes.data?.find((item) => item.id === id);
  /**
   * The line's task name: as written (R-25, owner Q249 a; the mock's BR-43 extra), but by its label when that is
   * the English name the backend keeps a base row with (BR-24); else the task types list, else «—» for a task deleted
   * since (BW8e E1-17 pattern).
   */
  const taskName = (entry: { taskTypeId: string; taskName: string | null }) => {
    const type = taskType(entry.taskTypeId);
    return type && entry.taskName === type.storedName
      ? type.name
      : (entry.taskName ?? type?.name ?? '—');
  };
  /**
   * The line's unit as stored (the rules compare it, never a label): its task's, or the one stored on the line once the
   * task was deleted (AN-280).
   */
  const taskUnit = (entry: { taskTypeId: string; taskUnit: string | null }) => {
    const type = taskType(entry.taskTypeId);
    return type ? type.unit : entry.taskUnit;
  };
  /** The line's unit as shown: its task's unit label (BW8b4), or the text stored on the line (D-1, until BW8g). */
  const taskUnitLabel = (entry: { taskTypeId: string; taskUnit: string | null }) => {
    const type = taskType(entry.taskTypeId);
    return type ? type.unitLabel : entry.taskUnit;
  };
  const employeeList = (employees.data ?? []).filter((item) => item.active);
  /** «Məsul şəxs», «Tapşırıq verən», «Ödəyən»: the signed-in user first, then the farm's staff (P:13813). */
  // In a support session «me» is the platform administrator: no user of the customer, so the backend refuses the id as a
  // responsible person (3.6.5-responsible); one of the staff is picked.
  const isSupport = me.platformSession != null;
  const people = [
    ...(isSupport ? [] : [{ id: me.id, name: me.name, isMe: true }]),
    ...employeeList.map((item) => ({ id: item.id, name: item.name, isMe: false })),
  ];
  // A record names its rows itself (R-25, owner Q450 a, AN-280): a deleted row is no longer listed. A record without
  // the name falls back to the list, which keeps switched-off rows (the pickers read `active`).
  /**
   * «Məsul şəxs» (openapi `responsible`): the name the line keeps (the mock's AN-299 extra), an employee from the
   * staff list, the signed-in user by id; another user «—» (no user-name read, AN-299); none = null.
   */
  const responsibleName = (entry: {
    responsibleId: string | null;
    responsibleKind: 'USER' | 'EMPLOYEE' | null;
    responsibleName: string | null;
  }) => {
    if (entry.responsibleId === null) return null;
    if (entry.responsibleName) return entry.responsibleName;
    if (entry.responsibleKind === 'USER') return entry.responsibleId === me.id ? me.name : '—';
    return employees.data?.find((person) => person.id === entry.responsibleId)?.name ?? '—';
  };
  const personName = (id: string | null, names?: Record<string, string>) =>
    id
      ? (names?.[id] ??
        people.find((person) => person.id === id)?.name ??
        employees.data?.find((person) => person.id === id)?.name ??
        '—')
      : '—';
  const categoryName = (id: string, names?: Record<string, string>) =>
    names?.[id] ?? categories.data?.find((item) => item.id === id)?.name ?? '—';
  /** Varieties planted on the parcel (the only ones a line or a harvest split may name, S6:74). */
  const plantedVarieties = (parcelId: string | null) =>
    parcelId === null ? [] : distinctVarietyIds(plantings.plantingsOf(parcelId));

  const queries = [taskTypes, categories, employees];
  return {
    me,
    taskTypes: (taskTypes.data ?? []).filter((item) => item.active),
    categories: (categories.data ?? []).filter((item) => item.active && item.payType === 'DAILY'),
    employees: employeeList,
    /** «Sürücü» options: active staff marked as drivers (P:13971, AN-63). */
    drivers: employeeList.filter((item) => item.isDriver),
    parcels: parcels.parcels,
    /** The lake that irrigates the parcel (parcel `lakeId`, PL:34): the water fact's default lake. */
    servingLakeId: (parcelId: string | null) =>
      parcels.parcels.find((item) => item.id === parcelId)?.lakeId ?? null,
    people,
    /** The plan form's first «Məsul şəxs»; '' in a support session: a person must be picked. */
    defaultPersonId: isSupport ? '' : me.id,
    taskType,
    taskName,
    taskUnit,
    taskUnitLabel,
    category: (id: string) => categories.data?.find((item) => item.id === id),
    /** A staff card by id, switched-off ones too (the tabel names its rows by it, G5-13). */
    employee: (id: string) => employees.data?.find((person) => person.id === id),
    categoryName,
    personName,
    responsibleName,
    parcelName,
    parcelProductName,
    plantedVarieties,
    varietyName: plantings.varietyName,
    isPending: queries.some((query) => query.isPending) || parcels.isPending || plantings.isPending,
    refetchEmployees: () => void employees.refetch(),
    error: queries.find((query) => query.isError)?.error ?? parcels.error ?? plantings.error,
    retry: () => {
      for (const query of queries) if (query.isError) void query.refetch();
      if (parcels.isError) void parcels.refetch();
      plantings.retry();
    },
  };
}

export type FieldWorkLookups = ReturnType<typeof useFieldWorkLookups>;
