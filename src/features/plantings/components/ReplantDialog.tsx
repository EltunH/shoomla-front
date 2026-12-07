import { Info, Sprout } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDate, formatDateLong, formatNumber } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Input, Modal, Skeleton, toast } from '@/shared/ui';
import { isNoRoute } from '../api/plantingsApi';
import { isLossFilled, useFillLossMutation, useReplantMutation } from '../api/usePlantingMutations';
import { useReplantCheckQuery } from '../api/usePlantingQueries';
import { lossRows, todayIso } from '../format';
import { useLossReasonText } from '../hooks/useLossReasonText';
import type { LossRef } from '../types';

const LABEL = 'flex flex-col gap-[5px] text-label font-semibold text-ink-2';
const ERROR = 'text-[11.5px] font-semibold text-danger';

type ReplantDialogProps = {
  farmId: string;
  loss: LossRef;
  varietyName: string;
  parcelName: string;
  onClose: () => void;
};

/**
 * Replant F5 (PLANTINGS_SPEC 3.5, map wiki/prototype/Plantings Loss Replant Logic.md §2, P:6638-6670): the free places
 * come from the backend on open (AN-31), so the dialog opens blocked when nothing is free (P:6647) and otherwise caps the
 * count at min(loss, free) with live errors; the save stays grey until the count and the date hold (P:13667-13688).
 * The check is a read the backend lacks (AN-295, BR-39): its 404 leaves «maksimum —» and the form usable; the backend
 * checks on save (`planting.service.ts:601-620`: 3.5.5-replant `free` / `lossQty`, 3.5.5-replant-date) (BW8f3).
 */
