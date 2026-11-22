import {
  ArrowRightLeft,
  Banknote,
  CircleCheck,
  ClipboardCheck,
  CircleX,
  FlaskConical,
  Info,
  Package,
  Search,
  Sprout,
  Tag,
  Tractor,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { termVars, useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatQuantity } from '@/shared/lib/format';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import {
  useBatchesQuery,
  useDisposalsQuery,
  useFieldQuery,
  useStockQuery,
  useStockSummaryQuery,
} from '../api/useMaterialsQueries';
import type {
  MachineClass,
  MaterialBatch,
  MaterialCategory,
  StockRow,
  StockSummary,
} from '../types';
import { BulkPriceDialog } from './BulkPriceDialog';
import { FieldOrphanDialog, type FieldOrphan } from './FieldOrphanDialog';
import { MachineMirror } from './MachineMirror';
import { useStockViewStore } from '../store/useStockViewStore';
import { StockGroup, type StockLine, type StockMaterialRow } from './StockGroup';
import { StocktakeDialog } from './StocktakeDialog';
import { TransferDialog } from './TransferDialog';

type State = keyof StockSummary['states'];

/**
 * Colour classes of a card (P:10966, P:10064): 5px left accent, the colour on every side and a `12` alpha wash when
 * picked, a `1a` alpha icon tile. Written out per colour so Tailwind sees every class.
 */
type Accent = { left: string; active: string; tile: string; text: string };

const ACCENTS = {
  sky: {
    left: 'border-s-info-accent',
    active: 'border-info-accent bg-info-accent/7',
    tile: 'bg-info-accent/10 text-info-accent',
    text: 'text-info-accent',
  },
  green: {
    left: 'border-s-brand-600',
    active: 'border-brand-600 bg-brand-600/7',
    tile: 'bg-brand-600/10 text-brand-600',
    text: 'text-brand-600',
  },
  lime: {
    left: 'border-s-seedling',
    active: 'border-seedling bg-seedling/7',
    tile: 'bg-seedling/10 text-seedling',
    text: 'text-seedling',
  },
  amber: {
    left: 'border-s-warning',
    active: 'border-warning bg-warning/7',
    tile: 'bg-warning/10 text-warning',
    text: 'text-warning',
  },
  violet: {
    left: 'border-s-variety',
    active: 'border-variety bg-variety/7',
    tile: 'bg-variety/10 text-variety',
    text: 'text-variety',
  },
  red: {
    left: 'border-s-danger',
    active: 'border-danger bg-danger/7',
    tile: 'bg-danger/10 text-danger',
    text: 'text-danger',
  },
} satisfies Record<string, Accent>;

/** Store categories D-13 (P:7945-7951); the category itself comes from the catalogue (AN-79, Q48). */
const CATEGORIES: { id: MaterialCategory; icon: LucideIcon; accent: Accent }[] = [
  { id: 'INVENTORY', icon: Package, accent: ACCENTS.sky },
  { id: 'AGROCHEMICAL', icon: FlaskConical, accent: ACCENTS.green },
  { id: 'SEEDLING', icon: Sprout, accent: ACCENTS.lime },
];
/** Texnika / Aqreqat: a mirror of the machinery register (P:7950-7951), not stock. */
const MACHINE_CARDS: { id: MachineClass; icon: LucideIcon; accent: Accent }[] = [
  { id: 'SELF_PROPELLED', icon: Tractor, accent: ACCENTS.amber },
  { id: 'IMPLEMENT', icon: Wrench, accent: ACCENTS.violet },
];
/** Stock states (P:7937-7941), in card order. */
const STATES: Record<State, { icon: LucideIcon; accent: Accent }> = {
  IN_FIELD: { icon: CircleCheck, accent: ACCENTS.green },
  IN_STOCK: { icon: Package, accent: ACCENTS.sky },
  UNUSABLE: { icon: CircleX, accent: ACCENTS.red },
};
const STATE_CARDS: State[] = ['IN_FIELD', 'IN_STOCK', 'UNUSABLE'];
const GROUPS: State[] = ['IN_FIELD', 'IN_STOCK', 'UNUSABLE'];
/** Spent materials: they have no «Sahədə işlək» state (P:10058-10060). */
const NO_FIELD_STATE: readonly MaterialCategory[] = ['AGROCHEMICAL', 'SEEDLING'];

/** «Transfer» / «Sayım» on a material row (P:2945-2948). */
const ROW_BUTTON =
  'inline-flex flex-none items-center gap-[5px] rounded-lg border border-border bg-surface px-[10px] py-[5px] text-badge font-semibold hover:brightness-[0.955] pointer-coarse:min-h-11';

const cardClasses = (accent: Accent, isActive: boolean) =>
  cn(
    'rounded-card-sm border border-s-[5px] text-start',
    isActive ? accent.active : 'border-border bg-surface',
    accent.left,
  );

function CardTile({
  icon: Icon,
  accent,
  size,
}: {
  icon: LucideIcon;
  accent: Accent;
  size: 'sm' | 'md';
}) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-control',
        size === 'sm' ? 'size-8' : 'size-[34px]',
        accent.tile,
      )}
    >
      <Icon aria-hidden className={size === 'sm' ? 'size-[17px]' : 'size-[18px]'} />
    </span>
  );
}

