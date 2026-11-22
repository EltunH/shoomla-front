import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { QEPIK_PER_MANAT, toScaled } from '@/features/field-work';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDate } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ErrorState, ListSkeleton, Modal, toast } from '@/shared/ui';
import { usePriceOverridesMutation } from '../api/useMaterialsMutations';
import { rawQuantity } from '../format';
import { useBatchesQuery } from '../api/useMaterialsQueries';
import { isPrice } from '../schemas';
import type { MaterialBatch } from '../types';

type BulkPriceDialogProps = {
  farmId: string;
  onClose: () => void;
};

const UNPRICED = { unpriced: true } as const;

/**
 * F3 «Toplu qiymət — qiymətsiz qeydlər» (MATERIALS_SPEC 3.3, P:3930-3954, logic P:11786-11800). The list is the
 * backend's unpriced batches, spent ones included (owner Q46 a); the lock flag is the backend's (AN-88). A late price
 * moves no money, it only enters maya (PMt:43).
 */
export function BulkPriceDialog({ farmId, onClose }: BulkPriceDialogProps) {
  const { t } = useTranslation();
  const batches = useBatchesQuery(farmId, UNPRICED);
  const save = usePriceOverridesMutation(farmId);
  // Typed manat per batch id, like the prototype draft `priceFixDraft`.
  const [prices, setPrices] = useState<Record<string, string>>({});
  const rows = batches.data ?? [];
  const priced = rows.filter((batch) => isPrice(prices[batch.id] ?? ''));

  const lockText = (batch: MaterialBatch) =>
    batch.lockedBy ? `${batch.lockedBy.docNo} · ${formatDate(batch.lockedBy.date)}` : null;
  // The prototype refuses the whole save when a typed batch is locked (P:11798): nothing is written.
  const lockedToast = (locked: MaterialBatch[]) =>
    toast.error(
      t('materials.bulkPrice.lockedError', {
        list: locked
          .map((batch) => `${batch.materialName ?? '—'} (${lockText(batch) ?? ''})`)
          .join(', '),
      }),
    );

  // One request at a time (owner rule 2026-11-09).
  const inFlight = useInFlight();
  const submit = () => {
    const locked = priced.filter((batch) => batch.lockedBy);
    if (locked.length > 0) {
      lockedToast(locked);
      return;
    }
    return save.mutateAsync(
      priced.map((batch) => ({
        batchId: batch.id,
        unitPrice: toScaled(prices[batch.id] ?? '', QEPIK_PER_MANAT),
      })),
      {
        onSuccess: ({ count }) => {
          toast.success(t('materials.bulkPrice.saved', { count }));
          onClose();
        },
        onError: (error) => {
          // 423 R-52: a batch was spent in a locked period after the list was read; the list re-reads with the flag.
          if (isApiError(error) && error.code === 'LOCKED') {
            toast.error(t('materials.bulkPrice.lockedNow'));
            return;
          }
          toast.error(t(errorMessageKey(error)));
        },
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !inFlight.pending && onClose()}
      width="large"
      variant="list"
      title={t('materials.bulkPrice.title')}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={inFlight.pending}>
            {t('common.actions.close')}
          </Button>
          <Button
            size="lg"
            onClick={() => inFlight.run(submit)}
            // Grey until one price is typed (`priceFixSaveN`, P:16811).
            disabled={priced.length === 0}
            loading={inFlight.pending}
          >
            {t('materials.bulkPrice.save')}
          </Button>
        </>
      }
    >
      <p className="mb-[14px] text-[12px] leading-[1.55] text-muted">
        <Trans i18nKey="materials.bulkPrice.intro" components={{ strong: <strong /> }} />
      </p>
      {batches.isError && (
        <ErrorState error={batches.error} onRetry={() => void batches.refetch()} />
      )}
      {batches.isPending && <ListSkeleton />}
      <ul className="flex flex-col gap-2">
        {rows.map((batch) => {
          const lock = lockText(batch);
          return (
            <li
              key={batch.id}
              className="flex items-center gap-[10px] rounded-[10px] border border-divider px-3 py-[9px]"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-semibold text-ink">
                  {batch.materialName ?? '—'}
                </div>
                <div className="tnum text-[11px] text-subtle">
                  {t('materials.bulkPrice.meta', {
                    // The record's place as the backend sends it (P:11947, AN-277).
                    // BW8h1: the place, name and unit are the mock's BR-56 extras («—» / none without them, BW8h2).
                    place: batch.place ?? '—',
                    qty:
                      batch.inStockMilli > 0
                        ? rawQuantity(batch.inStockMilli, batch.unit ?? '')
                        : t('materials.bulkPrice.spent', { qty: rawQuantity(0, batch.unit ?? '') }),
                  })}
                  {lock && t('materials.bulkPrice.locked', { lock })}
                </div>
              </div>
              {/* Text with a decimal keyboard, not type=number: a number input drops «1,2» (the app's decimal comma). */}
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                aria-label={t('materials.bulkPrice.priceOf', {
                  name: batch.materialName ?? '—',
                  // An opening batch has no document (BW8h1): its place, as the old `docNo` text.
                  docNo: batch.docNo ?? batch.place ?? '—',
                })}
                value={prices[batch.id] ?? ''}
                onChange={(event) =>
                  setPrices((current) => ({ ...current, [batch.id]: event.target.value }))
                }
                className="tnum w-[92px] flex-none rounded-[8px] border border-border bg-surface px-[9px] py-2 text-end text-[12.5px] text-ink outline-none focus-visible:border-brand-400 pointer-coarse:text-[16px]"
              />
              <span className="w-14 flex-none text-[11px] text-subtle">
                {t('materials.bulkPrice.unit', { unit: batch.unit ?? '' })}
              </span>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
