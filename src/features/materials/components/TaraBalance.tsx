import { Package, Warehouse } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { Button, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import {
  byPlaceQty,
  groupTaraPlaces,
  useTaraBalancesQuery,
  useTaraPlacesQuery,
  useTaraTypesQuery,
  useTaraUnitOf,
  type TaraBalanceRow,
  type TaraPlace,
  type TaraSummary,
  type TaraTypeRow,
} from '../api/taraApi';
import { taraQty, taraRaw } from '../format';
import { useStockViewStore } from '../store/useStockViewStore';

const TAG = 'inline-block flex-none rounded-full px-2 py-px text-[9.5px] font-bold';

/** «bağ» / «tərəf» (P:3065, P:11564). */
function PlaceTag({ kind }: { kind: 'FARM' | 'PARTY' }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        TAG,
        kind === 'FARM' ? 'bg-brand-100 text-brand-700' : 'bg-warning-soft text-warning',
      )}
    >
      {t(kind === 'FARM' ? 'materials.tara.balance.farmTag' : 'materials.tara.balance.partyTag')}
    </span>
  );
}

/** «bu gün gedib» / «{N} gündür kənarda» (P:11545). */
function useAgeText() {
  const { t } = useTranslation();
  return (days: number) =>
    days === 0
      ? t('materials.tara.balance.today')
      : t('materials.tara.balance.days', { count: days });
}

/**
 * One orchard's balance holds only its own tara, so whose it is shows under «Bütün bağlar» alone (BR-05).
 * The party sub «[{farms}-dan · ]{age}[ (ən köhnəsi)][ · açıq depozit {money}]» (P:11546-11549).
 */
function usePlaceSub(farmId: string | null) {
  const { t } = useTranslation();
  const ageText = useAgeText();
  return (place: TaraPlace) =>
    [
      farmId === null && place.sourceFarms.length
        ? t('materials.tara.balance.from', { farms: place.sourceFarms.join(', ') })
        : null,
      place.ageDays === null
        ? null
        : `${ageText(place.ageDays)}${place.ageTypeCount > 1 ? t('materials.tara.balance.oldest') : ''}`,
      place.deposit === null
        ? null
        : t('materials.tara.balance.deposit', { amount: formatMoney(place.deposit) }),
    ]
      .filter(Boolean)
      .join(' · ');
}

/**
 * The place's right text: one type's quantity while the type filter is set, else «{total} ədəd · {n} növ» (P:11562); the
 * total is the backend's.
 */
function useRightText() {
  const { t } = useTranslation();
  return (place: TaraPlace, typeId: string) => {
    const item = place.items.find((entry) => entry.typeId === typeId);
    return item
      ? taraQty(item.qtyMilli, item.unit)
      : t('materials.tara.balance.total', {
          total: taraRaw(place.totalMilli),
          count: place.items.length,
        });
  };
}

/** A farm's name from the session (a join, D-h4); «—» when the user does not hold it. */
function useFarmLabel() {
  const { farms } = useCurrentUser();
  return (farmId: string) => farms.find((farm) => farm.id === farmId)?.name ?? '—';
}

/** «yenidən sayılmalıdır» on a place whose count no longer agrees; why, on hover and in the place's detail. */
function RecountTag() {
  const { t } = useTranslation();
  return (
    <span
      title={t('materials.tara.balance.recountWhy')}
      className="flex-none rounded-full border border-warning-border bg-warning-tint px-2 py-px text-[10px] font-bold text-warning-strong"
    >
      {t('materials.tara.balance.recount')}
    </span>
  );
}

