import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { termVars, useTerm } from '@/features/farm-scope';
import { FieldWorkEntryDetail } from '@/features/field-work';
import { errorMessageKey, isApiError } from '@/shared/api';
import { VALIDATION_KEYS } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatManat, formatWeight } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Input, Modal, Textarea, toast } from '@/shared/ui';
import { plantingKeys } from '../api/plantingsApi';
import { useCloseSeasonMutation } from '../api/usePlantingMutations';
import { useCloseChecksQuery } from '../api/usePlantingQueries';
import { nextDayIso, todayIso } from '../format';
import { usePlantingsByParcel } from '../hooks/useParcelPlantings';
import { closeSeasonFormSchema, REASON_MAX } from '../schemas';
import type { CloseChecks, CloseSeasonFormValues, Season } from '../types';

const LABEL = 'flex flex-col gap-[5px] text-badge font-semibold text-ink-3';
/** The card's 44px buttons, 13.5px (P:1045-1046). */
const BUTTON = 'min-h-11 px-4 py-0 text-[13.5px]';
const isIsoDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

type Check = { ok: boolean; text: string; entryId?: string | undefined };

/** An amber check the backend names in 422 R-07a-checks (`season.service.ts:465-470`, recheck land#25). */
const closeWarningSchema = z.object({
  check: z.enum(['NO_HARVEST', 'UNFINISHED_VARIETIES', 'OPEN_WORK', 'OVERSOLD']),
  varietyIds: z.array(z.string()).optional(),
  count: z.number().int().optional(),
});
type CloseWarning = z.infer<typeof closeWarningSchema>;
/** `details.warnings` of the refusal; an unknown check is left out (an empty list still asks the reason). */
const closeWarningsOf = (details: unknown): CloseWarning[] => {
  const warnings = z.object({ warnings: z.array(z.unknown()) }).safeParse(details);
  return (warnings.data?.warnings ?? []).flatMap((item) => {
    const warning = closeWarningSchema.safeParse(item);
    return warning.success ? [warning.data] : [];
  });
};
/** The range a 422 R-07a names (`season.service.ts:96-101`): the season's start and the farm's today. */
const closeRangeSchema = z.object({
  startOn: z.string().optional(),
  today: z.string().optional(),
});
type CloseRange = z.infer<typeof closeRangeSchema>;
/** The range of a refused end date; null for any other error. */
const refusedRangeOf = (error: unknown): CloseRange | null =>
  isApiError(error) && error.rule === 'R-07a'
    ? (closeRangeSchema.safeParse(error.details).data ?? {})
    : null;

/**
 * The six checks in the prototype's order and words (P:14490-14503); the verdicts and figures are the backend's.
 * `endOn` '' = no valid end date.
 */
function useCheckRows(checks: CloseChecks | undefined, endOn: string, farmId: string): Check[] {
  const { t } = useTranslation();
  // The season's orchard term (owner Q128).
  const terms = termVars(useTerm(farmId));
  if (!checks) return [];
  const { harvest, varieties, openWork, lateSales, carry, denominator } = checks;
  const more = (count: number) => (count > 3 ? ' …' : '');
  return [
    {
      ok: harvest.ok,
      text: harvest.ok
        ? t('plantings.closeDialog.checks.harvestOk', {
            weight: formatWeight(harvest.harvestGram),
            noHarvest:
              harvest.noHarvestCostQepik !== null && harvest.noHarvestCostQepik > 0
                ? t('plantings.closeDialog.checks.noHarvestCost', {
                    cost: formatManat(harvest.noHarvestCostQepik),
                    ...terms,
                  })
                : '',
          })
        : harvest.seasonCostQepik !== null && harvest.seasonCostQepik > 0
          ? t('plantings.closeDialog.checks.harvestNoneCost', {
              cost: formatManat(harvest.seasonCostQepik),
            })
          : t('plantings.closeDialog.checks.harvestNone'),
    },
    {
      ok: varieties.ok,
      text: varieties.ok
        ? t('plantings.closeDialog.checks.varietiesOk')
        : t('plantings.closeDialog.checks.varietiesOpen', {
            names: varieties.unfinished.join(', '),
          }),
    },
    {
      ok: openWork.ok,
      text: openWork.ok
        ? t('plantings.closeDialog.checks.workOk')
        : t('plantings.closeDialog.checks.workOpen', {
            count: openWork.count,
            list: openWork.entries
              .map(
                (entry) => `${entry.docNo} · ${entry.taskName} · ${formatDate(entry.businessDate)}`,
              )
              .join('; '),
            more: more(openWork.count),
          }),
      entryId: openWork.ok ? undefined : openWork.entries[0]?.id,
    },
    // An incomplete end date has no late sales (P:14495); the answer held for the last date is not used for it.
    {
      ok: lateSales.ok || !isIsoDate(endOn),
      text:
        lateSales.ok || !isIsoDate(endOn)
          ? t('plantings.closeDialog.checks.salesOk')
          : t('plantings.closeDialog.checks.salesLate', {
              date: formatDate(endOn),
              count: lateSales.count,
              list: lateSales.sales
                .map(
                  (sale) =>
                    `${sale.docNo} · ${sale.product} ${formatWeight(sale.quantityGram)} · ${formatDate(sale.businessDate)}`,
                )
                .join('; '),
              more: more(lateSales.count),
            }),
    },
    ...(carry
      ? [
          {
            ok: true,
            text: t('plantings.closeDialog.checks.carry', {
              // A hidden amount is left out (FF-c-2): «—».
              cost: carry.costQepik === null ? '—' : formatManat(carry.costQepik),
            }),
          },
        ]
      : []),
    {
      ok: denominator.ok,
      text: denominator.ok
        ? t('plantings.closeDialog.checks.denominatorOk')
        : t('plantings.closeDialog.checks.denominatorOver', {
            harvest: formatWeight(denominator.harvestGram),
            sold: formatWeight(denominator.saleGram),
          }),
    },
  ];
}

