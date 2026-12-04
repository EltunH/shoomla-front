import { Pencil, Sprout, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';
import { isArchived, levelIn } from '@/features/auth';
import {
  termVars,
  useAccess,
  useFarmSettingsQuery,
  useSelectedFarm,
  useTerm,
} from '@/features/farm-scope';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { isApiError } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Card, ErrorState, ListSkeleton } from '@/shared/ui';
import { landApi } from '../api/landApi';
import { useParcelQuery, useParcelTenureQuery, useProductsQuery } from '../api/useLandQueries';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useProductName } from '../hooks/useProductName';
import { useSelectedRow } from '../hooks/useSelectedRow';
import { landPermissions } from '../permissions';
import type { Parcel, ParcelLinks, ParcelRowLoss, PlantingPreset } from '../types';
import { DeleteParcelDialog } from './DeleteParcelDialog';
import { LakesCard, type LakeWaterSlot } from './LakesCard';
import { useCreateParcelWizard } from '../hooks/useCreateParcelWizard';
import { LandHeader } from './LandHeader';
import { LandView } from './LandView';
import { ParcelRowCard } from './ParcelRowCard';
import { ParcelAttributes } from './ParcelAttributes';
import { ParcelTimeline } from './ParcelTimeline';
import { EmptySectionChips, ParcelRowList } from './ParcelRowList';
import { ParcelWizard } from './ParcelWizard';
import { SortFinder } from './SortFinder';

type Dialog = 'none' | 'edit' | { links: ParcelLinks | null };

// Detail card actions (prototype L499-501): 12px, 8px 13px, 8px radius, 13px icons.
const ACTION = 'gap-1.5 rounded-lg px-[13px] py-2';

