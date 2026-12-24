import { zodResolver } from '@hookform/resolvers/zod';
import { Leaf } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { useParcelLabel, useProductName, type Parcel } from '@/features/land';
import { lossReasonName, useLossReasonPickerQuery } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { VALIDATION_KEYS } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatNumber, formatOrdinalAz } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, ErrorState, Field, Input, Modal, Select, toast } from '@/shared/ui';
import { useRowTreesQuery } from '../api/usePlantingQueries';
import { useAddLossMutation, useMovePlantingMutation } from '../api/usePlantingMutations';
import { formatRowRanges, todayIso } from '../format';
import { lossFormSchema, REASON_MAX, ROW_SPAN } from '../schemas';
import type { LossFormValues, Planting } from '../types';

const CUSTOM = '__custom';

type LossDialogProps = {
  farmId: string;
  planting: Planting;
  parcel: Parcel;
  varietyName: string;
  /** Other active parcels of the farm growing the planting's product: where trees can move to (P:13615). */
  moveTargets: Parcel[];
  onClose: () => void;
};

/** «61» / «60-68» → first and last row; null when empty or not a row span. */
function spanOf(value: string) {
  const match = ROW_SPAN.exec(value.trim());
  if (!match) return null;
  const fromRow = Number(match[1]);
  const toRow = match[2] ? Number(match[2]) : fromRow;
  return toRow >= fromRow && fromRow >= 1 ? { fromRow, toRow } : null;
}

const spanText = ({ fromRow, toRow }: { fromRow: number; toRow: number }) =>
  fromRow === toRow ? String(fromRow) : `${String(fromRow)}–${String(toRow)}`;

const SEGMENT = 'min-h-10 flex-1 text-body font-bold';

/**
 * Tree loss / move F2 (P:6557-6612, P:13566-13653). The limits are checked as the user types, against API figures:
 * the planting's rows, its live trees (AN-19 on the typed rows) and the target's row count; the backend checks again.
 */
