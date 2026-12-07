import { RotateCcw, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDate } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { ConfirmDialog, Input, LoadingLabel, toast } from '@/shared/ui';
import { usePhiResolutionMutation } from '../api/useFieldWorkMutations';
import { useMaterialName } from '../hooks/useMaterialName';
import { REASON_MAX } from '../schemas';
import type { WorkEntry } from '../types';

type EntryPhiBlockProps = {
  entry: WorkEntry;
  /** «Partiya həll edildi» / «Geri al»: Sahib and Menecer (owner Q37 b); the backend checks again. */
  canResolve: boolean;
  /** A resolve reason typed in the open form: the detail asks before it closes (owner Q717 a). */
  onDirtyChange: (dirty: boolean) => void;
};

const actionButton = 'min-h-11 rounded-control px-[14px] text-compact';

/**
 * Detail PHI block (P:4484-4495, P:15123-15132): the stored warning with its reason (one line per preparation when
 * several flagged it), and for the Sahib the lot resolution (reason ≥ 5, `POST …/phi-resolution`) or its undo
 * (`POST …/phi-reopen`) (AN-73). A resolved lot stops the sales warning (out of this module).
 */
export function EntryPhiBlock({ entry, canResolve, onDirtyChange }: EntryPhiBlockProps) {
  const { t } = useTranslation();
  const resolution = usePhiResolutionMutation(entry.farmId);
  const [isAsking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  // «Geri al» deletes the Sahib's resolution: confirmed first (owner rule 2026-10-29; the prototype undoes at once).
  // Holds the reason being removed, taken when the question opens; null = closed.
  const [undoReason, setUndoReason] = useState<string | null>(null);
  // The line as the last successful resolution returned it (the detail may hold a journal snapshot); the journal
  // behind refreshes on its own.
  const [saved, setSaved] = useState<WorkEntry['phi'] | undefined>(undefined);
  const phi = saved === undefined ? entry.phi : saved;
  const me = useCurrentUser();
  // The names the line keeps (BR-22 extra), else the catalogue's; the marker: me by `resolvedBy`, else the AN-299 extra,
  // else «—».
  const items = phi?.items ?? [];
  const materialName = useMaterialName(entry.farmId, phi ? [phi, ...items] : []);
  const resolvedBy = (resolved: NonNullable<NonNullable<WorkEntry['phi']>['resolved']>) =>
    resolved.byId !== null && resolved.byId === me.id ? me.name : (resolved.byName ?? '—');

  // One request at a time for the resolve (owner rule 2026-11-09); the undo runs through ConfirmDialog's own guard.
  const inFlight = useInFlight();
  const send = (body: { reason: string } | null) =>
    resolution.mutateAsync(
      { entry, body },
      {
        onSuccess: (updated) => {
          setSaved(updated.phi);
          toast.success(t(body ? 'fieldWork.phi.resolved' : 'fieldWork.phi.undone'));
          setAsking(false);
          setUndoReason(null);
        },
        onError: (failure) => {
          // 422 R-30: the line has no flag (BE work-entry.service.ts:164); 409: marked or reopened meanwhile (the line
          // is read again).
          if (isApiError(failure) && failure.rule === 'R-30') {
            toast.error(t('fieldWork.phi.noFlag'));
            return;
          }
          // Only the resolve form shows the inline reason error; an undo has no reason.
          // The backend takes 5..200 (openapi `ResolvePhiRequestDTO`; gate BG4 G-17).
          if (body && isApiError(failure) && failure.code === 'VALIDATION') {
            setError(
              body.reason.length < 5 ? t('fieldWork.phi.reasonShort') : t('validation.textTooLong'),
            );
            return;
          }
          toast.error(t(errorMessageKey(failure)));
        },
      },
    );
  const confirm = () => {
    if (reason.trim().length < 5) {
      setError(t('fieldWork.phi.reasonShort'));
      return;
    }
    return send({ reason: reason.trim() });
  };
  const isChanged = isAsking && reason.trim() !== '';
  useEffect(() => onDirtyChange(isChanged), [isChanged, onDirtyChange]);

  if (!phi) return null;

  return (
    <div className="mt-3 flex flex-col gap-[9px] rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px]">
      <div className="flex flex-wrap items-start gap-2">
        <ShieldAlert aria-hidden className="mt-0.5 size-[15px] shrink-0 text-warning" />
        <span className="min-w-[180px] flex-1 text-compact leading-normal text-warning-strong">
          {items.length > 1
            ? t('fieldWork.phi.detailMany', {
                count: items.length,
                safe: formatDate(phi.safeFrom),
                reason: phi.reason,
              })
            : t('fieldWork.phi.detail', {
                name: materialName(phi.materialId, phi.materialName),
                sprayed: formatDate(phi.sprayedOn),
                safe: formatDate(phi.safeFrom),
                reason: phi.reason,
              })}
          {phi.resolved
            ? t('fieldWork.phi.detailResolved', {
                reason: phi.resolved.reason,
                by: resolvedBy(phi.resolved),
                at: formatDate(phi.resolved.at),
              })
            : t('fieldWork.phi.detailOpen')}
        </span>
        {canResolve && !isAsking && (
          <button
            type="button"
            disabled={resolution.isPending}
            onClick={() => {
              if (phi.resolved) {
                setUndoReason(phi.resolved.reason);
                return;
              }
              setReason('');
              setError('');
              setAsking(true);
            }}
            className="min-h-11 rounded-[9px] border border-warning-border bg-surface px-3 text-label font-bold text-warning"
          >
            {t(phi.resolved ? 'fieldWork.phi.undo' : 'fieldWork.phi.resolve')}
          </button>
        )}
      </div>
      {/* Several preparations: one line each (openapi `PhiFlagResponseDTO.items`), the reason once above. */}
      {items.length > 1 && (
        <ul className="flex flex-col gap-1 ps-[23px] text-label leading-normal text-warning-strong">
          {items.map((item) => (
            <li key={`${item.materialId}-${item.appliedOn}`}>
              {t('fieldWork.phi.item', {
                name: materialName(item.materialId, item.materialName),
                sprayed: formatDate(item.appliedOn),
                days: item.phiDays,
                safe: formatDate(item.safeOn),
              })}
            </li>
          ))}
        </ul>
      )}
      {isAsking && (
        <div className="flex flex-col gap-2">
          <Input
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError('');
            }}
            maxLength={REASON_MAX}
            aria-label={t('fieldWork.phi.resolveReason')}
            aria-invalid={Boolean(error)}
            placeholder={t('fieldWork.phi.resolvePlaceholder')}
            className="rounded-[9px] border-warning-border px-3 py-[10px] text-body"
          />
          {error && (
            <p role="alert" className="text-label text-danger-strong">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAsking(false)}
              disabled={inFlight.pending}
              className={`${actionButton} border border-border bg-surface font-semibold text-ink-3`}
            >
              {t('fieldWork.phi.resolveCancel')}
            </button>
            <button
              type="button"
              onClick={() => inFlight.run(confirm)}
              disabled={inFlight.pending}
              aria-busy={inFlight.pending || undefined}
              className={`${actionButton} relative bg-warning font-bold text-white disabled:cursor-not-allowed`}
            >
              <LoadingLabel loading={inFlight.pending}>
                {t('fieldWork.phi.resolveConfirm')}
              </LoadingLabel>
            </button>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={undoReason !== null}
        onOpenChange={(open) => !open && setUndoReason(null)}
        title={t('fieldWork.phi.undoTitle', { docNo: entry.docNo })}
        confirmLabel={t('fieldWork.phi.undo')}
        onConfirm={() => send(null)}
        isPending={resolution.isPending}
        icon={<RotateCcw aria-hidden className="size-4" />}
      >
        <p>{t('fieldWork.phi.undoText', { reason: undoReason ?? '' })}</p>
      </ConfirmDialog>
    </div>
  );
}
