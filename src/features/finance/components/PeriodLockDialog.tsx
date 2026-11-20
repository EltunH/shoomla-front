import { useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import {
  useFarmSettingsList,
  useLockPreviewQuery,
  useSetLockDateMutation,
} from '@/features/farm-scope';
import { todayIso } from '@/features/plantings';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Input, Modal, Skeleton, toast } from '@/shared/ui';
import { financeKeys } from '../api/financeApi';
import { financePermissions } from '../permissions';

/** The prototype's pull-back reason minimum (P:15911); the backend asks ≥ 3 (S16:166), AN-107. */
const MIN_REASON = 5;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

// Notes of the card (P:3341-3345): 11.5px, 8px radius, 8px 11px padding, no icon.
const NOTE = 'mb-[10px] rounded-[8px] border px-[11px] py-2 text-[11.5px] leading-normal';
// Footer buttons (P:3347-3348): 13px, 10px 16px.
const FOOTER_BUTTON = 'px-4 py-[10px] text-body';
const GHOST =
  'rounded-control border bg-surface px-3 py-[9px] text-label font-semibold hover:brightness-[0.955]';
const segment = (isOn: boolean) =>
  cn(
    'min-h-10 flex-1 rounded-control border px-[10px] py-2 text-label font-bold',
    isOn ? 'border-warning bg-warning-tint text-warning' : 'border-border bg-surface text-muted',
  );

/** «Keçən ayın sonu» (P:15925): the last day of the month before the farm's today. */
function lastMonthEnd(today: string) {
  const [year = 0, month = 1] = today.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 0)).toISOString().slice(0, 10);
}

type PeriodLockDialogProps = {
  /** The selected farm; null = «Bütün bağlar», where the dialog only reads each farm's lock (Q479 a, BW7). */
  farmId: string | null;
  onClose: () => void;
};

/**
 * F9 «Dövr kilidi» (FINANCE_SPEC 3.8, P:3329-3352, logic P:15897-15940): the chosen day and every day before it close
 * for money writes on one farm or on all of them (`PUT /v1/farm-settings/lock-date`, each farm with its own token,
 * R52-Q1). Moving the lock forward is free; pulling it back or clearing it opens a closed period and needs a reason.
 * The Sahib saves (S16:166), and a delegate moves it forward (R-54, owner Q330 a, mocked AN-107); the other readers
 * see the dates and a notice. The Sahib's notice of a delegate's change is the backend's (AN-107); the open items
 * before the save come from the mocked dry run (AN-107). Under «Bütün bağlar» nobody writes (OQ-2 c, owner Q479 a; the
 * prototype sets every farm there, P:16107): each farm's lock is read, the writer is sent to pick one farm, where
 * «Bütün bağlara eyni» still sets all of them.
 */
