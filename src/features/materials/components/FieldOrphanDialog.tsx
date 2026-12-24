import { AlertTriangle, Warehouse } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MILLI } from '@/features/field-work';
import { accessOf, useCurrentUser } from '@/features/auth';
import { termVars, useTerm, useWriteErrorText } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatMoney, formatQuantity } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Field, Input, Modal, toast } from '@/shared/ui';
import { useFieldMoveMutation } from '../api/useMaterialsMutations';
import { materialPermissions } from '../permissions';

/** No answer, a server failure or an answer that could not be read: the move may have been written. */
const isOutcomeUnknown = (error: unknown) =>
  !isApiError(error) ||
  error.code === 'NETWORK' ||
  error.code === 'CONTRACT' ||
  error.status >= 500;

/** One orphan place of the «Sahədə işlək» group: what the dialogs move (AN-87). */
export type FieldOrphan = {
  recordId: string;
  name: string;
  unit: string;
  location: string;
  quantityMilli: number;
  /** The full qty at the stored price; null without a price or money. */
  lossValue: number | null;
};

/**
 * «Anbara qaytarılsın?» / «Ziyan yazılsın?» (P:3923-3957, map Materials Stock Dialogs Logic §4): the qty starts at the
 * full orphan qty; empty or 0 moves all of it; more than that shows the red line and nothing is sent (P:10247-10280).
 */
