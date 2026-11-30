import { useQueries } from '@tanstack/react-query';
import { Waves } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { termVars, useTerm } from '@/features/farm-scope';
import { lakesQueryOptions, type Lake } from '@/features/land';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDateTime } from '@/shared/lib/format';
import { ConfirmDialog, ErrorState, ListSkeleton, toast } from '@/shared/ui';
import { useLakesRefresh, useLakeWaterQuery, useUpdateLakeMutation } from '../api/lakesApi';
import { LakeCard } from './LakeCard';
import { LakeDialog } from './LakeDialog';

type LakesTabProps = {
  farmId: string | null;
  /** The farms of the scope: one, or every farm of «Bütün bağlar». */
  farmIds: readonly string[];
  farmNames: Record<string, string>;
  canWrite: boolean;
  canVoid: boolean;
  /** The open lake dialog: a lake to edit, or null for «Yeni göl». */
  form: { lake: Lake | null } | null;
  onForm: (form: { lake: Lake | null } | null) => void;
};

/**
 * «Göllər» (P:2473-2515, P:10310-10322, P:10441-10489): the lake cards, the empty box, «Arxiv göllər» with «Geri
 * qaytar», the lake dialog. «Bütün bağlar» reads each farm's lakes (no `farmId=all` on `/v1/lakes` yet, AN-323; the
 * farm list is the app's own) and shows them in farm order with the farm label, view only.
 */
export function LakesTab({
  farmId,
  farmIds,
  farmNames,
  canWrite,
  canVoid,
  form,
  onForm,
}: LakesTabProps) {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const vars = termVars(useTerm(farmId ?? undefined));
  const reads = useQueries({ queries: farmIds.map((id) => lakesQueryOptions(id)) });
  const water = useLakeWaterQuery(farmId);
  const [isArchiveOpen, setArchiveOpen] = useState(false);
  const [restoreOf, setRestoreOf] = useState<Lake | null>(null);
  const failed = [...reads, water].find((query) => query.isError);
  const lakes = reads.flatMap((query) => query.data ?? []);
  const live = lakes.filter((lake) => lake.active);
  const archived = lakes.filter((lake) => !lake.active);
  const waterOf = (lakeId: string) => water.data?.find((item) => item.lakeId === lakeId);

  if (failed?.error) {
    return (
      <ErrorState
        error={failed.error}
        onRetry={() => [...reads, water].forEach((query) => void query.refetch())}
      />
    );
  }
  // The cards wait for the water too: «Redaktə» opens with the kvartals of «Suvarır».
  if (reads.some((query) => query.isPending) || water.isPending) return <ListSkeleton />;

  return (
    <>
      {live.length === 0 ? (
        <div className="rounded-card border border-dashed border-disabled bg-surface px-5 py-[30px] text-center">
          <Waves aria-hidden className="mx-auto size-8 text-info-accent" />
          <div className="mt-2 text-input font-bold text-ink">{t('irrigation.lakes.empty')}</div>
          <div className="mt-1 text-compact leading-[1.5] text-ink-3">
            {t('irrigation.lakes.emptyText', vars)}
          </div>
        </div>
      ) : (
        <ul
          aria-label={t('irrigation.lakes.list')}
          className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-3"
        >
          {live.map((lake) => (
            <LakeCard
              key={lake.id}
              lake={lake}
              water={waterOf(lake.id)}
              farmName={farmId === null ? (farmNames[lake.farmId] ?? null) : null}
              canWrite={canWrite}
              onEdit={(item) => onForm({ lake: item })}
            />
          ))}
        </ul>
      )}
      {archived.length > 0 && (
        <div className="mt-[14px] rounded-card border border-border bg-surface px-4 py-[6px]">
          <button
            type="button"
            aria-expanded={isArchiveOpen}
            onClick={() => setArchiveOpen(!isArchiveOpen)}
            className="min-h-11 cursor-pointer text-body font-bold text-ink-3"
          >
            {t(
              isArchiveOpen ? 'irrigation.lakes.archive.open' : 'irrigation.lakes.archive.closed',
              {
                count: archived.length,
              },
            )}
          </button>
          {isArchiveOpen && (
            <ul>
              {archived.map((lake) => (
                <li
                  key={lake.id}
                  className="flex flex-wrap items-center gap-[10px] border-t border-divider py-[10px]"
                >
                  <div className="min-w-[200px] flex-1">
                    <div className="text-control font-bold text-ink">{lake.name}</div>
                    <div className="text-label text-muted tabular-nums">
                      {t('irrigation.lakes.archive.row', {
                        when: lake.archivedAt ? formatDateTime(lake.archivedAt) : '',
                        // Another user's name waits for a user-name read (AN-299).
                        who: lake.archivedById === me.id ? me.name : '—',
                        reason: lake.archiveReason ?? '—',
                      })}
                    </div>
                  </div>
                  {canVoid && (
                    <button
                      type="button"
                      onClick={() => setRestoreOf(lake)}
                      className="min-h-11 cursor-pointer rounded-control border border-border bg-surface px-[14px] text-compact font-semibold text-ink-2 hover:bg-canvas"
                    >
                      {t('irrigation.lakes.archive.restore')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {form && farmId && (
        <LakeDialog
          farmId={farmId}
          lake={form.lake}
          served={form.lake ? (waterOf(form.lake.id)?.parcelIds ?? []) : []}
          canVoid={canVoid}
          onClose={() => onForm(null)}
        />
      )}
      {restoreOf && <RestoreDialog lake={restoreOf} onClose={() => setRestoreOf(null)} />}
    </>
  );
}

/**
 * «Geri qaytar» (P:10473): the prototype restores at once; the app asks first (owner rule: every restore through a
 * confirm). `PATCH {active: true}` needs the LAKES VOID right.
 */
function RestoreDialog({ lake, onClose }: { lake: Lake; onClose: () => void }) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(lake.farmId));
  const update = useUpdateLakeMutation();
  const refresh = useLakesRefresh();
  const confirm = () =>
    update.mutateAsync(
      { lakeId: lake.id, body: { farmId: lake.farmId, updatedAt: lake.updatedAt, active: true } },
      {
        onSuccess: () => {
          toast.success(t('irrigation.lakes.remove.restored'));
          onClose();
        },
        onError: (error) => {
          toast.error(t(errorMessageKey(error)));
          if (isApiError(error) && [403, 404, 409].includes(error.status)) {
            onClose();
            void refresh(lake.farmId);
          }
        },
      },
    );
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      tone="primary"
      width="compact"
      title={t('irrigation.lakes.remove.restoreTitle', { name: lake.name })}
      confirmLabel={t('irrigation.lakes.remove.restore')}
      cancelLabel={t('irrigation.lakes.remove.cancel')}
      onConfirm={confirm}
    >
      <p>{t('irrigation.lakes.remove.restoreText', vars)}</p>
    </ConfirmDialog>
  );
}
