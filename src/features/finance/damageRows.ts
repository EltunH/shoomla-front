import { useQueries, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { termsOf, useFarmSettingsList } from '@/features/farm-scope';
import { allParcelsQueryOptions, parcelLabelOf, productsQueryOptions } from '@/features/land';
import { useMachineRegister } from '@/features/machinery';
import { useStockQuery, useTaraTypesQuery } from '@/features/materials';
import { useVarietyNames } from '@/features/plantings';
import {
  catalogKeys,
  lossReasonName,
  productName,
  readUnits,
  unitShort,
} from '@/features/registry';
import type { DamageJournalRow, WriteOffRow } from './types';

/** «HH:MM» of a stored instant, local. */
const timeOf = (iso: string) => new Date(iso).toTimeString().slice(0, 5);

/**
 * The Ziyan rows as the journal shows them (D-j3): the backend row carries ids only, the texts come from the catalogues
 * of the scope (sorts, kvartals with their orchard's term, products, store materials, machines, tara types, units); a
 * list is read only when a row names it, and an id no list holds is «—». A system loss reason by its key (D16, R-b).
 */
export function useWriteOffRows(farmId: string | null, rows: readonly DamageJournalRow[]) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const farmIds = farmId ? [farmId] : farms.map((farm) => farm.id);
  const needs = (key: keyof DamageJournalRow) => rows.some((row) => row[key] !== null);
  const settings = useFarmSettingsList(farmIds);
  const varietyName = useVarietyNames(needs('varietyId') ? farmIds : []);
  // One read per orchard, both statuses (an archived kvartal's row keeps its name).
  const parcelLists = useQueries({
    queries: (needs('parcelId') ? farmIds : []).map((id) => {
      const { select: _active, ...all } = allParcelsQueryOptions(id, 'ACTIVE');
      return all;
    }),
  });
  const productLists = useQueries({
    queries: (needs('parcelId') || needs('productId') ? farmIds : []).map(productsQueryOptions),
  });
  const stock = useStockQuery(farmId, needs('materialId'));
  const machines = useMachineRegister(farmIds, null, needs('machineId'));
  const taraTypes = useTaraTypesQuery(farmId, needs('taraTypeId'));
  const units = useQuery({
    queryKey: catalogKeys.list('units', null),
    queryFn: ({ signal }) => readUnits(signal),
    enabled: needs('unitId'),
  });

  const parcels = parcelLists.flatMap((list) => list.data ?? []);
  const products = productLists.flatMap((list) => list.data?.items ?? []);
  const productText = (id: string | null, stored?: string | null) => {
    const product = products.find((item) => item.id === id);
    return product ? productName(product, t) : (stored ?? '—');
  };
  const termsFor = (id: string | null) =>
    termsOf(settings?.[Math.max(0, farmIds.indexOf(id ?? ''))], t);
  const parcelOf = (id: string | null) => parcels.find((item) => item.id === id);
  const parcelText = (id: string | null) => {
    const parcel = parcelOf(id);
    if (!parcel) return '—';
    return t('fieldWork.parcelName', {
      product: productText(parcel.productId, parcel.productName),
      label: parcelLabelOf(t, termsFor(parcel.farmId).level2)(parcel),
    });
  };
  const material = (id: string | null) => stock.data?.find((item) => item.materialId === id);
  const unitText = (id: string | null) => {
    const unit = units.data?.find((item) => item.id === id);
    return unit ? unitShort(unit, t) : null;
  };

  return (row: DamageJournalRow): WriteOffRow => {
    const parcel = parcelOf(row.parcelId);
    const where = row.parcelId ? parcelText(row.parcelId) : null;
    const tara = taraTypes.data?.find((item) => item.id === row.taraTypeId);
    const named =
      row.source === 'TREE_LOSS'
        ? null
        : row.materialId
          ? (material(row.materialId)?.materialName ?? '—')
          : row.machineId
            ? (machines.data?.find((item) => item.id === row.machineId)?.name ?? '—')
            : null;
    const object = (() => {
      if (row.source === 'TREE_LOSS') {
        const span =
          row.fromRow === null
            ? null
            : t('finance.writeOffs.rowSpan', {
                rows:
                  row.toRow !== null && row.toRow > row.fromRow
                    ? `${String(row.fromRow)}–${String(row.toRow)}`
                    : String(row.fromRow),
              });
        return [`${row.varietyId ? varietyName(row.varietyId) : '—'} — ${where ?? '—'}`, span]
          .filter(Boolean)
          .join(' · ');
      }
      if (row.source === 'TARA_LOSS' || row.source === 'TARA_COUNT') {
        return t(`finance.writeOffs.taraObject.${row.source}`, { type: tara?.name ?? '—' });
      }
      if (row.source === 'SEASON_NO_HARVEST') {
        return t('finance.writeOffs.seasonObject', { product: productText(row.productId) });
      }
      const base = named ?? row.description ?? '—';
      return where ? `${base} — ${where}` : base;
    })();
    const unit =
      unitText(row.unitId) ??
      (row.materialId ? (material(row.materialId)?.unit ?? null) : (tara?.unit ?? null));
    // A disposal with no store material is a loss from a kvartal's field (the pending BR-41 route).
    const isField = row.source === 'DISPOSAL' && row.materialId === null && where !== null;
    // A lot remainder is a record by hand in the prototype (`userZiyan`, P:12448): its time and × (P:13734, P:13760).
    const byHand = row.source === 'MANUAL' || row.source === 'LOT_REMAINDER';
    return {
      id: row.id,
      source: row.source,
      category: row.category,
      businessDate: row.businessDate,
      time:
        byHand || row.source === 'TARA_LOSS' || row.source === 'TARA_COUNT'
          ? timeOf(row.createdAt)
          : null,
      farmId: farmId ?? parcel?.farmId ?? null,
      object,
      description: named !== null && row.description !== named ? row.description : null,
      reason: row.lossReasonSystemKey
        ? lossReasonName({ systemKey: row.lossReasonSystemKey, name: row.reason ?? '' }, t)
        : row.reason,
      treeCount: row.trees,
      quantityMilli: row.quantityMilli,
      unit,
      value: row.value,
      unpriced: row.unpriced,
      createdByName: row.writtenBy,
      canDelete: byHand,
      parcelId: row.parcelId,
      fromParcelName: isField ? where : null,
      title: row.description,
    };
  };
}