type StockViewProps = {
  /** null = «Bütün bağlar»: the org total, view only (owner Q47 b, AN-92). */
  farmId: string | null;
  seesMoney: boolean;
  /** «Toplu qiymət ver», «Sayım», «Transfer»: writers with one farm picked (`matCanWrite`, P:2920, P:10146). */
  canWrite: boolean;
};

/**
 * Tab «Anbar» (MATERIALS_SPEC 2.2-2.9, sub-phase 16c): category cards, value strip, state cards, unpriced banner,
 * search and the Anbarda / Yararsız groups. Every count, total and value is a backend figure; the page formats, joins
 * lines to their material by id and filters what is shown.
 */
export function StockView({ farmId, seesMoney, canWrite }: StockViewProps) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  // The selected orchard's term, the base one under «Bütün bağlar» (owner Q128 / Q137 a).
  const terms = termVars(useTerm(farmId ?? undefined));
  const [isPricing, setIsPricing] = useState(false);
  // The row the count was opened on; the live row replaces it while the stock read still has it.
  const [countOpenedOn, setCountOpenedOn] = useState<StockRow | null>(null);
  const [transferring, setTransferring] = useState<StockRow | null>(null);
  const [moving, setMoving] = useState<{
    orphan: FieldOrphan;
    action: 'RETURN' | 'WRITE_OFF';
  } | null>(null);
  const summary = useStockSummaryQuery(farmId);
  const stock = useStockQuery(farmId);
  // Every batch of the farm, spent ones too (no state filter, BW8h1 D-h5): «Anbarda» lists the ones with stock.
  const batches = useBatchesQuery(farmId, {});
  const disposals = useDisposalsQuery(farmId);
  const field = useFieldQuery(farmId);
  // The cards and the search survive a farm switch and a round trip to another module (map §2, gate B10b G-1, G-2).
  const {
    category,
    machine,
    stateFilter,
    search,
    set: setView,
  } = useStockViewStore(useShallow((state) => state));
  const setCategory = (next: MaterialCategory | null) => setView({ category: next });
  // Texnika / Aqreqat open the register mirror instead of the stock blocks (`matCatMachine`, P:2921, P:11125).
  const setMachine = (next: MachineClass | null) => setView({ machine: next });
  const setStateFilter = (next: State | null) => setView({ stateFilter: next });
  const setSearch = (next: string) => setView({ search: next });

  // The backend reads; the summary and the field state have no backend route yet (BR-56, BR-41): their failure leaves
  // «—» and the rest of the tab renders (BW8h1, owner Q455 note).
  const queries = [stock, batches, disposals];
  const failed = queries.find((query) => query.isError);
  if (failed) {
    return (
      <ErrorState
        error={failed.error}
        onRetry={() => queries.forEach((query) => query.isError && void query.refetch())}
      />
    );
  }
  if (!stock.data || !batches.data || !disposals.data || summary.isPending || field.isPending) {
    return <ListSkeleton rows={6} />;
  }

  const figures = summary.data ?? null;
  const fieldData = field.data ?? [];
  const categoryFigures = figures?.categories.find((item) => item.category === category);
  // A picked category the summary has no figures for shows no counts, never the farm total; a failed field read leaves
  // its count «—».
  const summaryCounts = category ? (categoryFigures?.states ?? null) : (figures?.states ?? null);
  const stateCounts =
    summaryCounts && field.isError ? { ...summaryCounts, IN_FIELD: null } : summaryCounts;
  const showsFieldState = !category || !NO_FIELD_STATE.includes(category);

  const priceText = (price: number | null | undefined, unit?: string) => {
    if (!seesMoney) return '';
    if (price === null || price === undefined) return '—';
    return unit
      ? t('materials.stock.perUnit', { price: formatMoney(price), unit })
      : formatMoney(price);
  };
  // «{orchard} anbarı»: the row's farm under «Bütün bağlar», else the picked one; no farm known «—».
  const storePlace = (material: StockRow) => {
    const farm = material.farmName ?? farms.find((item) => item.id === material.farmId)?.name;
    return farm ? t('materials.stock.storePlace', { farm }) : '—';
  };
  const batchLabel = (batch: MaterialBatch, material: StockRow) => {
    const date = formatDate(batch.receivedOn);
    switch (batch.source) {
      // An opening batch is its place, without the date (owner Q171 a, P:9559).
      case 'OPENING':
        return storePlace(material);
      case 'STOCKTAKE':
        return t('materials.stock.stocktakeLine', { date });
      // (mock, BR-41) an orphan field record back in the store.
      case 'FIELD':
        return t('materials.stock.line', { name: storePlace(material), date });
      default:
        return t('materials.stock.line', { name: batch.docNo ?? '—', date });
    }
  };
  const batchIds = new Set(batches.data.map((batch) => batch.materialId));
  const batchLines = (material: StockRow): StockLine[] =>
    batches.data
      .filter((batch) => batch.materialId === material.materialId && batch.inStockMilli > 0)
      .map((batch) => ({
        id: batch.id,
        label: batchLabel(batch, material),
        // The late price (the BR-56 extra) when sent, else the batch's own; «—» unpriced.
        price: priceText(batch.effectivePrice ?? batch.unitPrice, material.unit),
        qty: formatQuantity(batch.inStockMilli, material.unit),
        // The search reads the record's place too, «{orchard} anbarı» (P:10282, AN-277).
        ...(batch.place ? { match: batch.place } : {}),
      }));
  // P:2996-2998, P:13866: a move's place is its reason and its price the unit price; a Ziyan line names its source
  // and has no price (AN-166). One row per line as the backend returns it (owner Q40 a, gate G-2).
  const disposalLines = (material: StockRow): StockLine[] =>
    disposals.data
      .filter((item) => item.materialId === material.materialId)
      .map((item) => ({
        id: item.id,
        label:
          item.origin === 'WRITE_OFF'
            ? t('materials.stock.writeOffLine', {
                reason: item.reason,
                date: formatDate(item.businessDate),
                place: item.parcelName
                  ? t('materials.stock.placeField', { parcel: item.parcelName })
                  : t('materials.stock.placeStock'),
              })
            : item.reason,
        price: priceText(item.origin === 'WRITE_OFF' ? null : item.unitPrice, material.unit),
        qty: formatQuantity(item.quantityMilli, material.unit),
      }));

  // Search is the prototype's client filter (P:10127): the stock read has no text parameter (PMt:42, AN-80). A
  // material stays with all its lines when its name, farm or any line matches. Only spaces is no search (P:10226).
  const query = searchKey(search.trim());
  const matches = (row: StockMaterialRow) =>
    !query ||
    searchKey(
      [
        row.name,
        row.farmName ?? '',
        ...row.lines.flatMap((line) => [line.label, line.price, line.match ?? '']),
      ].join(' '),
    ).includes(query);
  // «Sahədə işlək» (AN-87, P:2981-2998): the backend merges the places and sums them (owner Q40); the page formats.
  // Field material and trees are inventar (P:11117), and the group is left out for Gübrə-dərman / Ting.
  const fieldGroupRows = (): StockMaterialRow[] =>
    category && category !== 'INVENTORY'
      ? []
      : fieldData.map((row) => ({
          id: row.id,
          name: row.name,
          farmName: row.farmName ?? null,
          farmId: row.farmId,
          total: formatQuantity(row.quantityMilli, row.unit),
          isOrphan: row.isOrphan,
          lines: row.places.map((place, index) => ({
            id: `${row.id}|${String(index)}`,
            label: place.location,
            price: priceText(place.unitPrice ?? null, row.unit),
            qty: formatQuantity(place.quantityMilli, row.unit),
            ...(place.isOrphan
              ? {
                  orphan: {
                    recordId: place.recordId,
                    name: row.name,
                    unit: row.unit,
                    location: place.location,
                    quantityMilli: place.quantityMilli,
                    lossValue: place.lossValue ?? null,
                  },
                }
              : {}),
          })),
        }));
  const groups = GROUPS.filter((state) => state !== 'IN_FIELD' || showsFieldState)
    .filter((state) => !stateFilter || state === stateFilter)
    .map((state) => {
      if (state === 'IN_FIELD') return { state, rows: fieldGroupRows().filter(matches) };
      const rows = stock.data
        // «Anbarda» keeps a material at 0 that has had a batch, so a count can start (P:10282, owner Q399 a): the
        // BR-56 extra, else a batch of it in the batch read (AN-276).
        .filter((row) =>
          state === 'IN_STOCK'
            ? (row.hasBatches ?? batchIds.has(row.materialId))
            : row.unusableMilli > 0,
        )
        // A row the catalogue does not name has no category: «Hamısı» only (AN-79).
        .filter((row) => !category || row.category === category)
        .map((row): StockMaterialRow => ({
          id: row.materialId,
          name: row.materialName,
          farmName: row.farmName,
          total: formatQuantity(
            state === 'IN_STOCK' ? row.inStockMilli : row.unusableMilli,
            row.unit,
          ),
          lines: state === 'IN_STOCK' ? batchLines(row) : disposalLines(row),
        }))
        .filter(matches);
      return { state, rows };
    });
  // Like the prototype, a search hides the groups it leaves empty (P:10153).
  const shownGroups = query ? groups.filter((group) => group.rows.length > 0) : groups;
  // While searching, «{n} qeyd» counts the lines shown, and the chip their sum (P:2967-2968, P:2976, P:10307; owner
  // Q398 a): a count of the rows on the screen, not a business figure. Without a search the summary's counts.
  const shownLines = (rows: StockMaterialRow[]) =>
    rows.reduce((sum, row) => sum + row.lines.length, 0);
  const searchCount = shownGroups.reduce((sum, group) => sum + shownLines(group.rows), 0);
  const unpricedCount = figures?.unpricedBatchCount ?? 0;
  // The banner counts the field too (P:11941-11943, AN-172); a backend without it falls back to the strip's count.
  const pricelessCount = figures?.pricelessCount ?? unpricedCount;
  const stockById = new Map(stock.data.map((row) => [row.materialId, row]));
  const counting = countOpenedOn
    ? (stockById.get(countOpenedOn.materialId) ?? countOpenedOn)
    : null;
  // Row buttons of «Anbarda» (P:10146-10147): Sayım for one farm, also at 0; Transfer with another farm to send to and
  // stock to send (P:10302), not saplings (they leave by planting).
  const stockActions = (row: StockMaterialRow) => {
    const material = stockById.get(row.id);
    return (
      <>
        {farms.length > 1 &&
          material?.category !== 'SEEDLING' &&
          (material?.inStockMilli ?? 0) > 0 && (
            <button
              type="button"
              title={t('materials.stock.transferTip')}
              onClick={() => setTransferring(material ?? null)}
              className={cn(ROW_BUTTON, 'text-info')}
            >
              <ArrowRightLeft aria-hidden className="size-[13px]" />
              {t('materials.stock.transfer')}
            </button>
          )}
        <button
          type="button"
          title={t('materials.stock.countHint')}
          onClick={() => setCountOpenedOn(material ?? null)}
          className={cn(ROW_BUTTON, 'text-brand-700')}
        >
          <ClipboardCheck aria-hidden className="size-[13px]" />
          {t('materials.stock.count')}
        </button>
      </>
    );
  };

  return (
    <>
      <div className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-3">
        {CATEGORIES.map(({ id, icon, accent }) => {
          const item = figures?.categories.find((entry) => entry.category === id);
          const value = item?.valueInStock;
          const isActive = category === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                setCategory(isActive ? null : id);
                setMachine(null);
                setStateFilter(null);
              }}
              className={cn(cardClasses(accent, isActive), 'px-[14px] py-3')}
            >
              <span className="flex items-center gap-[10px]">
                <CardTile icon={icon} accent={accent} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-bold text-ink">
                    {t(`materials.stock.categories.${id}.label`)}
                  </span>
                  <span className="block text-caption text-subtle">
                    {/* No summary (BR-56): the description without a count. */}
                    {figures
                      ? t('materials.stock.recordsOf', {
                          count: item?.count ?? 0,
                          description: t(`materials.stock.categories.${id}.description`),
                        })
                      : t(`materials.stock.categories.${id}.description`)}
                  </span>
                </span>
              </span>
              <span className="mt-[9px] block text-card-title font-bold text-ink tnum">
                {value === null || value === undefined ? '' : value > 0 ? formatMoney(value) : '—'}
              </span>
            </button>
          );
        })}
        {MACHINE_CARDS.map(({ id, icon, accent }) => {
          const item = figures?.machines.find((entry) => entry.class === id);
          const total = item?.purchaseTotal;
          const isActive = machine === id;
          return (
            // P:11121: the card picks the mirror (again: off) and clears the state card filter.
            <button
              key={id}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                setMachine(isActive ? null : id);
                setCategory(null);
                setStateFilter(null);
              }}
              className={cn(cardClasses(accent, isActive), 'px-[14px] py-3')}
            >
              <span className="flex items-center gap-[10px]">
                <CardTile icon={icon} accent={accent} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-bold text-ink">
                    {t(`materials.stock.categories.${id}.label`)}
                  </span>
                  <span className="block text-caption text-subtle">
                    {figures
                      ? t('materials.stock.machinesOf', {
                          count: item?.count ?? 0,
                          description: t(`materials.stock.categories.${id}.description`),
                        })
                      : t(`materials.stock.categories.${id}.description`)}
                  </span>
                </span>
              </span>
              <span className="mt-[9px] block text-card-title font-bold text-ink tnum">
                {total === null || total === undefined ? '' : formatMoney(total)}
              </span>
            </button>
          );
        })}
      </div>

      {machine ? (
        <MachineMirror farmId={farmId} machineClass={machine} />
      ) : (
        <>
          {figures?.valueInStock !== null && figures?.valueInStock !== undefined && (
            <div className="mb-[14px] flex flex-wrap items-center gap-[10px] rounded-card-sm border border-border bg-surface px-4 py-3">
              <Banknote aria-hidden className="size-4 shrink-0 text-brand-600" />
              <span className="text-body font-bold text-ink">{t('materials.stock.value')}</span>
              <span className="text-input font-bold text-brand-700 tnum">
                {formatMoney(figures.valueInStock)}
              </span>
              <span className="text-badge text-subtle">
                {t('materials.stock.priced', { count: figures.pricedBatchCount ?? 0 })}
                {unpricedCount > 0 &&
                  ` · ${t('materials.stock.unpricedOut', { count: unpricedCount })}`}
              </span>
            </div>
          )}

          <div className="mb-[18px] grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[14px]">
            {STATE_CARDS.filter((id) => id !== 'IN_FIELD' || showsFieldState).map((id) => {
              const { icon, accent } = STATES[id];
              const body = (
                <span className="flex items-center gap-[11px]">
                  <CardTile icon={icon} accent={accent} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-control font-semibold text-ink">
                      {t(`materials.stock.states.${id}.label`)}
                    </span>
                    <span className="block text-badge text-subtle">
                      {t(`materials.stock.states.${id}.description`)}
                    </span>
                  </span>
                  <span className={cn('text-[20px] font-bold tnum', accent.text)}>
                    {stateCounts?.[id] ?? '—'}
                  </span>
                </span>
              );
              const isActive = stateFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setStateFilter(isActive ? null : id)}
                  className={cn(cardClasses(accent, isActive), 'px-4 py-[14px]')}
                >
                  {body}
                </button>
              );
            })}
          </div>

          {seesMoney && pricelessCount > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-[10px] rounded-card-sm border border-warning-border bg-warning-tint px-4 py-3">
              <Tag aria-hidden className="size-4 shrink-0 text-warning-accent" />
              <span className="min-w-[200px] flex-1 text-compact font-semibold text-warning-strong">
                {t('materials.stock.unpricedBanner', { count: pricelessCount })}
              </span>
              {canWrite && farmId && (
                <button
                  type="button"
                  onClick={() => setIsPricing(true)}
                  className="flex-none rounded-control bg-warning-accent px-[14px] py-2 text-compact font-semibold text-white hover:brightness-95 pointer-coarse:min-h-11"
                >
                  {t('materials.stock.bulkPriceButton')}
                </button>
              )}
            </div>
          )}
          {transferring && farmId && (
            <TransferDialog
              farmId={farmId}
              material={
                stock.data.find((row) => row.materialId === transferring.materialId) ?? transferring
              }
              onClose={() => setTransferring(null)}
            />
          )}
          {isPricing && farmId && (
            <BulkPriceDialog farmId={farmId} onClose={() => setIsPricing(false)} />
          )}

          <div className="mb-4 flex flex-wrap items-center gap-[10px] rounded-card-sm border border-border bg-surface px-[14px] py-[10px] focus-within:border-brand-400">
            <Search aria-hidden className="size-[15px] shrink-0 text-subtle" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={t('materials.stock.searchLabel')}
              placeholder={t(
                seesMoney ? 'materials.stock.search' : 'materials.stock.searchNoMoney',
              )}
              className="min-w-[180px] flex-1 bg-transparent text-body text-ink outline-none placeholder:text-subtle"
            />
            {query && (
              <span
                data-testid="stock-search-count"
                className="flex-none rounded-[7px] bg-brand-100 px-[10px] py-1 text-[11.5px] font-bold text-brand-700 tnum"
              >
                {t('materials.stock.records', { count: searchCount })}
              </span>
            )}
            {query && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="inline-flex shrink-0 items-center gap-[5px] rounded-lg border border-border bg-surface px-[11px] py-[6px] text-label font-semibold text-ink-3"
              >
                <X aria-hidden className="size-3" />
                {t('common.actions.clear')}
              </button>
            )}
          </div>

          {/* No hit: only the «0 qeyd» chip, no group and no other text (P:10307, owner Q398 a). */}
          {shownGroups.map(({ state, rows }) => {
            const { icon: Icon, accent } = STATES[state];
            return (
              <StockGroup
                key={state}
                icon={<Icon aria-hidden className="size-[18px]" />}
                tileClassName={accent.tile}
                label={t(`materials.stock.states.${state}.label`)}
                description={t(`materials.stock.states.${state}.description`)}
                count={query ? shownLines(rows) : (stateCounts?.[state] ?? null)}
                rows={rows}
                renderActions={
                  state === 'IN_STOCK' && canWrite && farmId ? stockActions : undefined
                }
                // The orphan pills: writers with one farm (P:2996, P:10146).
                onOrphan={
                  state === 'IN_FIELD' && canWrite && farmId
                    ? (orphan, action) => setMoving({ orphan, action })
                    : undefined
                }
              />
            );
          })}

          {moving && farmId && (
            <FieldOrphanDialog
              farmId={farmId}
              farmName={farms.find((farm) => farm.id === farmId)?.name ?? ''}
              action={moving.action}
              orphan={moving.orphan}
              onClose={() => setMoving(null)}
            />
          )}

          {counting && farmId && (
            <StocktakeDialog
              farmId={farmId}
              row={counting}
              onClose={() => setCountOpenedOn(null)}
            />
          )}

          <div className="flex items-start gap-[10px] rounded-card-sm border border-warning-border bg-warning-tint px-[18px] py-[14px]">
            <Info aria-hidden className="mt-px size-[17px] shrink-0 text-warning-accent" />
            <p className="text-compact leading-normal text-warning-strong">
              {t('materials.stock.footNote', terms)}
            </p>
          </div>
        </>
      )}
    </>
  );
}

/** Case-folded search text: «I» / «İ» / «ı» all match «i» (Azerbaijani and Latin brand names), NBSP is a space. */
const searchKey = (text: string) =>
  text
    .toLocaleLowerCase('az')
    .replace(/ı/g, 'i')
    .replace(/\u00a0/g, ' ');
