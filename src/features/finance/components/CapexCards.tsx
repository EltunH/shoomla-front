import type { UseQueryResult } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useAccess,
  useInitialInvestmentQuery,
  useSetInitialInvestmentMutation,
} from '@/features/farm-scope';
import { fromScaled, QEPIK_PER_MANAT, toScaled } from '@/features/field-work';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { formatMoney } from '@/shared/lib/format';
import { ConfirmDialog, ErrorState, InfoTip, LoadingLabel, toast } from '@/shared/ui';
import { financePermissions } from '../permissions';
import { moneyText } from '../records';
import { isMoney, MAX_RECORD_AMOUNT } from '../schemas';
import type { CapexSummary } from '../types';

const LABEL = 'text-compact font-medium text-muted';
const FIGURE = 'mt-1.5 text-page-title font-bold tnum';

/**
 * Sərmayə cards (FINANCE_SPEC 2.5, P:3124-3140): «İlkin sərmayə», one figure per farm that touches neither the kassa
 * nor the cost price (N2, P:10805; AN-113), and «Qeyd olunan sərmayə». The «Niyə ayrılır?» card text sits in the «i» of
 * «Qeyd olunan sərmayə» (owner 2026-12-20, LT3-36). Totals are the backend's.
 */
export function CapexCards({
  farmId,
  summary,
}: {
  farmId: string | null;
  summary: UseQueryResult<CapexSummary>;
}) {
  const { t } = useTranslation();
  const { data } = summary;
  return (
    <div className="mb-[18px] grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[14px]">
      <div className="flex flex-col rounded-card-sm border border-s-4 border-border border-s-ink bg-surface px-[18px] py-4">
        <InitialCapital farmId={farmId} />
      </div>
      <div className="rounded-card-sm border border-s-4 border-border border-s-info-accent bg-surface px-[18px] py-4">
        <div className="flex items-center gap-1.5">
          <h2 className={LABEL}>{t('finance.capex.recorded')}</h2>
          <InfoTip>
            <span className="flex flex-col gap-1.5">
              <span>{t('finance.capex.recordedSub')}</span>
              <span>{t('finance.capex.whyText')}</span>
            </span>
          </InfoTip>
        </div>
        {summary.isError ? (
          <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
        ) : (
          <div className={cn(FIGURE, 'text-info')}>{moneyText(data?.total)}</div>
        )}
        {data?.initialCapital ? (
          <div className="mt-[3px] text-badge text-muted tnum">
            {t('finance.capex.recordedWithInitial', { amount: moneyText(data.grandTotal) })}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * «İlkin sərmayə» from `GET /v1/farm-settings/initial-investment` (BW8d5). A figure never written (`amount: null`) reads
 * as 0 like the prototype, which shows 0 as «yazılmayıb» (P:10967; owner Q521 a).
 */
function InitialCapital({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const access = useAccess();
  // The figure is money: not asked for a reader without it, «—» instead of «yazılmayıb».
  const read = useInitialInvestmentQuery(farmId, financePermissions(access).seesMoney);
  const save = useSetInitialInvestmentMutation();
  const amount = read.data ? (read.data.amount ?? 0) : undefined;
  const token = read.data?.updatedAt ?? null;
  // The figure belongs to one farm: «Bütün bağlar» only reads the sum, without a token (P:10807). Before the read
  // answers there is nothing to edit from: an empty draft would clear a figure the page has not seen.
  const canEdit =
    farmId !== null &&
    token !== null &&
    amount !== undefined &&
    financePermissions(access).canEditCapital;
  const [draft, setDraft] = useState<string | null>(null);
  const [isInvalid, setIsInvalid] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const isEditing = canEdit && draft !== null;

  const stop = () => {
    setDraft(null);
    setIsInvalid(false);
    setIsClearing(false);
  };
  // One save at a time for the button and Enter (owner rule 2026-11-09); the clear runs through ConfirmDialog.
  const inFlight = useInFlight();
  const busy = inFlight.pending || save.isPending;
  const write = (next: number) => {
    if (farmId === null || token === null) return;
    return save.mutateAsync(
      { farmId, updatedAt: token, amount: next },
      {
        onSuccess: () => {
          toast.success(t('finance.capex.initialSaved'));
          stop();
        },
        onError: (error) => {
          toast.error(t(errorMessageKey(error)));
          // Another owner wrote it meanwhile: the card shows the figure read again.
          if (isApiError(error) && error.status === 409) stop();
        },
      },
    );
  };
  const submit = () => {
    if (draft === null) return;
    const text = draft.trim();
    if (text !== '' && (!isMoney(text) || toScaled(text, QEPIK_PER_MANAT) > MAX_RECORD_AMOUNT)) {
      setIsInvalid(true);
      return;
    }
    // Empty is 0 (the prototype reads it so, P:10808); an unchanged figure writes nothing to the audit.
    const next = text === '' ? 0 : toScaled(text, QEPIK_PER_MANAT);
    if (next === amount) {
      stop();
      return;
    }
    if (next === 0) {
      // Clearing a recorded figure is a delete (owner rule 2026-10-29).
      setIsClearing(true);
      return;
    }
    return write(next);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') inFlight.run(submit);
    // A running save cannot be taken back: closing here would look like a cancel.
    if (event.key === 'Escape' && !busy) stop();
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h2 className={LABEL}>{t('finance.capex.initial')}</h2>
          {farmId && <InfoTip>{t('finance.capex.initialSub')}</InfoTip>}
        </div>
        {canEdit && !isEditing && (
          <button
            type="button"
            onClick={() => setDraft(amount ? fromScaled(amount, QEPIK_PER_MANAT) : '')}
            className="inline-flex min-h-8 items-center gap-[5px] rounded-lg border border-border bg-surface px-[10px] text-label font-semibold text-ink-2 hover:bg-canvas pointer-coarse:min-h-11"
          >
            <Pencil aria-hidden className="size-3" />
            {t('finance.capex.initialEdit')}
          </button>
        )}
      </div>
      {isEditing ? (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <input
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setIsInvalid(false);
            }}
            onKeyDown={onKeyDown}
            aria-label={t('finance.capex.initial')}
            aria-invalid={isInvalid}
            inputMode="decimal"
            placeholder={t('finance.capex.initialPlaceholder')}
            className={cn(
              'min-h-11 min-w-0 flex-[1_1_120px] rounded-lg border px-[10px] text-[16px] font-semibold text-ink outline-none tnum',
              isInvalid ? 'border-danger' : 'border-brand-600',
            )}
          />
          <button
            type="button"
            onClick={() => inFlight.run(submit)}
            disabled={busy}
            aria-busy={busy || undefined}
            className="relative min-h-11 rounded-lg bg-brand-600 px-[14px] text-[13px] font-semibold text-white disabled:cursor-not-allowed"
          >
            <LoadingLabel loading={busy}>{t('finance.capex.initialSave')}</LoadingLabel>
          </button>
          <button
            type="button"
            onClick={stop}
            disabled={busy}
            className="min-h-11 rounded-lg border border-border bg-surface px-3 text-[13px] font-semibold text-ink-2"
          >
            {t('finance.capex.initialCancel')}
          </button>
          {isInvalid && (
            <p role="alert" className="w-full text-badge font-semibold text-danger">
              {t('finance.capex.initialInvalid')}
            </p>
          )}
        </div>
      ) : (
        <div className={cn(FIGURE, amount ? 'text-ink' : 'text-subtle')}>
          {amount === undefined
            ? '—'
            : amount > 0
              ? formatMoney(amount)
              : t('finance.capex.initialEmpty')}
        </div>
      )}
      {!farmId && (
        <div className="mt-1 text-badge leading-[1.4] text-muted">
          {t('finance.capex.initialSubAll')}
        </div>
      )}
      <ConfirmDialog
        open={isClearing}
        onOpenChange={setIsClearing}
        title={t('finance.capex.clearTitle')}
        confirmLabel={t('finance.capex.clearConfirm')}
        onConfirm={() => write(0)}
        isPending={save.isPending}
      >
        {t('finance.capex.clearText', { amount: formatMoney(amount ?? 0) })}
      </ConfirmDialog>
    </>
  );
}
