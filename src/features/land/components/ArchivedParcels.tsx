import { Archive, ArchiveRestore } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { Button, Card, ConfirmDialog, ErrorState, toast } from '@/shared/ui';
import { useParcelsQuery } from '../api/useLandQueries';
import { useUpdateParcelMutation } from '../api/useParcelMutations';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useProductName } from '../hooks/useProductName';
import type { Parcel } from '../types';

function RestoreButton({ parcel, label }: { parcel: Parcel; label: string }) {
  const { t } = useTranslation();
  const update = useUpdateParcelMutation(parcel.farmId);
  const [isAsking, setAsking] = useState(false);
  const handleRestore = () => {
    update.mutate(
      { parcel, body: { status: 'ACTIVE' } },
      {
        // The restored parcel leaves the archive list, which unmounts this button and its dialog.
        onSuccess: () => toast.success(t('land.archived.restored', { label })),
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );
  };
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

/**
 * Archived parcels (LAND_SPEC V1d), collapsed by default. Reason and who/when are not in the API yet (L-24).
 * Renders nothing while loading or when the archive is empty: it is a secondary section below the list.
 */
export function ArchivedParcels({ farmId, canWrite }: { farmId: string; canWrite: boolean }) {
  const { t } = useTranslation();
  const query = useParcelsQuery(farmId, 'ARCHIVED');
  const productName = useProductName(farmId);
  const parcelLabel = useParcelLabel();

  if (query.isError) {
    return (
      <div className="mt-[14px]">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  const parcels = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages[0]?.meta.total ?? 0;
  if (total === 0) return null;

  return (
    <Card className="mt-[14px]">
      <details>
        <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-control font-semibold text-ink-2">
          <Archive aria-hidden className="size-4 text-muted" />
          {t('land.archived.title', { count: total })}
          <span className="ms-auto text-label font-normal text-subtle">
            {t('land.archived.note')}
          </span>
        </summary>
        <ul className="border-t border-divider">
          {parcels.map((parcel) => {
            const label = parcelLabel(parcel);
            return (
              <li
                key={parcel.id}
                className="flex items-center justify-between gap-3 border-t border-divider px-4 py-3 first:border-t-0"
              >
                <span className="text-body font-semibold text-ink-2">
                  {t('land.group', { product: productName(parcel.productId) })} · {label}
                </span>
                {canWrite && <RestoreButton parcel={parcel} label={label} />}
              </li>
            );
          })}
        </ul>
      </details>
    </Card>
  );
}
