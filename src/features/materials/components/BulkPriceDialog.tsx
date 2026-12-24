import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { QEPIK_PER_MANAT, toScaled } from '@/features/field-work';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDate } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  DialogClose,
  ErrorState,
  Field,
  Input,
  ListSkeleton,
  Modal,
  toast,
} from '@/shared/ui';
import { usePriceOverridesMutation } from '../api/useMaterialsMutations';
import { rawQuantity } from '../format';
import { useBatchesQuery, useStockQuery } from '../api/useMaterialsQueries';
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
 * moves no money, it only enters maya (PMt:43). BW8h2: a batch is named by its stock row (the material's label and
 * unit short) and placed in the orchard's store when the backend sends no `place` (AN-277); a batch a work row used in
 * a closed season is refused 422 R-07f until a «Gecikmə səbəbi» is written (owner Q547 a).
 */
export function BulkPriceDialog({ farmId, onClose }: BulkPriceDialogProps) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const batches = useBatchesQuery(farmId, UNPRICED);
  const stock = useStockQuery(farmId);
  const save = usePriceOverridesMutation(farmId);
  // Typed manat per batch id, like the prototype draft `priceFixDraft`.
  const [prices, setPrices] = useState<Record<string, string>>({});
  // Shown after a 422 R-07f; its text goes with the resend.
  const [lateReason, setLateReason] = useState<{ text: string; error?: string } | null>(null);
  // Retry key per set of prices: a lost answer resent does not price twice; other prices are a new request.
  const [idempotencyKeys] = useState(() => new Map<string, string>());
  const rows = batches.data ?? [];
  const priced = rows.filter((batch) => (prices[batch.id] ?? '').trim() !== '');
  // The batches whose typed price was refused at the save; a price typed again clears its own.
  const [invalid, setInvalid] = useState<readonly string[]>([]);

  const farmName = farms.find((farm) => farm.id === farmId)?.name ?? '';
  const stockRow = (batch: MaterialBatch) =>
    stock.data?.find((row) => row.materialId === batch.materialId);
  const nameOf = (batch: MaterialBatch) => stockRow(batch)?.materialName ?? batch.materialName;
  const unitOf = (batch: MaterialBatch) => stockRow(batch)?.unit ?? batch.unit;
  // The record's place (P:11947, AN-277): every batch sits in the orchard's store (Q171 a), built in the app language
  // (FF-X-4), not the backend's Azerbaijani `place`.
  const storePlace = t('materials.stock.storePlace', { farm: farmName });

  const lockText = (batch: MaterialBatch) =>
    batch.lockedBy
      ? [batch.lockedBy.docNo, formatDate(batch.lockedBy.date)].filter(Boolean).join(' · ')
      : null;
  // The prototype refuses the whole save when a typed batch is locked (P:11798): nothing is written.
  const lockedToast = (locked: MaterialBatch[]) =>
    toast.error(
      t('materials.bulkPrice.lockedError', {
        list: locked.map((batch) => `${nameOf(batch)} (${lockText(batch) ?? ''})`).join(', '),
      }),
    );

  // One request at a time (owner rule 2026-11-09).
  const inFlight = useInFlight();
  const submit = () => {
    const unread = priced.filter((batch) => !isPrice(prices[batch.id] ?? '')).map(({ id }) => id);
    setInvalid(unread);
    if (unread.length > 0) return;
    const locked = priced.filter((batch) => batch.lockedBy);
    if (locked.length > 0) {
      lockedToast(locked);
      return;
    }
    if (lateReason && lateReason.text.trim().length < 3) {
      setLateReason({ ...lateReason, error: t('validation.reasonTooShort') });
      return;
    }
    const items = priced.map((batch) => ({
      batchId: batch.id,
      unitPrice: toScaled(prices[batch.id] ?? '', QEPIK_PER_MANAT),
    }));
    const json = JSON.stringify(items);
    const clientUuid = idempotencyKeys.get(json) ?? crypto.randomUUID();
    idempotencyKeys.set(json, clientUuid);
    return save.mutateAsync(
      {
        clientUuid,
        farmId,
        items,
        ...(lateReason ? { lateReason: lateReason.text.trim() } : {}),
      },
      {
        onSuccess: (written) => {
          toast.success(t('materials.bulkPrice.saved', { count: written.length }));
          onClose();
        },
        onError: (error) => {
          // 423 R-52: a batch was received (`lockedBy` does not tell that) or spent in a locked period.
          if (isApiError(error) && error.code === 'LOCKED') {
            toast.error(t('materials.bulkPrice.lockedNow'));
            return;
          }
          // R-07f: a batch was used in a closed season; the price moves its crop cost, so the user says why.
          if (isApiError(error) && error.rule === 'R-07f') {
            setLateReason((current) => current ?? { text: '' });
            return;
          }
          // 3.0.9-2: the line's value out of its range; `max` comes only with a value over it, else it is below one
          // qəpik. The dialog stays open (owner Q655 a).
          if (isApiError(error) && error.rule === '3.0.9-2') {
            const isOver =
              typeof error.details === 'object' && error.details !== null && 'max' in error.details;
            toast.error(t(`materials.bulkPrice.${isOver ? 'priceTooBig' : 'priceTooSmall'}`));
            return;
          }
          // 3.7.5-price: a batch was priced (or voided) after the list was read; the mutation reads it again.
          if (isApiError(error) && error.rule === '3.7.5-price') {
            toast.error(t('materials.bulkPrice.pricedMeanwhile'));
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
      onOpenChange={(open) => !open && onClose()}
      // A typed price or late reason asks before it closes (owner Q717 a).
      dirty={
        Object.values(prices).some((price) => price.trim() !== '') ||
        (lateReason?.text.trim() ?? '') !== ''
      }
      busy={inFlight.pending}
      width="large"
      variant="list"
      title={t('materials.bulkPrice.title')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('common.actions.close')}
            </Button>
          </DialogClose>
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
          const unit = unitOf(batch);
          const isInvalid = invalid.includes(batch.id);
          return (
            <li
              key={batch.id}
              className="flex flex-wrap items-center gap-[10px] rounded-[10px] border border-divider px-3 py-[9px]"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-semibold text-ink">{nameOf(batch)}</div>
                <div className="tnum text-[11px] text-subtle">
                  {t('materials.bulkPrice.meta', {
                    place: storePlace,
                    qty:
                      batch.inStockMilli > 0
                        ? rawQuantity(batch.inStockMilli, unit)
                        : t('materials.bulkPrice.spent', { qty: rawQuantity(0, unit) }),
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
                  name: nameOf(batch),
                  // An opening batch has no document (BW8h1): its place, as the old `docNo` text.
                  docNo: batch.docNo ?? storePlace,
                })}
                value={prices[batch.id] ?? ''}
                aria-invalid={isInvalid}
                aria-describedby={isInvalid ? `price-error-${batch.id}` : undefined}
                onChange={(event) => {
                  setPrices((current) => ({ ...current, [batch.id]: event.target.value }));
                  setInvalid((current) => current.filter((id) => id !== batch.id));
                }}
                className="tnum w-[92px] flex-none rounded-[8px] border border-border bg-surface px-[9px] py-2 text-end text-[12.5px] text-ink outline-none focus-visible:border-brand-400 aria-invalid:border-danger pointer-coarse:text-[16px]"
              />
              <span className="w-14 flex-none text-[11px] text-subtle">
                {t('materials.bulkPrice.unit', { unit })}
              </span>
              {isInvalid && (
                <p
                  id={`price-error-${batch.id}`}
                  role="alert"
                  className="w-full text-end text-[11px] font-semibold text-danger"
                >
                  {t('materials.bulkPrice.priceInvalid')}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {lateReason && (
        <div className="mt-[14px]">
          <Field
            label={t('materials.bulkPrice.lateReason')}
            hint={t('materials.bulkPrice.lateReasonHint')}
            required
            size="compact"
            error={lateReason.error}
          >
            {(control) => (
              <Input
                {...control}
                value={lateReason.text}
                maxLength={200}
                onChange={(event) => setLateReason({ text: event.target.value })}
              />
            )}
          </Field>
        </div>
      )}
    </Modal>
  );
}
