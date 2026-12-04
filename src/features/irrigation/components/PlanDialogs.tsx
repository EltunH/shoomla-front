import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDate } from '@/shared/lib/format';
import { ConfirmDialog, Field, Input, toast } from '@/shared/ui';
import { irrigationKeys, useDeletePlanMutation, useEndPlanMutation } from '../api/irrigationApi';
import { planRuleText } from '../format';
import type { Plan } from '../schemas';

/** Backend `IRRIGATION_LIMIT` reason 3 .. 200 (P:10374 `trim().length >= 3`). */
const REASON_MIN = 3;
const REASON_MAX = 200;

type PlanDialogProps = { plan: Plan; parcelName: string; onClose: () => void };

/** A refusal that means the row on screen is old (ended, deleted or changed meanwhile): close and read again. */
const isStale = (error: unknown) =>
  isApiError(error) &&
  (error.status === 404 || error.status === 409 || error.rule === '3.18-plan-finished');

/**
 * «Qrafiki sonlandır» (P:2423-2428, P:10374-10377): a reason of 3 .. 200 characters; no more alerts for it. Escape and
 * an outside click keep it open (no overlay handler, live `irr-proto` «end dialog after Escape: 1»).
 */
export function EndPlanDialog({ plan, parcelName, onClose }: PlanDialogProps) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const end = useEndPlanMutation();
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();

  const confirm = () =>
    end.mutateAsync(
      { planId: plan.id, body: { farmId: plan.farmId, reason: trimmed } },
      {
        onSuccess: () => {
          toast.success(t('irrigation.plans.endDialog.done'));
          onClose();
        },
        onError: (error) => {
          toast.error(t(errorMessageKey(error)));
          // 409: ended by someone meanwhile; 404: deleted. The list shows it as it is now.
          if (isStale(error)) {
            onClose();
            void client.invalidateQueries({ queryKey: irrigationKeys.all });
          }
        },
      },
    );

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      dismissible={false}
      // The prototype's plain 440 card (P:2423 `max-width:440px`).
      frame="card"
      title={t('irrigation.plans.endDialog.title')}
      confirmLabel={t('irrigation.plans.endDialog.confirm')}
      cancelLabel={t('irrigation.plans.endDialog.close')}
      isBlocked={trimmed.length < REASON_MIN}
      onConfirm={confirm}
    >
      <div className="text-body text-ink-2 tabular-nums">
        {t('irrigation.plans.endDialog.line', { parcel: parcelName, rule: planRuleText(t, plan) })}
      </div>
      <Field label={t('irrigation.plans.endDialog.reason')} required>
        {(control) => (
          <Input
            {...control}
            maxLength={REASON_MAX}
            placeholder={t('irrigation.plans.endDialog.placeholder')}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        )}
      </Field>
      <p className="text-badge text-muted">{t('irrigation.plans.endDialog.note')}</p>
    </ConfirmDialog>
  );
}

/**
 * «Qrafiki sil» (P:2418-2422, P:10370-10373): a finished schedule leaves the list; its logs stay. A running one is
 * refused (422 `3.18-plan-finished`, e.g. its end date moved meanwhile). Escape and an outside click keep it open (no
 * overlay handler, live `ir2-proto` «delete after Escape: 1»).
 */
export function DeletePlanDialog({ plan, parcelName, onClose }: PlanDialogProps) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const remove = useDeletePlanMutation();
  const period =
    plan.endOn === null
      ? formatDate(plan.startOn)
      : `${formatDate(plan.startOn)} – ${formatDate(plan.endOn)}`;

  const confirm = () =>
    remove.mutateAsync(
      { planId: plan.id, farmId: plan.farmId },
      {
        onSuccess: () => {
          toast.success(t('irrigation.plans.deleteDialog.done'));
          onClose();
        },
        onError: (error) => {
          toast.error(
            isApiError(error) && error.rule === '3.18-plan-finished'
              ? t('irrigation.plans.deleteDialog.running')
              : t(errorMessageKey(error)),
          );
          if (isStale(error)) {
            onClose();
            void client.invalidateQueries({ queryKey: irrigationKeys.all });
          }
        },
      },
    );

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      dismissible={false}
      // The prototype's plain 440 card; its «Sil» is `padding:0 16px` (P:2418-2421).
      frame="card"
      confirmClassName="px-4"
      title={t('irrigation.plans.deleteDialog.title')}
      confirmLabel={t('irrigation.plans.deleteDialog.confirm')}
      cancelLabel={t('irrigation.plans.deleteDialog.close')}
      onConfirm={confirm}
    >
      <div className="text-body text-ink-2 tabular-nums">
        {t('irrigation.plans.deleteDialog.line', {
          parcel: parcelName,
          rule: planRuleText(t, plan),
          period,
        })}
      </div>
      <p className="text-compact leading-[1.5] text-ink-3">
        {t('irrigation.plans.deleteDialog.body')}
      </p>
    </ConfirmDialog>
  );
}
