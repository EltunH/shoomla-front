import { useQueries } from '@tanstack/react-query';
import { Archive, ArchiveRestore } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { Button, Card, ConfirmDialog, ErrorState, toast } from '@/shared/ui';
import { allParcelsQueryOptions } from '../api/useLandQueries';
import { useUpdateParcelMutation } from '../api/useParcelMutations';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useProductName } from '../hooks/useProductName';
import type { Parcel } from '../types';

function RestoreButton({ parcel, label }: { parcel: Parcel; label: string }) {
  const { t } = useTranslation();
  const update = useUpdateParcelMutation(parcel.farmId);
  const [isAsking, setAsking] = useState(false);
  const handleRestore = () =>
    update.mutateAsync(
      { parcel, body: { status: 'ACTIVE' } },
      {
        // The restored parcel leaves the archive list, which unmounts this button and its dialog.
        onSuccess: () => toast.success(t('land.archived.restored', { label })),
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );
  return (
    <>
      <Button
        variant="secondary"
        className="min-h-11"
        onClick={() => setAsking(true)}
        disabled={update.isPending}
      >
        {t('land.archived.restore')}
      </Button>
      {/* Owner rule 2026-10-29: undo-type actions are confirmed, never one click. */}
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setAsking}
        title={t('land.archived.restoreTitle', { label })}
        confirmLabel={t('land.archived.restore')}
        onConfirm={handleRestore}
        isPending={update.isPending}
        tone="primary"
        icon={<ArchiveRestore aria-hidden className="size-4" />}
      >
        <p>{t('land.archived.restoreText')}</p>
      </ConfirmDialog>
    </>
  );
}

type ArchivedRowProps = {
  parcel: Parcel;
  /** Under «Bütün bağlar»: whose parcel it is (prototype sub-line «{orchard} · arxivə: …», P:864). */
  farmName: string | undefined;
  canWrite: boolean;
};

/** One archived parcel, in its own orchard's words (owner N5 a). */
function ArchivedRow({ parcel, farmName, canWrite }: ArchivedRowProps) {
  const { t } = useTranslation();
  const label = useParcelLabel(parcel.farmId)(parcel);
  const productName = useProductName(parcel.farmId);
  return (
    <li className="flex items-center justify-between gap-3 border-t border-divider px-4 py-3 first:border-t-0">
      <span className="flex flex-col gap-[3px]">
        <span className="text-body font-semibold text-ink-2">
          {t('land.group', { product: productName(parcel.productId) })} · {label}
        </span>
        {farmName && <span className="text-badge text-subtle">{farmName}</span>}
      </span>
      {canWrite && <RestoreButton parcel={parcel} label={label} />}
    </li>
  );
}

/**
 * Archived parcels (LAND_SPEC V1d) of one orchard, or of every orchard under «Bütün bağlar» (P:852, `farmMatch`),
 * collapsed by default. Reason and who/when are not in the API yet (L-24). Renders nothing while loading or when the
 * archive is empty: it is a secondary section below the list.
 */
export function ArchivedParcels({
  farms,
  isAllFarms,
  canWrite,
}: {
  farms: { id: string; name: string }[];
  isAllFarms: boolean;
  canWrite: boolean;
}) {
  const { t } = useTranslation();
  const queries = useQueries({
    queries: farms.map((farm) => allParcelsQueryOptions(farm.id, 'ARCHIVED')),
  });

  const failed = queries.filter((query) => query.isError);
  if (failed[0]) {
    return (
      <div className="mt-[14px]">
        <ErrorState
          error={failed[0].error}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      </div>
    );
  }
  const parcels = queries.flatMap((query) => query.data ?? []);
  if (parcels.length === 0) return null;

  return (
    <Card className="mt-[14px]">
      <details>
        <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-control font-semibold text-ink-2">
          <Archive aria-hidden className="size-4 text-muted" />
          {t('land.archived.title', { count: parcels.length })}
          <span className="ms-auto text-label font-normal text-subtle">
            {t('land.archived.note')}
          </span>
        </summary>
        <ul className="border-t border-divider">
          {parcels.map((parcel) => (
            <ArchivedRow
              key={parcel.id}
              parcel={parcel}
              farmName={
                isAllFarms ? farms.find((farm) => farm.id === parcel.farmId)?.name : undefined
              }
              canWrite={canWrite}
            />
          ))}
        </ul>
      </details>
    </Card>
  );
}
