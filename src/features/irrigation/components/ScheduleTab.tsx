import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addDaysIso, daysBefore } from '@/features/field-work';
import { termVars, useTerm } from '@/features/farm-scope';
import { todayIso } from '@/features/plantings';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import {
  planFilterOf,
  searchOf,
  usePlanSummaryQuery,
  usePlansQuery,
  type JournalFilter,
  type PlanSegment,
} from '../api/irrigationApi';
import { hoursText } from '../format';
import type { Plan } from '../schemas';
import { JournalFilters } from './JournalFilters';
import { LogDialog } from './LogDialog';
import { DeletePlanDialog, EndPlanDialog } from './PlanDialogs';
import { PlanForm, type PlanDraft } from './PlanForm';
import { PlanRow, type PlanAction } from './PlanRow';

type ScheduleTabProps = {
  farmId: string | null;
  farmIds: readonly string[];
  farmNames: Record<string, string>;
  filter: JournalFilter;
  onFilter: (next: Partial<JournalFilter>) => void;
  segment: PlanSegment;
  onSegment: (segment: PlanSegment) => void;
  canWrite: boolean;
  /** The open «Yeni suvarma qrafiki» panel (its values and an id that remounts it), or null. */
  form: { draft: PlanDraft; id: number } | null;
  onForm: (draft: PlanDraft | null) => void;
};

const emptyBox =
  'rounded-card border border-dashed border-disabled bg-surface text-center text-body text-muted';
const SEGMENTS: readonly PlanSegment[] = ['ACTIVE', 'FINISHED', 'ALL'];

/** «Təkrarla» (P:10354): same kvartal, rule, hours and note; from today, the same length (the form drops a kvartal no longer active). */
function repeatDraft(plan: Plan): PlanDraft {
  const today = todayIso();
  return {
    parcelId: plan.parcelId,
    every: String(plan.everyDays),
    hours: hoursText(plan.hoursMilli),
    start: today,
    end: plan.endOn === null ? '' : addDaysIso(today, daysBefore(plan.startOn, plan.endOn)),
    note: plan.note ?? '',
  };
}

/**
 * «Suvarma qrafiki» (P:2375-2429, P:10324-10377, P:10420-10435): the due line, the filter bar with the segments, the
 * new-schedule panel, the rows and their dialogs. The counts and the order are the backend's (AN-316: the prototype
 * counts under the filters and sorts running → due → kvartal).
 */
export function ScheduleTab({
  farmId,
  farmIds,
  farmNames,
  filter,
  onFilter,
  segment,
  onSegment,
  canWrite,
  form,
  onForm,
}: ScheduleTabProps) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(farmId ?? undefined));
  const q = searchOf(useDebouncedValue(filter.q, 300));
  const plans = usePlansQuery(farmId, segment, planFilterOf({ ...filter, q }));
  const summary = usePlanSummaryQuery(farmId);
  const [open, setOpen] = useState<{ action: PlanAction; plan: Plan; parcelName: string } | null>(
    null,
  );
  const rows = plans.data ?? [];
  const counts = summary.data;
  const scopeIsEmpty = counts !== undefined && counts.active + counts.finished === 0;

  const onAction = (action: PlanAction, plan: Plan, parcelName: string) => {
    if (action === 'repeat') {
      onForm(repeatDraft(plan));
      return;
    }
    setOpen({ action, plan, parcelName });
  };

  const segments = (
    <div
      role="group"
      aria-label={t('irrigation.plans.segments')}
      className="flex gap-0.5 rounded-control bg-divider p-[3px]"
    >
      {SEGMENTS.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={segment === item}
          onClick={() => onSegment(item)}
          className={cn(
            'min-h-9 cursor-pointer rounded-[7px] px-3 text-compact font-semibold whitespace-nowrap tabular-nums',
            segment === item
              ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(15_23_42/0.12)]'
              : 'text-muted',
          )}
        >
          {item === 'ACTIVE'
            ? t('irrigation.plans.active', { count: counts?.active ?? 0 })
            : item === 'FINISHED'
              ? t('irrigation.plans.finished', { count: counts?.finished ?? 0 })
              : t('irrigation.plans.all')}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {counts && (
        // P:10431 `irDueStr`, from the scope's counts (AN-316).
        <div className="mb-3 text-body font-semibold text-ink-2 tabular-nums">
          {[
            counts.dueToday > 0
              ? t('irrigation.plans.due', { ...vars, count: counts.dueToday })
              : t('irrigation.plans.noDue'),
            ...(counts.overdue > 0 ? [t('irrigation.plans.late', { count: counts.overdue })] : []),
          ].join(' · ')}
        </div>
      )}
      <JournalFilters
        farmId={farmId}
        farmIds={farmIds}
        farmNames={farmNames}
        filter={filter}
        onChange={onFilter}
        plans={{ segments }}
      />
      {form && farmId && (
        <PlanForm key={form.id} farmId={farmId} draft={form.draft} onClose={() => onForm(null)} />
      )}
      {plans.isPending ? (
        <ListSkeleton />
      ) : plans.isError ? (
        <ErrorState error={plans.error} onRetry={() => void plans.refetch()} />
      ) : rows.length === 0 ? (
        scopeIsEmpty ? (
          <div className={`${emptyBox} p-[30px] leading-[1.5]`}>
            {t('irrigation.plans.empty', vars)}
          </div>
        ) : counts ? (
          <div className={`${emptyBox} p-6`}>{t('irrigation.plans.noMatch')}</div>
        ) : null
      ) : (
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <ul aria-label={t('irrigation.plans.list')}>
            {rows.map((plan) => (
              <PlanRow key={plan.id} plan={plan} canWrite={canWrite} onAction={onAction} />
            ))}
          </ul>
        </div>
      )}
      {open?.action === 'work' && (
        <LogDialog
          farmId={open.plan.farmId}
          // P:10356: the schedule's kvartal and hours.
          fixed={{
            parcelId: open.plan.parcelId,
            parcelNo: open.plan.parcelNo,
            hours: hoursText(open.plan.hoursMilli),
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.action === 'end' && (
        <EndPlanDialog
          plan={open.plan}
          parcelName={open.parcelName}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.action === 'delete' && (
        <DeletePlanDialog
          plan={open.plan}
          parcelName={open.parcelName}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
