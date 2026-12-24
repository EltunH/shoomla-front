import { Check, ClipboardList } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useWriteErrorText } from '@/features/farm-scope';
import { fromScaled, MILLI, type PlanPrefill } from '@/features/field-work';
import { unitShort } from '@/features/registry';
import { isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { dosePctText } from '@/shared/lib/dosePct';
import { formatDate, formatDateTime, formatUpTo } from '@/shared/lib/format';
import { nameKey } from '@/shared/lib/nameKeys';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, toast } from '@/shared/ui';
import { useEvaluateAgroTask } from '../api/agronomyApi';
import type { AgroTask, DoseUnit } from '../schemas';
import { DoneDialog } from './DoneDialog';
import { useParcelPlace } from './useParcelPlace';

// Prototype colours as measured (ag2-agronomy-cards-proto-1280 / -390; map §5 «Card», P:11822, P:11833).
const PRIORITY_TONE = {
  URGENT: 'border-danger-border bg-danger-tint text-danger',
  IMPORTANT: 'border-warning-border bg-warning-tint text-warning',
  NORMAL: 'border-border bg-canvas text-ink-3',
} as const;
const STATE_TONE = {
  OPEN: 'bg-divider text-ink-3',
  IN_WORK: 'bg-selected text-progress',
  EXECUTED: 'bg-brand-50 text-brand-700',
  DONE: 'bg-brand-50 text-brand-700',
} as const;
const CHIP = 'rounded-md px-[9px] py-0.5 text-[10.5px] font-bold';
const ACTION = 'min-h-11 gap-1.5 rounded-lg px-[14px] py-0 text-[12.5px]';
// The prototype's lines keep the browser's normal line height (ag2 proto: AQ-№ 15, target 17, link and result 15 high).
const LINE = 'leading-[normal]';
const GREEN_ACTION = 'border-brand-200 bg-brand-50 font-bold text-brand-700';

type Props = {
  task: AgroTask;
  farmName: string;
  canExecute: boolean;
  /** The field-work plan right on the card's orchard: the drawer «İş qeydinə çevir» opens saves a plan (AG6-16). */
  canPlan: boolean;
  canEvaluate: boolean;
  /** The trimmed, folded search text; '' shows the card. */
  query: string;
  /** Whether the card holds the query (the view's no-hit line). */
  onMatch: (id: string, hit: boolean) => void;
  /** «Təkrar lazımdır»: the view opens «Yeni tövsiyə» prefilled from it (AG6-23). */
  onRepeat: (task: AgroTask) => void;
};

/** A dose as it was written, all of its three decimals (a rounded one would be another dose). */
const doseText = (milli: number) => fromScaled(milli, MILLI);

/** Milli units with up to two decimals and the unit («1 L», «400 ml/100L»). */
const milli = (value: number, unit: string) => `${formatUpTo(value / 1000, 2)} ${unit}`;

/**
 * One recommendation (P:2256-2297, P:11849-11870, map §5 «Card»): the number, the chips, the meta line, the structured
 * part, the late line, the text, the linked work, the fact, the result, the evaluation block, the execution buttons and
 * the closed line. Every value comes from the row. «Görülüb» opens its modal (AG5); «İş qeydinə çevir» the field-work
 * plan drawer, «Təsirli oldu» writes the evaluation, «Təkrar lazımdır» asks the view for the prefilled form (AG6).
 */
