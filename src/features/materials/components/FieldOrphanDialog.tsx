import { AlertTriangle, Warehouse } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MILLI } from '@/features/field-work';
import { errorMessageKey } from '@/shared/api';
import { formatMoney, formatQuantity } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Field, Input, Modal, toast } from '@/shared/ui';
import { useFieldMoveMutation } from '../api/useMaterialsMutations';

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
  onClose,
}: {
  farmId: string;
  farmName: string;
  action: 'RETURN' | 'WRITE_OFF';
  orphan: FieldOrphan;
  /** 'PARCEL': opened from the kvartal detail, any record moves (AN-182). */
  source?: 'PARCEL';
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const move = useFieldMoveMutation(farmId, action, source ? { source } : {});
  const inFlight = useInFlight();
  const isReturn = action === 'RETURN';
  const [qty, setQty] = useState(String(orphan.quantityMilli / MILLI));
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
      value:
        orphan.lossValue !== null && orphan.lossValue > 0
          ? t('materials.stock.orphan.valueKnown', { amount: formatMoney(orphan.lossValue) })
          : t('materials.stock.orphan.valueNone'),
    },
  );
  const submit = () => {
    if (isOver || isUnreadable || isTooSmall) return;
    return move.mutateAsync(
      {
        id: orphan.recordId,
        quantityMilli: typedMilli > 0 ? Math.min(typedMilli, orphan.quantityMilli) : null,
      },
      {
        onSuccess: (moved) => {
          toast.success(
            t(
              isReturn ? 'materials.stock.orphan.returnSaved' : 'materials.stock.orphan.lossSaved',
              {
                qty: formatQuantity(moved.quantityMilli, moved.unit),
              },
            ),
          );
          onClose();
        },
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );
  };

  return (
    <Modal
      open
      // Escape and an outside click keep it, as the prototype (P:3924, map §0): only «İmtina» closes it.
      onOpenChange={() => undefined}
      width={isReturn ? 'narrow' : 'wide'}
      variant="confirm"
      title={t(
        isReturn ? 'materials.stock.orphan.returnTitle' : 'materials.stock.orphan.lossTitle',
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
          <Button variant="secondary" size="lg" onClick={onClose} disabled={inFlight.pending}>
            {t('materials.stock.orphan.cancel')}
          </Button>
          <Button
            type="submit"
            form="field-orphan"
            size="lg"
            loading={inFlight.pending}
            className={isReturn ? undefined : 'bg-warning hover:bg-warning'}
          >
            {t(
              isReturn
                ? 'materials.stock.orphan.returnConfirm'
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
