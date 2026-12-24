import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  Eye,
  Info,
  MapPin,
  Plus,
  ShieldAlert,
  Split,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react';
import type { ParseKeys } from 'i18next';
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { accessOf, useCurrentUser } from '@/features/auth';
import {
  termVars,
  useAccess,
  useFarmLockDates,
  useTerm,
  useWriteErrorText,
} from '@/features/farm-scope';
import { catalogPermissions, NewWorkerDialog, TaskTypeFormDialog } from '@/features/registry';
import { isApiError } from '@/shared/api';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useFieldError } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { isMoney } from '@/shared/lib/isMoney';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  Drawer,
  Field,
  FormSearchSelect,
  InfoTip,
  Input,
  openListProps,
  Select,
  toast,
} from '@/shared/ui';
import { useCreatePlanMutation } from '../api/useFieldWorkMutations';
import { usePlanPreviewQuery } from '../api/useFieldWorkQueries';
import { fieldWorkPermissions } from '../permissions';
import {
  daysBefore,
  formatRate,
  QEPIK_PER_MANAT,
  todayIso,
  toRowRanges,
  toScaled,
} from '../format';

/** openapi `PlanEntryDTO.planText` maxLength. */
const PLAN_TEXT_MAX = 200;
import { useFieldWorkLookups, type FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { isDecimal, planFormSchema } from '../schemas';
import type { PlanDayOver, PlanFormValues, PlanRequest, TaskType, WorkPlan } from '../types';
import { MachineFields } from './MachineFields';

/** «İş qeydinə çevir» (agronomy AG6, map §8): the recommendation the drawer plans and its first line. */
export type PlanPrefill = {
  recommendationId: string;
  farmId: string;
  /** Null: the whole orchard, the drawer's first kvartal. */
  parcelId: string | null;
  /** The task type's `systemKey` (SPRAYING / FERTIGATION); null: no task. */
  taskKey: string | null;
  varietyIds: string[];
  planText: string;
};

type PlanDrawerProps = {
  /** The header orchard: the drawer opens on it; «Bağ» may pick another of the user's orchards. */
  farmId: string;
  /** Opened from a recommendation card: its line on its own orchard (another «Bağ» starts empty). */
  prefill?: PlanPrefill;
  onClose: () => void;
};

type WorkerValues = PlanFormValues['workers'][number];
type LineValues = PlanFormValues['lines'][number];

const isHeadcount = (value: string) => /^\d+$/.test(value.trim()) && Number(value) >= 1;
const emptyLine = (parcelId: string): LineValues => ({
  parcelId,
  taskTypeId: '',
  varietyIds: [],
  rows: '',
  planText: '',
});

/**
 * The drawer's values for an orchard: the prototype default brigade of 4 men of its first category (P:13788, D-03) and
 * one line on its first kvartal. A «Bağ» change starts from them again but keeps the plan's date and pay mode (owner
 * Q396 a); `lookups` is null while the new orchard's catalogues load.
 */
const planDefaults = (
  farmId: string,
  meId: string,
  lookups: FieldWorkLookups | null,
  kept: Pick<PlanFormValues, 'date' | 'payMode'>,
  prefill?: PlanPrefill,
): PlanFormValues => ({
  farmId,
  payMode: kept.payMode,
  pieceRates: {},
  date: kept.date,
  machineId: '',
  implementId: '',
  driverId: '',
  responsibleId: meId,
  workers: [
    {
      kind: 'DAILY',
      categoryId: lookups?.categories[0]?.id ?? '',
      headcount: '4',
      gender: 'MALE',
      rate: '',
      staffIds: [],
    },
  ],
  lines: [
    prefill?.farmId === farmId
      ? {
          ...emptyLine(prefill.parcelId ?? lookups?.parcels[0]?.id ?? ''),
          taskTypeId:
            (prefill.taskKey &&
              lookups?.taskTypes.find((item) => item.systemKey === prefill.taskKey)?.id) ||
            '',
          varietyIds: prefill.varietyIds,
          planText: prefill.planText.slice(0, PLAN_TEXT_MAX),
        }
      : emptyLine(lookups?.parcels[0]?.id ?? ''),
  ],
});

// The attendance gate's answers (`3.6.5-N2`, BE work-plan.service.ts:409-428): no record (`field: businessDate`), more
// heads than came (`field: workers` with the figures) or a monthly person not in the day (`field: staffIds[i]`).
const n2OverSchema = z.object({
  field: z.literal('workers'),
  categoryId: z.string(),
  planned: z.number(),
  came: z.number(),
});
// The day's plans pass who came (`3.6.5-day-over`, :450-460): the categories, or the reason's length.
const dayOverItemSchema = z.object({
  categoryId: z.string(),
  used: z.number(),
  need: z.number(),
  came: z.number(),
});
const dayOverItemsSchema = z.object({ items: z.array(dayOverItemSchema).min(1) });
const dayOverLengthSchema = z.object({ min: z.number(), max: z.number() });
type DayOverItem = z.infer<typeof dayOverItemSchema>;

// Plan rules the backend answers for the whole form (S6:75, PF F-v, 3.10.5).
const RULE_ERRORS: Record<string, ParseKeys> = {
  '3.6.4-rate': 'fieldWork.plan.errors.rate',
  '3.6.5-N2': 'fieldWork.plan.errors.attendance',
  '3.10.5-fk': 'fieldWork.plan.errors.archived',
  '3.6.5-piece-rate': 'fieldWork.plan.errors.pieceRate',
  '3.12.5-implement': 'fieldWork.machine.noTractor',
  '3.6.5-irrigation': 'fieldWork.plan.errors.irrigation',
  '3.0.9-2': 'fieldWork.plan.errors.wageTooBig',
};
/** openapi `PieceRateDTO.rateE4`: ten-thousandths of a manat per pay unit (0,035 ₼ = 350). */
const RATE_E4 = 10_000;

// Small controls inside the worker / parcel cards (P:5164-5262): 8px radius, 12.5-13px text.
const cardControl =
  'min-h-0 rounded-[8px] px-[9px] py-2 text-compact pointer-coarse:min-h-11 pointer-coarse:text-[16px]';
const segmentButton = (isOn: boolean, padding = 'px-3') =>
  cn(
    'py-[7px] text-[11.5px] font-bold pointer-coarse:min-h-11',
    padding,
    isOn ? 'bg-brand-600 text-white' : 'bg-surface text-muted',
  );
const addButton =
  'mt-2 flex w-full items-center justify-center gap-[7px] rounded-[10px] border border-dashed border-disabled bg-surface p-[10px] text-compact font-semibold text-brand-700 hover:brightness-[0.98]';
const removeButton =
  'flex size-8 flex-none items-center justify-center rounded-chip text-subtle hover:brightness-[0.955] disabled:cursor-not-allowed pointer-coarse:size-11';
const pickRow = (isOn: boolean) =>
  cn(
    'flex min-h-11 w-full items-center gap-[9px] border-t border-canvas px-[11px] text-start text-body',
    isOn ? 'bg-brand-50 font-bold text-brand-700' : 'bg-surface text-ink-2',
  );

type PieceRate = PlanFormValues['pieceRates'][string];

/** Task types of the parcel lines, once each: one piece rate per task (P:13804). */
const pieceTaskIds = (values: PlanFormValues) => [
  ...new Set(values.lines.map((line) => line.taskTypeId).filter(Boolean)),
];

/** The rate typed in the form, else the one the backend remembers for the task (AN-53). */
function pieceRateOf(values: PlanFormValues, taskType: TaskType | undefined): PieceRate {
  const typed = taskType ? values.pieceRates[taskType.id] : undefined;
  if (typed) return typed;
  return {
    rate: taskType?.pieceRate == null ? '' : formatRate(taskType.pieceRate),
    unit: taskType?.pieceUnit ?? 'WORK',
  };
}

/** The plan's driver: only with a machine (P:14037); '' = none. */
const driverOf = (values: PlanFormValues) => (values.machineId ? values.driverId : '');

/**
 * Named monthly staff of a line without the driver: a driver is never also counted as monthly staff (S6:179). The
 * form keeps the name, so it comes back when the driver changes or the machine is cleared (P:13955-13959).
 */
const staffOf = (worker: WorkerValues, driverId: string) =>
  worker.staffIds.filter((id) => id !== driverId);

/**
 * Plan request from the form (openapi `CreateWorkPlanRequestDTO`). Daily lines go to `workers`, named monthly staff to
 * `staffIds` (PF F-d); one variety is `varietyId`, two or more `varietyIds`; an empty range or plan text is left out
 * (whole parcel, BE create-work-plan-request.dto.ts:154, :167). `withText` false: the preview's body, which no plan
 * text changes.
 */
function toRequest(
  farmId: string,
  values: PlanFormValues,
  setsRate: boolean,
  taskType: (id: string) => TaskType | undefined,
  withText = true,
): PlanRequest {
  const daily = values.workers.filter((worker) => worker.kind === 'DAILY');
  const isPiece = values.payMode === 'PIECE';
  return {
    farmId,
    businessDate: values.date,
    responsibleId: values.responsibleId,
    payMode: values.payMode,
    workers: daily.map((worker) => ({
      categoryId: worker.categoryId,
      headcount: Number(worker.headcount),
      gender: worker.gender,
      ...(setsRate && !isPiece && worker.rate !== ''
        ? { rate: toScaled(worker.rate, QEPIK_PER_MANAT) }
        : {}),
    })),
    ...(isPiece
      ? {
          pieceRates: pieceTaskIds(values).flatMap((id) => {
            const piece = pieceRateOf(values, taskType(id));
            const rateE4 = isDecimal(piece.rate) ? toScaled(piece.rate, RATE_E4) : 0;
            const unit = piece.unit === 'WORK' ? ('TASK' as const) : ('TREE' as const);
            return rateE4 > 0 ? [{ taskTypeId: id, rateE4, unit }] : [];
          }),
        }
      : {}),
    staffIds: [
      ...new Set(
        values.workers
          .filter((worker) => worker.kind === 'MONTHLY')
          .flatMap((worker) => staffOf(worker, driverOf(values))),
      ),
    ],
    entries: values.lines.map((line) => {
      const [variety, ...more] = line.varietyIds;
      // Several varieties cover all their rows (P:5240); otherwise one typed range, empty = whole parcel.
      const rowRanges = more.length > 0 ? null : toRowRanges(line.rows);
      const planText = withText ? line.planText.trim() : '';
      return {
        parcelId: line.parcelId,
        taskTypeId: line.taskTypeId,
        ...(more.length > 0
          ? { varietyIds: line.varietyIds }
          : variety
            ? { varietyId: variety }
            : {}),
        ...(rowRanges ? { rowRanges } : {}),
        ...(planText ? { planText } : {}),
        ...(values.machineId ? { machineId: values.machineId } : {}),
        ...(values.implementId ? { implementId: values.implementId } : {}),
        ...(driverOf(values) ? { driverId: driverOf(values) } : {}),
      };
    }),
  };
}

/**
 * F1 «Yeni əməliyyat» (FIELD_WORK_SPEC 3.1), iteration 1. Head count, line totals, day wage and per-parcel share come
 * from `POST /v1/work-entries/preview` (AN-52); nothing is summed here.
 */
export function PlanDrawer({ farmId: entryFarmId, prefill, onClose }: PlanDrawerProps) {
  const { t } = useTranslation();
  // «Bağ» picks the orchard the plan is for (P:5216, audit FW-22): everything below reads the chosen one (P:14122).
  const [farmId, setFarmId] = useState(entryFarmId);
  const lookups = useFieldWorkLookups(farmId);
  // The drawer's own orchard names its land level, also under «Bütün bağlar» (owner Q128, gate G-4).
  const term = termVars(useTerm(farmId));
  const writeErrorText = useWriteErrorText();
  const saveId = useId();
  const user = useCurrentUser();
  const { farms } = user;
  const access = useAccess();
  // The drawer's own orchard decides (group RE5): the day workers' rate and the piece pay only with «Günlük haqqı dəyişə
  // bilər» (Q456 b, 3.6.4-rate). Line totals and the day wage follow the journal: shown as the preview sends them, the
  // Operator's too (owner Q540 a, FF-X-1).
  const { canSetRate } = fieldWorkPermissions(accessOf(user, farmId));
  const plannable = farms.filter(
    (farm) => farm.id === farmId || fieldWorkPermissions(accessOf(user, farm.id)).canPlan,
  );
  // «+ Yeni əməliyyat növü…» only for the roles that write task types (3.10-registry.md:54; owner Q277 b).
  const canAddTask = catalogPermissions(access).canWrite;
  // «+ Yeni işçi/kateqoriya…» only for the roles that write day-labour categories (3.10-registry.md:52; Q277 b, Q319 a).
  const canAddCrew = catalogPermissions(access, 'workers').canWrite;
  const lockDate = useFarmLockDates([farmId])?.[0] ?? null;
  const fieldError = useFieldError();
  const create = useCreatePlanMutation(farmId);
  // A refusal never leaves the focus on the page body (check-order gate G-5): the field it names keeps it, else
  // «Saxla» takes it back. The button was disabled while the request ran, and a browser drops a disabled control's
  // focus to the body a frame later (measured 2026-11-08), so this waits for the enabled button and that frame.
  const [refusals, setRefusals] = useState(0);
  const isSaving = create.isPending;
  useEffect(() => {
    if (refusals === 0 || isSaving) return;
    const frame = requestAnimationFrame(() => {
      const save = document.getElementById(saveId);
      const active = document.activeElement;
      if (save && (active === document.body || active === save || active === null)) save.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [refusals, isSaving, saveId]);
  // One idempotency key per plan body: the same plan sent again after a lost answer is not planned twice (PF F-g), a
  // changed one is a new plan and not the first one's answer.
  const [idempotencyKeys] = useState(() => new Map<string, string>());
  // The day-over reason (P:5237): outside the form values, so it never goes to the preview.
  const [dayOverReason, setDayOverReason] = useState('');
  // The save's 422 `3.6.5-day-over`: its categories for the body they answered (the preview that names them is BR-08),
  // and the reason's length refusal under the box.
  const [refusedDayOver, setRefusedDayOver] = useState<{
    key: string | null;
    items: DayOverItem[];
  } | null>(null);
  const [dayOverError, setDayOverError] = useState<string | null>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const [formError, setFormError] = useState<string | null>(null);
  // The line whose task picker opened «Yeni əməliyyat növü» (P:14085; owner Q251 a, planned).
  const [taskFormLine, setTaskFormLine] = useState<number | null>(null);
  // The crew line whose picker opened the worker form (P:14001, P:14026; owner Q319 a).
  const [crewFormLine, setCrewFormLine] = useState<number | null>(null);
  // Save with an implement but no tractor moves the focus to the banner that says why (P:13990).
  const noTractorId = useId();
  // Ids of the per-line search pickers, so their hidden labels name them.
  const pickerId = useId();
  // Open pickers by field id, so removing a line above never moves a picker to another line.
  const [namesOpen, setNamesOpen] = useState<string | null>(null);
  const [sortsOpen, setSortsOpen] = useState<string | null>(null);
  const today = todayIso();

  const form = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema),
    defaultValues: planDefaults(
      farmId,
      lookups.defaultPersonId,
      lookups,
      { date: today, payMode: 'DAILY' },
      prefill,
    ),
  });
  // Another orchard: its kvartal, machines, drivers, categories and staff are its own (3.10-registry.md:18, OQ-10 a),
  // so the lines start again from its defaults (owner Q396 a). Once more when its catalogues have loaded; a drawer
  // opened from a recommendation on arrival waits for them too (AG6).
  const refill = useRef(prefill !== undefined && lookups.isPending);
  const resetToFarm = (next: string, loaded: FieldWorkLookups | null) => {
    const { date, payMode } = form.getValues();
    form.reset(planDefaults(next, lookups.defaultPersonId, loaded, { date, payMode }, prefill));
  };
  const refillLoaded = useEffectEvent(() => resetToFarm(farmId, lookups));
  const isLoaded = !lookups.isPending;
  useEffect(() => {
    if (!isLoaded || !refill.current) return;
    refill.current = false;
    refillLoaded();
  }, [isLoaded, farmId]);
  const pickFarm = (next: string) => {
    // The same orchard again changes nothing.
    if (next === farmId) return;
    resetToFarm(next, null);
    refill.current = true;
    setDayOverReason('');
    setRefusedDayOver(null);
    setDayOverError(null);
    setFormError(null);
    setNamesOpen(null);
    setSortsOpen(null);
    setFarmId(next);
  };
  const workers = useFieldArray({ control: form.control, name: 'workers' });
  const lines = useFieldArray({ control: form.control, name: 'lines' });
  const values = useWatch({ control: form.control }) as PlanFormValues;
  const errors = form.formState.errors;
  const driverId = driverOf(values);

  // Preview as soon as the brigade is complete (AN-52): the shares only need the number of parcel lines, so a line
  // without a task yet still counts, like the prototype's live footer (P:5227).
  const dailyIndexes = values.workers.flatMap((worker, index) =>
    worker.kind === 'DAILY' ? [index] : [],
  );
  const isWorkerReady = (worker: WorkerValues) =>
    worker.kind === 'MONTHLY'
      ? staffOf(worker, driverId).length > 0
      : Boolean(worker.categoryId) &&
        isHeadcount(worker.headcount) &&
        // A hidden day rate does not hold up a piece plan.
        (values.payMode === 'PIECE' || worker.rate === '' || isMoney(worker.rate));
  const isPreviewable = values.workers.every(isWorkerReady);
  // The busy warning (R-58, AN-65) needs no brigade: with a machine or implement picked the preview also goes out
  // with only the ready worker lines; its wage figures are then not shown.
  const hasUnit = Boolean(values.machineId || values.implementId);
  // The re-entry warning (AN-74) needs only a parcel line with a task, not the brigade either.
  const hasTaskLine = values.lines.some((line) => line.parcelId && line.taskTypeId);
  const previewValues = isPreviewable
    ? values
    : { ...values, workers: values.workers.filter(isWorkerReady) };
  // The plan text figures in no preview answer, so typing it neither refetches nor hides the warnings.
  const previewRequest =
    isPreviewable || hasUnit || hasTaskLine
      ? toRequest(farmId, previewValues, canSetRate, lookups.taskType, false)
      : null;
  // Debounce the serialised body: a fresh object every render would restart the timer forever. A line's unset parcel
  // or task is left out, not sent as '' (FF-d-3; the save validates the form first).
  const previewJson = JSON.stringify(previewRequest, (key, value: unknown) =>
    (key === 'parcelId' || key === 'taskTypeId') && value === '' ? undefined : value,
  );
  const debouncedJson = useDebouncedValue(previewJson, 300);
  const preview = usePlanPreviewQuery(
    useMemo(() => JSON.parse(debouncedJson) as PlanRequest | null, [debouncedJson]),
  );
  const figures = isPreviewable ? preview.data : undefined;
  // Line totals map by position: only an answer for the current lines may be shown, never a shifted older one.
  const isFresh = debouncedJson === previewJson && !preview.isPlaceholderData;
  // Re-entry after a spray, per parcel line (AN-74, P:13937-13949): a warning only; by position, so fresh answers only.
  const reEntryItems = (isFresh ? (preview.data?.reEntry ?? []) : []).flatMap((wait) => {
    const line = values.lines[wait.lineIndex];
    return line
      ? [
          t('fieldWork.reEntry.planItem', {
            parcel: lookups.parcelName(line.parcelId),
            task: lookups.taskType(line.taskTypeId)?.name ?? '—',
            name: wait.materialName,
            sprayed: formatDate(wait.sprayedOn),
            mode: t(`fieldWork.reEntry.mode.${wait.kind}`),
            days: wait.days,
            safe: formatDate(wait.safeFrom),
          }),
        ]
      : [];
  });
  const lineTotal = (index: number) => {
    const total = isFresh ? figures?.lineTotals?.[dailyIndexes.indexOf(index)] : undefined;
    return total === undefined ? '—' : formatMoney(total);
  };

  // The day-over follows the date and the brigade only (P:7523-7529): kept while the task or plan text refetches,
  // gone at once on another date, farm or brigade, or without a request.
  const dayOverKey = (body: PlanRequest | null) =>
    body &&
    JSON.stringify([
      body.farmId,
      body.businessDate,
      body.workers.map((line) => [line.categoryId, line.headcount]),
    ]);
  const [answered, setAnswered] = useState<{
    at: number;
    key: string | null;
    dayOver: PlanDayOver | null;
  }>();
  // Every new answer counts, also a refetch of the same body after an attendance write (gate FW-12 R2-1).
  if (!preview.isPlaceholderData && preview.data && answered?.at !== preview.dataUpdatedAt) {
    setAnswered({
      at: preview.dataUpdatedAt,
      key: dayOverKey(JSON.parse(debouncedJson) as PlanRequest | null),
      dayOver: preview.data.dayOver ?? null,
    });
  }
  const dayOver =
    previewRequest && answered && answered.key === dayOverKey(previewRequest)
      ? answered.dayOver
      : null;
  // Without the preview's day-over, the save's refusal names the categories: shown while the date and brigade it
  // answered stay (like the preview's, P:7523).
  const refusedItems =
    !dayOver && refusedDayOver && refusedDayOver.key === dayOverKey(previewRequest)
      ? refusedDayOver.items
      : null;
  const categoryName = (id: string) => lookups.category(id)?.name ?? '—';
  // The refusal names the reason: it takes the focus (check-order gate G-5).
  useEffect(() => {
    if (refusedDayOver || dayOverError) reasonRef.current?.focus();
  }, [refusedDayOver, dayOverError]);

  /**
   * N2 names the case (P:14174-14184, FW-12) by the backend's field; an answer without one keeps the general text. A
   * toast, always in sight (gate FW-12 G-4); the day the plan's own.
   */
  const n2Text = (error: { field: string | undefined; details: unknown }, body: PlanRequest) => {
    const day = formatDate(body.businessDate);
    const over = n2OverSchema.safeParse(error.details);
    if (over.success) {
      return t('fieldWork.plan.n2.over', {
        category: categoryName(over.data.categoryId),
        need: over.data.planned,
        came: over.data.came,
        day,
      });
    }
    if (error.field === 'businessDate') return t('fieldWork.plan.n2.noRecord', { day });
    const staff = /^staffIds\[(\d+)\]$/.exec(error.field ?? '');
    const staffId = staff ? body.staffIds?.[Number(staff[1])] : undefined;
    return staffId
      ? t('fieldWork.plan.n2.staff', { name: lookups.personName(staffId), day })
      : null;
  };

  const handleError = (error: unknown, body: PlanRequest) => {
    setRefusals((count) => count + 1);
    if (isApiError(error) && error.code === 'VALIDATION') {
      const field = error.field ?? '';
      // R-17 blames the line's parcel (BE work-plan.service.ts:586); the date is what the user fixes.
      if (error.rule === 'R-17') {
        form.setError(
          'date',
          { message: t('fieldWork.plan.errors.harvestBeforePlanting', term) },
          { shouldFocus: true },
        );
        return;
      }
      const lineField = /^entries\[(\d+)\]\.(rowRanges|varietyIds?)/.exec(field);
      if (lineField && (error.rule === '3.6.5-rows' || error.rule === '3.6.5-variety')) {
        form.setError(
          `lines.${Number(lineField[1])}.rows`,
          {
            message: t(
              error.rule === '3.6.5-rows'
                ? 'fieldWork.plan.errors.rows'
                : 'fieldWork.plan.errors.varieties',
              term,
            ),
          },
          { shouldFocus: true },
        );
        return;
      }
      const n2 = error.rule === '3.6.5-N2' ? n2Text(error, body) : null;
      if (n2) {
        toast.error(n2);
        return;
      }
      if (error.rule === '3.6.5-day-over') {
        const items = dayOverItemsSchema.safeParse(error.details);
        const length = dayOverLengthSchema.safeParse(error.details);
        if (items.success) {
          const [first] = items.data.items;
          setRefusedDayOver({ key: dayOverKey(body), items: items.data.items });
          // Green like the prototype's day-over toast: its text carries no error word (`_toastKind`, P:7538-7545).
          if (first) {
            toast.success(
              t('fieldWork.plan.n2.dayOverItem', {
                category: categoryName(first.categoryId),
                used: first.used,
                need: first.need,
                came: first.came,
                day: formatDate(body.businessDate),
              }),
            );
          }
          return;
        }
        if (length.success) {
          setDayOverError(t('fieldWork.plan.dayOver.length', length.data));
          return;
        }
      }
      if (error.rule === '3.6.5-responsible') {
        form.setError(
          'responsibleId',
          { message: t('fieldWork.plan.errors.responsible') },
          { shouldFocus: true },
        );
        return;
      }
      // AN-63: the driver is also named as monthly staff, or has no machine (BE :478-481).
      if (error.rule === '3.6.5-driver') {
        form.setError('driverId', { message: t('fieldWork.plan.errors.driverInStaff') });
        return;
      }
      // The driver's card is gone, or paid another way on that day (BE work-plan.service.ts:449-462).
      if (/^entries\[\d+\]\.driverId$/.test(field)) {
        form.setError('driverId', { message: t('fieldWork.plan.errors.driverRefused') });
        return;
      }
      // The recommendation was closed or removed meanwhile.
      if (/^entries\[\d+\]\.recommendationId$/.test(field)) {
        setFormError(t('fieldWork.plan.errors.recommendation'));
        return;
      }
      // A line's task without a rate, or an observation, by the line the field names (BE :329, :337).
      const pieceLine = /^entries\[(\d+)\]\.taskTypeId$/.exec(field);
      const pieceTask = pieceLine ? body.entries[Number(pieceLine[1])]?.taskTypeId : undefined;
      const key =
        (error.rule === '3.6.5-piece-rate' &&
        pieceTask &&
        lookups.taskType(pieceTask)?.unit === null
          ? 'fieldWork.plan.errors.pieceObservation'
          : undefined) ??
        // An empty crew; a piece plan without a day-paid line (BE :281, :285).
        (error.rule === '3.6.5-crew'
          ? body.payMode === 'PIECE'
            ? 'fieldWork.plan.errors.pieceMonthly'
            : 'fieldWork.plan.errors.emptyBrigade'
          : undefined) ??
        (error.rule ? RULE_ERRORS[error.rule] : undefined);
      if (key) {
        setFormError(t(key, term));
        return;
      }
    }
    // 423 R-52 (a locked day, P:7649) and the rest: nothing was written.
    toast.error(writeErrorText(error));
  };

  const isPiece = values.payMode === 'PIECE';
  const pieceTasks = pieceTaskIds(values).map((id) => {
    const taskType = lookups.taskType(id);
    const piece = pieceRateOf(values, taskType);
    const isObservation = taskType?.unit === null;
    return {
      id,
      name: taskType?.name ?? '—',
      workUnit: taskType?.unit ?? null,
      workUnitLabel: taskType?.unitLabel ?? null,
      piece,
      isObservation,
      isBad: isObservation || !(isDecimal(piece.rate) && toScaled(piece.rate, RATE_E4) > 0),
    };
  });
  // Piece pay is for day workers only: monthly staff draw their salary (owner rule 2026-10-28).
  const hasMonthly = values.workers.some((worker) => worker.kind === 'MONTHLY');
  const isPieceBad = isPiece && (pieceTasks.length === 0 || pieceTasks.some((task) => task.isBad));
  const setPieceRate = (id: string, patch: Partial<PieceRate>) =>
    form.setValue(
      'pieceRates',
      {
        ...values.pieceRates,
        [id]: { ...pieceRateOf(values, lookups.taskType(id)), ...patch },
      },
      { shouldDirty: true },
    );

  /**
   * The saved rows inside a spray's re-entry wait (R-62, openapi `reiWarnings`; D-g4): amber after the save, the plan is
   * written; the prototype warned at plan time (P:13937-13949) through the preview, which is BR-08.
   */
  const warnReEntry = (plan: WorkPlan) => {
    const items = plan.reiWarnings.map((warning) => {
      const row = plan.entries.find((entry) => entry.id === warning.workEntryId);
      return t('fieldWork.reEntry.savedItem', {
        parcel: row ? lookups.parcelName(row.parcelId, row.parcelNo) : '—',
        task: (row && lookups.taskType(row.taskTypeId)?.name) ?? '—',
        kind: t(`fieldWork.reEntry.detailKind.${warning.kind}`),
        safe: formatDate(warning.safeOn),
      });
    });
    if (items.length > 0) {
      toast.warning(t('fieldWork.reEntry.savedBanner', { items: items.join(' · ') }));
    }
  };

  // One save at a time (owner rule 2026-11-09): taken at the submit, before the async validation.
  const inFlight = useInFlight();
  const submit = form.handleSubmit((formValues) => {
    setFormError(null);
    setDayOverError(null);
    if (isPiece && hasMonthly) {
      setFormError(t('fieldWork.plan.errors.pieceMonthly'));
      return;
    }
    // Every task needs a rate, an observation cannot be paid by the piece (P:13988).
    if (isPieceBad) {
      setFormError(
        t(
          pieceTasks.some((task) => task.isObservation)
            ? 'fieldWork.plan.errors.pieceObservation'
            : 'fieldWork.plan.errors.pieceRate',
        ),
      );
      return;
    }
    // The period lock comes before the implement check, like the prototype (P:14159-14160; FW-12 gate G-13); the
    // backend answers 423 R-52 anyway.
    if (lockDate !== null && formValues.date <= lockDate) {
      toast.error(
        t('common.errors.periodLocked', {
          farm: farms.find((farm) => farm.id === farmId)?.name ?? '',
          date: formatDate(lockDate),
        }),
      );
      return;
    }
    // An implement is towed by a machine (P:13990); the backend answers 422 3.12.5-implement anyway.
    if (formValues.implementId && !formValues.machineId) {
      document.getElementById(noTractorId)?.focus();
      return;
    }
    const body = toRequest(farmId, formValues, canSetRate, lookups.taskType);
    // The lines planned from a recommendation name it (AN-75, BR-128).
    const recommendationId = prefill?.farmId === farmId ? prefill.recommendationId : null;
    const plan = {
      ...body,
      ...(recommendationId
        ? { entries: body.entries.map((entry) => ({ ...entry, recommendationId })) }
        : {}),
      // Sent only at the save: typing the reason does not refetch the preview.
      // A typed reason always goes: the backend keeps it only with a day-over (P:14207); the box may be waiting for
      // the answer to a brigade change (gate FW-12 R2-2).
      ...(dayOverReason.trim() ? { dayOverReason: dayOverReason.trim() } : {}),
    };
    const json = JSON.stringify(plan);
    const clientUuid = idempotencyKeys.get(json) ?? crypto.randomUUID();
    idempotencyKeys.set(json, clientUuid);
    return create.mutateAsync(
      { ...plan, clientUuid },
      {
        onSuccess: (saved) => {
          // «İş qeydi yaradıldı — Sİ-n» for one line, «{N} iş qeydi yaradıldı» for more (P:14212).
          toast.success(
            t('fieldWork.plan.created', {
              count: saved.entries.length,
              docNo: saved.entries[0]?.docNo ?? '',
            }),
          );
          warnReEntry(saved);
          onClose();
        },
        onError: (error) => handleError(error, body),
      },
    );
  });

  const retroDays = values.date && values.date < today ? daysBefore(values.date, today) : 0;
  // setValue, not useFieldArray.update: update remounts the card and drops the keyboard focus.
  const setWorker = (index: number, patch: Partial<WorkerValues>) => {
    for (const [key, value] of Object.entries(patch)) {
      form.setValue(`workers.${index}.${key as keyof WorkerValues}`, value, {
        shouldDirty: true,
      });
    }
  };
  const setLine = (index: number, patch: Partial<LineValues>) => {
    for (const [key, value] of Object.entries(patch)) {
      form.setValue(`lines.${index}.${key as keyof LineValues}`, value, {
        shouldDirty: true,
      });
    }
  };
  const categoryOptions = lookups.categories.map((item) => ({ value: item.id, label: item.name }));
  const parcelOptions = lookups.parcels.map((item) => ({
    value: item.id,
    label: lookups.parcelName(item.id),
  }));
  // The legacy fertigation task has no backend row (AN-143): fertigation is planned as the «Fertiqasiya» task (owner
  // Q537 a, Z-25 b); old lines keep it. Every other water task, the orchard's own too, is logged in «Suvarma & Göllər»,
  // not planned (P:13968; BE work-plan.service.ts:528-534, 422 3.6.5-irrigation); pending lines from before complete.
  const taskOptions = lookups.taskTypes
    .filter(
      (item) =>
        item.systemKey === 'FERTIGATION' ||
        (item.group !== 'IRRIGATION' && item.systemKey !== 'LEGACY_FERTIGATION'),
    )
    .map((item) => ({ value: item.id, label: item.name }));
  const setDriver = (id: string) => {
    form.clearErrors('driverId');
    form.setValue('driverId', id, { shouldDirty: true });
  };
  // The driver is not offered as monthly staff either.
  const staffChoices = lookups.employees.filter((person) => person.id !== driverId);
  const workerError = (index: number) => {
    const error = errors.workers?.[index];
    const message =
      (error?.categoryId ?? error?.headcount ?? error?.rate)?.message ?? error?.staffIds?.message;
    return message ? fieldError({ type: 'custom', message }) : undefined;
  };
  const shares = figures?.shares;

  return (
    <Drawer
      open
      onOpenChange={(open) => !open && onClose()}
      // Another orchard resets the form to its defaults (Q396 a), so the pick itself counts; the day-over reason lives
      // outside the form values.
      dirty={form.formState.isDirty || farmId !== entryFarmId || dayOverReason.trim() !== ''}
      busy={inFlight.pending}
      width="xl"
      title={t('fieldWork.plan.title')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          <Button id={saveId} type="submit" form="work-plan" size="lg" loading={inFlight.pending}>
            {t('common.actions.save')}
          </Button>
        </>
      }
    >
      <form
        id="work-plan"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        // 14px gap + the prototype's 4px bottom margin on each drawer block from 960px up (L50-55).
        className="flex flex-col gap-[14px] min-[960px]:gap-[18px]"
      >
        {formError && <Callout tone="danger">{formError}</Callout>}
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('fieldWork.plan.farm')} size="compact">
            {(control) => (
              // The orchards of the user's scope (`formFarms`, P:13961) that take a plan from this user: not an archived one.
              <Select
                {...control}
                value={farmId}
                onChange={(event) => pickFarm(event.target.value)}
              >
                {plannable.map((farm) => (
                  <option key={farm.id} value={farm.id}>
                    {farm.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field
            label={t('fieldWork.plan.date')}
            size="compact"
            required
            error={fieldError(errors.date)}
          >
            {(control) => (
              <>
                <Input {...control} {...form.register('date')} type="date" className="tnum" />
                {retroDays > 0 && (
                  <p className="mt-1.5 flex items-center gap-1.5 rounded-chip border border-warning-border bg-warning-tint px-[9px] py-[5px] text-[11px] font-semibold text-warning">
                    <TriangleAlert aria-hidden className="size-3 shrink-0" />
                    {t('fieldWork.plan.retro', {
                      date: formatDate(values.date),
                      ago:
                        retroDays === 1
                          ? t('fieldWork.plan.yesterday')
                          : t('fieldWork.plan.daysAgo', { count: retroDays }),
                    })}
                  </p>
                )}
              </>
            )}
          </Field>
        </div>

        <MachineFields
          farmId={farmId}
          register={form.register}
          machineId={values.machineId}
          implementId={values.implementId}
          drivers={lookups.drivers}
          driverId={driverId}
          onDriverChange={setDriver}
          busy={hasUnit ? preview.data?.machineBusy : undefined}
          noTractorId={noTractorId}
          driverError={fieldError(errors.driverId)}
        />

        <Field
          label={t('fieldWork.plan.responsible')}
          labelHint={t('fieldWork.plan.responsibleHint')}
          size="compact"
          required
          error={fieldError(errors.responsibleId)}
        >
          {(control) => (
            <Select
              {...control}
              {...form.register('responsibleId')}
              className="min-h-11 py-0 text-input"
            >
              {lookups.defaultPersonId === '' && <option value="">—</option>}
              {lookups.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.isMe ? t('fieldWork.me', { name: person.name }) : person.name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        {/* Day-over box (P:5237): #fffbeb, border #fcd34d, radius 9, 10px 12px, gap 6. */}
        {(dayOver || refusedItems) && (
          <div className="flex flex-col gap-1.5 rounded-[9px] border border-warning-ring bg-warning-tint px-3 py-[10px] text-warning-strong">
            <p className="text-[12px] font-bold">{t('fieldWork.plan.dayOver.title')}</p>
            {dayOver ? (
              <p className="text-[11.5px] leading-[1.45]">
                {t('fieldWork.plan.dayOver.text', {
                  category: dayOver.categoryName,
                  used: dayOver.used,
                  need: dayOver.need,
                  sum: dayOver.sum,
                  came: dayOver.came,
                })}
              </p>
            ) : (
              <>
                {/* The refusal's figures as sent (no sum: the backend gives none, Q455 note). */}
                {refusedItems?.map((item) => (
                  <p key={item.categoryId} className="text-[11.5px] leading-[1.45]">
                    {t('fieldWork.plan.dayOver.item', {
                      category: categoryName(item.categoryId),
                      used: item.used,
                      need: item.need,
                      came: item.came,
                    })}
                  </p>
                ))}
                <p className="text-[11.5px] leading-[1.45]">{t('fieldWork.plan.dayOver.note')}</p>
              </>
            )}
            <textarea
              ref={reasonRef}
              rows={2}
              value={dayOverReason}
              onChange={(event) => {
                setDayOverReason(event.target.value);
                setDayOverError(null);
              }}
              aria-label={t('fieldWork.plan.dayOver.title')}
              aria-invalid={dayOverError !== null}
              placeholder={t('fieldWork.plan.dayOver.placeholder')}
              className="min-h-11 rounded-[8px] border border-warning-ring bg-surface px-[11px] py-[9px] text-[13px] text-ink"
            />
            {dayOverError && (
              <p role="alert" className="text-[11.5px] font-semibold text-danger">
                {dayOverError}
              </p>
            )}
          </div>
        )}

        <div className="grid items-stretch gap-[14px] lg:grid-cols-2 lg:gap-x-5 lg:gap-y-4">
          {/* Brigade card (P:5154-5229). */}
          <section className="flex flex-col rounded-card-sm border border-border bg-canvas p-[14px]">
            <h3 className="mb-[11px] flex items-center gap-[7px] text-compact font-semibold text-ink">
              <Users aria-hidden className="size-[15px] text-brand-600" />
              {t('fieldWork.plan.workers')}
              <span className="font-medium text-subtle">
                {t(isPiece ? 'fieldWork.plan.workersHintPiece' : 'fieldWork.plan.workersHint')}
              </span>
            </h3>
            <div className="mb-[10px] flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-label font-semibold text-ink-2">
                {t('fieldWork.plan.payMode')}
                {isPiece && <InfoTip>{t('fieldWork.plan.pieceNote')}</InfoTip>}
              </span>
              <div className="flex overflow-hidden rounded-[8px] border border-border">
                {(['DAILY', 'PIECE'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={values.payMode === mode}
                    // The piece rate needs «Günlük haqqı dəyişə bilər»: else the day wage (3.6.4-rate, Q24, Q456 b).
                    disabled={mode === 'PIECE' && !canSetRate}
                    title={
                      mode === 'PIECE' && !canSetRate
                        ? t('fieldWork.plan.pieceOwnerOnly')
                        : undefined
                    }
                    onClick={() => {
                      form.setValue('payMode', mode, { shouldDirty: true });
                      // Piece mode hides the day rate: a bad one would block the save with no input to fix.
                      if (mode === 'PIECE') {
                        form.getValues('workers').forEach((worker, index) => {
                          if (worker.rate !== '' && !isMoney(worker.rate)) {
                            form.setValue(`workers.${index}.rate`, '');
                          }
                        });
                      }
                    }}
                    className={cn(
                      'min-h-9 px-[14px] text-label font-bold',
                      values.payMode === mode
                        ? 'bg-brand-600 text-white'
                        : 'bg-surface text-muted disabled:opacity-60',
                    )}
                  >
                    {t(mode === 'DAILY' ? 'fieldWork.plan.payDaily' : 'fieldWork.plan.payPiece')}
                  </button>
                ))}
              </div>
            </div>
            {isPiece && (
              <div className="mb-[10px] flex flex-col gap-1.5 rounded-[10px] border border-brand-200 bg-surface px-[10px] py-[9px]">
                {pieceTasks.map((task) => (
                  <div key={task.id} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 text-compact font-semibold text-ink">
                      {task.name}
                    </span>
                    <Input
                      value={task.piece.rate}
                      onChange={(event) => setPieceRate(task.id, { rate: event.target.value })}
                      inputMode="decimal"
                      disabled={task.isObservation}
                      aria-label={t('fieldWork.plan.pieceRate', { task: task.name })}
                      aria-invalid={task.isBad}
                      placeholder={t('fieldWork.plan.pieceRatePlaceholder')}
                      className="min-h-10 w-[84px] flex-none rounded-[8px] px-2 py-0 text-end text-input tnum"
                    />
                    {task.workUnit === 'cərgə' ? (
                      <Select
                        value={task.piece.unit}
                        onChange={(event) =>
                          setPieceRate(task.id, { unit: event.target.value as PieceRate['unit'] })
                        }
                        aria-label={t('fieldWork.plan.pieceUnit', { task: task.name })}
                        className="min-h-10 w-auto flex-none rounded-[8px] px-2 py-0 text-input"
                      >
                        <option value="WORK">
                          {t('fieldWork.plan.perUnit', { unit: task.workUnitLabel })}
                        </option>
                        <option value="TREE">
                          {t('fieldWork.plan.perUnit', { unit: t('fieldWork.piece.tree') })}
                        </option>
                      </Select>
                    ) : (
                      <span className="min-w-16 text-label text-muted">
                        {t('fieldWork.plan.perUnit', { unit: task.workUnitLabel ?? '—' })}
                      </span>
                    )}
                  </div>
                ))}
                {pieceTasks.some((task) => task.piece.unit === 'TREE') && (
                  <p className="text-[11px] text-brand-700">
                    {t('fieldWork.plan.pieceTreeNote', term)}
                  </p>
                )}
                {hasMonthly && (
                  <p className="text-[11.5px] font-semibold text-danger-strong">
                    {t('fieldWork.plan.errors.pieceMonthly')}
                  </p>
                )}
                {isPieceBad && (
                  <p className="text-[11.5px] font-semibold text-danger-strong">
                    {t('fieldWork.plan.pieceBad')}
                  </p>
                )}{' '}
              </div>
            )}
            <div className="flex flex-col gap-2">
              {workers.fields.map((field, index) => {
                const worker = values.workers[index] ?? field;
                const isMonthly = worker.kind === 'MONTHLY';
                const category = lookups.category(worker.categoryId);
                const catalogueRate =
                  worker.gender === 'FEMALE'
                    ? (category?.rateFemale ?? category?.rate)
                    : category?.rate;
                const names = staffOf(worker, driverId).map((id) => lookups.personName(id));
                const error = workerError(index);
                return (
                  <div
                    key={field.id}
                    className="rounded-[10px] border border-border bg-surface p-[9px]"
                    {...openListProps(isMonthly && namesOpen === field.id, () =>
                      setNamesOpen(null),
                    )}
                  >
                    <div className="flex items-center gap-[7px]">
                      {isMonthly ? (
                        <button
                          type="button"
                          aria-expanded={namesOpen === field.id}
                          onClick={() => setNamesOpen(namesOpen === field.id ? null : field.id)}
                          className={cn(
                            'min-w-0 flex-1 truncate rounded-[8px] border border-border bg-surface px-[10px] py-2 text-start text-compact pointer-coarse:min-h-11',
                            names.length ? 'font-semibold text-ink' : 'text-subtle',
                          )}
                        >
                          {names.length ? names.join(', ') : t('fieldWork.plan.pickNames')}
                        </button>
                      ) : (
                        <>
                          {/* Search picker «işçi/kateqoriya axtar…» (whoSel, P:5168). */}
                          <div className="min-w-0 flex-1">
                            <label htmlFor={`${pickerId}-who-${field.id}`} className="sr-only">
                              {t('fieldWork.plan.category')}
                            </label>
                            <FormSearchSelect
                              control={form.control}
                              name={`workers.${index}.categoryId`}
                              id={`${pickerId}-who-${field.id}`}
                              aria-invalid={Boolean(errors.workers?.[index]?.categoryId)}
                              options={categoryOptions}
                              placeholder={t('fieldWork.plan.categoryPlaceholder')}
                              emptyText={t('fieldWork.plan.noMatch')}
                              add={
                                canAddCrew
                                  ? {
                                      fullLabel: t('fieldWork.plan.addCategory'),
                                      onFull: () => setCrewFormLine(index),
                                    }
                                  : undefined
                              }
                              inputClassName={cn(cardControl, 'text-body')}
                            />
                          </div>
                          <Input
                            {...form.register(`workers.${index}.headcount`)}
                            inputMode="numeric"
                            aria-label={t('fieldWork.plan.headcount')}
                            aria-invalid={Boolean(errors.workers?.[index]?.headcount)}
                            className={cn(
                              cardControl,
                              'w-[54px] flex-none px-1.5 text-center text-body',
                            )}
                          />
                        </>
                      )}
                      <span className="flex-none text-label text-muted">
                        {isMonthly
                          ? t('fieldWork.people', { count: names.length })
                          : t('fieldWork.plan.peopleUnit')}
                      </span>
                      <button
                        type="button"
                        onClick={() => workers.remove(index)}
                        disabled={workers.fields.length === 1}
                        aria-label={t('fieldWork.plan.removeWorker')}
                        className={removeButton}
                      >
                        <X aria-hidden className="size-[15px]" />
                      </button>
                    </div>
                    {isMonthly && namesOpen === field.id && (
                      <div className="mt-2 overflow-hidden rounded-[10px] border border-border bg-surface shadow-dropdown">
                        <div className="max-h-[190px] overflow-y-auto">
                          {staffChoices.length === 0 && (
                            <p className="px-[11px] py-[9px] text-label text-muted">
                              {t('fieldWork.plan.noStaff')}
                            </p>
                          )}
                          {staffChoices.map((person) => {
                            const isOn = worker.staffIds.includes(person.id);
                            return (
                              <button
                                key={person.id}
                                type="button"
                                aria-pressed={isOn}
                                onClick={() =>
                                  setWorker(index, {
                                    staffIds: isOn
                                      ? worker.staffIds.filter((id) => id !== person.id)
                                      : [...worker.staffIds, person.id],
                                  })
                                }
                                className={pickRow(isOn)}
                              >
                                <span className="min-w-0 flex-1">{person.name}</span>
                                {isOn && <Check aria-hidden className="size-[15px]" />}
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex justify-end border-t border-divider px-[7px] py-[5px]">
                          <button
                            type="button"
                            onClick={() => setNamesOpen(null)}
                            className="rounded-[8px] border border-border bg-surface px-[11px] py-[5px] text-badge font-semibold text-ink-2"
                          >
                            {t('common.actions.close')}
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <div className="flex flex-none overflow-hidden rounded-[8px] border border-border">
                        <button
                          type="button"
                          aria-pressed={!isMonthly}
                          onClick={() => setWorker(index, { kind: 'DAILY' })}
                          className={segmentButton(!isMonthly)}
                        >
                          {t('fieldWork.plan.daily')}
                        </button>
                        <button
                          type="button"
                          aria-pressed={isMonthly}
                          disabled={isPiece && !isMonthly}
                          title={isPiece ? t('fieldWork.plan.errors.pieceMonthly') : undefined}
                          onClick={() => setWorker(index, { kind: 'MONTHLY' })}
                          className={cn(segmentButton(isMonthly), 'disabled:opacity-50')}
                        >
                          {t('fieldWork.monthlyPaid')}
                        </button>
                      </div>
                      {!isMonthly && (
                        <div
                          className="flex flex-none overflow-hidden rounded-[8px] border border-border"
                          title={t('fieldWork.plan.genderHint')}
                        >
                          {(['MALE', 'FEMALE'] as const).map((gender) => (
                            <button
                              key={gender}
                              type="button"
                              aria-pressed={worker.gender === gender}
                              onClick={() => setWorker(index, { gender })}
                              className={segmentButton(worker.gender === gender, 'px-[10px]')}
                            >
                              {t(`fieldWork.gender.${gender}`)}
                            </button>
                          ))}
                        </div>
                      )}
                      {!isMonthly && isPiece && (
                        <span className="ms-auto flex-none text-[11.5px] font-semibold text-brand-700">
                          {t('fieldWork.plan.paidByPiece')}
                        </span>
                      )}
                      {!isMonthly && canSetRate && !isPiece && (
                        <>
                          <span className="flex-none text-body text-muted">×</span>
                          <Input
                            {...form.register(`workers.${index}.rate`)}
                            inputMode="decimal"
                            aria-label={t('fieldWork.plan.rate')}
                            aria-invalid={Boolean(errors.workers?.[index]?.rate)}
                            // The catalogue rate reads as the value, like the prototype's prefilled rate.
                            placeholder={catalogueRate == null ? '' : formatRate(catalogueRate)}
                            className={cn(
                              cardControl,
                              'w-16 flex-none px-1.5 py-[7px] text-center text-body tnum placeholder:text-ink',
                            )}
                          />
                          <span className="flex-none text-label text-muted">
                            {t('fieldWork.plan.perDayUnit')}
                          </span>
                          <span className="ms-auto flex-none text-compact font-bold text-brand-700 tnum">
                            {lineTotal(index)}
                          </span>
                        </>
                      )}
                      {isMonthly && (
                        <span className="ms-auto flex-none text-[11.5px] text-muted">
                          {t('fieldWork.plan.noDailyWage')}
                        </span>
                      )}
                    </div>
                    {error && (
                      <p role="alert" className="mt-1.5 text-[11.5px] font-semibold text-danger">
                        {error}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() =>
                workers.append({
                  kind: 'DAILY',
                  categoryId: lookups.categories[0]?.id ?? '',
                  headcount: '1',
                  gender: 'MALE',
                  rate: '',
                  staffIds: [],
                })
              }
              className={addButton}
            >
              <Plus aria-hidden className="size-[14px]" />
              {t('fieldWork.plan.addWorker')}
            </button>
            <div className="min-h-3 flex-auto" />
            <div className="flex items-center justify-between border-t border-border pt-[11px]">
              <span className="text-compact text-muted">
                {/* The head count is the preview's (BR-08): «—» while it has no answer for a complete brigade. */}
                {t(isPiece ? 'fieldWork.plan.pieceFooter' : 'fieldWork.plan.wageFooter', {
                  heads: figures?.headcount ?? (isPreviewable ? '—' : 0),
                })}
              </span>
              {isPiece ? (
                <span className="text-[17px] font-bold text-brand-700">
                  {t('fieldWork.plan.atCompletion')}
                </span>
              ) : (
                <span className="text-[17px] font-bold text-brand-700 tnum">
                  {figures?.wageTotal == null ? '—' : formatMoney(figures.wageTotal)}
                </span>
              )}
            </div>
          </section>

          {/* Parcel lines card (P:5230-5266). */}
          <section className="flex flex-col rounded-card-sm border border-border bg-canvas p-[14px]">
            <h3 className="mb-[11px] flex items-center gap-[7px] text-compact font-semibold text-ink">
              <MapPin aria-hidden className="size-[15px] text-brand-600" />
              {t('fieldWork.plan.parcels', term)}
              <span className="font-medium text-subtle">
                {t('fieldWork.plan.parcelsHint', term)}
              </span>
            </h3>
            <div className="flex flex-col gap-2">
              {lines.fields.map((field, index) => {
                const line = values.lines[index] ?? field;
                const parcel = lookups.parcels.find((item) => item.id === line.parcelId);
                const taskType = lookups.taskType(line.taskTypeId);
                const planted = line.parcelId ? lookups.plantedVarieties(line.parcelId) : [];
                const chosen = line.varietyIds.filter((id) => planted.includes(id));
                const rowsError = fieldError(errors.lines?.[index]?.rows);
                const lineError = fieldError(
                  errors.lines?.[index]?.parcelId ?? errors.lines?.[index]?.taskTypeId,
                );
                return (
                  <div
                    key={field.id}
                    className="rounded-[10px] border border-border bg-surface p-[9px]"
                  >
                    <div className="flex items-center gap-[7px]">
                      {/* Search pickers «kvartal axtar…» / «iş növü axtar…» (kvSel / taskSel, P:5239-5240). */}
                      <div className="min-w-0 flex-1">
                        <label htmlFor={`${pickerId}-kv-${field.id}`} className="sr-only">
                          {t('fieldWork.plan.parcel', term)}
                        </label>
                        <FormSearchSelect
                          control={form.control}
                          name={`lines.${index}.parcelId`}
                          id={`${pickerId}-kv-${field.id}`}
                          aria-invalid={Boolean(errors.lines?.[index]?.parcelId)}
                          options={parcelOptions}
                          // Varieties belong to the parcel: a new parcel starts with all of its rows.
                          onPicked={() => setLine(index, { varietyIds: [], rows: '' })}
                          placeholder={t('fieldWork.plan.parcelPlaceholder', term)}
                          emptyText={t('fieldWork.plan.noMatch')}
                          inputClassName={cardControl}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <label htmlFor={`${pickerId}-task-${field.id}`} className="sr-only">
                          {t('fieldWork.plan.task')}
                        </label>
                        <FormSearchSelect
                          control={form.control}
                          name={`lines.${index}.taskTypeId`}
                          id={`${pickerId}-task-${field.id}`}
                          aria-invalid={Boolean(errors.lines?.[index]?.taskTypeId)}
                          options={taskOptions}
                          placeholder={t('fieldWork.plan.taskPlaceholder')}
                          emptyText={t('fieldWork.plan.noMatch')}
                          add={
                            canAddTask
                              ? {
                                  fullLabel: t('fieldWork.plan.addTask'),
                                  onFull: () => setTaskFormLine(index),
                                }
                              : undefined
                          }
                          inputClassName={cardControl}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => lines.remove(index)}
                        disabled={lines.fields.length === 1}
                        aria-label={t('fieldWork.plan.removeParcel', term)}
                        className={removeButton}
                      >
                        <X aria-hidden className="size-[15px]" />
                      </button>
                    </div>
                    {lineError && (
                      <p role="alert" className="mt-1 text-[11.5px] font-semibold text-danger">
                        {lineError}
                      </p>
                    )}
                    {parcel && (
                      <p className="mt-1.5 flex items-center gap-[5px] text-[11px] text-subtle">
                        <MapPin aria-hidden className="size-[11px] shrink-0" />
                        <span className="min-w-0">
                          {t('fieldWork.plan.startHint', { start: parcel.startPoint })}
                        </span>
                      </p>
                    )}
                    {planted.length > 0 && (
                      <div
                        className="mt-[7px]"
                        {...openListProps(sortsOpen === field.id, () => setSortsOpen(null))}
                      >
                        <button
                          type="button"
                          aria-expanded={sortsOpen === field.id}
                          onClick={() => setSortsOpen(sortsOpen === field.id ? null : field.id)}
                          className={cn(
                            'min-h-10 w-full truncate rounded-[8px] border border-border bg-surface px-[10px] py-2 text-start text-compact',
                            chosen.length ? 'text-ink' : 'text-muted',
                          )}
                        >
                          {t('fieldWork.plan.varieties', {
                            list: chosen.length
                              ? chosen.map((id) => lookups.varietyName(id)).join(', ')
                              : t('fieldWork.plan.allVarieties'),
                          })}
                        </button>
                        {sortsOpen === field.id && (
                          <div className="mt-1.5 overflow-hidden rounded-[10px] border border-border bg-surface shadow-dropdown">
                            <div className="max-h-[220px] overflow-y-auto">
                              <button
                                type="button"
                                aria-pressed={chosen.length === 0}
                                onClick={() => setLine(index, { varietyIds: [] })}
                                className={pickRow(chosen.length === 0)}
                              >
                                <span className="min-w-0 flex-1">
                                  {t('fieldWork.plan.allVarietiesWhole', term)}
                                </span>
                                {chosen.length === 0 && (
                                  <Check aria-hidden className="size-[15px]" />
                                )}
                              </button>
                              {planted.map((id) => {
                                const isOn = chosen.includes(id);
                                const next = isOn
                                  ? chosen.filter((item) => item !== id)
                                  : [...chosen, id];
                                return (
                                  <button
                                    key={id}
                                    type="button"
                                    aria-pressed={isOn}
                                    // Several varieties: the rows field gives way to "all their rows" (P:13905).
                                    onClick={() =>
                                      setLine(index, {
                                        varietyIds: next,
                                        ...(next.length > 1 ? { rows: '' } : {}),
                                      })
                                    }
                                    className={pickRow(isOn)}
                                  >
                                    <span className="min-w-0 flex-1">
                                      {lookups.varietyName(id)}
                                    </span>
                                    {isOn && <Check aria-hidden className="size-[15px]" />}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="flex justify-end border-t border-divider px-[7px] py-[5px]">
                              <button
                                type="button"
                                onClick={() => setSortsOpen(null)}
                                className="rounded-[8px] border border-border bg-surface px-[11px] py-[5px] text-badge font-semibold text-ink-2"
                              >
                                {t('common.actions.close')}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="mt-[7px] flex gap-[7px]">
                      {chosen.length > 1 ? (
                        <p className="flex-1 text-[11.5px] leading-[1.45] text-muted">
                          {t('fieldWork.plan.multiVarietyNote')}
                        </p>
                      ) : (
                        <Input
                          {...form.register(`lines.${index}.rows`)}
                          aria-label={t('fieldWork.plan.rows', term)}
                          aria-invalid={Boolean(rowsError)}
                          placeholder={t('fieldWork.plan.rows', term)}
                          className={cn(cardControl, 'min-w-0 flex-1')}
                        />
                      )}
                    </div>
                    {rowsError && (
                      <p role="alert" className="mt-1 text-[11.5px] font-semibold text-danger">
                        {rowsError}
                      </p>
                    )}
                    {taskType && taskType.unit === null && (
                      <p className="mt-[7px] flex items-start gap-[7px] rounded-[8px] border border-view-border bg-selected px-[10px] py-2 text-[11.5px] leading-[1.45] text-view-ink">
                        <Eye aria-hidden className="mt-px size-[13px] shrink-0 text-view" />
                        {t('fieldWork.plan.observation')}
                      </p>
                    )}
                    <Input
                      {...form.register(`lines.${index}.planText`)}
                      maxLength={PLAN_TEXT_MAX}
                      aria-label={t('fieldWork.plan.planText')}
                      placeholder={t(
                        taskType?.unit === null
                          ? 'fieldWork.plan.planTextObs'
                          : 'fieldWork.plan.planText',
                      )}
                      className={cn(cardControl, 'mt-[7px]')}
                    />
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={() => lines.append(emptyLine(''))} className={addButton}>
              <Plus aria-hidden className="size-[14px]" />
              {t('fieldWork.plan.addParcel', term)}
            </button>
            <div className="flex-auto" />
            {lines.fields.length > 1 && (
              <p className="mt-[11px] flex items-start gap-[7px] border-t border-border pt-[11px] text-[11.5px] text-brand-800">
                <Split aria-hidden className="mt-px size-[14px] shrink-0 text-brand-600" />
                {/* The count and the share in bold (P:5354). */}
                <span>
                  <Trans
                    i18nKey={
                      shares?.[0] !== undefined
                        ? 'fieldWork.plan.multiParcelShare'
                        : 'fieldWork.plan.multiParcel'
                    }
                    values={{
                      ...term,
                      count: lines.fields.length,
                      share: shares?.[0] === undefined ? '' : formatMoney(shares[0]),
                    }}
                    components={{ b: <strong className="font-bold" /> }}
                  />
                </span>
              </p>
            )}
          </section>
        </div>

        {reEntryItems.length > 0 && (
          <p className="flex items-start gap-[7px] rounded-[9px] border border-warning-border bg-warning-tint px-[11px] py-[9px] text-[11.5px] leading-normal text-warning-strong">
            <ShieldAlert aria-hidden className="mt-px size-[14px] shrink-0 text-warning" />
            <span>{t('fieldWork.reEntry.planBanner', { items: reEntryItems.join(' · ') })}</span>
          </p>
        )}

        <p className="flex items-start gap-[7px] rounded-control border border-brand-100 bg-brand-50 px-[11px] py-[9px] text-[11.5px] text-brand-800">
          <Info aria-hidden className="mt-px size-[14px] shrink-0 text-brand-600" />
          {/* Three bold parts (P:5358). */}
          <span>
            <Trans
              i18nKey="fieldWork.plan.info"
              components={{ b: <strong className="font-bold" /> }}
            />
          </span>
        </p>
      </form>
      {taskFormLine !== null && (
        // The registry form; the saved task, or the duplicate's existing one, goes into the line (P:16562-16564).
        <TaskTypeFormDialog
          row={null}
          farmId={farmId}
          onClose={() => setTaskFormLine(null)}
          onSaved={(taskTypeId) => setLine(taskFormLine, { taskTypeId })}
        />
      )}
      {crewFormLine !== null && (
        // The registry worker form on «Günəmuzd»: the saved (or the existing) category goes into the line, a person
        // saved through «Növ» makes it a named line (P:16547, P:16555; owner Q307 a, Q319 a).
        <NewWorkerDialog
          initialKind="DAILY"
          farmId={farmId}
          onClose={() => setCrewFormLine(null)}
          onCategory={(categoryId) => setWorker(crewFormLine, { categoryId })}
          onPerson={(id) => setWorker(crewFormLine, { kind: 'MONTHLY', staffIds: [id] })}
        />
      )}
    </Drawer>
  );
}
