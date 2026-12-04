import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import type { Lake } from '@/features/land';
import { errorMessageKey, isApiError } from '@/shared/api';
import { ConfirmDialog, Field, Input, toast } from '@/shared/ui';
import { useDeleteLakeMutation, useLakesRefresh, useUpdateLakeMutation } from '../api/lakesApi';

/** Backend `LAKE_LIMIT` reason 3 .. 200 (P:10466 `trim().length >= 3`). */
const REASON_MIN = 3;
const REASON_MAX = 200;

/** What a 422 R-33 says draws on the lake: its water facts, or the parcels bound to it (checked first). */
type Usage = { factCount: number } | { parcelCount: number };

function usageOf(error: unknown): Usage | null {
  if (!isApiError(error) || error.rule !== 'R-33') return null;
  const { details } = error;
  if (typeof details !== 'object' || details === null) return null;
  if ('factCount' in details && typeof details.factCount === 'number')
    return { factCount: details.factCount };
  if ('parcelCount' in details && typeof details.parcelCount === 'number')
    return { parcelCount: details.parcelCount };
  return null;
}

type LakeRemoveDialogProps = {
  lake: Lake;
  /** «İmtina» and a refusal: this dialog only, the lake dialog stays (P:10467 `lkDelClose`). */
  onClose: () => void;
  /** Deleted or archived: both dialogs close (P:10471). */
  onDone: () => void;
};

/**
 * «Sil / Arxiv» (P:3642-3654, P:10459-10471). The prototype counts the lake's records first and offers either a plain
 * delete or the archive with a reason. The backend has no such count on the read yet (AN-322, IQ-8): until then the
 * dialog confirms a delete, and a 422 R-33 with `factCount` / `parcelCount` (lake.service.ts `remove`) turns it into the
 * archive choice with that count (interim, session lead 2026-12-01). Escape and an outside click keep it open.
 */
export function LakeRemoveDialog({ lake, onClose, onDone }: LakeRemoveDialogProps) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(lake.farmId));
  const remove = useDeleteLakeMutation();
  const update = useUpdateLakeMutation();
  const refresh = useLakesRefresh();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();

  const onRefused = (error: unknown) => {
    toast.error(t(errorMessageKey(error)));
    // 403: no VOID right; 404 / 409: deleted or changed meanwhile. Close and show the lakes as they are now.
    if (isApiError(error) && [403, 404, 409].includes(error.status)) {
      onClose();
      void refresh(lake.farmId);
    }
  };
  const done = (key: 'deleted' | 'archived') => {
    toast.success(t(`irrigation.lakes.remove.${key}`));
    onDone();
  };

  const confirm = () =>
    usage === null
      ? remove.mutateAsync(
          { lakeId: lake.id, farmId: lake.farmId },
          {
            onSuccess: () => done('deleted'),
            onError: (error) => {
              const found = usageOf(error);
              if (found) setUsage(found);
              else onRefused(error);
            },
          },
        )
      : update.mutateAsync(
          {
            lakeId: lake.id,
            body: {
              farmId: lake.farmId,
              updatedAt: lake.updatedAt,
              active: false,
              archiveReason: trimmed,
            },
          },
          { onSuccess: () => done('archived'), onError: onRefused },
        );

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      // The archive asks a reason: it stays on Escape (owner Q691 a); the plain delete closes (Q710 a).
      dismissible={usage === null}
      frame="lake"
      title={t(
        usage === null
          ? 'irrigation.lakes.remove.deleteTitle'
          : 'irrigation.lakes.remove.archiveTitle',
        { name: lake.name },
      )}
      confirmLabel={t(
        usage === null ? 'irrigation.lakes.remove.delete' : 'irrigation.lakes.remove.archive',
      )}
      cancelLabel={t('irrigation.lakes.remove.cancel')}
      isBlocked={usage !== null && trimmed.length < REASON_MIN}
      onConfirm={confirm}
    >
      {usage === null ? (
        <p className="leading-[1.55]">{t('irrigation.lakes.remove.deleteText', vars)}</p>
      ) : (
        <>
          <p className="leading-[1.55]">
            {'factCount' in usage
              ? t('irrigation.lakes.remove.facts', { count: usage.factCount })
              : t('irrigation.lakes.remove.parcels', { ...vars, count: usage.parcelCount })}{' '}
            {t('irrigation.lakes.remove.archiveText', vars)}
          </p>
          <Field label={t('irrigation.lakes.remove.reason')} required>
            {(control) => (
              <Input
                {...control}
                maxLength={REASON_MAX}
                placeholder={t('irrigation.lakes.remove.reasonPlaceholder')}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            )}
          </Field>
        </>
      )}
    </ConfirmDialog>
  );
}