export function FieldOrphanDialog({
  farmId,
  farmName,
  action,
  orphan,
  source,
  kvartalName = '',
  onClose,
}: {
  farmId: string;
  farmName: string;
  action: 'RETURN' | 'WRITE_OFF';
  orphan: FieldOrphan;
  /** 'PARCEL': opened from the kvartal detail, any record moves (AN-182). */
  source?: 'PARCEL';
  /** «{product} bağı · {label}» of the kvartal, for the Maya toast (P:10260-10262). */
  kvartalName?: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const terms = termVars(useTerm(farmId));
  const { seesMoney } = materialPermissions(accessOf(useCurrentUser(), farmId));
  const move = useFieldMoveMutation(farmId, action, source ? { source } : {});
  const inFlight = useInFlight();
  const isReturn = action === 'RETURN';
  // The kvartal loss asks where the value goes, every time (P:3941-3947, P:16987-16991).
  const isKvartalLoss = !isReturn && source === 'PARCEL';
  const [mode, setMode] = useState<'ZIYAN' | 'MAYA' | null>(null);
  const writeError = useWriteErrorText();
  const [qty, setQty] = useState(String(orphan.quantityMilli / MILLI));
  // The prefilled full qty is a start value: only a change asks (owner Q722 a).
  const dirty = useChanged(qty.trim(), mode);
  const max = formatQuantity(orphan.quantityMilli, orphan.unit);
  // Read as a number field reads it («.5», «5.», «1e2», a decimal comma); text reads as nothing (P:3928).
  const typed = qty.trim().replace(',', '.');
  const number = typed === '' ? 0 : Number(typed);
  const isUnreadable = typed !== '' && !Number.isFinite(number);
  const typedMilli = isUnreadable ? 0 : Math.round(number * MILLI);
  const maxUnits = orphan.quantityMilli / MILLI;
  // Up to 0.004 over still passes (P:10249); 0.004 or less moves nothing (P:10254).
  const isOver = number > maxUnits + 0.004;
  const isTooSmall = number > 0 && number <= 0.004;
  const text = t(
    isReturn ? 'materials.stock.orphan.returnText' : 'materials.stock.orphan.lossText',
    {
      qty: max,
      name: orphan.name,
      place: orphan.location,
      farm: farmName,
      ...terms,
      value:
        orphan.lossValue !== null && orphan.lossValue > 0
          ? t('materials.stock.orphan.valueKnown', { amount: formatMoney(orphan.lossValue) })
          : t(`materials.stock.orphan.${seesMoney ? 'valueNone' : 'valueHidden'}`),
    },
  );
  const submit = () => {
    if (isOver || isUnreadable || isTooSmall) return;
    // The grey «Seçin» stays clickable and asks for the choice (P:10251).
    if (isKvartalLoss && mode === null) {
      toast.error(t('materials.parcelField.pickMode'));
      return;
    }
    // The promise, not mutate's callbacks: moving a kvartal's last record hides its block (and this dialog) before the
    // other refetches end (an open row card's read), and TanStack drops the callbacks of an unmounted observer (MX-5).
    return move
      .mutateAsync({
        id: orphan.recordId,
        quantityMilli: typedMilli > 0 ? Math.min(typedMilli, orphan.quantityMilli) : null,
        ...(isKvartalLoss && mode ? { mode } : {}),
      })
      .then(
        (moved) => {
          const qty = formatQuantity(moved.quantityMilli, moved.unit);
          toast.success(
            mode === 'MAYA'
              ? // A record without a price moves no value into the maya: the toast claims none.
                orphan.lossValue
                ? t('materials.parcelField.mayaSaved', { place: kvartalName })
                : t('materials.parcelField.mayaSavedNoValue')
              : t(
                  isReturn
                    ? 'materials.stock.orphan.returnSaved'
                    : 'materials.stock.orphan.lossSaved',
                  { qty },
                ),
          );
          onClose();
        },
        (error: unknown) => {
          // The request has no retry key: a second send could move a part twice. So nothing is sent again: the dialog
          // closes, the lists are read again (the mutation) and the text asks to look there.
          if (isOutcomeUnknown(error)) {
            toast.error(t('materials.stock.orphan.errors.unknown'));
            onClose();
            return;
          }
          if (!isApiError(error)) return;
          // Moved, cut or back on real rows since the list was read.
          if (error.code === 'STALE_UPDATE' || error.code === 'NOT_FOUND') {
            toast.error(t('materials.stock.orphan.errors.changed'));
            onClose();
            return;
          }
          toast.error(
            error.code === 'VALIDATION' && error.field === 'materialId'
              ? t('materials.stock.orphan.errors.noMaterial')
              : error.code === 'VALIDATION' && error.field === 'quantityMilli'
                ? t('materials.stock.orphan.errors.quantity')
                : // A 423 R-52 names the orchard and its lock date (P:10252, the prototype's `lockToast`).
                  writeError(error),
          );
        },
      );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={inFlight.pending}
      width={isReturn ? 'narrow' : 'wide'}
      variant="confirm"
      title={t(
        isReturn
          ? 'materials.stock.orphan.returnTitle'
          : isKvartalLoss
            ? 'materials.parcelField.lossTitle'
            : 'materials.stock.orphan.lossTitle',
      )}
      icon={
        <span
          className={
            isReturn
              ? 'flex size-[34px] shrink-0 items-center justify-center rounded-control bg-brand-50'
              : 'flex size-[34px] shrink-0 items-center justify-center rounded-control bg-warning-tint'
          }
        >
          {isReturn ? (
            <Warehouse aria-hidden className="size-[17px] text-brand-600" />
          ) : (
            <AlertTriangle aria-hidden className="size-[17px] text-warning" />
          )}
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('materials.stock.orphan.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="field-orphan"
            size="lg"
            loading={inFlight.pending}
            aria-disabled={isKvartalLoss && mode === null ? true : undefined}
            className={
              isReturn
                ? undefined
                : isKvartalLoss && mode === null
                  ? 'cursor-not-allowed bg-disabled hover:bg-disabled'
                  : 'bg-warning hover:bg-warning'
            }
          >
            {isKvartalLoss && mode === null
              ? t('materials.parcelField.pick')
              : t(
                  isReturn
                    ? 'materials.stock.orphan.returnConfirm'
                    : mode === 'MAYA'
                      ? 'materials.parcelField.mayaConfirm'
                      : 'materials.stock.orphan.lossConfirm',
                )}
          </Button>
        </>
      }
    >
      <form
        id="field-orphan"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        className="flex flex-col gap-3"
      >
        <p className="text-compact leading-[1.7] text-ink-3 tnum">{text}</p>
        {isKvartalLoss && (
          // «Dəyər hara yazılsın? *» with two 48px segments (P:3941-3947).
          <div className="mt-1">
            <p className="mb-1.5 text-[12px] font-semibold text-ink-2">
              {t('materials.parcelField.modeLabel')} <span className="text-danger">*</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(['ZIYAN', 'MAYA'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={mode === option}
                  onClick={() => setMode(option)}
                  className={cn(
                    'min-h-12 cursor-pointer rounded-[9px] border px-2.5 py-2 text-[13px] leading-[1.3] font-bold',
                    mode === option
                      ? 'border-warning bg-warning-tint text-warning-strong'
                      : 'border-border bg-white text-ink-2',
                  )}
                >
                  {t(`materials.parcelField.modes.${option}.label`)}
                  <br />
                  <span className="text-[11px] font-medium">
                    {t(`materials.parcelField.modes.${option}.hint`, terms)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        <Field
          label={t(
            isReturn ? 'materials.stock.orphan.returnQty' : 'materials.stock.orphan.lossQty',
            {
              max,
            },
          )}
          size="compact"
          error={
            isOver
              ? t(
                  isReturn
                    ? 'materials.stock.orphan.returnOver'
                    : 'materials.stock.orphan.lossOver',
                  {
                    max,
                  },
                )
              : undefined
          }
        >
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              value={qty}
              // The prototype drops every «-» as typed (P:3928).
              onChange={(event) => setQty(event.target.value.replaceAll('-', ''))}
            />
          )}
        </Field>
        <p className="text-[10.5px] text-muted">
          {t(isReturn ? 'materials.stock.orphan.returnHint' : 'materials.stock.orphan.lossHint')}
        </p>
        {!isReturn && (
          <p className="text-badge leading-[1.6] text-muted">
            {t('materials.stock.orphan.lossNote')}
          </p>
        )}
      </form>
    </Modal>
  );
}