function Breadcrumb({
  farmName,
  group,
  label,
  parcelId,
  row,
}: {
  farmName: string;
  group: string;
  label: string;
  parcelId: string;
  /** The picked row: the label links back to the kvartal and «› Cərgə n» ends the trail (P:524-531). */
  row: number | null;
}) {
  const { t } = useTranslation();
  const separator = (
    <span aria-hidden className="text-disabled">
      ›
    </span>
  );
  return (
    <nav aria-label={t('land.detail.breadcrumb')} className="mb-[18px]">
      <ol className="flex flex-wrap items-center gap-2 text-body font-medium text-muted">
        <li>
          <Link to={MODULE_PATHS.orchards} className="hover:underline">
            {farmName}
          </Link>
        </li>
        <li className="flex items-center gap-2">
          {separator}
          <Link to={MODULE_PATHS.orchards} className="hover:underline">
            {group}
          </Link>
        </li>
        {row === null ? (
          <li className="flex items-center gap-2 font-semibold text-brand-700" aria-current="page">
            {separator}
            {label}
          </li>
        ) : (
          <>
            <li className="flex items-center gap-2">
              {separator}
              <Link to={ROUTES.parcel(parcelId)} className="hover:underline">
                {label}
              </Link>
            </li>
            <li
              className="flex items-center gap-2 font-semibold text-brand-700"
              aria-current="page"
            >
              {separator}
              {t('land.rowCard.title', { n: row })}
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}

/**
 * Plantings hooks into the land detail, supplied by the page layer so land does not depend on plantings:
 * «Əkmə qeyd et» (P:10592) and the «Sortlar» attribute (PLANTINGS_SPEC section 6).
 */
export type ParcelPlantingSlots = {
  /** `preset`: the empty-section prompts (P:10719, P:10775) open the drawer on a section and a row range. */
  onAddPlanting?: ((parcelId: string, preset?: PlantingPreset) => void) | undefined;
  varieties?: ((parcel: Parcel) => ReactNode) | undefined;
  /**
   * The row card loss buttons (P:722-723): «Yenidən əkin» and the void open the Əkmələr dialogs; `kvartalName` is
   * «{product} bağı · {label}» for the replant text (P:13698).
   */
  onReplant?: ((loss: ParcelRowLoss, kvartalName: string) => void) | undefined;
  onVoid?: ((loss: ParcelRowLoss) => void) | undefined;
  /** The sort name of a planting by its id, for the edit's impact list (the backend's 423 names plantings by id). */
  plantingName?: ((plantingId: string) => string | undefined) | undefined;
};

/** The row card «MATERİALLAR — cərgənin payı» (P:728-753) from the materials module, like `ParcelFieldSlot`. */
export type ParcelRowMaterialsSlot = (args: {
  parcel: Parcel;
  row: number;
  farmName: string;
  kvartalName: string;
  canWrite: boolean;
}) => ReactNode;

/**
 * «Sahədəki materiallar» (P:584-600) from the materials module, supplied by the page layer like the plantings slots;
 * `canWrite` is the land write rule of this view (a writer inside one orchard).
 */
export type ParcelFieldSlot = (args: {
  parcel: Parcel;
  farmName: string;
  /** «{product} bağı · {label}», the prototype's `kvNameOf`. */
  kvartalName: string;
  canWrite: boolean;
}) => ReactNode;

type Scope = { id: string; name: string }[];

type ParcelDetailProps = {
  parcel: Parcel;
  /** The orchards in scope: the chosen one, or every orchard of the user under «Bütün bağlar». */
  scope: Scope;
  canWrite: boolean;
  plantings: ParcelPlantingSlots;
  fieldMaterials: ParcelFieldSlot | undefined;
  rowMaterials: ParcelRowMaterialsSlot | undefined;
  lakeWater: LakeWaterSlot | undefined;
};

/** Every word, name and read is the parcel's own orchard's, also under «Bütün bağlar» (P:10598-10600). */
function ParcelDetail({
  parcel,
  scope,
  canWrite,
  plantings,
  fieldMaterials,
  rowMaterials,
  lakeWater,
}: ParcelDetailProps) {
  const { t } = useTranslation();
  const label = useParcelLabel(parcel.farmId)(parcel);
  const product = useProductName(parcel.farmId)(parcel.productId, parcel.productName);
  const tenure = useParcelTenureQuery(parcel.farmId, parcel.id);
  const [dialog, setDialog] = useState<Dialog>('none');
  const { row } = useSelectedRow(parcel.rowCount);
  const navigate = useNavigate();
  // «Sil» (delete or archive) also needs Bağlar & Torpaq «Silə bilər» (owner Q580 a; BG1b G-31).
  const { canDelete } = landPermissions(useAccess());
  // «Sil» reads the linked records first (AN-17, P:13225-13231): busy meanwhile. A failed read (NOT IN BACKEND YET,
  // BR-35) opens the archive form: the backend's delete takes the plantings with it, so no hard delete without the
  // counts (owner Q524 a, §46).
  const linksRead = useInFlight();
  const openDelete = () =>
    linksRead.run(() =>
      landApi.links(parcel.farmId, parcel.id).then(
        (links) => setDialog({ links }),
        () => setDialog({ links: null }),
      ),
    );
  // The orchard's words and fruit names may still be on their way (a kvartal URL under «Bütün bağlar»): wait, so
  // the title never shows the base word or «—» first. A failed read falls back as everywhere else: only the first
  // answer of this visit is waited for, because a failed read without data turns pending again each time it is
  // retried (gate G-1); an older failure of the same orchard does not count (gate G-8).
  const settings = useFarmSettingsQuery(parcel.farmId);
  const products = useProductsQuery(parcel.farmId);
  const isFirstLoad = [settings, products].some(
    (query) => query.isPending && !query.isFetchedAfterMount,
  );
  if (isFirstLoad) return <ListSkeleton rows={6} />;
  const farmName = scope.find((farm) => farm.id === parcel.farmId)?.name ?? '—';
  const addPlanting =
    canWrite && plantings.onAddPlanting
      ? (preset?: PlantingPreset) => plantings.onAddPlanting?.(parcel.id, preset)
      : undefined;
  const kvartalName = `${t('land.group', { product })} · ${label}`;

  return (
    <>
      <Breadcrumb
        farmName={farmName}
        group={t('land.group', { product })}
        label={label}
        parcelId={parcel.id}
        row={row}
      />
      <div className="grid gap-[18px] md:grid-cols-2 md:items-start">
        <Card className="flex flex-col gap-[14px] p-[18px]">
          {/* Title and actions share one wrapping row; the actions wrap under the title (prototype L495). */}
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-card-title font-bold text-ink">
              <Sprout aria-hidden className="size-[17px] text-brand-600" />
              {label} · {product}
            </h2>
            {canWrite && (
              <div className="ms-auto flex flex-wrap gap-2">
                {addPlanting && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className={`${ACTION} border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100`}
                    onClick={() => addPlanting()}
                  >
                    <Sprout aria-hidden className="size-[13px]" />
                    {t('land.detail.addPlanting')}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  className={ACTION}
                  onClick={() => setDialog('edit')}
                  // Editing also edits the tenure segment, so its current token must be known first.
                  disabled={!tenure.isSuccess}
                >
                  <Pencil aria-hidden className="size-[13px]" />
                  {t('land.detail.edit')}
                </Button>
                {canDelete && (
                  <Button
                    variant="dangerOutline"
                    size="sm"
                    className={`${ACTION} text-danger`}
                    onClick={openDelete}
                    loading={linksRead.pending}
                  >
                    <Trash2 aria-hidden className="size-[13px]" />
                    {t('land.detail.delete')}
                  </Button>
                )}
              </div>
            )}
          </div>
          {tenure.isError && (
            <ErrorState error={tenure.error} onRetry={() => void tenure.refetch()} />
          )}
          <ParcelAttributes
            parcel={parcel}
            tenure={tenure.data}
            varieties={plantings.varieties?.(parcel)}
            emptySections={<EmptySectionChips parcel={parcel} onAddPlanting={addPlanting} />}
            fieldMaterials={fieldMaterials?.({
              parcel,
              farmName,
              kvartalName,
              canWrite,
            })}
          />
          <ParcelTimeline parcel={parcel} />
        </Card>
        <ParcelRowList
          parcel={parcel}
          onAddPlanting={addPlanting ? () => addPlanting() : undefined}
        />
        {/* Auto-placed into column 1 row 2 beside the two-row rows card; after it on a phone (P:8560-8566). */}
        {row !== null && (
          <ParcelRowCard
            parcel={parcel}
            row={row}
            onAddPlanting={addPlanting}
            // Replant and void follow the land write rule and the Əkmələr one the page gives (P:722-723, I-13).
            onReplant={
              canWrite && plantings.onReplant
                ? (loss) => plantings.onReplant?.(loss, kvartalName)
                : undefined
            }
            onVoid={canWrite ? plantings.onVoid : undefined}
            materials={rowMaterials?.({ parcel, row, farmName, kvartalName, canWrite })}
          />
        )}
      </div>
      <LakesCard farmIds={scope.map((farm) => farm.id)} lakeWater={lakeWater} />
      {dialog === 'edit' && tenure.isSuccess && (
        <ParcelWizard
          farmId={parcel.farmId}
          parcel={parcel}
          tenure={tenure.data}
          onClose={() => setDialog('none')}
          onSaved={() => setDialog('none')}
          plantingName={plantings.plantingName}
        />
      )}
      {typeof dialog === 'object' && (
        <DeleteParcelDialog
          parcel={parcel}
          name={kvartalName}
          farmName={farmName}
          links={dialog.links}
          onClose={() => setDialog('none')}
          onDeleted={() => void navigate(MODULE_PATHS.orchards, { replace: true })}
        />
      )}
    </>
  );
}

type LoaderProps = {
  /** null: «Bütün bağlar», view only (owner OQ-2 c). */
  farmId: string | null;
  scope: Scope;
  parcelId: string;
  roleCanWrite: boolean;
  isViewOnly: boolean;
  plantings: ParcelPlantingSlots;
  fieldMaterials: ParcelFieldSlot | undefined;
  rowMaterials: ParcelRowMaterialsSlot | undefined;
  lakeWater: LakeWaterSlot | undefined;
};

/**
 * A parcel the scope does not hold (another orchard's, deleted, typed) shows the list of the scope with the URL
 * kept, so a switch back reopens the detail; an archived one goes to the list (prototype `selKvL` P:10599-10600,
 * archive clears `landSel` P:13244; F-B12-3). Under «Bütün bağlar» the parcel is read without its orchard (AN-22).
 */
function ParcelDetailLoader({
  farmId,
  scope,
  parcelId,
  roleCanWrite,
  isViewOnly,
  plantings,
  fieldMaterials,
  rowMaterials,
  lakeWater,
}: LoaderProps) {
  const { t } = useTranslation();
  const canWrite = roleCanWrite && farmId !== null;
  const query = useParcelQuery(farmId, parcelId);
  const terms = useTerm();
  const create = useCreateParcelWizard(farmId);
  if (query.data?.status === 'ARCHIVED') return <Navigate to={MODULE_PATHS.orchards} replace />;
  if (isApiError(query.error) && query.error.code === 'NOT_FOUND')
    return <LandView lakeWater={lakeWater} />;
  return (
    <>
      <LandHeader onCreate={canWrite ? create.open : undefined} />
      {/* Under the page header on every view of the module (P:285-287), as on the list. */}
      {isViewOnly && <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>}
      {/* As on the list: why a writer finds no write button here (Q109 open, default a applied). */}
      {farmId === null && roleCanWrite && (
        <Callout tone="info" className="mb-[14px]">
          {t('land.allFarmsViewOnly', termVars(terms))}
        </Callout>
      )}
      {/* The sort finder stays open over the detail, above the breadcrumb (P:504 before P:524). */}
      <SortFinder farmId={farmId} farms={scope} />
      {query.isPending ? (
        <ListSkeleton rows={6} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <ParcelDetail
          parcel={query.data}
          scope={scope}
          canWrite={canWrite}
          plantings={plantings}
          fieldMaterials={fieldMaterials}
          rowMaterials={rowMaterials}
          lakeWater={lakeWater}
        />
      )}
      {create.wizard}
    </>
  );
}

/** Kvartal detail (LAND_SPEC V2) under the module header; every role of the land module reads it (owner LND-27). */
export function ParcelDetailView({
  parcelId,
  plantings = {},
  fieldMaterials,
  rowMaterials,
  lakeWater,
}: {
  parcelId: string;
  plantings?: ParcelPlantingSlots;
  fieldMaterials?: ParcelFieldSlot;
  rowMaterials?: ParcelRowMaterialsSlot;
  lakeWater?: LakeWaterSlot;
}) {
  const access = useAccess();
  const { farm, farms } = useSelectedFarm();
  const { canWrite } = landPermissions(access);
  return (
    <ParcelDetailLoader
      farmId={farm?.id ?? null}
      scope={farm ? [farm] : farms}
      parcelId={parcelId}
      roleCanWrite={canWrite}
      // On an archived farm the shell's notice gives the reason (owner decision 6a), not the role.
      isViewOnly={(levelIn(access, 'orchards') === 'view' || !canWrite) && !isArchived(access)}
      plantings={plantings}
      fieldMaterials={fieldMaterials}
      rowMaterials={rowMaterials}
      lakeWater={lakeWater}
    />
  );
}
