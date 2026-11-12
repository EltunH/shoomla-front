import { Pencil, Sprout, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { MODULE_PATHS } from '@/shared/config/routes';
import { isApiError } from '@/shared/api';
import { Button, Callout, Card, ErrorState, ListSkeleton } from '@/shared/ui';
import { useParcelQuery, useParcelTenureQuery } from '../api/useLandQueries';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useProductName } from '../hooks/useProductName';
import { landPermissions } from '../permissions';
import type { Parcel } from '../types';
import { ArchiveParcelDialog } from './ArchiveParcelDialog';
import { LakesCard } from './LakesCard';
import { useCreateParcelWizard } from '../hooks/useCreateParcelWizard';
import { LandHeader } from './LandHeader';
import { LandView } from './LandView';
import { ParcelAttributes } from './ParcelAttributes';
import { ParcelHistory } from './ParcelHistory';
import { ParcelRowGroups } from './ParcelRowGroups';
import { ParcelWizard } from './ParcelWizard';

type Dialog = 'none' | 'edit' | 'archive';

// Detail card actions (prototype L499-501): 12px, 8px 13px, 8px radius, 13px icons.
const ACTION = 'gap-1.5 rounded-lg px-[13px] py-2';

function Breadcrumb({
  farmName,
  group,
  label,
}: {
  farmName: string;
  group: string;
  label: string;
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
        <li className="flex items-center gap-2 font-semibold text-brand-700" aria-current="page">
          {separator}
          {label}
        </li>
      </ol>
    </nav>
  );
}

/**
 * Plantings hooks into the land detail, supplied by the page layer so land does not depend on plantings:
 * «Əkmə qeyd et» (P:10592) and the «Sortlar» attribute (PLANTINGS_SPEC section 6).
 */
export type ParcelPlantingSlots = {
  onAddPlanting?: ((parcelId: string) => void) | undefined;
  varieties?: ((parcel: Parcel) => ReactNode) | undefined;
};

type ParcelDetailProps = {
  parcel: Parcel;
  farmName: string;
  canWrite: boolean;
  plantings: ParcelPlantingSlots;
};

function ParcelDetail({ parcel, farmName, canWrite, plantings }: ParcelDetailProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const label = useParcelLabel()(parcel);
  const product = useProductName(parcel.farmId)(parcel.productId);
  const tenure = useParcelTenureQuery(parcel.farmId, parcel.id);
  const [dialog, setDialog] = useState<Dialog>('none');

  return (
    <>
      <Breadcrumb farmName={farmName} group={t('land.group', { product })} label={label} />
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
                {plantings.onAddPlanting && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className={`${ACTION} border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100`}
                    onClick={() => plantings.onAddPlanting?.(parcel.id)}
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
                <Button
                  variant="dangerOutline"
                  size="sm"
                  className={`${ACTION} text-danger`}
                  onClick={() => setDialog('archive')}
                >
                  <Trash2 aria-hidden className="size-[13px]" />
                  {t('land.detail.delete')}
                </Button>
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
          />
          <ParcelHistory parcel={parcel} />
        </Card>
        <ParcelRowGroups parcel={parcel} />
      </div>
      <LakesCard farmId={parcel.farmId} />
      {dialog === 'edit' && tenure.isSuccess && (
        <ParcelWizard
          farmId={parcel.farmId}
          parcel={parcel}
          tenure={tenure.data}
          onClose={() => setDialog('none')}
          onSaved={() => setDialog('none')}
        />
      )}
      {dialog === 'archive' && (
        <ArchiveParcelDialog
          parcel={parcel}
          label={label}
          onClose={() => setDialog('none')}
          onArchived={() => void navigate(MODULE_PATHS.orchards, { replace: true })}
        />
      )}
    </>
  );
}

type LoaderProps = {
  farmId: string;
  farmName: string;
  parcelId: string;
  canWrite: boolean;
  plantings: ParcelPlantingSlots;
};

/**
 * A parcel the active orchard does not hold (another orchard's, deleted, typed) shows the orchard list with the URL
 * kept, so a switch back reopens the detail; an archived one goes to the list (prototype `selKvL` P:10599-10600,
 * archive clears `landSel` P:13244; F-B12-3).
 */
function ParcelDetailLoader({ farmId, farmName, parcelId, canWrite, plantings }: LoaderProps) {
  const query = useParcelQuery(farmId, parcelId);
  const create = useCreateParcelWizard(farmId);
  if (query.data?.status === 'ARCHIVED') return <Navigate to={MODULE_PATHS.orchards} replace />;
  if (isApiError(query.error) && query.error.code === 'NOT_FOUND') return <LandView />;
  return (
    <>
      <LandHeader onCreate={canWrite ? create.open : undefined} />
      {query.isPending ? (
        <ListSkeleton rows={6} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <ParcelDetail
          parcel={query.data}
          farmName={farmName}
          canWrite={canWrite}
          plantings={plantings}
        />
      )}
      {create.wizard}
    </>
  );
}

/** Kvartal detail (LAND_SPEC V2) under the module header; list-only roles are sent back to the list. */
export function ParcelDetailView({
  parcelId,
  plantings = {},
}: {
  parcelId: string;
  plantings?: ParcelPlantingSlots;
}) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farm } = useSelectedFarm();
  const { canWrite, canOpenDetail } = landPermissions(role);

  if (!canOpenDetail) return <Navigate to={MODULE_PATHS.orchards} replace />;
  if (!farm)
    return (
      <>
        <LandHeader onCreate={undefined} />
        <Callout tone="info">{t('land.allFarmsNotice')}</Callout>
      </>
    );
  return (
    <ParcelDetailLoader
      farmId={farm.id}
      farmName={farm.name}
      parcelId={parcelId}
      canWrite={canWrite}
      plantings={plantings}
    />
  );
}
