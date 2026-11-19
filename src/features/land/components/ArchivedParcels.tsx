import { useQueries } from '@tanstack/react-query';
import { Archive, ArchiveRestore } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useTerm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { formatDateTime } from '@/shared/lib/format';
import { Button, Card, ConfirmDialog, ErrorState, toast } from '@/shared/ui';
import { allParcelsQueryOptions } from '../api/useLandQueries';
import { useUpdateParcelMutation } from '../api/useParcelMutations';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useProductName } from '../hooks/useProductName';
import { landPermissions } from '../permissions';
import type { Parcel } from '../types';

function RestoreButton({ parcel, label, name }: { parcel: Parcel; label: string; name: string }) {
  const { t } = useTranslation();
  // The parcel's own orchard term, as typed at the sentence start, lower-cased inside (owner Q128, Q132 b).
  const { level2 } = useTerm(parcel.farmId);
  const update = useUpdateParcelMutation(parcel.farmId);
  const [isAsking, setAsking] = useState(false);
  const handleRestore = () =>
    update.mutateAsync(
      { parcel, body: { status: 'ACTIVE' } },
      {
        // The restored parcel leaves the archive list, which unmounts this button and its dialog.
        onSuccess: () => toast.success(t('land.archived.restored', { name })),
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
        <p>
          {t('land.archived.restoreText', { Term: level2, term: level2.toLocaleLowerCase('az') })}
        </p>
      </ConfirmDialog>
    </>
  );
}

type ArchivedRowProps = {
  parcel: Parcel;
  /** The parcel's orchard (prototype sub-line «{orchard} · arxivə: …», P:865). */
  farmName: string;
  /** A writer inside one orchard restores (owner Q15: Sahib and Menecer). */
  canWrite: boolean;
  /** A role that may never restore reads why (P:871-873, audit LND-03). */
  showNoRestore: boolean;
};

/** One archived parcel, in its own orchard's words (owner N5 a), with when, who and why (P:864-873, AN-17). */
function ArchivedRow({ parcel, farmName, canWrite, showNoRestore }: ArchivedRowProps) {
  const { t } = useTranslation();
  const label = useParcelLabel(parcel.farmId)(parcel);
  const productName = useProductName(parcel.farmId);
  const name = `${t('land.group', { product: productName(parcel.productId, parcel.productName) })} · ${label}`;
  return (
    <li
      data-testid="archived-row"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-divider px-4 py-3 first:border-t-0"
    >
      <span className="flex min-w-0 flex-col gap-[3px]">
        <span className="text-[13.5px] font-semibold text-ink-2">{name}</span>
        <span data-testid="archived-sub" className="text-[11.5px] text-subtle tnum">
          {t('land.archived.sub', {
            farm: farmName,
            when: parcel.archivedAt ? formatDateTime(parcel.archivedAt) : '—',
            who: parcel.archivedBy ?? '—',
          })}
        </span>
        <span className="text-label text-muted">
          {t('land.archived.reason', { reason: parcel.archiveReason || '—' })}
        </span>
      </span>
      {canWrite && <RestoreButton parcel={parcel} label={label} name={name} />}
      {showNoRestore && (
        <span className="text-[11.5px] text-subtle">{t('land.archived.noRestore')}</span>
      )}
    </li>
  );
}

/**
 * Archived parcels (LAND_SPEC V1d) of one orchard, or of every orchard under «Bütün bağlar» (P:852, `farmMatch`),
 * collapsed by default, each row with its orchard, when, who and why (AN-17). Renders nothing while loading or when the
 * archive is empty: it is a secondary section below the list.
 */
export function ArchivedParcels({
  farms,
  canWrite,
}: {
  farms: { id: string; name: string }[];
  canWrite: boolean;
}) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  // The selected orchard's term; «Bütün bağlar» has none, so the base term (`useTerm`).
  const term = useTerm().level2.toLocaleLowerCase('az');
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
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 bg-canvas px-4 py-3">
          <span aria-hidden className="text-subtle">
            <span className="group-open:hidden">▸</span>
            <span className="hidden group-open:inline">▾</span>
          </span>
          <Archive aria-hidden className="size-4 text-subtle" />
          <span className="text-[13.5px] font-bold text-ink-3">
            {t('land.archived.title', { count: parcels.length, term })}
          </span>
          <span className="ms-auto text-label font-normal text-subtle">
            {t('land.archived.note')}
          </span>
        </summary>
        <ul className="border-t border-divider">
          {parcels.map((parcel) => (
            <ArchivedRow
              key={parcel.id}
              parcel={parcel}
              farmName={farms.find((farm) => farm.id === parcel.farmId)?.name ?? '—'}
              canWrite={canWrite}
              showNoRestore={!landPermissions(role).canWrite}
            />
          ))}
        </ul>
      </details>
    </Card>
  );
}