/** Location detail (P:6383-6426, Modals map §2): the types of one place with ages, batches and «Qaytar». */
function LocationDialog({
  farmId,
  place,
  typeId,
  onClose,
  onReturn,
}: {
  farmId: string | null;
  place: TaraPlace;
  typeId: string;
  onClose: () => void;
  /** Writers: «Qaytar» opens the return receipt of that type and quantity (P:11561). */
  onReturn: ((typeId: string, qtyMilli: number) => void) | undefined;
}) {
  const { t } = useTranslation();
  const ageText = useAgeText();
  const sub = usePlaceSub(farmId)(place);
  const right = useRightText()(place, typeId);
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="large"
      variant="confirm"
      overlay="agri"
      sections
      icon={
        <span className="flex size-[38px] flex-none items-center justify-center rounded-control bg-brand-50">
          <Warehouse aria-hidden className="size-[18px] text-brand-700" />
        </span>
      }
      title={
        // The tag stays beside a cut name on a phone (P:6389, gate B11b R2 G-18).
        <span className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 truncate">{place.label}</span>
          <PlaceTag kind={place.kind} />
        </span>
      }
      // The total sits at the header's right end, on the name line (P:6386-6392, gate B11b G-3).
      headerAction={
        <span className="flex-none text-body font-bold text-brand-700 tnum">{right}</span>
      }
      {...(sub
        ? {
            description: (
              <span
                className={cn(
                  'text-[10px] font-bold',
                  place.isWarn ? 'text-warning' : 'text-subtle',
                )}
              >
                {sub}
              </span>
            ),
          }
        : {})}
      footer={
        <Button variant="secondary" size="lg" onClick={onClose}>
          {t('materials.tara.close')}
        </Button>
      }
    >
      <ul>
        {place.items.map((item) => (
          <li key={item.typeId} className="border-b border-canvas py-[9px]">
            <span className="flex items-center gap-[10px]">
              <span className="max-w-[42%] truncate text-body font-semibold text-ink">
                {item.name}
              </span>
              <span
                className={cn(
                  'min-w-0 flex-1 truncate text-end text-caption font-bold',
                  item.isWarn ? 'text-warning' : 'text-subtle',
                )}
              >
                {item.ageDays === null
                  ? ''
                  : item.batchCount > 1
                    ? t('materials.tara.balance.batches', {
                        age:
                          item.ageDays === 0
                            ? t('materials.tara.balance.todayShort')
                            : t('materials.tara.balance.daysShort', { count: item.ageDays }),
                        count: item.batchCount,
                      })
                    : ageText(item.ageDays)}
              </span>
              <span className="text-body font-bold text-ink tnum">
                {taraQty(item.qtyMilli, item.unit)}
              </span>
              {onReturn && place.kind === 'PARTY' && item.qtyMilli > 4 && (
                // «Qaytar» closes this detail and opens the return receipt (P:6402-6404, P:11561).
                <button
                  type="button"
                  title={t('materials.tara.balance.returnTitle')}
                  onClick={() => onReturn(item.typeId, item.qtyMilli)}
                  className="flex-none rounded-[7px] border border-brand-200 bg-brand-50 px-[11px] py-1 text-[11px] font-bold text-brand-700 hover:brightness-[0.955]"
                >
                  {t('materials.tara.balance.return')}
                </button>
              )}
            </span>
            {item.recountDue && (
              <span className="mt-1 block text-caption font-semibold text-warning">
                {t('materials.tara.balance.recountWhy')}
              </span>
            )}
            {item.batches.length > 1 && (
              <span className="mt-[6px] block rounded-[9px] border border-dashed border-divider bg-canvas px-3 py-[7px]">
                {item.batches.slice(0, 4).map((batch) => (
                  <span
                    key={batch.date + String(batch.qtyMilli)}
                    className="flex items-center gap-2 py-px"
                  >
                    <span aria-hidden className="size-[5px] flex-none rounded-full bg-disabled" />
                    <span className="w-[74px] text-badge font-bold text-ink tnum">
                      {taraQty(batch.qtyMilli, item.unit)}
                    </span>
                    <span className="text-[11px] text-muted">
                      {`${formatDate(batch.date)} — ${batch.ageDays === null ? '' : ageText(batch.ageDays)}`}
                    </span>
                  </span>
                ))}
                {item.batchCount > 4 && (
                  <span className="block text-caption font-semibold text-subtle">
                    {t('materials.tara.balance.moreBatches', { count: item.batchCount - 4 })}
                  </span>
                )}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/**
 * «Balans — kimdə nə var» (P:3048-3072, map §8): the backend's rows grouped by place as sent, a type filter and a place
 * search; the sums from the summary (BR-55), «—» without them.
 */
export function TaraBalanceBlock({
  farmId,
  sums,
  onReturn,
}: {
  farmId: string | null;
  /** The summary's totals (the view reads it); undefined without an answer. */
  sums: TaraSummary | undefined;
  /** Writers: the location detail «Qaytar» (P:11561). */
  onReturn: ((location: string, typeId: string, qtyMilli: number) => void) | undefined;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const balances = useTaraBalancesQuery(farmId);
  const types = useTaraTypesQuery(farmId);
  const { isReady, unitOf } = useTaraUnitOf(farmId);
  const farmLabel = useFarmLabel();
  // The filters survive a farm switch and a tab change (map Tara §3, gate B11b G-4). A kept type the new farm lacks
  // still filters while the select shows «Növ — hamısı», as the prototype (P:11535).
  const { typeId, search, set } = useStockViewStore(
    useShallow((state) => ({ typeId: state.taraTypeId, search: state.taraSearch, set: state.set })),
  );
  const setTypeId = (next: string) => set({ taraTypeId: next });
  const setSearch = (next: string) => set({ taraSearch: next });
  const [opened, setOpened] = useState<string | null>(null);
  // «Bağla» gives the focus back to the row that opened the detail (gate B11b G-16).
  const opener = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (opened === null) opener.current?.focus();
  }, [opened]);
  const sub = usePlaceSub(farmId);
  const right = useRightText();

  const data =
    balances.data && isReady
      ? groupTaraPlaces(balances.data, { farm: farmLabel, unit: unitOf })
      : undefined;
  // The types with a figure, in the types table order (P:11531, P:11571, gate B11b G-2).
  const listed = (types.data ?? []).filter((type) =>
    balances.data?.some((row) => row.typeId === type.id),
  );
  const figure = (milli: number | undefined) => (milli === undefined ? '—' : taraRaw(milli));
  // A client filter on the loaded places (P:11534, P:11538): the label holds the text; the type filter keeps the places
  // holding that type.
  // I / İ / ı / i read as one letter (gate B11c G-2).
  const fold = (text: string) => text.toLocaleLowerCase('az').replace(/ı/g, 'i');
  const query = fold(search.trim());
  const rows = (data ?? []).filter(
    (row) =>
      (!query || fold(row.label).includes(query)) &&
      (!typeId || row.items.some((item) => item.typeId === typeId)),
  );
  const openedPlace = data?.find((row) => row.key === opened) ?? null;

  return (
    <section
      aria-labelledby={titleId}
      className="mb-4 overflow-hidden rounded-card border border-border bg-surface"
    >
      <div className="flex flex-wrap items-center gap-[10px] border-b border-divider px-[18px] py-[13px]">
        <Warehouse aria-hidden className="size-4 flex-none text-brand-700" />
        <div className="min-w-[190px] flex-[1_1_190px]">
          <h2 id={titleId} className="text-input font-bold whitespace-nowrap text-ink">
            {t('materials.tara.blocks.balance.title')}
          </h2>
        </div>
        {data && (
          <>
            <span className="rounded-full border border-brand-200 bg-brand-50 px-[11px] py-1 text-[11px] font-bold text-brand-700 tnum">
              {t(
                sums?.partyCount
                  ? 'materials.tara.balance.sumParties'
                  : 'materials.tara.balance.sum',
                {
                  inFarm: figure(sums?.inFarmMilli),
                  out: figure(sums?.outsideMilli),
                  count: sums?.partyCount ?? 0,
                },
              )}
            </span>
            <select
              aria-label={t('materials.tara.balance.allTypes')}
              value={typeId}
              onChange={(event) => setTypeId(event.target.value)}
              className="max-w-[170px] rounded-lg border border-border bg-surface px-[9px] py-[7px] text-label text-ink-2"
            >
              <option value="">{t('materials.tara.balance.allTypes')}</option>
              {listed.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label={t('materials.tara.balance.search')}
              placeholder={t('materials.tara.balance.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-[140px] rounded-lg border border-border bg-surface px-[10px] py-[7px] text-label"
            />
          </>
        )}
      </div>
      {balances.isError ? (
        <div className="p-4">
          <ErrorState error={balances.error} onRetry={() => void balances.refetch()} />
        </div>
      ) : !data ? (
        <div className="p-4">
          <ListSkeleton rows={3} />
        </div>
      ) : rows.length === 0 ? (
        <p className="p-5 text-center text-compact text-muted">
          {t('materials.tara.balance.noMatch')}
        </p>
      ) : (
        <ul>
          {rows.map((row) => {
            const rowSub = sub(row);
            return (
              <li key={row.key}>
                <button
                  type="button"
                  title={t('materials.tara.balance.rowTitle')}
                  onClick={(event) => {
                    opener.current = event.currentTarget;
                    setOpened(row.key);
                  }}
                  className={cn(
                    // One line: name, tag and sub (P:3063-3069, gate B11b G-1); no hover background (G-11).
                    'flex w-full items-center gap-[10px] border-t border-divider px-[18px] py-[11px] text-start',
                    row.isWarn && 'bg-warning-faint',
                  )}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="truncate text-body font-bold text-ink">{row.label}</span>
                    <PlaceTag kind={row.kind} />
                    {row.items.some((item) => item.recountDue) && <RecountTag />}
                    {rowSub && (
                      <span
                        className={cn(
                          // It wraps beside the cut name, never cut (P:3066, gate B11b R2 G-17).
                          'min-w-0 text-[10px] font-bold',
                          row.isWarn ? 'text-warning' : 'text-subtle',
                        )}
                      >
                        {rowSub}
                      </span>
                    )}
                  </span>
                  <span className="flex-none text-body font-bold text-ink tnum">
                    {right(row, typeId)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {openedPlace && (
        <LocationDialog
          farmId={farmId}
          place={openedPlace}
          typeId={typeId}
          onClose={() => setOpened(null)}
          onReturn={
            onReturn &&
            ((returnType, qtyMilli) => {
              setOpened(null);
              onReturn(openedPlace.location, returnType, qtyMilli);
            })
          }
        />
      )}
    </section>
  );
}

/**
 * «{type} — harada nə qədər» (P:3534-3557, Modals map §1): the balance rows of the type (`typeId`), the stores first,
 * then by quantity (P:11497-11498, gate BG5 G-23); the total is
 * the type row's (BR-55), «—» without it.
 */
export function TaraTypePlacesDialog({
  type,
  farmId,
  farmName,
  onClose,
}: {
  type: TaraTypeRow;
  farmId: string | null;
  farmName: string | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const ageText = useAgeText();
  const farmLabel = useFarmLabel();
  const read = useTaraPlacesQuery(farmId, type.id);
  const farmRows = useTaraBalancesQuery(farmId);
  // One farm: its store stays as a row at 0 (P:11497) when it is a balance place at all (a store row of any type);
  // the backend leaves a zero balance out, so a missing store row is 0 — shown, not computed.
  const storeAtZero =
    farmId !== null &&
    !!farmRows.data?.some((row) => row.partyId === null) &&
    !read.data?.some((row) => row.partyId === null);
  const rows: TaraBalanceRow[] | undefined =
    read.data &&
    byPlaceQty(
      storeAtZero
        ? [
            {
              farmId,
              typeId: type.id,
              typeName: type.name,
              unitId: type.unitId,
              partyId: null,
              partyName: null,
              balanceMilli: 0,
              placeTotalMilli: 0,
              recountDue: false,
            },
            ...read.data,
          ]
        : read.data,
    );
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="taraPlaces"
      variant="confirm"
      overlay="agri"
      icon={
        <span className="flex size-[34px] flex-none items-center justify-center rounded-control bg-brand-50">
          <Package aria-hidden className="size-[17px] text-brand-600" />
        </span>
      }
      title={t('materials.tara.places.title', { name: type.name })}
      footer={
        <Button variant="secondary" size="lg" onClick={onClose}>
          {t('materials.tara.close')}
        </Button>
      }
    >
      {/* The sum line sits below the header divider (P:3538, gate B11b G-9). */}
      {rows && (
        <p className="-mt-2 text-label text-muted tnum">
          {t('materials.tara.places.sum', {
            total: taraQty(type.totalMilli, type.unit),
            count: rows.length,
            scope: farmName
              ? t('materials.tara.places.farmScope', { farm: farmName })
              : t('materials.tara.places.allFarms'),
          })}
        </p>
      )}
      {read.isError ? (
        <ErrorState error={read.error} onRetry={() => void read.refetch()} />
      ) : !rows ? (
        <ListSkeleton rows={2} />
      ) : rows.length === 0 ? (
        <p className="py-2 text-compact text-muted">{t('materials.tara.places.empty')}</p>
      ) : (
        <ul>
          {rows.map((row) => (
            <li
              key={`${row.farmId}|${row.partyId ?? ''}`}
              className="flex items-center gap-[10px] border-b border-canvas py-[9px]"
            >
              <span className="min-w-0 flex-1 truncate text-body font-semibold text-ink">
                {row.partyId === null ? farmLabel(row.farmId) : (row.partyName ?? '—')}
              </span>
              <PlaceTag kind={row.partyId === null ? 'FARM' : 'PARTY'} />
              {row.recountDue && <RecountTag />}
              {farmId === null && !!row.sourceFarms?.length && (
                <span className="text-caption font-semibold text-muted">
                  {t('materials.tara.balance.from', { farms: row.sourceFarms.join(', ') })}
                </span>
              )}
              {row.ageDays !== undefined && row.ageDays !== null && (
                <span
                  className={cn(
                    'text-caption font-bold',
                    row.isWarn ? 'text-warning' : 'text-subtle',
                  )}
                >
                  {ageText(row.ageDays)}
                </span>
              )}
              <span className="text-body font-bold text-ink tnum">
                {taraQty(row.balanceMilli, type.unit)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
