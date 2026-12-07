import { Archive, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Modal, Textarea, toast } from '@/shared/ui';
import { useDeleteParcelMutation, useUpdateParcelMutation } from '../api/useParcelMutations';
import { parcelLinksSchema } from '../schemas';
import type { Parcel, ParcelLinks } from '../types';

const LINK_KINDS = ['plantings', 'workEntries', 'materials', 'financeRecords'] as const;

/** 422 `3.3.5-fuel` (BE parcel.service.ts:314): the document numbers of the fuel issued to a pending work row. */
function fuelDocsOf(error: unknown) {
  if (!isApiError(error) || error.rule !== '3.3.5-fuel') return null;
  const { details } = error;
  const docs =
    typeof details === 'object' && details !== null && 'fuelDocNos' in details
      ? details.fuelDocNos
      : null;
  return Array.isArray(docs) ? docs.filter((doc) => typeof doc === 'string') : [];
}

type DeleteParcelDialogProps = {
  parcel: Parcel;
  /** «{product} bağı · {label}» (P:13224). */
  name: string;
  farmName: string;
  /**
   * The backend's linked-record counts read when «Sil» was clicked (AN-17); null when that read failed (NOT IN BACKEND
   * YET, BR-35): then only the archive is offered (owner Q524 a, §46).
   */
  links: ParcelLinks | null;
  onClose: () => void;
  /** After a hard delete: the kvartal is gone, the page goes to the list. */
  onDeleted: () => void;
};

/**
 * «Sil» (map wiki/prototype/Land Tenure Archive Logic.md §4, P:6897-6924, P:13219-13252): a kvartal without linked
 * records is deleted for good («Bu kvartal silinsin?»); one with records is archived with a reason of at least 3
 * characters («Bu kvartal arxivə göndərilsin?»). The texts carry the orchard's own term with no case ending (owner
 * Q128, Q132 b): lower-cased inside a sentence like the other land texts, as typed at a sentence start. The counts and the outcome are the backend's (AN-17): a 409 on delete brings new counts
 * and turns the dialog into the archive form.
 */
export function DeleteParcelDialog({
  parcel,
  name,
  farmName,
  links,
  onClose,
  onDeleted,
}: DeleteParcelDialogProps) {
  const { t } = useTranslation();
  const { level2 } = useTerm(parcel.farmId);
  const term = { term: level2.toLocaleLowerCase('az'), Term: level2 };
  const update = useUpdateParcelMutation(parcel.farmId);
  const remove = useDeleteParcelMutation(parcel.farmId);
  const reasonId = useId();
  const [counts, setCounts] = useState(links);
  const [reason, setReason] = useState('');
  // One request at a time (owner rule 2026-11-09); the dialog stays until the answer.
  const inFlight = useInFlight();
  const isArchive = counts === null || LINK_KINDS.some((kind) => counts[kind] > 0);
  const isReasonOk = reason.trim().length >= 3;

  // The promise, not per-call callbacks: the refetched ARCHIVED parcel unmounts the detail and this dialog before the
  // success is dispatched (gate F-B12-3 G-1); the detail's loader then sends the user to the list (G-5).
  const archive = () => {
    if (!isReasonOk) {
      toast.error(t('land.archive.reasonShort'));
      return;
    }
    return update
      .mutateAsync({ parcel, body: { status: 'ARCHIVED', archiveReason: reason.trim() } })
      .then(
        () => toast.success(t('land.archive.done', { name })),
        (error: unknown) => toast.error(t(errorMessageKey(error))),
      );
  };
  const hardDelete = () =>
    remove.mutateAsync(parcel.id).then(
      () => {
        toast.success(t('land.delete.done', { name }));
        onDeleted();
      },
      (error: unknown) => {
        // A record was linked meanwhile: the mock answers with the counts (BR-35 extra), the dialog becomes the archive
        // form.
        const fresh =
          isApiError(error) && error.status === 409
            ? parcelLinksSchema.safeParse(error.details)
            : null;
        const fuelDocs = fuelDocsOf(error);
        if (fresh?.success) setCounts(fresh.data);
        else if (fuelDocs)
          toast.error(t('land.delete.fuel', { ...term, docs: fuelDocs.join(', ') }));
        else toast.error(t(errorMessageKey(error)));
      },
    );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // A typed archive reason asks first (owner Q717 a).
      dirty={isArchive && reason.trim() !== ''}
      busy={inFlight.pending}
      width={isArchive ? 'wide' : 'narrow'}
      variant="confirm"
      title={t(isArchive ? 'land.archive.title' : 'land.delete.title', term)}
      icon={
        <span
          className={cn(
            'flex size-[38px] shrink-0 items-center justify-center rounded-input',
            isArchive ? 'bg-warning-soft' : 'bg-danger-soft',
          )}
        >
          {isArchive ? (
            <Archive aria-hidden className="size-[18px] text-warning-accent" />
          ) : (
            <Trash2 aria-hidden className="size-[18px] text-danger" />
          )}
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" className="min-h-11" disabled={inFlight.pending}>
              {t('land.archive.cancel')}
            </Button>
          </DialogClose>
          {isArchive ? (
            <Button
              size="lg"
              // Stays clickable while the reason is short, to tell why (P:13239).
              aria-disabled={!isReasonOk}
              className={cn(
                'min-h-11',
                isReasonOk
                  ? 'bg-warning-accent hover:bg-warning-accent'
                  : 'cursor-not-allowed bg-disabled hover:bg-disabled',
              )}
              onClick={() => inFlight.run(archive)}
              loading={inFlight.pending}
            >
              {t('land.archive.confirm')}
            </Button>
          ) : (
            <Button
              variant="danger"
              size="lg"
              className="min-h-11"
              onClick={() => inFlight.run(hardDelete)}
              loading={inFlight.pending}
            >
              {t('land.delete.confirm')}
            </Button>
          )}
        </>
      }
    >
      {isArchive ? (
        <>
          <p
            data-testid="archive-links"
            className="rounded-control border border-caution-border bg-caution-tint px-3 py-[9px] text-compact leading-normal text-caution-ink"
          >
            {counts === null
              ? t('land.archive.noLinks', term)
              : t('land.archive.links', {
                  ...term,
                  parts: LINK_KINDS.filter((kind) => counts[kind] > 0)
                    .map((kind) =>
                      t(`land.archive.parts.${kind}`, { n: formatNumber(counts[kind]) }),
                    )
                    .join(' · '),
                })}
          </p>
          <label
            htmlFor={reasonId}
            className="mt-3 mb-1.5 block text-compact font-semibold text-ink-2"
          >
            {t('land.archive.reason')}
          </label>
          <Textarea
            id={reasonId}
            rows={2}
            // `archiveReason` 3 .. 200 (BR-37, the lake archive's rule; FF-c-1).
            maxLength={200}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t('land.archive.placeholder')}
            className="min-h-0 rounded-control px-3 py-[10px] text-input leading-[normal]"
          />
        </>
      ) : (
        <>
          <p className="text-[13.5px] leading-normal text-ink-2">
            {t('land.delete.body', { farm: farmName, name })}
          </p>
          <p className="mt-1.5 text-label leading-normal text-muted">
            {t('land.delete.note', term)}
          </p>
        </>
      )}
    </Modal>
  );
}