export function LossDialog({
  farmId,
  planting,
  parcel,
  varietyName,
  moveTargets,
  onClose,
}: LossDialogProps) {
  const { t } = useTranslation();
  const parcelLabel = useParcelLabel();
  const productName = useProductName(farmId);
  // The planting's orchard term (owner Q128); the move targets are that orchard's parcels.
  const terms = termVars(useTerm(farmId));
  // The orchard's active «İtki səbəbləri» (P:13606-13609; owner Q210 a, planned).
  const reasons = useLossReasonPickerQuery(farmId);
  const addLoss = useAddLossMutation(farmId);
  const move = useMovePlantingMutation(farmId);
  const form = useForm<LossFormValues>({
    resolver: zodResolver(lossFormSchema),
    defaultValues: {
      mode: 'LOSS',
      qty: '',
      lossDate: todayIso(),
      reason: '',
      rows: '',
      targetParcelId: '',
      targetRows: '',
    },
  });
  // '' = the catalogue's first reason, once it has loaded.
  const [reasonChoice, setReasonChoice] = useState('');
  // The retry keys of this open dialog (openapi `clientUuid`), one per record kind: a lost answer's retry returns the
  // loss or move it made; a loss's key on a move (or a move's on a loss) is another record's, 409 DUPLICATE (:8933).
  const [clientUuids] = useState(() => ({ LOSS: crypto.randomUUID(), MOVE: crypto.randomUUID() }));
  const [mode, qtyText, lossDate, typedReason, rowsText, targetParcelId, targetRows] = useWatch({
    control: form.control,
    name: ['mode', 'qty', 'lossDate', 'reason', 'rows', 'targetParcelId', 'targetRows'],
  });
  const values = {
    mode,
    qty: qtyText,
    lossDate,
    reason: typedReason,
    rows: rowsText,
    targetParcelId,
    targetRows,
  };
  const isMove = values.mode === 'MOVE';
  // A system reason by its label; the value is the row id the loss is sent with (`lossReasonId`, D-f1).
  const reasonOptions = reasons.data?.map((item) => ({
    id: item.id,
    value: item.id,
    label: lossReasonName(item, t),
  }));
  const firstReason = reasonOptions?.[0]?.value ?? '';
  const choice = reasonChoice || firstReason;
  const isCustom = choice === CUSTOM;
  const reason = (isCustom ? values.reason : choice).trim();
  const isReasonOk = reason.length >= 3 && reason.length <= REASON_MAX;
  // Every value against the one it opened with (owner Q717 a, Q722 a): the segment buttons and the reason picker set
  // values RHF does not mark; the catalogue's first reason picked is the start one.
  const isChanged = useChanged(
    mode,
    qtyText,
    lossDate,
    rowsText,
    targetParcelId,
    targetRows,
    reasonChoice === firstReason ? '' : reasonChoice,
    isCustom ? typedReason.trim() : '',
  );

  const planted = formatRowRanges(planting.rowRanges);
  const span = spanOf(values.rows);
  const isOnPlanting =
    span !== null &&
    Array.from({ length: span.toRow - span.fromRow + 1 }, (_, index) => span.fromRow + index).every(
      (row) => planting.rowRanges.some((range) => row >= range.fromRow && row <= range.toRow),
    );
  const isRowBad = values.rows.trim() !== '' && !isOnPlanting;
  const rowTrees = useRowTreesQuery(farmId, planting.id, isOnPlanting ? span : null);
  const rowLive = isOnPlanting ? rowTrees.data?.liveTrees : undefined;
  const max = rowLive === undefined ? planting.liveCount : Math.min(planting.liveCount, rowLive);
  const qty = /^\d+$/.test(values.qty.trim()) ? Number(values.qty) : 0;
  const isQtyBad = values.qty.trim() !== '' && !(qty > 0 && qty <= max);

  const target = moveTargets.find((item) => item.id === values.targetParcelId);
  const targetSpan = spanOf(values.targetRows);
  const isTargetRowsBad =
    isMove &&
    target !== undefined &&
    values.targetRows.trim() !== '' &&
    (targetSpan === null || targetSpan.toRow > target.rowCount);
  const isDateBad = !values.lossDate || values.lossDate > todayIso();
  const isOk =
    qty > 0 &&
    qty <= max &&
    !isRowBad &&
    (!isOnPlanting || rowTrees.isSuccess) &&
    !isDateBad &&
    (isMove ? target !== undefined && targetSpan !== null && !isTargetRowsBad : isReasonOk);
  // One request at a time (owner rule 2026-11-09): taken at the submit, before the async validation.
  const inFlight = useInFlight();

  // The backend owns the live count, the rows and the date rule (`planting.service.ts:540-566`, `:1039-1053`): its
  // refusal is read by rule and shown on the field (BW8f3).
  const fieldOf = (
    error: unknown,
  ): ['qty' | 'lossDate' | 'rows' | 'reason' | 'targetParcelId' | 'targetRows', string] | null => {
    if (!isApiError(error)) return null;
    const details = (error.details ?? {}) as Record<string, unknown>;
    switch (error.rule) {
      case '3.5.5-loss-qty':
        return [
          'qty',
          typeof details.room === 'number'
            ? t('plantings.lossDialog.qtyRangeRows', { live: formatNumber(details.room) })
            : t('plantings.lossDialog.qtyRange'),
        ];
      case '3.5.5-loss-date':
        return ['lossDate', t('plantings.lossDialog.dateBeforePlant')];
      case '3.5.5-loss-rows':
        return ['rows', t('plantings.lossDialog.rowOutside', { rows: planted })];
      // A switched-off reason, picked meanwhile or typed by its name (Q272).
      case '3.10.5-fk':
        return isMove ? null : ['reason', t('plantings.lossDialog.reasonOff')];
      // A move into a loss's place lies on or after that loss (backend `fills.lossDate`).
      case '3.5.5-replant-date':
        return typeof details.lossDate === 'string'
          ? [
              'lossDate',
              t('plantings.lossDialog.moveBeforeLoss', { date: formatDate(details.lossDate) }),
            ]
          : null;
      case '3.5.5-move':
        // Archived or given another product since the list was read.
        if (details.field === 'targetParcelId')
          return ['targetParcelId', t('plantings.lossDialog.targetOff', terms)];
        if (details.field === 'targetFromRow' || details.field === 'targetToRow')
          return ['targetRows', t('plantings.lossDialog.targetRowsBad', terms)];
        return details.field === 'qty' && typeof details.free === 'number'
          ? ['targetRows', t('plantings.lossDialog.moveRoom', { free: formatNumber(details.free) })]
          : null;
      default:
        return null;
    }
  };
  const onError = (error: unknown) => {
    const field = fieldOf(error);
    if (field) {
      form.setError(field[0], { message: field[1] });
      return;
    }
    // 409 3.5.5-move: the variety stands on the target rows and no open loss's place of it takes the trees (D13).
    const isSameOnTarget =
      isApiError(error) && error.rule === '3.5.5-move' && error.code === 'OVERLAP_CONFLICT';
    toast.error(
      isSameOnTarget ? t('plantings.lossDialog.moveSame', terms) : t(errorMessageKey(error)),
    );
  };

  const submit = form.handleSubmit((data) => {
    if (!isOk) return;
    const rows = spanOf(data.rows);
    const common = {
      clientUuid: clientUuids[data.mode],
      qty: Number(data.qty),
      // Both ends or neither: a loss without rows leaves them out (openapi optional, not nullable).
      ...(rows ? { fromRow: rows.fromRow, toRow: rows.toRow } : {}),
    };
    // The promise, not mutate's callbacks: the toast still shows when a refetch unmounts the dialog first.
    if (data.mode === 'MOVE' && targetSpan) {
      return move
        .mutateAsync({
          plantingId: planting.id,
          body: {
            ...common,
            moveDate: data.lossDate,
            targetParcelId: data.targetParcelId,
            targetFromRow: targetSpan.fromRow,
            targetToRow: targetSpan.toRow,
          },
        })
        .then(() => {
          toast.success(t('plantings.lossDialog.doneMove', { count: formatNumber(common.qty) }));
          onClose();
        }, onError);
    }
    return addLoss
      .mutateAsync({
        plantingId: planting.id,
        // A picked reason by its row, a typed one by its text (one of the two, 3.5.5-loss-reason).
        body: {
          ...common,
          ...(isCustom ? { reason } : { lossReasonId: choice }),
          lossDate: data.lossDate,
        },
      })
      .then(() => {
        toast.success(t('plantings.lossDialog.done'));
        onClose();
      }, onError);
  });

  const parcelValue = t('plantings.lossDialog.parcelValue', {
    product: productName(parcel.productId, parcel.productName),
    label: parcelLabel(parcel),
  });
  const section =
    planting.sectionIndex === null
      ? ''
      : ` · ${t('plantings.lossDialog.section', { ordinal: formatOrdinalAz(planting.sectionIndex), n: planting.sectionIndex, ...terms })}`;
  const context = [
    [t('plantings.lossDialog.parcel', terms), parcelValue, 'truncate'],
    [t('plantings.lossDialog.rows'), `${planted}${section}`, 'tnum'],
    [t('plantings.lossDialog.variety'), varietyName, 'truncate'],
    [
      t('plantings.lossDialog.live'),
      t('plantings.card.treesValue', { value: formatNumber(planting.liveCount) }),
      'tnum text-brand-700',
    ],
  ] as const;
  const rangeInfo =
    span && isOnPlanting && rowLive !== undefined
      ? t(
          span.fromRow === span.toRow
            ? 'plantings.lossDialog.rangeOne'
            : 'plantings.lossDialog.rangeMany',
          {
            rows: spanText(span),
            live: formatNumber(rowLive),
            from: span.fromRow,
            to: span.toRow,
          },
        ) + (rowTrees.data?.sharedWithOther ? t('plantings.lossDialog.rangeShared') : '')
      : '';
  const setMode = (mode: LossFormValues['mode']) =>
    form.setValue('mode', mode, { shouldValidate: form.formState.isSubmitted });

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={isChanged}
      busy={inFlight.pending}
      width="wide"
      variant="confirm"
      title={t('plantings.lossDialog.title')}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-input bg-danger-soft">
          <Leaf aria-hidden className="size-[18px] text-danger" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('plantings.lossDialog.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="loss-dialog"
            variant="danger"
            size="lg"
            // The prototype save keeps its red on hover (P:13653).
            className="hover:bg-danger"
            disabled={!isOk}
            loading={inFlight.pending}
          >
            {t(isMove ? 'plantings.lossDialog.submitMove' : 'plantings.lossDialog.submit')}
          </Button>
        </>
      }
    >
      <form
        id="loss-dialog"
        onSubmit={(event) => {
          // The picker shows the catalogue's first reason before any change; the form value follows it.
          if (!isMove && !isCustom) form.setValue('reason', choice);
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-3"
      >
        <div
          role="group"
          aria-label={t('plantings.lossDialog.title')}
          className="flex overflow-hidden rounded-[10px] border border-border"
        >
          {(['LOSS', 'MOVE'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={values.mode === mode}
              onClick={() => setMode(mode)}
              className={cn(
                SEGMENT,
                values.mode === mode
                  ? 'bg-ink text-white'
                  : 'bg-surface text-muted hover:bg-canvas',
              )}
            >
              {t(
                mode === 'LOSS' ? 'plantings.lossDialog.modeLoss' : 'plantings.lossDialog.modeMove',
              )}
            </button>
          ))}
        </div>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(88px,1fr))] gap-x-[14px] gap-y-2 rounded-[10px] border border-divider bg-canvas px-3 py-[10px]">
          {context.map(([label, value, className]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[10.5px] font-bold tracking-[0.02em] text-subtle uppercase">
                {label}
              </dt>
              <dd className={cn('mt-0.5 text-label font-semibold text-ink', className)}>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t(isMove ? 'plantings.lossDialog.qtyMove' : 'plantings.lossDialog.qty')}
            error={form.formState.errors.qty?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('qty')}
                inputMode="numeric"
                placeholder={t('plantings.lossDialog.qtyPlaceholder')}
                className="tnum"
              />
            )}
          </Field>
          <Field
            label={t('plantings.lossDialog.date')}
            required
            error={
              form.formState.errors.lossDate?.message ??
              (!values.lossDate
                ? t('validation.required')
                : values.lossDate > todayIso()
                  ? t('plantings.lossDialog.dateFuture')
                  : undefined)
            }
          >
            {(control) => (
              <Input {...control} {...form.register('lossDate')} type="date" max={todayIso()} />
            )}
          </Field>
        </div>

        {isMove && (
          <>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-3">
              <Field
                label={t('plantings.lossDialog.target', terms)}
                required
                error={form.formState.errors.targetParcelId?.message}
              >
                {(control) => (
                  <Select {...control} {...form.register('targetParcelId')}>
                    <option value="">{t('plantings.lossDialog.targetPlaceholder', terms)}</option>
                    {moveTargets.map((item) => (
                      <option key={item.id} value={item.id}>
                        {t('plantings.lossDialog.targetOption', {
                          product: productName(item.productId, item.productName),
                          label: parcelLabel(item),
                        })}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field
                label={t('plantings.lossDialog.targetRows')}
                required
                error={form.formState.errors.targetRows?.message}
              >
                {(control) => (
                  <Input
                    {...control}
                    {...form.register('targetRows')}
                    inputMode="numeric"
                    placeholder={t('plantings.lossDialog.targetRowsPlaceholder')}
                    className="tnum"
                  />
                )}
              </Field>
            </div>
            {target && (
              <p className="text-badge leading-normal font-semibold text-info">
                {t('plantings.lossDialog.targetHint', {
                  parcel: t('plantings.lossDialog.parcelValue', {
                    product: productName(target.productId, target.productName),
                    label: parcelLabel(target),
                  }),
                  rows: target.rowCount,
                })}
              </p>
            )}
            {isTargetRowsBad && (
              <p role="alert" className="text-badge font-semibold text-danger">
                {t('plantings.lossDialog.targetRowsBad', terms)}
              </p>
            )}
            <p className="rounded-[9px] border border-divider bg-canvas px-[10px] py-2 text-badge leading-normal text-ink-3">
              {t('plantings.lossDialog.moveInfo', terms)}
            </p>
          </>
        )}

        {!isMove && (
          <>
            <Field
              label={t('plantings.lossDialog.reason')}
              error={form.formState.errors.reason?.message}
            >
              {(control) => (
                <Select
                  {...control}
                  value={choice}
                  disabled={!reasons.isSuccess}
                  onChange={(event) => {
                    setReasonChoice(event.target.value);
                    form.setValue(
                      'reason',
                      event.target.value === CUSTOM ? '' : event.target.value,
                    );
                  }}
                >
                  {reasonOptions?.map((item) => (
                    <option key={item.id} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                  <option value={CUSTOM}>{t('plantings.lossDialog.otherReason')}</option>
                </Select>
              )}
            </Field>
            {isCustom && (
              <Input
                {...form.register('reason')}
                aria-label={t('plantings.lossDialog.otherReason')}
                placeholder={t('plantings.lossDialog.otherReasonPlaceholder')}
              />
            )}
            {isCustom && reason.length > 0 && !isReasonOk && (
              <p role="alert" className="text-badge font-semibold text-danger">
                {t(
                  reason.length < 3 ? VALIDATION_KEYS.reasonTooShort : VALIDATION_KEYS.textTooLong,
                )}
              </p>
            )}
          </>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t(isMove ? 'plantings.lossDialog.rowSpanMove' : 'plantings.lossDialog.rowSpan')}
            showOptional
            error={form.formState.errors.rows?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('rows')}
                inputMode="numeric"
                placeholder={t('plantings.lossDialog.rowSpanPlaceholder')}
                className="tnum"
              />
            )}
          </Field>
          <p className="self-end pb-1 text-[11px] leading-normal text-subtle">
            <Trans
              i18nKey="plantings.lossDialog.rowsHint"
              values={{ rows: planted }}
              components={{ b: <b className="text-ink-3 tnum" /> }}
            />
          </p>
        </div>
        {isOnPlanting && rowTrees.isError && (
          <ErrorState error={rowTrees.error} onRetry={() => void rowTrees.refetch()} />
        )}
        {rangeInfo && (
          <p className="text-badge leading-normal font-semibold text-info tnum">{rangeInfo}</p>
        )}
        {isRowBad && (
          <p role="alert" className="text-badge font-semibold text-danger">
            {t('plantings.lossDialog.rowOutside', { rows: planted })}
          </p>
        )}
        {isQtyBad && (
          <p role="alert" className="text-badge font-semibold text-danger">
            {rowLive === undefined
              ? t('plantings.lossDialog.qtyRange')
              : t('plantings.lossDialog.qtyRangeRows', { live: formatNumber(max) })}
          </p>
        )}
        <p className="text-badge leading-normal text-subtle">{t('plantings.lossDialog.note')}</p>
      </form>
    </Modal>
  );
}
