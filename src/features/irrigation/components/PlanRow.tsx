import { Repeat, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { planRuleText } from '../format';
import { useFarmLookups } from '../hooks/useFarmLookups';
import type { Plan } from '../schemas';

export type PlanAction = 'work' | 'repeat' | 'delete' | 'end';

type PlanRowProps = {
  plan: Plan;
  /** A writer on one farm (P:10343 `_irCanW`). */
  canWrite: boolean;
  onAction: (action: PlanAction, plan: Plan, parcelName: string) => void;
};

/** The state chip's colours (P:10347 `_irChip`): due amber, watered green, waiting / starting grey, finished muted. */
const CHIP: Record<Plan['state'], string> = {
  DUE: 'border-warning-border bg-warning-tint text-warning-strong',
  DONE: 'border-brand-200 bg-brand-50 text-brand-700',
  WAIT: 'border-border bg-canvas text-ink-3',
  FUTURE: 'border-border bg-canvas text-ink-3',
  EXPIRED: 'border-border bg-divider text-muted',
  ENDED: 'border-border bg-divider text-muted',
};

// The row buttons (P:2411-2414): 44 high, radius 8, 12.5px / 600.
const button =
  'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[8px] px-[14px] text-compact font-semibold';

/**
 * One schedule (P:2402-2417, P:10346-10357): kvartal and state chip, rule, period and author, note, the missed day, the
 * end; «Suvarıldı» / «Sonlandır» while it runs, «Təkrarla» / «Sil» when finished. Every date and state is the
 * backend's; a missing next day shows «—».
 */
export function PlanRow({ plan, canWrite, onAction }: PlanRowProps) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(plan.farmId));
  const lookups = useFarmLookups(plan.farmId);
  const parcelName = lookups.parcelName(plan.parcelId, plan.parcelNo);
  const isRunning = plan.state !== 'ENDED' && plan.state !== 'EXPIRED';
  const nextOn = plan.nextOn === null ? '—' : formatDate(plan.nextOn);
  const period =
    plan.endOn === null
      ? t('irrigation.plans.periodOpen', { start: formatDate(plan.startOn) })
      : t('irrigation.plans.periodTo', {
          start: formatDate(plan.startOn),
          end: formatDate(plan.endOn),
        });
  const author = t('irrigation.plans.createdBy', {
    name: lookups.personName(plan.createdById, null),
    when: formatDateTime(plan.createdAt),
  });
  const act = (action: PlanAction) => () => onAction(action, plan, parcelName);

  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-divider px-4 py-3 first:border-t-0">
      <div className="min-w-0 flex-[1_1_220px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-input font-bold text-ink">{parcelName}</span>
          <span
            className={cn(
              'inline-flex items-center rounded-full border px-[10px] py-[3px] text-badge font-bold tabular-nums',
              CHIP[plan.state],
            )}
          >
            {t(`irrigation.plans.state.${plan.state}`, { date: nextOn })}
          </span>
        </div>
        <div className="mt-[3px] text-body font-semibold text-ink-2 tabular-nums">
          {planRuleText(t, plan)}
        </div>
        <div className="mt-0.5 text-badge text-muted tabular-nums">{`${period} · ${author}`}</div>
        {plan.note && <div className="mt-0.5 text-badge text-muted">{plan.note}</div>}
        {isRunning && plan.overdueSince !== null && (
          <div className="mt-1 text-badge font-semibold text-warning-strong tabular-nums">
            {t('irrigation.plans.lateLine', { date: formatDate(plan.overdueSince) })}
          </div>
        )}
        {plan.status === 'ENDED' && (
          <div className="mt-1 text-badge text-muted tabular-nums">
            {t('irrigation.plans.endedLine', {
              name: lookups.personName(plan.endedById, null),
              when: plan.endedAt === null ? '' : formatDateTime(plan.endedAt),
              reason: plan.endReason ?? '—',
            })}
          </div>
        )}
      </div>
      {canWrite && (
        <div className="flex flex-wrap gap-2">
          {isRunning && (plan.state === 'DUE' || plan.overdueSince !== null) && (
            <button
              type="button"
              onClick={act('work')}
              className={cn(button, 'bg-brand-600 text-white hover:bg-brand-700')}
            >
              {t('irrigation.plans.work')}
            </button>
          )}
          {!isRunning && (
            <>
              <button
                type="button"
                title={t('irrigation.plans.repeatTitle', vars)}
                onClick={act('repeat')}
                className={cn(button, 'border border-brand-200 bg-brand-50 text-brand-700')}
              >
                <Repeat aria-hidden className="size-3.5" />
                {t('irrigation.plans.repeat')}
              </button>
              <button
                type="button"
                title={t('irrigation.plans.deleteTitle')}
                onClick={act('delete')}
                className={cn(button, 'border border-border bg-surface text-muted')}
              >
                <Trash2 aria-hidden className="size-3.5" />
                {t('irrigation.plans.delete')}
              </button>
            </>
          )}
          {isRunning && (
            <button
              type="button"
              onClick={act('end')}
              className={cn(
                button,
                'border border-danger-border bg-surface text-danger-strong hover:bg-danger-tint',
              )}
            >
              {t('irrigation.plans.end')}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