/**
 * Close season F7 (PLANTINGS_SPEC 3.7, map wiki/prototype/Season Dialogs Logic.md §3). The six checks are the backend's
 * (`season_close_checks`, PM:239, AN-140), shown on open and for the end date as typed; an amber one makes the reason
 * required (≥ 3). The save is grey until the date holds and the reason does (P:14505).
 */
export function CloseSeasonDialog({
  farmId,
  season,
  name,
  onClose,
}: {
  farmId: string;
  season: Season;
  name: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const errorId = useId();
  // The work entry «İlk qeydi aç» opens over this screen (P:14494, gate G-6).
  const [entryId, setEntryId] = useState<string | null>(null);
  // One save at a time (gate G-2): a second submit while the first is validated or sent does nothing. A time window
  // (400 ms) let a second POST through on a busy machine (pre-commit run 2026-11-09). Spinner and no close meanwhile.
  const inFlight = useInFlight();
  const queryClient = useQueryClient();
  const close = useCloseSeasonMutation(farmId);
  const form = useForm<CloseSeasonFormValues>({
    resolver: zodResolver(closeSeasonFormSchema),
    defaultValues: { endOn: todayIso(), reason: '' },
  });
  const [endOn, reason] = useWatch({ control: form.control, name: ['endOn', 'reason'] });
  // The backend's answers on save: the amber checks it found (422 R-07a-checks, `warnings[].check`) and the range it
  // refused the date on (422 R-07a `details {startOn, today}`, its own today), kept for that date.
  const [warnings, setWarnings] = useState<CloseWarning[] | null>(null);
  const [savedRange, setSavedRange] = useState<(CloseRange & { endOn: string }) | null>(null);
  // The checks are asked for the end date only when it can be one: the backend refuses a date out of its range (422
  // R-07a), and only the late sales read the date, so without one the other checks stay (map §3, P:14495).
  const isInRange = isIsoDate(endOn) && endOn >= season.startOn && endOn <= todayIso();
  // Not from the close on: a closed season answers its checks 409 (the mutation drops the read ones).
  const dated = useCloseChecksQuery(
    farmId,
    season.id,
    isInRange ? endOn : null,
    !close.isPending && !close.isSuccess,
  );
  // The farm's day may be behind this device's: its refusal names the range, and the checks are asked without a date.
  const readRange = isInRange ? refusedRangeOf(dated.error) : null;
  const undated = useCloseChecksQuery(farmId, season.id, null, readRange !== null);
  const checks = readRange ? undated : dated;
  const refusedRange = savedRange?.endOn === endOn ? savedRange : readRange;
  // Shown while typing, before any save, like the prototype (P:14504).
  const startOn = refusedRange?.startOn ?? season.startOn;
  const endError = !isIsoDate(endOn)
    ? t('plantings.closeDialog.endEmpty')
    : endOn < startOn
      ? t('plantings.closeDialog.endBeforeStart', { start: formatDate(startOn) })
      : refusedRange?.today
        ? t('plantings.closeDialog.endAfterFarmDay', { today: formatDate(refusedRange.today) })
        : refusedRange || endOn > todayIso()
          ? t('plantings.closeDialog.endInFuture')
          : undefined;
  const fresh = checks.data !== undefined && !checks.isPlaceholderData;
  const rows = useCheckRows(checks.data, endError ? '' : endOn, farmId);
  const { varietyName } = usePlantingsByParcel(farmId);
  const warningTexts = (warnings ?? []).map((warning) =>
    warning.check === 'UNFINISHED_VARIETIES'
      ? t('plantings.closeDialog.warnings.UNFINISHED_VARIETIES', {
          names: (warning.varietyIds ?? []).map((id) => varietyName(id)).join(', ') || '—',
        })
      : warning.check === 'OPEN_WORK'
        ? t('plantings.closeDialog.warnings.OPEN_WORK', { count: warning.count ?? '—' })
        : warning.check === 'NO_HARVEST'
          ? t('plantings.closeDialog.warnings.NO_HARVEST')
          : t('plantings.closeDialog.warnings.OVERSOLD'),
  );
  const needReason = rows.some((row) => !row.ok) || checks.isError || warnings !== null;
  const isReasonLong = needReason && reason.trim().length > REASON_MAX;
  const canSave =
    !endError &&
    (fresh || checks.isError) &&
    (!needReason || reason.trim().length >= 3) &&
    !isReasonLong &&
    !close.isPending;

  const submit = form.handleSubmit((values) => {
    if (!canSave) return;
    const trimmed = values.reason.trim();
    // The promise, not mutate's callbacks: those are dropped once «Ləğv» / Escape unmounts the dialog while the close
    // is pending (reopen gate G-1).
    return close
      .mutateAsync({
        season,
        body: { endOn: values.endOn, ...(needReason && trimmed ? { reason: trimmed } : {}) },
      })
      .then(
        () => {
          toast.success(t('plantings.closeDialog.done'));
          onClose();
        },
        (error: unknown) => {
          // The backend found amber checks: the reason box opens with them named, and the checks are read again.
          if (isApiError(error) && error.rule === 'R-07a-checks') {
            setWarnings(closeWarningsOf(error.details));
            void queryClient.invalidateQueries({
              queryKey: plantingKeys.closeChecks(farmId, season.id, values.endOn),
            });
            return;
          }
          // The date is out of the backend's range (its today may differ from this device's): the date field says so.
          const range = refusedRangeOf(error);
          if (range) {
            setSavedRange({ ...range, endOn: values.endOn });
            return;
          }
          toast.error(t(errorMessageKey(error)));
          // 409: the season is no longer open; the list behind is refreshed.
          if (isApiError(error) && error.code === 'STALE_UPDATE') onClose();
        },
      );
  });

  if (entryId) {
    return <FieldWorkEntryDetail farmId={farmId} entryId={entryId} onClose={onClose} />;
  }

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // The end date comes prefilled with today: only a change of it or a typed reason asks (owner Q717 a, Q722 a).
      dirty={form.formState.isDirty}
      busy={inFlight.pending}
      width="large"
      variant="card"
      title={t('plantings.closeDialog.title', { name })}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending} className={BUTTON}>
              {t('plantings.closeDialog.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="close-season"
            size="lg"
            disabled={!canSave}
            className={cn(BUTTON, 'px-[18px] font-bold hover:bg-brand-600')}
            loading={inFlight.pending}
          >
            {t('plantings.closeDialog.submit')}
          </Button>
        </>
      }
    >
      <form
        id="close-season"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-[14px]"
      >
        {checks.isError ? (
          <p role="alert" className="text-body text-warning-strong">
            {t(errorMessageKey(checks.error))}
          </p>
        ) : rows.length === 0 ? (
          <p className="text-body text-muted">{t('plantings.closeDialog.checksLoading')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map(({ entryId, ...row }, index) => (
              <li
                key={index}
                className={cn(
                  'flex items-start gap-2 text-body leading-normal',
                  row.ok ? 'text-ink' : 'text-warning-strong',
                )}
              >
                <span
                  aria-hidden
                  className={cn('flex-none font-bold', row.ok ? 'text-brand-600' : 'text-warning')}
                >
                  {row.ok ? '✓' : '!'}
                </span>{' '}
                <span className="flex-1">
                  {row.text}
                  {entryId && (
                    <>
                      {' '}
                      <button
                        type="button"
                        onClick={() => setEntryId(entryId)}
                        disabled={inFlight.pending}
                        className="cursor-pointer text-compact font-bold text-warning-strong underline disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {t('plantings.closeDialog.checks.workLink')}
                      </button>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-[10px]">
          <label className={LABEL}>
            {t('plantings.closeDialog.endOn')}
            <Input
              {...form.register('endOn')}
              type="date"
              aria-describedby={endError ? errorId : undefined}
              className="min-h-11 rounded-control px-[11px] py-0 text-[13px]"
            />
          </label>
          <div className={LABEL}>
            {t('plantings.closeDialog.nextOpens')}
            <div className="flex min-h-11 items-center rounded-control border border-border bg-canvas px-[11px] text-body text-ink-3 tnum">
              {endError ? '—' : `${formatDate(nextDayIso(endOn))} →`}
            </div>
          </div>
        </div>
        {endError && (
          <p id={errorId} className="text-compact font-semibold text-danger-strong">
            {endError}
          </p>
        )}
        {warningTexts.length > 0 && (
          <div role="alert" className="flex flex-col gap-1 text-body text-warning-strong">
            <p className="font-semibold">{t('plantings.closeDialog.warningsTitle')}</p>
            {warningTexts.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        )}
        {needReason && (
          <label className={`${LABEL} text-warning-strong`}>
            {t('plantings.closeDialog.reason')}
            <Textarea
              {...form.register('reason')}
              rows={2}
              placeholder={t('plantings.closeDialog.reasonPlaceholder')}
              aria-invalid={isReasonLong}
              className="rounded-control border-warning-border bg-warning-tint px-[11px] py-[10px] text-[13px]"
            />
          </label>
        )}
        {isReasonLong && (
          <p role="alert" className="text-compact font-semibold text-danger-strong">
            {t(VALIDATION_KEYS.textTooLong)}
          </p>
        )}
        <p className="text-badge leading-normal text-muted">{t('plantings.closeDialog.note')}</p>
      </form>
    </Modal>
  );
}
