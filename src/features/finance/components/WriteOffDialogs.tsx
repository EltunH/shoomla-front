import { FileSearch, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { termVars, useTerm, useWriteErrorText } from '@/features/farm-scope';
import { fromScaled, QEPIK_PER_MANAT, toScaled } from '@/features/field-work';
import { ROUTES } from '@/shared/config/routes';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { isApiError } from '@/shared/api';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  ConfirmDialog,
  DialogClose,
  Input,
  Modal,
  Textarea,
  toast,
} from '@/shared/ui';
import { useCancelWriteOffMutation, useSetWriteOffValueMutation } from '../api/useFinanceMutations';
import { FORM_INPUT } from '../formInput';
import { writeOffQuantity } from '../records';
import { isMoney } from '../schemas';
import type { WriteOffRow } from '../types';

/** The cancel reason's minimum (openapi `VoidFinanceRequestDTO.reason` 3 .. 200). */
const MIN_REASON = 3;

/**
 * «İtkinin ₼ dəyəri» (P:6703-6713, logic P:13708): a value written later on any Ziyan row; empty clears it. Out of maya
 * and profit, it only joins the journal's known value.
 */
export function WriteOffValueDialog({ row, onClose }: { row: WriteOffRow; onClose: () => void }) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const save = useSetWriteOffValueMutation();
  const [value, setValue] = useState(
    row.value === null ? '' : fromScaled(row.value, QEPIK_PER_MANAT),
  );
  const typed = value.trim();
  const isValid = typed === '' || isMoney(typed);
  const amount = typed === '' || !isValid ? null : toScaled(typed, QEPIK_PER_MANAT);
  // Nothing to save on an empty first value; an empty field clears a written one.
  const next = amount !== null && amount > 0 ? amount : null;
  const canSave = isValid && next !== row.value;
  // The written value is the start (Q722 a).
  const dirty = useChanged(typed);

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const submit = () => {
    if (!canSave) return;
    return save.mutateAsync(
      { id: row.id, source: row.source, value: next },
      {
        onSuccess: () => {
          toast.success(
            t(next !== null ? 'finance.writeOffs.valueSaved' : 'finance.writeOffs.valueCleared'),
          );
          onClose();
        },
        onError: (error) => toast.error(writeErrorText(error)),
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={inFlight.pending}
      variant="confirm"
      // P:6785 `max-width:360px` (audit F2-11), narrower than the shared 420; 22px at the sides below 960 px.
      className="max-w-[360px] max-lg:px-[22px]"
      title={t('finance.writeOffs.valueTitle')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('finance.writeOffs.dismiss')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            onClick={() => inFlight.run(submit)}
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t('finance.writeOffs.save')}
          </Button>
        </>
      }
    >
      <p className="mb-3 text-label leading-[1.55] text-muted">
        {t('finance.writeOffs.valueText')}
      </p>
      <Input
        inputMode="decimal"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t('finance.writeOffs.valuePlaceholder')}
        aria-label={t('finance.writeOffs.valueTitle')}
        aria-invalid={!isValid}
        className={`${FORM_INPUT} tnum`}
      />
      {!isValid && (
        <Callout tone="danger" className="mt-2 text-label">
          {t('finance.writeOffs.valueInvalid')}
        </Callout>
      )}
    </Modal>
  );
}