export function AgronomyCard({
  task,
  farmName,
  canExecute,
  canPlan,
  canEvaluate,
  query,
  onMatch,
  onRepeat,
}: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const place = useParcelPlace(task.farmId, task.parcelId);
  // «Tövsiyə görülüb?» of this card (AG5).
  const [asking, setAsking] = useState(false);
  const evaluateTask = useEvaluateAgroTask();
  const evaluating = useInFlight();
  const writeErrorText = useWriteErrorText();

  const { state, isLate, materials } = task;
  const structured = Boolean(task.target) || materials.length > 0;
  const links = task.links ?? [];
  const fact = task.fact ?? [];
  const { evaluation } = task;
  const doseUnit = (unit: DoseUnit): string => t(`agronomy.doseUnit.${unit}`);

  const where = [
    farmName,
    // A whole-orchard recommendation says so (owner Q688 b; the prototype shows the orchard only, P:11834).
    place ?? t('agronomy.card.wholeOrchard'),
    task.varieties.map((item) => item.name).join(', ') || null,
  ]
    .filter(Boolean)
    .join(' · ');
  const materialsText = materials
    .map((line) =>
      line.doseMilli !== null
        ? `${line.name} ${doseText(line.doseMilli)} ${doseUnit(line.doseUnit)}`
        : line.name,
    )
    .join(' + ');
  const methodText = task.method ? t(`agronomy.method.${task.method}`) : '';
  const dueText = task.dueDate ? formatDate(task.dueDate) : '';
  // P:11847 (map §5 «match»): the words the card shows, without the linked work, the fact and the result; the author,
  // the closer and the close note too (owner Q692 a).
  const hit =
    query === '' ||
    nameKey(
      [
        task.docNo,
        task.target,
        task.text,
        materialsText,
        methodText,
        t(`agronomy.priority.${task.priority}`),
        t(`agronomy.state.${state}`),
        where,
        task.authorName,
        task.doneByName,
        task.doneNote,
        formatDate(task.taskDate),
        dueText,
      ]
        .filter(Boolean)
        .join(' '),
    ).includes(query);
  // Before paint: the view's no-hit line never flashes.
  useLayoutEffect(() => {
    onMatch(task.id, hit);
  }, [onMatch, task.id, hit]);
  const linkText = links
    .map((link) =>
      t('agronomy.card.link', {
        no: link.docNo,
        date: formatDate(link.workDate),
        status: t(`fieldWork.status.${link.status}`),
      }),
    )
    .join(' · ');
  const factText = fact
    .map((entry) => {
      const used = entry.materials.length
        ? entry.materials
            .map((line) => {
              const amount = milli(
                line.usedMilli,
                unitShort({ systemKey: line.unitKey, name: line.unit, shortName: line.unit }, t),
              );
              const value =
                line.actualDoseMilli !== null &&
                line.doseUnit !== null &&
                line.deviationPct !== null
                  ? t('agronomy.card.factDose', {
                      used: amount,
                      dose: milli(line.actualDoseMilli, doseUnit(line.doseUnit)),
                      pct: dosePctText(line.deviationPct, t),
                    })
                  : amount;
              return `${line.name} ${value}`;
            })
            .join(' + ')
        : t('agronomy.card.factNone');
      return [
        t('agronomy.card.factEntry', { no: entry.docNo, materials: used }),
        entry.diffReason && t('agronomy.card.diffReason', { reason: entry.diffReason }),
        entry.doseReason && t('agronomy.card.doseReason', { reason: entry.doseReason }),
      ]
        .filter(Boolean)
        .join(' · ');
    })
    .join(' · ');
  const executable = (state === 'OPEN' || state === 'IN_WORK') && canExecute;
  const evaluable = state === 'EXECUTED' && !evaluation && canEvaluate;
  const dueDays = task.evaluationDueDays;

  // «İş qeydinə çevir» (map §8, P:11860-11865): nothing is written; the plan drawer opens on the card's orchard with its
  // kvartal, the task by the method (fertigation is the «Fertiqasiya» task, owner Q537 a), the sorts and the plan text.
  const toWork = () => {
    const parts = structured
      ? [task.target, materialsText, methodText, task.text].filter(Boolean).join(' · ')
      : task.text;
    const openPlan: PlanPrefill = {
      recommendationId: task.id,
      farmId: task.farmId,
      parcelId: task.parcelId,
      taskKey: structured ? (task.method === 'FERTIGATION' ? 'FERTIGATION' : 'SPRAYING') : null,
      varietyIds: task.varieties.map((item) => item.id),
      planText:
        structured && task.docNo
          ? t('agronomy.toWork.planTextStructured', { no: task.docNo, parts })
          : t('agronomy.toWork.planText', { text: parts }),
    };
    void navigate(MODULE_PATHS.fieldWork, { state: { openPlan } });
  };
  // «Təsirli oldu» (map §9, P:11844): one write, no confirm; a 409 / 404 means someone evaluated or removed it meanwhile.
  const evaluate = () => {
    evaluating.run(() =>
      evaluateTask.mutateAsync(task).then(
        () => {
          toast.success(
            task.docNo
              ? t('agronomy.toast.evaluated', { no: task.docNo })
              : t('agronomy.toast.evaluatedNoNumber'),
          );
        },
        (error: unknown) => {
          toast.error(
            isApiError(error) && (error.status === 409 || error.status === 404)
              ? t('agronomy.evaluation.stale')
              : writeErrorText(error),
          );
        },
      ),
    );
  };
  if (!hit) return null;

  return (
    // P:11859: the card has no click; executed and closed ones are dimmed.
    <li
      className={cn(
        'flex flex-col gap-1.75 rounded-xl border bg-surface px-3.75 py-3.25',
        isLate ? 'border-warning-border' : 'border-border',
        (state === 'EXECUTED' || state === 'DONE') && 'opacity-70',
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span data-docno className={cn('text-xs font-bold text-ink tabular-nums', LINE)}>
          {task.docNo ?? '—'}
        </span>
        <span className={cn(CHIP, 'border', PRIORITY_TONE[task.priority])}>
          {t(`agronomy.priority.${task.priority}`)}
        </span>
        <span className={cn(CHIP, STATE_TONE[state])}>{t(`agronomy.state.${state}`)}</span>
        <span className="text-badge text-muted tabular-nums">
          {t('agronomy.card.meta', {
            date: formatDate(task.taskDate),
            where,
            name: task.authorName ?? '—',
          })}
        </span>
      </div>
      {structured && (
        <>
          <p data-target className={cn('text-sm font-bold text-ink', LINE)}>
            {task.target || '—'}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-compact leading-normal text-ink-2">
            <span>
              <b className="font-semibold text-muted">{t('agronomy.card.materials')}</b>{' '}
              {materialsText}
            </span>
            <span>
              <b className="font-semibold text-muted">{t('agronomy.card.method')}</b>{' '}
              {methodText || '—'}
            </span>
            <span>
              <b className="font-semibold text-muted">{t('agronomy.card.due')}</b> {dueText || '—'}
            </span>
          </div>
        </>
      )}
      {isLate && task.dueDate && (
        <p
          className={cn(
            'rounded-lg border border-warning-border bg-warning-tint px-2.5 py-1.5 text-xs font-semibold text-warning-strong',
            LINE,
          )}
        >
          {t('agronomy.card.late', { n: task.lateDays ?? '—', date: formatDate(task.dueDate) })}
        </p>
      )}
      {task.text !== '' && (
        <p
          data-text
          className={cn(
            'wrap-break-word',
            structured
              ? 'text-compact leading-normal text-ink-3'
              : 'text-control leading-[1.55] font-medium text-ink',
          )}
        >
          {task.text}
        </p>
      )}
      {links.length > 0 && (
        <p className={cn('text-xs font-semibold text-info tabular-nums', LINE)}>
          {t(state === 'EXECUTED' ? 'agronomy.card.executed' : 'agronomy.card.inWork', {
            links: linkText,
          })}
        </p>
      )}
      {fact.length > 0 && (
        <p className="rounded-lg bg-canvas px-2.5 py-1.5 text-xs leading-normal text-ink-2 tabular-nums">
          {t('agronomy.card.fact', { items: factText })}
        </p>
      )}
      {evaluation && (
        <p
          className={cn(
            'text-xs font-bold',
            LINE,
            evaluation.result === 'EFFECTIVE' ? 'text-brand-700' : 'text-warning',
          )}
        >
          {t(evaluation.repeatDocNo ? 'agronomy.card.resultRepeat' : 'agronomy.card.result', {
            result: t(`agronomy.result.${evaluation.result}`),
            no: evaluation.repeatDocNo,
            name: evaluation.byName ?? '—',
            when: formatDateTime(evaluation.at),
          })}
        </p>
      )}
      {evaluable && (
        <div className="flex flex-col gap-1.75">
          {dueDays > 0 && (
            <p className={cn('text-xs font-semibold text-warning-strong', LINE)}>
              {t('agronomy.card.evaluationDue', { n: dueDays })}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              className={cn(ACTION, GREEN_ACTION)}
              loading={evaluating.pending}
              onClick={evaluate}
            >
              {t('agronomy.card.effective')}
            </Button>
            <Button
              variant="secondary"
              className={cn(
                ACTION,
                'border-warning-border bg-warning-tint font-bold text-warning-strong',
              )}
              disabled={evaluating.pending}
              onClick={() => onRepeat(task)}
            >
              {t('agronomy.card.repeat')}
            </Button>
          </div>
        </div>
      )}
      {executable && (
        <div className="flex flex-wrap gap-2">
          {state === 'OPEN' && canPlan && (
            <Button variant="secondary" className={cn(ACTION, GREEN_ACTION)} onClick={toWork}>
              <ClipboardList aria-hidden className="size-3.5" />
              {t('agronomy.card.toWork')}
            </Button>
          )}
          <Button variant="secondary" className={ACTION} onClick={() => setAsking(true)}>
            <Check aria-hidden className="size-3.5" />
            {t('agronomy.card.done')}
          </Button>
        </div>
      )}
      {asking && <DoneDialog task={task} onClose={() => setAsking(false)} />}
      {state === 'DONE' && task.doneAt && (
        <p className="text-badge font-semibold text-brand-700">
          {t(task.doneNote ? 'agronomy.card.closedNote' : 'agronomy.card.closed', {
            name: task.doneByName ?? '—',
            when: formatDateTime(task.doneAt),
            note: task.doneNote,
          })}
        </p>
      )}
    </li>
  );
}
