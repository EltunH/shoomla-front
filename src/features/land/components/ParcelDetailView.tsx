import { ChevronRight, Sprout } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { MODULE_PATHS } from '@/shared/config/routes';
import { Badge, Button, Callout, Card, ErrorState, ListSkeleton } from '@/shared/ui';
import { useParcelQuery } from '../api/useLandQueries';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useProductName } from '../hooks/useProductName';
import { landPermissions } from '../permissions';
import type { Parcel } from '../types';
import { ArchiveParcelDialog } from './ArchiveParcelDialog';
import { ParcelAttributes } from './ParcelAttributes';
import { ParcelHistory } from './ParcelHistory';
import { ParcelRowGroups } from './ParcelRowGroups';
import { ParcelWizard } from './ParcelWizard';

type Dialog = 'none' | 'edit' | 'archive';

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
  const separator = <ChevronRight aria-hidden className="size-3.5 text-disabled" />;
  return (
    <nav aria-label={t('land.detail.breadcrumb')} className="mb-3">
      <ol className="flex flex-wrap items-center gap-1 text-label font-medium text-muted">
        <li>
          <Link to={MODULE_PATHS.orchards} className="hover:underline">
            {farmName}
          </Link>
        </li>
        <li className="flex items-center gap-1">
          {separator}
          <Link to={MODULE_PATHS.orchards} className="hover:underline">
            {group}
          </Link>
        </li>
        <li className="flex items-center gap-1 font-semibold text-brand-700" aria-current="page">
          {separator}
          {label}
        </li>
      </ol>
    </nav>
  );
}

function ParcelDetail({
  parcel,
  farmName,
  canWrite,
}: {
  parcel: Parcel;
  farmName: string;
  canWrite: boolean;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const label = useParcelLabel()(parcel);
  const product = useProductName(parcel.farmId)(parcel.productId);
  const [dialog, setDialog] = useState<Dialog>('none');
  const isArchived = parcel.status === 'ARCHIVED';

  return (
    <>
      <Breadcrumb farmName={farmName} group={t('land.group', { product })} label={label} />
      <div className="grid gap-[18px] md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-[18px]">
          <Card className="p-4">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <h1 className="flex flex-1 items-center gap-2 text-card-title font-bold text-ink">
                <Sprout aria-hidden className="size-4 text-brand-600" />
                {label} · {product}
              </h1>
              {isArchived && <Badge>{t('land.archived.badge')}</Badge>}
              {canWrite && !isArchived && (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setDialog('edit')}>
                    {t('land.detail.edit')}
                  </Button>
                  <Button variant="dangerOutline" onClick={() => setDialog('archive')}>
                    {t('land.detail.archive')}
                  </Button>
                </div>
              )}
            </div>
            <ParcelAttributes parcel={parcel} />
          </Card>
          <ParcelHistory parcel={parcel} />
        </div>
        <ParcelRowGroups parcel={parcel} />
      </div>
      {dialog === 'edit' && (
        <ParcelWizard
          farmId={parcel.farmId}
          parcel={parcel}
          onClose={() => setDialog('none')}
          onSaved={() => setDialog('none')}
        />
      )}
      {dialog === 'archive' && (
        <ArchiveParcelDialog
          parcel={parcel}
          label={label}
          onClose={() => setDialog('none')}
          onArchived={() => void navigate(MODULE_PATHS.orchards)}
        />
      )}
    </>
  );
}

/** Kvartal detail (LAND_SPEC V2) for the selected orchard; list-only roles are sent back to the list. */
export function ParcelDetailView({ parcelId }: { parcelId: string }) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farm } = useSelectedFarm();
  const { canWrite, canOpenDetail } = landPermissions(role);

  if (!canOpenDetail) return <Navigate to={MODULE_PATHS.orchards} replace />;
  if (!farm) return <Callout tone="info">{t('land.allFarmsNotice')}</Callout>;
  return (
    <ParcelDetailLoader
      farmId={farm.id}
      farmName={farm.name}
      parcelId={parcelId}
      canWrite={canWrite}
    />
  );
}

type LoaderProps = { farmId: string; farmName: string; parcelId: string; canWrite: boolean };

function ParcelDetailLoader({ farmId, farmName, parcelId, canWrite }: LoaderProps) {
  const query = useParcelQuery(farmId, parcelId);
  if (query.isPending) return <ListSkeleton rows={6} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <ParcelDetail parcel={query.data} farmName={farmName} canWrite={canWrite} />;
}