/** «Ziyan qeydi — detal» (P:6528-6551, logic P:13622-13630): every field of the row and where it comes from. */
export function WriteOffDetailDialog({ row, onClose }: { row: WriteOffRow; onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // The row's own orchard term, also under «Bütün bağlar» (owner Q147 b, AN-192).
  const terms = termVars(useTerm(row.farmId ?? undefined));
  const quantity = writeOffQuantity(t, row);
  const lines: [string, string][] = [
    [
      t('finance.writeOffs.detail.date'),
      row.time
        ? t('finance.writeOffs.detail.dateTime', {
            date: formatDate(row.businessDate),
            time: row.time,
          })
        : formatDate(row.businessDate),
    ],
    [t('finance.writeOffs.detail.category'), t(`finance.writeOffs.categories.${row.category}`)],
    [t('finance.writeOffs.detail.object'), row.object],
    ...(row.description
      ? [[t('finance.writeOffs.detail.description'), row.description] as [string, string]]
      : []),
    [
      t('finance.writeOffs.detail.quantity'),
      !quantity
        ? '—'
        : row.source === 'TREE_LOSS'
          ? t('finance.writeOffs.detail.removed', { quantity })
          : quantity,
    ],
    [
      t('finance.writeOffs.detail.value'),
      row.value !== null && row.value > 0
        ? formatMoney(row.value)
        : t('finance.writeOffs.detail.notWritten'),
    ],
    [t('finance.writeOffs.detail.reason'), row.reason ?? t('finance.writeOffs.detail.notWritten')],
    [t('finance.writeOffs.detail.who'), row.createdByName ?? '—'],
    [
      t('finance.writeOffs.detail.source'),
      row.fromParcelName
        ? t('finance.writeOffs.sources.FIELD', { parcel: row.fromParcelName })
        : // A lot remainder reads as the prototype's «Əl qeydi» line (P:13797: no tree, count or stock move).
          t(`finance.writeOffs.sources.${row.source === 'LOT_REMAINDER' ? 'MANUAL' : row.source}`),
    ],
  ];
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="movement"
      variant="confirm"
      title={t('finance.writeOffs.detail.title')}
      description={t(`finance.writeOffs.categories.${row.category}`)}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-divider">
          <FileSearch aria-hidden className="size-[18px] text-ink-3" />
        </span>
      }
      footer={
        <>
          {row.parcelId && (
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                if (row.parcelId) void navigate(ROUTES.parcel(row.parcelId));
              }}
              className="border-brand-200 bg-brand-50 text-brand-700"
            >
              <MapPin aria-hidden className="size-[14px]" />
              {t('finance.writeOffs.detail.goToParcel', terms)}
            </Button>
          )}
          <Button size="lg" onClick={onClose}>
            {t('finance.writeOffs.detail.close')}
          </Button>
        </>
      }
    >
      <dl>
        {lines.map(([key, value]) => (
          <div key={key} className="flex items-start gap-3 border-b border-canvas py-[7px]">
            <dt className="mt-px w-24 flex-none text-[11px] font-bold tracking-[.02em] text-subtle uppercase">
              {key}
            </dt>
            <dd className="flex-1 text-body leading-normal font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}

/**
 * «Silinsin?» (P:6715-6730, logic P:13713-13719): a record by hand leaves the journal with a reason
 * (`POST /v1/finance/damage-entries/{id}/cancel {farmId, reason}`, no hard delete), its copy stays in the audit. Already
 * void (409) and a closed period (423) say so.
 */
export function WriteOffDeleteDialog({
  row,
  farmId,
  onClose,
}: {
  row: WriteOffRow;
  /** The screen's orchard: the journal rows carry none (AN-192). */
  farmId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const cancel = useCancelWriteOffMutation();
  const [reason, setReason] = useState('');
  const isComplete = reason.trim().length >= MIN_REASON;
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      frame="ziyan"
      // A typed reason asks first (owner Q717 a).
      dirty={reason.trim() !== ''}
      title={t('finance.writeOffs.deleteTitle')}
      confirmLabel={t('finance.writeOffs.delete')}
      isPending={cancel.isPending}
      isBlocked={!isComplete}
      onConfirm={() =>
        isComplete &&
        cancel.mutateAsync(
          { id: row.id, farmId, reason: reason.trim() },
          {
            onSuccess: () => {
              toast.success(t('finance.writeOffs.deleted'));
              onClose();
            },
            onError: (error) => {
              if (isApiError(error) && error.code === 'STALE_UPDATE') {
                toast.error(t('finance.writeOffs.alreadyVoid'));
                onClose();
                return;
              }
              toast.error(writeErrorText(error));
            },
          },
        )
      }
    >
      <p className="mb-2 text-control leading-[1.55] text-ink-2">
        <Trans
          i18nKey="finance.writeOffs.deleteText"
          values={{
            // P:13883: «{category} · {typed description}» (gate G-3).
            label: `${t(`finance.writeOffs.categories.${row.category}`)} · ${row.title ?? row.object}`,
          }}
          components={{ b: <b /> }}
        />
      </p>
      <Textarea
        rows={2}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        // The cancel takes 3 .. 200 (FF gate round 1): a longer reason never reaches the backend.
        maxLength={200}
        aria-label={t('finance.writeOffs.cancelReason')}
        placeholder={t('finance.writeOffs.cancelReasonPlaceholder')}
        className="mb-2 rounded-control px-3 py-[10px] text-body"
      />
      <p className="text-label leading-[1.55] text-muted">{t('finance.writeOffs.deleteAudit')}</p>
    </ConfirmDialog>
  );
}