export function ReplantDialog({
  farmId,
  loss,
  varietyName,
  parcelName,
  onClose,
}: ReplantDialogProps) {
  const { t } = useTranslation();
  const check = useReplantCheckQuery(farmId, loss.plantingId, loss.id);
  const isCheckMissing = check.isError && isNoRoute(check.error);
  const replant = useReplantMutation(farmId);
  const fill = useFillLossMutation(farmId);
  const reasonOf = useLossReasonText(farmId);
  // The retry key of this open dialog (openapi `clientUuid`): a lost answer's retry returns the planting it made.
  const [clientUuid] = useState(() => crypto.randomUUID());
  // `free: 0` on save still blocks: the rows filled up after the check was read (or no check was read).
  const [isLateBlocked, setLateBlocked] = useState(false);
  // The backend's refusal on save under the fields: the maximum it names, or the date window.
  const [saveError, setSaveError] = useState<string | null>(null);
  const isBlocked = isLateBlocked || check.data?.blocked === true;
  // null: no check read (404), the backend checks on save.
  const max = check.data ? check.data.maxTrees : null;
  const isFreeShort = check.data !== undefined && check.data.freeTrees < loss.qty;
  const [qty, setQty] = useState<string | null>(null);
  const [plantDate, setPlantDate] = useState(todayIso());
  const lockedUntil = useRef(0);
  // One request at a time for the save and the mark (owner rule 2026-11-09); the dialog stays until the answer.
  const inFlight = useInFlight();
  // The count prefilled with the maximum is a start value: only a typed count or another date asks (owner Q722 a).
  const isChanged = useChanged(qty, plantDate);
  // The default is the maximum, once it is known (P:10759).
  const qtyValue = qty ?? (check.data ? String(max) : '');
  // As the prototype's number read (P:8379-8382): the leading digits only, so «1e1» is 1, «1.5» is 2.
  const leading = /^[-+]?\d+(?:[.,]\d+)?/.exec(qtyValue.trim());
  const qtyNumber = leading ? Math.round(Number(leading[0].replace(',', '.'))) : Number.NaN;
  const isQtyGiven = qtyValue.trim() !== '' && Number.isFinite(qtyNumber) && qtyNumber > 0;
  const isQtyOver = isQtyGiven && max !== null && qtyNumber > max;
  const isDateBad = plantDate !== '' && plantDate > todayIso();
  const canSave =
    (check.isSuccess || isCheckMissing) &&
    !isBlocked &&
    isQtyGiven &&
    !isQtyOver &&
    plantDate !== '' &&
    !isDateBad &&
    !replant.isPending;

  const save = () => {
    if (!canSave || Date.now() < lockedUntil.current) return;
    lockedUntil.current = Date.now() + 400;
    // The promise, not mutate's callbacks: the toast still shows when the dialog closes first.
    return replant.mutateAsync({ loss, body: { clientUuid, qty: qtyNumber, plantDate } }).then(
      () => {
        toast.success(t('plantings.replantDialog.done'));
        onClose();
      },
      (error: unknown) => {
        const details = (isApiError(error) ? (error.details ?? {}) : {}) as Record<string, unknown>;
        const rule = isApiError(error) ? error.rule : undefined;
        if (rule === '3.5.5-replant' && details.free === 0) {
          setLateBlocked(true);
          return;
        }
        if (rule === '3.5.5-replant' && typeof details.free === 'number') {
          setSaveError(
            t('plantings.replantDialog.qtyOverFree', { max: formatNumber(details.free) }),
          );
          return;
        }
        if (rule === '3.5.5-replant' && typeof details.lossQty === 'number') {
          setSaveError(
            t('plantings.replantDialog.qtyOverLoss', { max: formatNumber(details.lossQty) }),
          );
          return;
        }
        if (
          rule === '3.5.5-replant-date' &&
          typeof details.lossDate === 'string' &&
          typeof details.today === 'string'
        ) {
          setSaveError(
            t('plantings.replantDialog.dateRange', {
              lossDate: formatDate(details.lossDate),
              today: formatDate(details.today),
            }),
          );
          return;
        }
        // The place was filled meanwhile: nothing is left to replant here (the list is read again).
        if (isLossFilled(error)) {
          toast.error(t('plantings.replantDialog.alreadyFilled'));
          onClose();
          return;
        }
        toast.error(t(errorMessageKey(error)));
      },
    );
  };

  const markFilled = () => {
    // A second click within 400 ms does nothing (gate G-1).
    if (Date.now() < lockedUntil.current) return;
    lockedUntil.current = Date.now() + 400;
    return fill.mutateAsync(loss).then(
      () => {
        toast.success(t('plantings.replantDialog.filled'));
        onClose();
      },
      (error: unknown) => {
        if (isLossFilled(error)) {
          toast.error(t('plantings.replantDialog.alreadyFilled'));
          onClose();
          return;
        }
        toast.error(t(errorMessageKey(error)));
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={isChanged}
      busy={inFlight.pending}
      width="narrow"
      // The form makes five children (P:6641-6669): 880 from 960px up; the blocked card has four and stays 430.
      grows={!isBlocked}
      variant="confirm"
      overlay="agri"
      title={t('plantings.replantDialog.title', { variety: varietyName })}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-input bg-brand-100">
          <Sprout aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('plantings.replantDialog.cancel')}
            </Button>
          </DialogClose>
          {isBlocked ? (
            <Button
              size="lg"
              onClick={() => inFlight.run(markFilled)}
              loading={inFlight.pending}
              className="bg-warning hover:bg-warning"
            >
              {t('plantings.replantDialog.fill')}
            </Button>
          ) : (
            <Button
              size="lg"
              onClick={() => inFlight.run(save)}
              disabled={!canSave}
              loading={inFlight.pending}
              className="hover:bg-brand-600"
            >
              {t('plantings.replantDialog.submit')}
            </Button>
          )}
        </>
      }
    >
      <p className="mb-[14px] text-label leading-[1.55] text-muted">
        {t('plantings.replantDialog.info', {
          parcel: parcelName,
          rows: lossRows(loss),
          qty: formatNumber(loss.qty),
          reason: reasonOf(loss),
          date: formatDateLong(loss.lossDate),
        })}
      </p>
      {check.isPending && <Skeleton className="h-16" />}
      {check.isError && !isCheckMissing && (
        <p role="alert" className="text-label text-danger-strong">
          {t(errorMessageKey(check.error))}
        </p>
      )}
      {isBlocked && (
        <div className="flex items-start gap-2 rounded-callout border border-warning-border bg-warning-tint px-3 py-[10px]">
          <Info aria-hidden className="mt-px size-[14px] flex-none text-warning" />
          <span className="text-label leading-[1.55] text-warning-strong">
            {t('plantings.replantDialog.blocked')}
          </span>
        </div>
      )}
      {(check.isSuccess || isCheckMissing) && !isBlocked && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-3">
            <label className={LABEL}>
              {t('plantings.replantDialog.qty')}
              <Input
                type="number"
                min={1}
                value={qtyValue}
                onChange={(event) => {
                  setQty(event.target.value);
                  setSaveError(null);
                }}
                // P:6652: radius 9, padding 10px 12px, 14px (39 high); 44 on touch screens.
                className="min-h-0 rounded-control px-3 py-[10px] text-input tnum pointer-coarse:min-h-11"
              />
              <span className="text-[10.5px] font-normal text-subtle tnum">
                {t(
                  isFreeShort ? 'plantings.replantDialog.maxFree' : 'plantings.replantDialog.max',
                  {
                    max: max === null ? '—' : formatNumber(max),
                  },
                )}
              </span>
            </label>
            <label className={LABEL}>
              <span>
                {t('plantings.replantDialog.date')} <span className="text-danger">*</span>
              </span>
              <Input
                type="date"
                value={plantDate}
                onChange={(event) => {
                  setPlantDate(event.target.value);
                  setSaveError(null);
                }}
                // P:6653: padding 9px 12px.
                className="min-h-0 rounded-control px-3 py-[9px] text-input pointer-coarse:min-h-11"
              />
            </label>
          </div>
          {isQtyOver && (
            <p className={ERROR}>
              {t(
                isFreeShort
                  ? 'plantings.replantDialog.qtyOverFree'
                  : 'plantings.replantDialog.qtyOverLoss',
                { max: formatNumber(max) },
              )}
            </p>
          )}
          {saveError && <p className={ERROR}>{saveError}</p>}
          {isDateBad && <p className={ERROR}>{t('plantings.replantDialog.futureDate')}</p>}
          <p className="text-badge leading-normal text-subtle">
            {t('plantings.replantDialog.note')}
          </p>
        </div>
      )}
    </Modal>
  );
}