export function PeriodLockDialog({ farmId, onClose }: PeriodLockDialogProps) {
  const { t } = useTranslation();
  const { role, farms, lockManager } = useCurrentUser();
  const isOwner = financePermissions(role).canLock;
  // A delegate the Sahib named (R-54, AN-107; set in Reyestr › Sistem girişi & Rollar › Kassa icazəsi) moves the lock
  // forward only; opening a closed period and clearing stay the Sahib's.
  const isAllFarms = farmId === null;
  const canLock = !isAllFarms && (isOwner || lockManager === true);
  const settings = useFarmSettingsList(farms.map((farm) => farm.id));
  const setLock = useSetLockDateMutation();
  const queryClient = useQueryClient();
  const lockOf = (id: string) =>
    settings?.[farms.findIndex((farm) => farm.id === id)]?.lockDate ?? '';
  // «Bütün bağlar» shows the latest lock of the farms, like the prototype's `lockIso('all')` (P:7765).
  const shownLock = farmId
    ? lockOf(farmId)
    : farms.reduce((latest, farm) => (lockOf(farm.id) > latest ? lockOf(farm.id) : latest), '');
  const [draft, setDraft] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [isAll, setIsAll] = useState(false);
  const value = draft ?? shownLock;
  const targets = isAll || !farmId ? farms.map((farm) => farm.id) : [farmId];
  const isValidDay = ISO_DAY.test(value);

  // Pulling back = opening a closed period (P:15910).
  const isBack = targets.some((id) => lockOf(id) !== '' && (value === '' || value < lockOf(id)));
  const isBackBlocked = isBack && !isOwner;
  const needsReason = isBack && isOwner;
  const isReasonOk = !needsReason || reason.trim().length >= MIN_REASON;
  const isChanged = targets.some((id) => lockOf(id) !== value);
  // Every farm saved needs its token (S16:166); without one the PUT would be refused.
  const hasTokens = targets.every(
    (id) => !!settings?.[farms.findIndex((farm) => farm.id === id)]?.updatedAt,
  );
  const canSave =
    Array.isArray(settings) &&
    hasTokens &&
    canLock &&
    !isBackBlocked &&
    isReasonOk &&
    isChanged &&
    (value === '' || isValidDay) &&
    !setLock.isPending;

  const preview = useLockPreviewQuery(
    targets,
    canLock && isChanged && isValidDay && !isBack ? value : null,
  );
  // Plans and batches like the prototype (P:16127); the backend's attendance days and unbooked salary months have no
  // text there. A count the role does not read is null (`OpenItemsDTO`) and shows nothing.
  const open = preview.data?.openItems;
  const openParts = open
    ? [
        (open.pendingWorkRows ?? 0) > 0 &&
          t('finance.lockDialog.openPlans', { n: open.pendingWorkRows }),
        (open.unpricedBatches ?? 0) > 0 &&
          t('finance.lockDialog.openBatches', { n: open.unpricedBatches }),
      ].filter(Boolean)
    : [];

  const farmName = (id: string) => farms.find((farm) => farm.id === id)?.name ?? id;
  const info =
    farms.length > 1
      ? t('finance.lockDialog.infoFarms', {
          list: farms
            .map((farm) =>
              t('finance.lockDialog.infoFarm', {
                farm: farm.name,
                date: lockOf(farm.id) ? formatDate(lockOf(farm.id)) : t('finance.lockDialog.none'),
              }),
            )
            .join(' · '),
        })
      : shownLock
        ? t('finance.lockDialog.infoOn', { date: formatDate(shownLock) })
        : t('finance.lockDialog.infoOff');

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const save = () => {
    if (!canSave) return;
    const tokenOf = (id: string) =>
      settings[farms.findIndex((farm) => farm.id === id)]?.updatedAt ?? '';
    const [first = '', ...rest] = targets;
    const scope =
      targets.length > 1
        ? t('finance.lockDialog.scopeToast', { n: targets.length })
        : farmName(first);
    return setLock.mutateAsync(
      {
        farmId: first,
        lockDate: value || null,
        updatedAt: tokenOf(first),
        ...(needsReason ? { reason: reason.trim() } : {}),
        ...(rest.length > 0
          ? { alsoFarms: rest.map((id) => ({ farmId: id, updatedAt: tokenOf(id) })) }
          : {}),
      },
      {
        onSuccess: () => {
          // The record details carry the lock for «TARİXİ DÜZƏLT» (`dateFix`, AN-108).
          void queryClient.invalidateQueries({ queryKey: financeKeys.expenseDetails });
          toast.success(
            value
              ? t('finance.lockDialog.done', { scope, date: formatDate(value) })
              : t('finance.lockDialog.cleared', { scope }),
          );
          onClose();
        },
        onError: (error) => {
          // 422 R-52-date: the farm's today or later cannot be closed (S16:166).
          if (isApiError(error) && error.rule === 'R-52-date') {
            toast.error(t('finance.lockDialog.errors.date'));
            return;
          }
          // 409: another Sahib moved the lock meanwhile; the dates above re-read, the pick stays.
          toast.error(t(errorMessageKey(error)));
        },
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(isOpen) => !isOpen && !inFlight.pending && onClose()}
      width="lock"
      // Its many children widen the prototype card to 880px from 960px up (P:59), over its own 540px.
      grows
      variant="confirm"
      title={t('finance.lockDialog.title')}
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-warning-tint">
          <Lock aria-hidden className="size-[17px] text-warning" />
        </span>
      }
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={inFlight.pending}
            className={cn(FOOTER_BUTTON, 'text-ink-3')}
          >
            {t('finance.lockDialog.close')}
          </Button>
          {!isAllFarms && (
            <Button
              onClick={() => inFlight.run(save)}
              disabled={!canSave}
              loading={inFlight.pending}
              className={cn(FOOTER_BUTTON, 'bg-warning font-bold hover:bg-warning-strong')}
            >
              {t('finance.lockDialog.save')}
            </Button>
          )}
        </>
      }
    >
      <p className="mb-[10px] text-compact leading-[1.6] text-ink-3">
        <Trans i18nKey="finance.lockDialog.text" components={{ b: <b /> }} />
      </p>
      {settings === null ? (
        <Callout tone="danger" className="mb-[10px]">
          {t('common.errors.generic')}
        </Callout>
      ) : settings === undefined ? (
        <Skeleton className="mb-[10px] h-4 w-2/3" />
      ) : (
        <p className="mb-[10px] text-compact font-semibold text-ink">{info}</p>
      )}
      {farmId !== null && farms.length > 1 && (
        <div className="mb-[10px] flex gap-2">
          <button
            type="button"
            aria-pressed={!isAll}
            onClick={() => setIsAll(false)}
            className={segment(!isAll)}
          >
            {t('finance.lockDialog.scopeOne', { farm: farmName(farmId) })}
          </button>
          <button
            type="button"
            aria-pressed={isAll}
            onClick={() => setIsAll(true)}
            className={segment(isAll)}
          >
            {t('finance.lockDialog.scopeAll', { n: farms.length })}
          </button>
        </div>
      )}
      {!isAllFarms && (
        <div className="mb-[10px] flex flex-wrap items-center gap-[9px]">
          <Input
            type="date"
            aria-label={t('finance.lockDialog.date')}
            value={value}
            onChange={(event) => setDraft(event.target.value)}
            className="min-h-0 w-auto rounded-control px-[11px] py-[9px] text-body"
          />
          <button
            type="button"
            onClick={() => setDraft(lastMonthEnd(todayIso()))}
            className={cn(GHOST, 'border-border text-ink-3')}
          >
            {t('finance.lockDialog.lastMonthEnd')}
          </button>
          {isOwner && shownLock !== '' && (
            <button
              type="button"
              onClick={() => setDraft('')}
              className={cn(GHOST, 'border-danger-border text-danger-strong')}
            >
              {t('finance.lockDialog.clear')}
            </button>
          )}
        </div>
      )}
      {openParts.length > 0 && (
        <p className={cn(NOTE, 'border-warning-border bg-warning-tint text-warning-strong')}>
          {t('finance.lockDialog.open', { list: openParts.join(' · ') })}
        </p>
      )}
      {!canLock && (
        <p className={cn(NOTE, 'border-warning-border bg-warning-tint text-warning')}>
          {t(
            isAllFarms && (isOwner || lockManager === true)
              ? 'finance.lockDialog.pickFarm'
              : 'finance.lockDialog.notOwner',
          )}
        </p>
      )}
      {isBackBlocked && (
        <p className={cn(NOTE, 'border-danger-border bg-danger-tint text-danger-strong')}>
          {t('finance.lockDialog.backBlocked')}
        </p>
      )}
      {needsReason && (
        <div className="mb-[10px]">
          <label
            htmlFor="lock-reason"
            className="mb-[6px] block text-label font-semibold text-ink-2"
          >
            {t('finance.lockDialog.reason')} <span className="text-danger">*</span>{' '}
            {t('finance.lockDialog.reasonHint')}
          </label>
          <Input
            id="lock-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t('finance.lockDialog.reasonPlaceholder')}
            className="rounded-control border-warning-border bg-warning-tint px-3 py-[10px] text-body"
          />
        </div>
      )}
    </Modal>
  );
}
