import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { FieldWorkEntryDetail } from '@/features/field-work';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatManat, formatWeight } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Input, Modal, Textarea, toast } from '@/shared/ui';
import { plantingKeys } from '../api/plantingsApi';
import { useCloseSeasonMutation } from '../api/usePlantingMutations';
import { useCloseChecksQuery } from '../api/usePlantingQueries';
import { nextDayIso, todayIso } from '../format';
import { closeSeasonFormSchema } from '../schemas';
import type { CloseChecks, CloseSeasonFormValues, Season } from '../types';

const LABEL = 'flex flex-col gap-[5px] text-badge font-semibold text-ink-3';
/** The card's 44px buttons, 13.5px (P:1045-1046). */
const BUTTON = 'min-h-11 px-4 py-0 text-[13.5px]';
const isIsoDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

type Check = { ok: boolean; text: string; entryId?: string | undefined };

/** The six checks in the prototype's order and words (P:14490-14503); the verdicts and figures are the backend's. */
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
              harvest.noHarvestCostQepik > 0
                ? t('plantings.closeDialog.checks.noHarvestCost', {
                    cost: formatManat(harvest.noHarvestCostQepik),
                    ...terms,
                  })
                : '',
          })
        : harvest.seasonCostQepik > 0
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
            text: t('plantings.closeDialog.checks.carry', { cost: formatManat(carry.costQepik) }),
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
  // Shown while typing, before any save, like the prototype (P:14504).
  const endError = !isIsoDate(endOn)
    ? t('plantings.closeDialog.endEmpty')
    : endOn < season.startOn
      ? t('plantings.closeDialog.endBeforeStart', { start: formatDate(season.startOn) })
      : endOn > todayIso()
        ? t('plantings.closeDialog.endInFuture')
        : undefined;
  // The late-sales check reads any complete date, also one out of range (P:14495).
  const checks = useCloseChecksQuery(farmId, season.id, isIsoDate(endOn) ? endOn : null);
  const fresh = checks.data !== undefined && !checks.isPlaceholderData;
  const rows = useCheckRows(checks.data, endOn, farmId);
  const needReason = rows.some((row) => !row.ok) || checks.isError;
  const canSave =
    !endError &&
    (fresh || checks.isError) &&
    (!needReason || reason.trim().length >= 3) &&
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
          // The checks changed since they were read: read them again, the reason may now be required.
          if (isApiError(error) && error.rule === 'R-07a-checks') {
            void queryClient.invalidateQueries({
              queryKey: plantingKeys.closeChecks(farmId, season.id, values.endOn),
            });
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
      onOpenChange={(open) => !open && !inFlight.pending && onClose()}
      width="large"
      variant="card"
      title={t('plantings.closeDialog.title', { name })}
      footer={
        <>
          <Button
            variant="secondary"
            size="lg"
            onClick={onClose}
            disabled={inFlight.pending}
            className={BUTTON}
          >
            {t('plantings.closeDialog.cancel')}
          </Button>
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
        {needReason && (
          <label className={`${LABEL} text-warning-strong`}>
            {t('plantings.closeDialog.reason')}
            <Textarea
              {...form.register('reason')}
              rows={2}
              placeholder={t('plantings.closeDialog.reasonPlaceholder')}
              className="rounded-control border-warning-border bg-warning-tint px-[11px] py-[10px] text-[13px]"
            />
          </label>
        )}
        <p className="text-badge leading-normal text-muted">{t('plantings.closeDialog.note')}</p>
      </form>
    </Modal>
  );
}
