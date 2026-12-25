import { zodResolver } from '@hookform/resolvers/zod';
import type { ParseKeys } from 'i18next';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CircleAlert,
  ClipboardCheck,
  Droplets,
  Eye,
  Gauge,
  Info,
  ListOrdered,
  Maximize,
  Plus,
  TrendingDown,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useFieldArray, useForm, useWatch, type Path } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { accessOf, canSee, useCurrentUser } from '@/features/auth';
import { termVars, useFarmSettingsQuery, useTerm } from '@/features/farm-scope';
import { financePermissions, useCashPayerOptions } from '@/features/finance';
import { useNewStaff } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useFieldError } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { dosePctText } from '@/shared/lib/dosePct';
import { formatDate, formatKg, formatMoney, formatQuantity } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  DialogClose,
  Field,
  FormSearchSelect,
  InfoTip,
  Input,
  Modal,
  toast,
} from '@/shared/ui';
import { useCompleteMutation } from '../api/useFieldWorkMutations';
import {
  useCompletePreviewQuery,
  useEntryQuery,
  useFuelTankOptionsQuery,
  useStockBatchesQuery,
} from '../api/useFieldWorkQueries';
import {
  crewTextOf,
  formatRate,
  formatRows,
  GRAM_PER_KG,
  MILLI,
  parseRowList,
  QUANTITY_MAX,
  toScaled,
} from '../format';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { NO_LAKE, useLakeChoice } from '../hooks/useLakeChoice';
import { useMaterialName } from '../hooks/useMaterialName';
import { completeFormSchema, isDecimal, REASON_MAX } from '../schemas';
import type {
  CompleteFormValues,
  CompletePreviewRequest,
  CompleteRequest,
  DoseRow,
  StockBatch,
  WorkEntry,
} from '../types';
import { needsWaterFact, WATER_HOURS_MAX_MILLI } from '../water';
import { CompleteMachineBlock } from './CompleteMachineBlock';
import { CompleteAgronomyGate } from './CompleteAgronomyGate';
import { CompleteSprayGate } from './CompleteSprayGate';
import { CompleteSeasonGates } from './CompleteSeasonGates';
import { CompleteWaterBlock } from './CompleteWaterBlock';

type CompleteDialogProps = {
  farmId: string;
  entry: WorkEntry;
  lookups: FieldWorkLookups;
  /** The caller sees money: names who ordered the work; without it the wage is owed (R-21, `permissions.canSetWage`). */
  canSetWage: boolean;
  onClose: () => void;
};

const sectionLabel = 'text-[11px] font-bold tracking-[0.03em]';
const segment = (isOn: boolean, tone: 'brand' | 'amber' = 'brand') =>
  cn(
    'flex-1 rounded-[8px] border p-[9px] text-body font-semibold pointer-coarse:min-h-11',
    !isOn && 'border-border bg-surface text-ink-2',
    isOn && tone === 'brand' && 'border-brand-600 bg-brand-600 text-white',
    isOn && tone === 'amber' && 'border-warning-accent bg-warning-accent text-white',
  );
const wageSegment = (isOn: boolean) =>
  cn(
    'flex-1 rounded-[8px] border px-[10px] py-[9px] text-center text-compact font-semibold pointer-coarse:min-h-11',
    isOn ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-border bg-surface text-muted',
  );

// Backend `details.field` (openapi `CompleteWorkEntryRequestDTO` keys, BE work-completion.service.ts) -> form field.
const SERVER_FIELDS: Record<string, { name: Path<CompleteFormValues>; message: ParseKeys }> = {
  actualMilli: { name: 'actual', message: 'fieldWork.complete.actualMissing' },
  note: { name: 'note', message: 'fieldWork.complete.observationNote' },
  harvest: { name: 'harvest', message: 'fieldWork.complete.harvestInvalid' },
  noMaterialReason: { name: 'noMaterialReason', message: 'fieldWork.complete.noMaterialReason' },
  doseReason: { name: 'doseReason', message: 'fieldWork.dose.reasonMissing' },
  belowNormReason: { name: 'belowNormReason', message: 'validation.reasonTooShort' },
  harvestDoneReason: { name: 'harvestDoneReason', message: 'fieldWork.season.doneReasonMissing' },
  phiReason: { name: 'phiReason', message: 'fieldWork.phi.reasonMissing' },
  reiReason: { name: 'reEntryReason', message: 'fieldWork.reEntry.reasonMissing' },
  agronomyReason: { name: 'agronomyReason', message: 'fieldWork.agronomy.reasonMissing' },
  // R-26: the wage step's own fields (BE :1046-1060).
  wageStatus: { name: 'wageStatus', message: 'fieldWork.complete.wageStatusMissing' },
  assignedById: { name: 'assignedById', message: 'validation.required' },
  paidById: { name: 'paidById', message: 'validation.required' },
  pieceSplit: { name: 'pieceRows', message: 'fieldWork.piece.rowsInvalid' },
  pieceTrees: { name: 'treesOverride', message: 'validation.positiveNumber' },
  // 422 3.12.5-hours (over 24 h, S12:264); fuel: no machine or a future plan day (S12:310-315).
  machineHoursMilli: { name: 'machineHours', message: 'fieldWork.machine.hoursInvalid' },
  fuel: { name: 'fuelLitres', message: 'fieldWork.machine.fuelInvalid' },
  // 422 3.6.5-water (BE work-completion.service.ts `waterGate`): the hours or the lake key; 3.10.5-fk: a lake that is
  // not a live, active lake of the farm.
  waterHoursMilli: { name: 'waterHours', message: 'fieldWork.water.hoursMissing' },
  waterLakeId: { name: 'waterLakeId', message: 'fieldWork.water.rejected' },
};

/** openapi `PieceSplitLineDTO.label`. */
const PIECE_NAME_MAX = 80;
/** A refusal's `details` as an object (empty when absent). */
const detailsOf = (error: { details: unknown }): Record<string, unknown> =>
  typeof error.details === 'object' && error.details !== null && !Array.isArray(error.details)
    ? (error.details as Record<string, unknown>)
    : {};
const idsOf = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
const numberOf = (value: unknown) => (typeof value === 'number' ? value : null);
/** The harvests a late spray covers (R-30 `details.harvests`), by their number. */
const harvestDocsOf = (value: unknown) =>
  Array.isArray(value)
    ? value.flatMap((item: { docNo?: unknown } | null) =>
        typeof item?.docNo === 'string' ? [item.docNo] : [],
      )
    : [];
/** An employee paid by the hour or the day (a driver), not a monthly attendee (P:14616). */
const isNotMonthly = (lookups: FieldWorkLookups, id: string) =>
  lookups.employees.some(
    (person) => person.id === id && (person.payMode === 'HOURLY' || person.payMode === 'DAILY'),
  );

const DOSE_TONE: Record<DoseRow['check'], string> = {
  OK: 'text-brand-700',
  DEVIATION: 'text-warning',
  OVER_SOLUTION: 'text-warning',
  NO_NORM: 'text-subtle',
  NEEDS_SOLUTION: 'text-subtle',
  UNIT_MISMATCH: 'text-subtle',
  NO_AREA: 'text-subtle',
};

/**
 * F2 «İşi tamamla» on the line's detail, read by id (`GET /v1/work-entries/{id}`, BW8g3): a journal row has no crew
 * lines or staff (BR-48), and the attendees, the wage step and the piece heads come from them. A detail already read
 * (from the detail dialog) opens at once; a failed read says so and gives the screen back.
 */
export function CompleteDialog(props: CompleteDialogProps) {
  const { t } = useTranslation();
  const detail = useEntryQuery(props.farmId, props.entry.id);
  const { isError, error } = detail;
  const { onClose } = props;
  useEffect(() => {
    if (!isError) return;
    toast.error(t(errorMessageKey(error)));
    onClose();
  }, [isError, error, onClose, t]);
  if (!detail.data) return null;
  return <CompleteForm {...props} entry={detail.data} />;
}

/**
 * F2 «İşi tamamla — axşam faktı» (FIELD_WORK_SPEC 3.2): fact, observation outcome, harvest split, material lines by
 * batch (FIFO default) or the no-material reason, dose check, attendees, wage step. The harvest total, the norm, the
 * stock sums and the dose figures come from the backend preview (AN-57, AN-61).
 */
function CompleteForm({ farmId, entry, lookups, canSetWage, onClose }: CompleteDialogProps) {
  const { t } = useTranslation();
  // The record's own orchard names its land levels, also under «Bütün bağlar» (owner Q128, F2d I-19).
  const term = termVars(useTerm(farmId));
  const farmSettings = useFarmSettingsQuery(farmId);
  const fieldError = useFieldError();
  const user = useCurrentUser();
  // «Verildi», its payer and capital need the wage payment right (403 without it): the wage is owed then, and the form
  // says so before the save.
  const canPayWage = canSetWage && financePermissions(accessOf(user, farmId)).canPayWages;
  const complete = useCompleteMutation(farmId);
  // A `3.6.5-crew` refusal of an attendee, shown under the attendees until the ticks change.
  const [attendeeError, setAttendeeError] = useState<string | null>(null);
  const taskType = lookups.taskType(entry.taskTypeId);
  const isHarvest = taskType?.systemKey === 'HARVEST';
  const isObservation = lookups.taskUnit(entry) === null;
  // Water fact for the irrigation group (Suvarma, fertigation), never for an observation (P:14750, AN-68).
  const isIrrigation = needsWaterFact(entry, taskType);
  // Fertigation is the «Fertiqasiya» task (owner Q537 a, Z-25 b: the evening tick is gone, nothing is sent): the
  // system task always (P:14933 `cFertSys`); an old line of the legacy task or planned with the flag (the mock's BR-45
  // extra) still takes its material.
  const isFertSys = taskType?.systemKey === 'FERTIGATION';
  const isLegacyFert = taskType?.systemKey === 'LEGACY_FERTIGATION';
  const isFert = isIrrigation && (isFertSys || isLegacyFert || entry.fertigation);
  const needsMaterial = !isObservation && ((taskType?.needsMaterial ?? false) || isFert);
  // The batches are a Materials read (BE stock.controller.ts:59): without it the lines cannot be written, said below.
  const readsStock = canSee(accessOf(user, farmId), 'materials');
  const stock = useStockBatchesQuery(farmId, needsMaterial && readsStock);
  // Batches with stock (the read lists spent ones too, BW8h1 D-h5); the system fertigation lists only «gübrə-dərman»
  // batches (P:14901).
  const spendable = useMemo(
    () =>
      (stock.data ?? []).filter(
        (batch) =>
          batch.inStockMilli > 0 &&
          !batch.isSeedling &&
          (!isFertSys || batch.category === 'AGROCHEMICAL'),
      ),
    [stock.data, isFertSys],
  );
  const batchOf = (id: string): StockBatch | undefined => spendable.find((item) => item.id === id);
  // «Ödəyən»: the people of the orchard's cash box (R-53), as every other form that pays out of it.
  const payerOptions = useCashPayerOptions(canPayWage ? farmId : '');
  const isPiece = entry.payMode === 'PIECE';
  const planted = lookups.plantedVarieties(entry.parcelId);
  const hasMachine = entry.machineId !== null;
  const fuelTanks = useFuelTankOptionsQuery(farmId, hasMachine);
  const servingLakeId = lookups.servingLakeId(entry.parcelId);
  const lakeChoice = useLakeChoice(farmId, servingLakeId, isIrrigation);

  const form = useForm<CompleteFormValues>({
    resolver: zodResolver(completeFormSchema),
    defaultValues: {
      actual: '',
      outcome: 'COMPLETED',
      harvest: isHarvest ? [{ varietyId: entry.varietyIds[0] ?? '', kg: '' }] : [],
      materials: [],
      noMaterial: false,
      noMaterialReason: '',
      solution: '',
      tankCount: '',
      doseReason: '',
      pieceMode: 'CREW',
      pieceRows: [],
      pieceRowsText: entry.rowRanges ? formatRows(entry.rowRanges) : '',
      treesOverride: '',
      belowNormReason: '',
      harvestDoneReason: '',
      phiReason: '',
      reEntryReason: '',
      agronomyReason: '',
      // A driver paid by the day or hour is no attendee (P:14616): it has no chip to untick, and the backend refuses
      // it (3.6.5-crew, BE work-completion.service.ts:180).
      attendeeIds: entry.staffIds.filter((id) => !isNotMonthly(lookups, id)),
      wageStatus: canPayWage ? 'PAID' : 'PAYABLE',
      isCapex: false,
      assignedById: '',
      paidById: '',
      note: '',
      machineHours: '',
      fuelLitres: '',
      fuelTankId: '',
      waterLakeId: '',
      waterHours: '',
    },
  });
  const harvestRows = useFieldArray({ control: form.control, name: 'harvest' });
  const materialRows = useFieldArray({ control: form.control, name: 'materials' });
  const pieceRows = useFieldArray({ control: form.control, name: 'pieceRows' });
  const [
    actual,
    harvest,
    outcome,
    noMaterial,
    wageStatus,
    attendeeIds,
    materials,
    solution,
    tanks,
    pieceMode,
    pieceRowValues,
    pieceRowsText,
    treesOverride,
    fuelLitres,
    pickedTankId,
    machineHours,
    pickedLakeId,
  ] = useWatch({
    control: form.control,
    name: [
      'actual',
      'harvest',
      'outcome',
      'noMaterial',
      'wageStatus',
      'attendeeIds',
      'materials',
      'solution',
      'tankCount',
      'pieceMode',
      'pieceRows',
      'pieceRowsText',
      'treesOverride',
      'fuelLitres',
      'fuelTankId',
      'machineHours',
      'waterLakeId',
    ],
  });
  // Ids of the per-line search pickers, so their hidden labels name them.
  const pickerId = useId();
  // One line from the first batch once the stock is known (prototype `_seedConfirmMats`, P:10871).
  const isSeeded = useRef(false);
  // The line on open follows the plan (`_seedConfirmMats` P:11026-11031): a task that needs material, or a planned
  // fertigation / legacy task on irrigation. A spray / fertilizer task or a planned fertigation takes the first
  // «gübrə-dərman» batch, else no line; any other the first batch (the recommendation's own batch first is the
  // backend's, AN-142). The system «Fertiqasiya» opens with no line and its gate (P:7610 has no material flag for it,
  // P:11027): the backend stores it with material on (owner decision 3a), which must not seed one (FX3b).
  const seedsOnOpen =
    !isObservation &&
    (((taskType?.needsMaterial ?? false) && !isFertSys) ||
      (isIrrigation && (entry.fertigation || isLegacyFert)));
  const seedsDoseBatch = taskType?.group === 'SPRAY_FERT' || entry.fertigation;
  const seedBatch =
    !needsMaterial || !stock.isSuccess || !seedsOnOpen
      ? undefined
      : seedsDoseBatch
        ? spendable.find((batch) => batch.category === 'AGROCHEMICAL')
        : spendable[0];
  useEffect(() => {
    if (isSeeded.current || !needsMaterial || !stock.isSuccess) return;
    isSeeded.current = true;
    if (seedBatch) materialRows.replace([{ batchId: seedBatch.id, quantity: '' }]);
  }, [needsMaterial, stock.isSuccess, seedBatch, materialRows]);
  // The close rule's «changed» (owner Q717 a, Q722 a): every value against its start, the seeded line a start value.
  // Not `isDirty`: the segment buttons set their value without marking it, and the seed would mark the form.
  // The seed is taken as it reaches the watched values, some renders after the stock: until then nothing is changed.
  const values = useWatch({ control: form.control });
  const [startMaterials, setStartMaterials] = useState<typeof values.materials>([]);
  if (seedBatch && startMaterials?.length === 0 && values.materials?.length)
    setStartMaterials(values.materials);
  const isChanged =
    JSON.stringify(values) !==
    JSON.stringify({ ...form.formState.defaultValues, materials: startMaterials });
  const errors = form.formState.errors;
  const harvestError = errors.harvest?.root?.message ?? errors.harvest?.message;

  // What the backend needs to answer the harvest total, the norm, stock and dose checks while the user types.
  const validHarvest = harvest
    .filter((row) => row.varietyId && isDecimal(row.kg) && toScaled(row.kg, GRAM_PER_KG) > 0)
    .map((row) => ({ varietyId: row.varietyId, quantityGram: toScaled(row.kg, GRAM_PER_KG) }));
  const validMaterials = materials.flatMap((row) => {
    const batch = batchOf(row.batchId);
    return batch && isDecimal(row.quantity) && toScaled(row.quantity, MILLI) > 0
      ? [
          {
            materialId: batch.materialId,
            batchId: batch.id,
            quantityMilli: toScaled(row.quantity, MILLI),
          },
        ]
      : [];
  });
  // Fertigation has no tank: the dose goes by hectare only (P:4758).
  const hasTank = !isFert;
  // 0 is «not given»: the completion takes a minimum of 1 (openapi:53215-53225, FF-d-4), so the key is left out.
  const solutionMilli = (hasTank && isDecimal(solution) && toScaled(solution, MILLI)) || undefined;
  const tankCount = (hasTank && /^\d+$/.test(tanks.trim()) && Number(tanks.trim())) || undefined;
  const factPart = isObservation
    ? null
    : isHarvest
      ? validHarvest.length
        ? { harvest: validHarvest }
        : null
      : isDecimal(actual)
        ? { actualMilli: toScaled(actual, MILLI) }
        : null;
  const materialPart = validMaterials.length
    ? {
        materials: validMaterials,
        ...(solutionMilli !== undefined ? { solutionMilli } : {}),
        ...(tankCount !== undefined ? { tankCount } : {}),
      }
    : null;
  // Piece pay (AN-53) by the openapi flat keys: «hər işçiyə ayrıca» as `pieceSplit`; on a tree-paid line (the rows and
  // trees fields) the rows worked and a hand count, the count never with a split (BE work-completion.service.ts:424).
  // A fact of 0 («went, no work done») names none of them (:417).
  const isEach = pieceMode === 'EACH';
  const isTreePaid = entry.pieceUnit === 'TREE' && lookups.taskUnit(entry) === 'cərgə';
  const isFilledRow = (row: { name: string; quantity: string }) =>
    Boolean(row.name.trim()) && isDecimal(row.quantity) && toScaled(row.quantity, MILLI) > 0;
  const validPieceRows = pieceRowValues
    .filter(isFilledRow)
    .map((row) => ({ name: row.name.trim(), quantityMilli: toScaled(row.quantity, MILLI) }));
  const rowList = parseRowList(pieceRowsText);
  const treesTyped = /^\d+$/.test(treesOverride.trim()) ? Number(treesOverride.trim()) : undefined;
  const isNoWork = factPart !== null && 'actualMilli' in factPart && factPart.actualMilli === 0;
  const piecePart =
    isPiece && !isNoWork
      ? {
          ...(isEach && validPieceRows.length
            ? {
                pieceSplit: validPieceRows.map((row) => ({
                  label: row.name,
                  quantityMilli: row.quantityMilli,
                })),
              }
            : {}),
          ...(isTreePaid && rowList && 'ranges' in rowList
            ? { pieceRowRanges: rowList.ranges }
            : {}),
          ...(isTreePaid && !isEach && treesTyped !== undefined && treesTyped > 0
            ? { pieceTrees: treesTyped }
            : {}),
        }
      : null;
  // Fuel (AN-66): litres from the picked tank while it is still offered, else the first one (P:14987).
  const tankList = fuelTanks.data ?? [];
  const fuelTankId = tankList.some((tank) => tank.id === pickedTankId)
    ? pickedTankId
    : (tankList[0]?.id ?? '');
  const fuelPart =
    hasMachine && fuelTankId && isDecimal(fuelLitres) && toScaled(fuelLitres, MILLI) > 0
      ? { fuel: { tankId: fuelTankId, litresMilli: toScaled(fuelLitres, MILLI) } }
      : null;
  // Motor-hours are stored only when worked (P:14981); they also price an hourly driver (AN-64).
  const hoursPart =
    hasMachine && isDecimal(machineHours) && toScaled(machineHours, MILLI) > 0
      ? { machineHoursMilli: toScaled(machineHours, MILLI) }
      : null;
  const hasDriver = hasMachine && entry.driverId !== null;
  // Asked at once, before any input: the late-season gate (AN-71) and a daily driver's pay need none. The pay mode is
  // not money: it is sent to every role.
  const previewBody: CompletePreviewRequest = {
    farmId,
    ...factPart,
    ...materialPart,
    ...piecePart,
    ...fuelPart,
    ...hoursPart,
  };
  // Debounce the serialised body: a fresh object every render would restart the timer forever.
  const bodyJson = JSON.stringify(previewBody);
  const debouncedJson = useDebouncedValue(bodyJson, 300);
  const requested = useMemo(
    () => JSON.parse(debouncedJson) as CompletePreviewRequest,
    [debouncedJson],
  );
  const preview = useCompletePreviewQuery(entry.id, requested, !complete.isPending);
  const shown = preview.data;
  // The answer on screen may still be the previous input's (debounce, kept data): submit gates trust a current one only.
  const isCurrent = debouncedJson === bodyJson && !preview.isPlaceholderData;
  const norm = shown?.norm ?? null;
  const fuelAnswer = fuelPart ? (shown?.fuel ?? null) : null;
  // The backend may answer R-27 before the preview did (fast submit, failed preview): then ask for the reason anyway,
  // for the fact it was given; once the fact changes, only the preview decides.
  const factKey = JSON.stringify(factPart);
  const [normGatedFor, setNormGatedFor] = useState<string | null>(null);
  const isNormGated = normGatedFor === factKey;
  const needsNormReason = Boolean(norm?.belowNorm) || isNormGated;
  // Season gates (FIELD_WORK_SPEC 12): a 422 that came before the preview still asks for the reason.
  const [isLateGated, setLateGated] = useState(false);
  const lateSeason = shown?.lateSeason ?? null;
  const needsLateReason = lateSeason !== null || isLateGated;
  // A 422 R-07g names the varieties (`details.varietyIds`) for the split it was given for; once the varieties change,
  // only the preview decides.
  const varietiesKey = JSON.stringify(validHarvest.map((row) => row.varietyId).sort());
  const [doneGatedFor, setDoneGatedFor] = useState<{ key: string; ids: string[] } | null>(null);
  const doneGate = doneGatedFor?.key === varietiesKey ? doneGatedFor : null;
  const doneIds = shown?.harvestDone?.varietyIds.length
    ? shown.harvestDone.varietyIds
    : (doneGate?.ids ?? []);
  const needsDoneReason = doneIds.length > 0 || doneGate !== null;
  const windowIds = shown?.harvestWindow?.varietyIds ?? [];
  // R-30 PHI (AN-72): the answer does not depend on the input, so a 422 keeps the gate open, with its safe day and
  // materials (`details`). PHI never blocks (Z-11 b, openapi).
  const [phiRefusal, setPhiRefusal] = useState<{
    safeOn: string | null;
    ids: string[];
    harvests: string[];
  } | null>(null);
  const phi = shown?.phi ?? null;
  const needsPhiReason = phi !== null || phiRefusal !== null;
  // Re-entry / wash after a spray (AN-74, R-62): the same kind of gate with its own reason and flag (Q33).
  const [reiRefusal, setReiRefusal] = useState<{
    kind: string | null;
    safeOn: string | null;
    ids: string[];
  } | null>(null);
  const reEntry = shown?.reEntry ?? null;
  const needsReEntryReason = reEntry !== null || reiRefusal !== null;
  // R-36 names the materials off their label (`details.materialIds`).
  const [doseRefusalIds, setDoseRefusalIds] = useState<string[]>([]);
  // The materials a refusal names, by the orchard's catalogue (read only when one is named).
  const materialName = useMaterialName(
    farmId,
    [...(phiRefusal?.ids ?? []), ...(reiRefusal?.ids ?? []), ...doseRefusalIds].map((id) => ({
      materialId: id,
    })),
  );
  const quotedNames = (ids: string[]) => ids.map((id) => `«${materialName(id)}»`).join(', ');
  // Recommendation diff (AN-75) follows the material lines. A 422 holds for the lines it was given for; once they
  // change, only the preview decides. The box may show the last answer while typing, but submit asks the reason only
  // on a current answer (the backend repeats the check).
  const materialsKey = JSON.stringify(validMaterials);
  const [agronomyGatedFor, setAgronomyGatedFor] = useState<string | null>(null);
  const agronomy = shown?.agronomy ?? null;
  const isAgronomyGated = agronomyGatedFor === materialsKey;
  // «Materialsız tamamla» with no line: its reason covers the diff, so the box and its reason are not asked (owner Q38
  // b, 2026-11-08; the prototype asks both, P:14940 + P:15094-15103). Unticking brings them back.
  const isNoMaterialFact = noMaterial && validMaterials.length === 0;
  const showsAgronomy = !isNoMaterialFact && (agronomy !== null || isAgronomyGated);
  const needsAgronomyReason =
    !isNoMaterialFact && ((isCurrent && agronomy !== null) || isAgronomyGated);
  const sprayWhere = (wait: { materialName: string; sprayedOn: string; safeFrom: string }) => ({
    name: wait.materialName,
    sprayed: formatDate(wait.sprayedOn),
    safe: formatDate(wait.safeFrom),
  });
  const phiText = phi
    ? t('fieldWork.phi.warn', { ...term, ...sprayWhere(phi), days: phi.phiDays })
    : phiRefusal?.safeOn
      ? t('fieldWork.phi.warnRefusal', {
          names: quotedNames(phiRefusal.ids) || '—',
          safe: formatDate(phiRefusal.safeOn),
        })
      : phiRefusal?.harvests.length
        ? t('fieldWork.phi.warnLateSpray', { docs: phiRefusal.harvests.join(', ') })
        : t('fieldWork.phi.warnServer');
  // A refusal's kind and safe day (R-62 `details`) when the preview has none.
  const reiRefusalText =
    reiRefusal?.safeOn && reiRefusal.kind
      ? reiRefusal.kind === 'WASH'
        ? t('fieldWork.reEntry.washRefusal', {
            names: quotedNames(reiRefusal.ids) || '—',
            safe: formatDate(reiRefusal.safeOn),
          })
        : t('fieldWork.reEntry.warnRefusal', {
            names: quotedNames(reiRefusal.ids) || '—',
            mode: t(
              reiRefusal.kind === 'MACHINE'
                ? 'fieldWork.reEntry.mode.MACHINE'
                : 'fieldWork.reEntry.mode.HAND',
            ),
            safe: formatDate(reiRefusal.safeOn),
          })
      : t('fieldWork.reEntry.warnServer');
  // Without the backend's figure (no answer yet, or a wash without hours) the general text, never an invented number.
  const reEntryText = !reEntry
    ? reiRefusalText
    : reEntry.kind === 'WASH'
      ? reEntry.hours === null
        ? t('fieldWork.reEntry.warnServer')
        : t('fieldWork.reEntry.wash', { ...sprayWhere(reEntry), hours: reEntry.hours })
      : t('fieldWork.reEntry.warn', {
          ...term,
          ...sprayWhere(reEntry),
          days: reEntry.days,
          mode: t(`fieldWork.reEntry.mode.${reEntry.kind}`),
        });
  // The stored text for the rules (row counts), the label for the screen (BW8b4, AU-fix).
  const unit = lookups.taskUnit(entry);
  const unitLabel = lookups.taskUnitLabel(entry);
  // «tam ölçü» fill (AN-54); the whole-rows / rows-in-parcel block is the preview's answer (QS-071, P:14705-14710).
  const fullSize = entry.fullSize;
  const rowsCheck = isCurrent ? (shown?.rows ?? null) : null;
  const rowsIssue = !rowsCheck
    ? null
    : rowsCheck.issue === 'WHOLE' || !rowsCheck.full
      ? t('fieldWork.complete.rowsWhole')
      : t(`fieldWork.complete.rowsOver.${rowsCheck.full.scope}`, {
          ...term,
          count: rowsCheck.full.quantityMilli / MILLI,
        });
  const piece = isPiece ? (shown?.piece ?? null) : null;
  const pieceUnit = entry.pieceUnit === 'TREE' ? t('fieldWork.piece.tree') : (unitLabel ?? '');
  const pieceQuantity = (milli: number) => formatQuantity(milli, pieceUnit);
  // The pay section: the day wage, or the piece pay once the backend has a figure (masked = null, still shown).
  // Before a current answer (or when it failed) a piece line still asks for the wage persons: the backend will.
  const hasWage = isPiece
    ? !isCurrent || !piece || piece.amount === null || piece.amount > 0
    : // The backend refuses the wage keys on a share of 0 (R-26); a hidden share asks for the crew.
      entry.wageShare === null
      ? entry.crew === null || entry.crew.length > 0
      : entry.wageShare > 0;
  const wageAmount = isPiece ? (piece?.amount ?? null) : entry.wageShare;
  const trees = piece?.trees ?? null;
  const treesText = !trees
    ? ''
    : rowList && 'bad' in rowList
      ? t('fieldWork.piece.convBad', {
          // A row under 1 reads the parcel's rows as the prototype (P:14970 `a<1`; gate BG4 G-36).
          why: rowList.belowOne
            ? t('fieldWork.piece.outsideToken', {
                ...term,
                rows: trees.parcelRows,
                token: rowList.bad,
              })
            : t('fieldWork.piece.unclear', { token: rowList.bad }),
          fact: trees.factRows,
          avg: formatQuantity(trees.avgPerRowMilli, null),
          trees: trees.count,
        })
      : trees.rowsOutside
        ? t('fieldWork.piece.convBad', {
            why: t('fieldWork.piece.outside', { ...term, rows: trees.parcelRows }),
            fact: trees.factRows,
            avg: formatQuantity(trees.avgPerRowMilli, null),
            trees: trees.count,
          })
        : trees.exact
          ? t('fieldWork.piece.convExact', { rows: trees.rowCount, trees: trees.count }) +
            (trees.rowCount !== trees.factRows
              ? t('fieldWork.piece.convRowsDiffer', { rows: trees.rowCount, fact: trees.factRows })
              : '')
          : t('fieldWork.piece.convEstimate', {
              fact: trees.factRows,
              avg: formatQuantity(trees.avgPerRowMilli, null),
              trees: trees.count,
            });
  const isTreesWarn = Boolean(
    trees && (!trees.exact || trees.rowsOutside || trees.rowCount !== trees.factRows),
  );
  /** Preview amounts follow the filled rows in order; an empty or half-filled row has none. */
  const rowAmount = (index: number) => {
    const row = pieceRowValues[index];
    if (!row || !isFilledRow(row) || !isCurrent) return undefined;
    return (
      piece?.rowAmounts[pieceRowValues.slice(0, index).filter(isFilledRow).length] ?? undefined
    );
  };
  const startEach = () => {
    form.setValue('pieceMode', 'EACH');
    // One empty row: a piece line has day workers only, no named staff to prefill (owner rule 2026-10-28).
    if (pieceRows.fields.length === 0) pieceRows.replace([{ name: '', quantity: '' }]);
  };
  // Filled lines per batch: the backend sums only these (an empty line is not sent).
  const linesOf = (batchId: string) =>
    validMaterials.filter((line) => line.batchId === batchId).length;
  const stockShort = materialPart
    ? (shown?.stockShort ?? []).filter((item) =>
        item.batchId === null
          ? validMaterials.some((line) => line.materialId === item.materialId)
          : linesOf(item.batchId) > 0,
      )
    : [];
  // The shortages said under the lines: a batch several lines take from, or a material with no batch left.
  const sharedShort = stockShort.filter(
    (item) => item.batchId === null || linesOf(item.batchId) > 1,
  );
  const batchOfRow = (row: { materialId: string; batchId: string | null }) =>
    spendable.find((batch) =>
      row.batchId === null ? batch.materialId === row.materialId : batch.id === row.batchId,
    );
  const dose = materialPart ? (shown?.dose ?? null) : null;
  // «hədd ±N%» whenever the box shows (P:14917, audit FW-21): the preview's figure, else the farm's setting (the
  // settings read `useTerm` already makes).
  const dosePct = dose?.thresholdPct ?? farmSettings.data?.dosePct;
  // A 422 holds for the lines and water it was given for; once they change, only the preview decides.
  const doseKey = JSON.stringify(materialPart);
  const [doseGatedFor, setDoseGatedFor] = useState<string | null>(null);
  const isDoseGated = doseGatedFor === doseKey;
  const doseRefusalList = isDoseGated
    ? doseRefusalIds.map((id) => materialName(id)).join(', ')
    : '';
  const needsDoseReason = Boolean(dose?.deviation) || isDoseGated;
  // Material gate (P:14756): no line, or every line still empty -> the no-material reason path.
  const isMaterialGateOpen = needsMaterial && materials.every((row) => row.quantity.trim() === '');
  const showDose =
    needsMaterial &&
    (Boolean(dose?.rows.length) || taskType?.group === 'SPRAY_FERT' || isFert || needsDoseReason);
  const shortOf = (batchId: string) => stockShort.find((item) => item.batchId === batchId);
  const rowQuantity = (row: { materialId: string; batchId: string | null }, milli: number) =>
    formatQuantity(milli, batchOfRow(row)?.unit ?? null);
  const batchLabel = (batch: StockBatch) =>
    [
      t('fieldWork.complete.batchOption', {
        name: batch.materialName,
        quantity: formatQuantity(batch.inStockMilli, batch.unit),
      }),
      batch.unitPrice !== null
        ? t('fieldWork.complete.batchPrice', {
            price: formatMoney(batch.unitPrice),
            unit: batch.unit,
          })
        : batch.unpriced
          ? t('fieldWork.complete.unpriced')
          : null,
    ]
      .filter(Boolean)
      .join(' · ');
  const doseText = (row: DoseRow) => {
    const batch = batchOfRow(row);
    const name = batch?.materialName ?? '—';
    const doseUnit = row.doseUnit ? t(`fieldWork.doseUnit.${row.doseUnit}`) : '';
    const perTank =
      row.perTankMilli !== null
        ? t('fieldWork.dose.perTank', {
            value: formatQuantity(row.perTankMilli, batch?.unit ?? null),
          })
        : '';
    const norm = row.normMilli !== null ? formatQuantity(row.normMilli, doseUnit) : '';
    switch (row.check) {
      case 'OVER_SOLUTION':
        return t('fieldWork.dose.overSolution', {
          name,
          used: formatQuantity(row.usedMilli, batch?.unit ?? null),
          // The water this answer was computed for, not the field as typed since.
          solution: formatQuantity(requested.solutionMilli ?? 0, 'L'),
        });
      case 'NO_NORM':
        return t('fieldWork.dose.noNorm', { name });
      case 'UNIT_MISMATCH':
        return t('fieldWork.dose.unitMismatch', { name, unit: batch?.unit ?? '', doseUnit });
      case 'NEEDS_SOLUTION':
        return t('fieldWork.dose.needsSolution', { name, norm, perTank });
      case 'NO_AREA':
        return t('fieldWork.dose.noArea', { ...term, name, doseUnit });
      default:
        return row.areaHaMilli !== null
          ? t('fieldWork.dose.perHa', {
              name,
              actual: formatQuantity(row.actualMilli ?? 0, null),
              norm,
              area: formatQuantity(row.areaHaMilli, null),
              scope:
                row.areaScope === 'ROWS'
                  ? t('fieldWork.dose.scopeRows', { rows: formatRows(entry.rowRanges) })
                  : t('fieldWork.dose.scopeParcel', term),
              pct: dosePctText(row.deviationPct ?? 0, t),
              need: rowQuantity(row, row.neededMilli ?? 0),
              used: rowQuantity(row, row.usedMilli),
              perTank,
            })
          : t('fieldWork.dose.per100L', {
              name,
              actual: formatQuantity(row.actualMilli ?? 0, null),
              norm,
              pct: dosePctText(row.deviationPct ?? 0, t),
              perTank,
            });
    }
  };
  const deviationList = (dose?.rows ?? [])
    .filter((row) => row.check === 'DEVIATION' || row.check === 'OVER_SOLUTION')
    .map(
      (row) =>
        [
          batchOfRow(row)?.materialName ?? '—',
          row.deviationPct !== null ? dosePctText(row.deviationPct, t) : '',
        ]
          .filter(Boolean)
          .join(' ') +
        (row.neededMilli !== null
          ? t('fieldWork.dose.deviationNeed', {
              need: rowQuantity(row, row.neededMilli),
              used: rowQuantity(row, row.usedMilli),
            })
          : ''),
    )
    .join(', ');

  const isShown = (name: Path<CompleteFormValues>) =>
    ({
      actual: !isObservation && !isHarvest,
      harvest: isHarvest,
      noMaterialReason: needsMaterial,
      doseReason: needsMaterial,
      belowNormReason: true,
      harvestDoneReason: isHarvest,
      // A 422 opens the box in the same update that sets the error, so the field is always there. PHI also stops a late
      // spray over a completed harvest.
      phiReason: true,
      reEntryReason: true,
      agronomyReason: true,
      assignedById: hasWage && canSetWage,
      paidById: hasWage && canPayWage && wageStatus === 'PAID',
      wageStatus: hasWage && canPayWage,
      pieceRows: isPiece && isEach,
      pieceRowsText: isPiece && isTreePaid,
      treesOverride: isPiece && isTreePaid,
      machineHours: hasMachine,
      fuelLitres: hasMachine && Boolean(fuelTanks.data?.length),
    })[name as string] ?? true;
  const waterLakeId = lakeChoice.resolve(pickedLakeId);

  // One request at a time (owner rule 2026-11-09): taken at the submit, before the async validation.
  const inFlight = useInFlight();
  const submit = form.handleSubmit(async (values) => {
    // Gates the prototype checks before submit (P:16855); the backend repeats each one (422).
    const issues: [Path<CompleteFormValues>, string][] = [];
    if (!isObservation && !isHarvest && values.actual === '') {
      issues.push(['actual', t('fieldWork.complete.actualMissing')]);
    }
    if (rowsIssue) issues.push(['actual', rowsIssue]);
    // Piece rows that name no row only warn (the trees text); the line completes with the backend's estimate, no
    // `pieceRowRanges` (P:14967-14978; gate BG4 G-36).
    if (isObservation && !values.note.trim()) {
      issues.push(['note', t('fieldWork.complete.observationNote')]);
    }
    if (
      isHarvest &&
      (values.harvest.length === 0 ||
        values.harvest.some(
          (row) => !row.varietyId || !isDecimal(row.kg) || toScaled(row.kg, GRAM_PER_KG) <= 0,
        ))
    ) {
      issues.push(['harvest', t('fieldWork.complete.harvestInvalid')]);
    } else if (
      isHarvest &&
      values.harvest.some((row) => toScaled(row.kg, GRAM_PER_KG) > QUANTITY_MAX)
    ) {
      issues.push(['harvest', t('validation.overLimit')]);
    }
    // The system fertigation has no no-material path: its own refusal below (P:4794, P:15215-15252 step 4).
    if (
      isMaterialGateOpen &&
      !isFertSys &&
      (!values.noMaterial || values.noMaterialReason.trim().length < 3)
    ) {
      issues.push(['noMaterialReason', t('fieldWork.complete.noMaterialReason')]);
    }
    if (needsMaterial && !isMaterialGateOpen) {
      values.materials.forEach((row, index) => {
        if (!batchOf(row.batchId)) {
          issues.push([`materials.${index}.batchId`, t('validation.required')]);
        } else if (!isDecimal(row.quantity) || toScaled(row.quantity, MILLI) <= 0) {
          issues.push([`materials.${index}.quantity`, t('validation.positiveNumber')]);
        }
      });
    }
    if (
      !isMaterialGateOpen &&
      ((isCurrent && dose?.deviation) || isDoseGated) &&
      values.doseReason.trim().length < 3
    ) {
      issues.push(['doseReason', t('validation.reasonTooShort')]);
    }
    if (needsNormReason && values.belowNormReason.trim().length < 3) {
      issues.push(['belowNormReason', t('validation.reasonTooShort')]);
    }
    // R-07f: the reason is the note (P:15044, Q35).
    if (needsLateReason && values.note.trim().length < 3) {
      issues.push(['note', t('fieldWork.season.lateReasonMissing')]);
    } else if (values.note.trim().length > REASON_MAX) {
      issues.push(['note', t('validation.textTooLong')]);
    }
    // An hourly driver is paid by the motor-hours (422 3.12.5-hours): asked for before the save.
    if (hasDriver && shown?.driverPay?.mode === 'HOURLY' && !hoursPart) {
      issues.push(['machineHours', t('fieldWork.machine.hoursHourly')]);
    }
    if (needsDoneReason && values.harvestDoneReason.trim().length < 3) {
      issues.push(['harvestDoneReason', t('fieldWork.season.doneReasonMissing')]);
    }
    if (needsPhiReason && values.phiReason.trim().length < 3) {
      issues.push(['phiReason', t('fieldWork.phi.reasonMissing')]);
    }
    if (needsReEntryReason && values.reEntryReason.trim().length < 3) {
      issues.push(['reEntryReason', t('fieldWork.reEntry.reasonMissing')]);
    }
    if (needsAgronomyReason && values.agronomyReason.trim().length < 3) {
      issues.push(['agronomyReason', t('fieldWork.agronomy.reasonMissing')]);
    }
    if (
      isPiece &&
      isEach &&
      values.pieceRows.some(
        (row) =>
          !isFilledRow(row) ||
          // Rows are counted whole (QS-071).
          (entry.pieceUnit !== 'TREE' && unit === 'cərgə' && !/^\d+$/.test(row.quantity.trim())),
      )
    ) {
      issues.push(['pieceRows', t('fieldWork.piece.rowsInvalid')]);
    }
    // Hours are required for irrigation (P:14978, P:15037), at most 24 h (openapi `waterHoursMilli`); m³ is gone (N5).
    const waterMilli = isDecimal(values.waterHours) ? toScaled(values.waterHours, MILLI) : 0;
    if (isIrrigation && waterMilli <= 0) {
      issues.push(['waterHours', t('fieldWork.water.hoursMissing')]);
    } else if (isIrrigation && waterMilli > WATER_HOURS_MAX_MILLI) {
      issues.push(['waterHours', t('fieldWork.water.hoursMax')]);
    }
    // The system fertigation is refused right after the hours (P:15219-15220, step 4), before the other fields.
    if (isFertSys && isMaterialGateOpen && !issues.length) {
      toast.error(t(`fieldWork.complete.${readsStock ? 'fertSysRefuse' : 'fertSysNoRight'}`));
      return;
    }
    if (hasWage && canSetWage) {
      if (!values.assignedById) issues.push(['assignedById', t('validation.required')]);
      if (values.wageStatus === 'PAID' && !values.paidById) {
        issues.push(['paidById', t('validation.required')]);
      }
    }
    if (issues.length) {
      for (const [name, message] of issues) form.setError(name, { message });
      return;
    }
    // Lines over the stock and fuel over the tank stay blocked by the backend's own 409 (P:4729; F-43, Q29, R-47), not
    // by the preview: its answer may be older than a purchase made since.
    // Work done for 0 ₼ stays blocked (P:15031); the box above says why.
    if (isCurrent && piece?.zeroPay) return;
    // The lake is part of the fact: while the options load, or after their read failed, the submit waits (owner Q587 a;
    // the block shows the error and a retry).
    if (isIrrigation && !lakeChoice.isReady) return;

    const body: Omit<CompleteRequest, 'farmId'> = {
      attendeeIds: values.attendeeIds,
      ...(values.note.trim() ? { note: values.note.trim() } : {}),
      ...(isObservation ? { outcome: values.outcome } : {}),
      ...(isHarvest ? { harvest: validHarvest } : {}),
      ...(!isObservation && !isHarvest ? { actualMilli: toScaled(values.actual, MILLI) } : {}),
      ...(isMaterialGateOpen ? { noMaterialReason: values.noMaterialReason.trim() } : {}),
      ...(needsMaterial && !isMaterialGateOpen ? { materials: validMaterials } : {}),
      ...piecePart,
      ...(needsMaterial && !isMaterialGateOpen && solutionMilli !== undefined
        ? { solutionMilli }
        : {}),
      // The tank count is stored for the detail's dose line (P:15242 `tankN`, AN-163).
      ...(needsMaterial && !isMaterialGateOpen && tankCount !== undefined ? { tankCount } : {}),
      ...(!isMaterialGateOpen && needsDoseReason ? { doseReason: values.doseReason.trim() } : {}),
      ...(needsNormReason ? { belowNormReason: values.belowNormReason.trim() } : {}),
      ...(needsDoneReason ? { harvestDoneReason: values.harvestDoneReason.trim() } : {}),
      ...(needsPhiReason ? { phiReason: values.phiReason.trim() } : {}),
      ...(needsReEntryReason ? { reiReason: values.reEntryReason.trim() } : {}),
      // «Materialsız tamamla» asks one reason (owner Q38 b); the backend wants it under both keys on a spraying, and
      // drops this one where there is no difference to explain.
      ...(isMaterialGateOpen
        ? { agronomyReason: values.noMaterialReason.trim() }
        : showsAgronomy && values.agronomyReason.trim()
          ? { agronomyReason: values.agronomyReason.trim() }
          : {}),
      ...(needsLateReason ? { lateReason: values.note.trim() } : {}),
      ...(hasWage && canSetWage
        ? {
            wageStatus: values.wageStatus,
            assignedById: values.assignedById,
            ...(canPayWage ? { isCapex: values.isCapex } : {}),
            ...(values.wageStatus === 'PAID' ? { paidById: values.paidById } : {}),
          }
        : {}),
      ...hoursPart,
      ...fuelPart,
      // The water fact is part of the completion (owner Q538 b): the lake key always, null for «Göl yoxdur».
      ...(isIrrigation
        ? { waterHoursMilli: waterMilli, waterLakeId: waterLakeId === NO_LAKE ? null : waterLakeId }
        : {}),
    };
    try {
      await complete.mutateAsync({ entry, body });
    } catch (error) {
      onCompleteError(error, values.attendeeIds);
      return;
    }
    toast.success(t('fieldWork.complete.done'));
    onClose();
  });

  function onCompleteError(error: unknown, attendeeIds: string[]) {
    if (!isApiError(error)) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    const details = detailsOf(error);
    // 423 R-52: the line's day is in a locked period, nothing was written; it stays pending (P:15049). PHI never
    // blocks (Z-11 b): no 423 R-30.
    if (error.code === 'LOCKED') {
      toast.error(t('fieldWork.complete.locked', { date: formatDate(entry.businessDate) }));
      return;
    }
    // R-53: the payer has no «Pul verir» grant for this orchard (403, BE cash-balance.service.ts:103-108).
    if (error.code === 'FORBIDDEN_SCOPE' && error.rule === 'R-53') {
      form.setError('paidById', { message: t('common.errors.noCashPermission') });
      return;
    }
    if (error.code === 'VALIDATION') {
      const field = error.field ?? '';
      // A DTO refusal of the hours (no rule: over 24 h or not an integer) is the bound, not a missing value.
      if (field === 'waterHoursMilli' && !error.rule) {
        form.setError('waterHours', { message: t('fieldWork.water.hoursMax') });
        return;
      }
      if (error.rule === '3.6.5-piece-amount') {
        toast.error(t('fieldWork.piece.zeroPay'));
        return;
      }
      if (error.rule === 'R-07f') {
        setLateGated(true);
        form.setError('note', { message: t('fieldWork.season.lateReasonMissing') });
        return;
      }
      // R-56: a fact in rows is whole and no more than the target's / parcel's rows (BE :1008-1011).
      if (error.rule === 'R-56') {
        form.setError('actual', { message: t('fieldWork.complete.rowsServer', term) });
        return;
      }
      // A day / hour driver is no attendee (3.6.5-crew `attendeeIds[i]`, BE :180).
      const attendee = /^attendeeIds\[(\d+)\]$/.exec(field);
      if (attendee) {
        const id = attendeeIds[Number(attendee[1])];
        const person = lookups.employees.find((item) => item.id === id);
        setAttendeeError(
          t(
            error.rule === '3.10.5-fk'
              ? 'fieldWork.complete.attendeeGone'
              : 'fieldWork.complete.attendeeNotMonthly',
            { name: person?.name ?? '—' },
          ),
        );
        return;
      }
      // The row's own parts gone or changed since the plan: the way out is to cancel it.
      if (field === 'parcelId' || field === 'driverId') {
        toast.error(
          t(
            field === 'parcelId'
              ? 'fieldWork.complete.parcelGone'
              : 'fieldWork.complete.driverRefused',
            term,
          ),
        );
        return;
      }
      if (field === 'assignedById' && error.rule === '3.10.5-fk') {
        form.setError('assignedById', { message: t('fieldWork.complete.personGone') });
        return;
      }
      if (/^harvest\[\d+\]\.varietyId$/.test(field)) {
        form.setError('harvest', { message: t('fieldWork.complete.harvestVariety') });
        return;
      }
      const material = /^materials\[(\d+)\]\.(?:materialId|batchId)$/.exec(field);
      if (material) {
        form.setError(`materials.${Number(material[1])}.batchId`, {
          message: t('fieldWork.complete.materialRefused'),
        });
        return;
      }
      // R-26 on a wage of 0: its `details` name the keys, not one field.
      if (error.rule === 'R-26' && !field) {
        toast.error(t('fieldWork.complete.noWage'));
        return;
      }
      // The piece fields (BE :441-484): the rows worked, the hand count, the split.
      if (field === 'pieceRowRanges') {
        const target = Array.isArray(details.rowRanges) ? details.rowRanges : null;
        const message =
          error.rule === '3.6.5-piece-rows'
            ? t('fieldWork.piece.rowsFact', { count: numberOf(details.factRows) ?? 0 })
            : target
              ? t('fieldWork.piece.rowsTarget', {
                  rows: formatRows(target as { fromRow: number; toRow: number }[]),
                })
              : t('fieldWork.piece.rowsOutside', {
                  ...term,
                  count: numberOf(details.rowCount) ?? 0,
                });
        form.setError('pieceRowsText', { message });
        return;
      }
      const max = numberOf(details.max);
      const maxMilli = numberOf(details.maxMilli);
      if (field === 'pieceTrees' && max !== null) {
        form.setError('treesOverride', {
          message: t('fieldWork.piece.treesMax', { max: formatQuantity(max * MILLI, null) }),
        });
        return;
      }
      if (field === 'pieceSplit' && (max !== null || maxMilli !== null)) {
        form.setError('pieceRows', {
          message: t('fieldWork.piece.splitMax', {
            max: pieceQuantity(maxMilli ?? (max ?? 0) * MILLI),
          }),
        });
        return;
      }
      if (field === 'machineHoursMilli' && !hoursPart) {
        form.setError('machineHours', { message: t('fieldWork.machine.hoursHourly') });
        return;
      }
      const target = SERVER_FIELDS[field];
      if (target?.name === 'belowNormReason') setNormGatedFor(factKey);
      if (target?.name === 'doseReason') {
        setDoseGatedFor(doseKey);
        setDoseRefusalIds(idsOf(details.materialIds));
      }
      if (target?.name === 'harvestDoneReason') {
        setDoneGatedFor({ key: varietiesKey, ids: idsOf(details.varietyIds) });
      }
      if (target?.name === 'phiReason') {
        setPhiRefusal({
          safeOn: typeof details.safeOn === 'string' ? details.safeOn : null,
          ids: idsOf(details.materialIds),
          harvests: harvestDocsOf(details.harvests),
        });
      }
      if (target?.name === 'reEntryReason') {
        setReiRefusal({
          kind: typeof details.kind === 'string' ? details.kind : null,
          safeOn: typeof details.safeOn === 'string' ? details.safeOn : null,
          ids: idsOf(details.materialIds),
        });
      }
      if (target?.name === 'agronomyReason') setAgronomyGatedFor(materialsKey);
      // Only a field on screen can carry the message; otherwise it goes to a toast.
      if (target && isShown(target.name)) {
        form.setError(target.name, { message: t(target.message) });
        return;
      }
      if (target) {
        toast.error(t(target.message));
        return;
      }
    }
    // R-47: the tank holds less than the litres (S12:278); the tank balances are refetched with the farm keys.
    if (error.code === 'STOCK_INSUFFICIENT' && error.rule === 'R-47') {
      form.setError('fuelLitres', { message: t('fieldWork.machine.fuelOver') });
      return;
    }
    // The stock changed meanwhile: the batches and the preview are refetched, the modal stays open.
    if (error.code === 'STOCK_INSUFFICIENT') {
      toast.error(t('fieldWork.complete.stockShortServer'));
      return;
    }
    if (error.code === 'OVERDRAFT') {
      form.setError('paidById', { message: t('fieldWork.complete.overdraft') });
      return;
    }
    // A day from the line's date to today would close below zero (OQ2 §49 Z-06 b).
    if (error.code === 'HARD_CAP_RETRO') {
      form.setError('paidById', {
        message: t('fieldWork.complete.hardCapRetro', { date: formatDate(entry.businessDate) }),
      });
      return;
    }
    toast.error(t(errorMessageKey(error)));
    // 409 STALE_UPDATE: the line is no longer pending; the journal has been refreshed.
    if (error.status === 409) onClose();
  }

  const meta = [
    entry.docNo,
    // The line's stored name (R-25, owner Q249 a), else the list's; the rules of the form by id.
    lookups.taskName(entry),
    lookups.parcelName(entry.parcelId, entry.parcelNo),
    crewTextOf(entry, t),
  ].join(' · ');
  // Hourly and daily drivers are paid by the hour / day, not as monthly attendees (P:14616).
  const attendeeChoices = lookups.employees.filter(
    (person) => person.payMode !== 'HOURLY' && person.payMode !== 'DAILY',
  );
  // «Tapşırıq verən» is an employee of the orchard (3.10.5-fk refuses a system user).
  const personOptions = lookups.employees.map((person) => ({
    value: person.id,
    label: person.name,
  }));
  const varietyOptions = planted.map((id) => ({ value: id, label: lookups.varietyName(id) }));
  const batchOptions = spendable.map((item) => ({ value: item.id, label: batchLabel(item) }));
  const staff = useNewStaff();
  // Said before the save to whoever may not pay: the wage is written as a debt.
  const owedNote = (
    <p className="rounded-[8px] border border-border bg-canvas px-[11px] py-2 text-[11.5px] leading-normal text-ink-3">
      {t('fieldWork.complete.operatorWage')}
    </p>
  );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={isChanged}
      busy={inFlight.pending}
      width="wide"
      variant="confirm"
      title={t('fieldWork.complete.title')}
      description={meta}
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-control bg-brand-50">
          <ClipboardCheck aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('common.actions.close')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="work-complete"
            size="lg"
            // Irrigation waits for the lake options: the lake is part of the fact, a failed read holds it (owner Q587 a).
            disabled={isIrrigation && !lakeChoice.isReady}
            loading={inFlight.pending}
          >
            {t('fieldWork.complete.submit')}
          </Button>
        </>
      }
    >
      <form
        id="work-complete"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-[14px]"
      >
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-divider bg-canvas px-[13px] py-[11px]">
          <span className="text-label text-muted">{t('fieldWork.complete.plan')}</span>
          <span className="text-body font-semibold text-ink-2">{entry.planText || '—'}</span>
        </div>

        {isHarvest && (
          <div className="rounded-[10px] border border-brand-100 bg-brand-50 px-[13px] py-3">
            <p className={cn(sectionLabel, 'mb-1 text-brand-800')}>
              {t('fieldWork.complete.harvestTitle')} <span className="text-danger">*</span>
            </p>
            <p className="mb-[9px] text-[11px] leading-normal text-harvest-ink">
              {t('fieldWork.complete.harvestNote')}
            </p>
            {harvestRows.fields.map((row, index) => (
              <div key={row.id} className="mb-[7px] flex items-center gap-2">
                {/* Search picker «sort axtar…» (cs.sel, P:4617). */}
                <div className="min-w-0 flex-1">
                  <label htmlFor={`${pickerId}-sort-${row.id}`} className="sr-only">
                    {t('fieldWork.complete.variety')}
                  </label>
                  <FormSearchSelect
                    control={form.control}
                    name={`harvest.${index}.varietyId`}
                    id={`${pickerId}-sort-${row.id}`}
                    options={varietyOptions}
                    placeholder={t('fieldWork.complete.varietyPlaceholder')}
                    emptyText={t('fieldWork.complete.noMatch')}
                    inputClassName="min-h-0 rounded-[8px] px-[9px] py-2 text-compact"
                  />
                </div>
                <Input
                  {...form.register(`harvest.${index}.kg`)}
                  inputMode="decimal"
                  aria-invalid={Boolean(errors.harvest?.[index]?.kg)}
                  aria-label={t('fieldWork.complete.kg')}
                  placeholder={t('fieldWork.complete.kg')}
                  className="min-h-0 w-[92px] flex-none rounded-[8px] px-[9px] py-2 text-end text-compact tnum"
                />
                {harvestRows.fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => harvestRows.remove(index)}
                    aria-label={t('fieldWork.complete.removeVariety')}
                    className="flex size-8 flex-none items-center justify-center rounded-chip text-muted hover:brightness-[0.955]"
                  >
                    <X aria-hidden className="size-[15px]" />
                  </button>
                )}
              </div>
            ))}
            <div className="flex items-center justify-between gap-[9px]">
              <button
                type="button"
                onClick={() => harvestRows.append({ varietyId: '', kg: '' })}
                className="rounded-[8px] border border-dashed border-brand-300 bg-surface px-3 py-[7px] text-badge font-semibold text-brand-700"
              >
                {t('fieldWork.complete.addVariety')}
              </button>
              <span className="text-body font-bold text-brand-700 tnum">
                {t('fieldWork.complete.harvestTotal', {
                  total: shown?.harvestGram != null ? formatKg(shown.harvestGram) : '—',
                })}
              </span>
            </div>
            {harvestError && (
              <p
                role="alert"
                className="mt-[7px] flex items-center gap-1.5 text-[11px] font-semibold text-danger"
              >
                <CircleAlert aria-hidden className="size-3" />
                {harvestError}
              </p>
            )}
          </div>
        )}

        {!isObservation && !isHarvest && (
          <Field
            label={t('fieldWork.complete.actual')}
            size="compact"
            error={fieldError(errors.actual) ?? rowsIssue ?? undefined}
          >
            {/* A native input: `controlSize` is for the shared Input only (gate S2 no-material G-1). */}
            {/* eslint-disable-next-line @typescript-eslint/no-unused-vars -- dropped, not passed to the DOM */}
            {({ controlSize, ...control }) => (
              <div className="flex flex-wrap items-stretch gap-1.5">
                <div className="flex min-h-11 min-w-40 flex-[1_1_180px] overflow-hidden rounded-control border border-border bg-surface has-[input:focus-visible]:border-brand-400 has-aria-invalid:border-danger-input">
                  <input
                    {...control}
                    {...form.register('actual')}
                    inputMode="decimal"
                    placeholder={t('fieldWork.complete.actualPlaceholder')}
                    className="min-w-0 flex-1 px-3 py-[11px] text-input text-ink outline-none tnum"
                  />
                  <span className="flex flex-none items-center border-s border-divider bg-canvas px-[11px] text-compact font-semibold text-muted">
                    {unitLabel}
                  </span>
                </div>
                {fullSize && (
                  <button
                    type="button"
                    title={t('fieldWork.complete.fillFullTitle', term)}
                    onClick={() =>
                      form.setValue(
                        'actual',
                        String(fullSize.quantityMilli / MILLI).replace('.', ','),
                        {
                          shouldValidate: true,
                        },
                      )
                    }
                    className="flex min-h-11 min-w-0 flex-[1_1_auto] items-center justify-center gap-1.5 rounded-[9px] border border-brand-200 bg-brand-50 px-[14px] text-center text-compact font-bold text-brand-700 hover:brightness-[0.98]"
                  >
                    <Maximize aria-hidden className="size-[14px] shrink-0" />
                    {t(`fieldWork.complete.fillFull.${fullSize.scope}`, {
                      ...term,
                      size: formatQuantity(fullSize.quantityMilli, unitLabel),
                    })}
                  </button>
                )}
              </div>
            )}
          </Field>
        )}

        {isObservation && (
          <div>
            <p className="mb-1.5 text-label font-semibold text-ink-2">
              {t('fieldWork.complete.observationTitle')}
            </p>
            <div
              className="flex gap-2"
              role="group"
              aria-label={t('fieldWork.complete.observationTitle')}
            >
              <button
                type="button"
                aria-pressed={outcome === 'COMPLETED'}
                onClick={() => form.setValue('outcome', 'COMPLETED')}
                className={segment(outcome === 'COMPLETED')}
              >
                {t('fieldWork.outcome.COMPLETED')}
              </button>
              <button
                type="button"
                aria-pressed={outcome === 'PARTIAL'}
                onClick={() => form.setValue('outcome', 'PARTIAL')}
                className={segment(outcome === 'PARTIAL', 'amber')}
              >
                {t('fieldWork.outcome.PARTIAL')}
              </button>
            </div>
          </div>
        )}

        {norm && !norm.belowNorm && (
          <p className="-mt-1.5 flex items-center gap-1.5 text-[11px] text-brand-700 tnum">
            <Gauge aria-hidden className="size-3 shrink-0" />
            {t('fieldWork.complete.normOk', {
              value: formatQuantity(norm.actualPerHeadMilli, unitLabel),
              median: formatQuantity(norm.medianMilli, unitLabel),
            })}
          </p>
        )}
        {needsNormReason && (
          <div className="-mt-1.5 rounded-control border border-warning-border bg-warning-tint px-3 py-[10px]">
            <p className="flex items-start gap-[7px] text-[11.5px] leading-normal font-semibold text-warning-strong tnum">
              <TrendingDown aria-hidden className="mt-px size-[14px] shrink-0 text-warning" />
              {norm?.belowNorm
                ? t('fieldWork.complete.normBelow', {
                    value: formatQuantity(norm.actualPerHeadMilli, unitLabel),
                    median: formatQuantity(norm.medianMilli, unitLabel),
                  })
                : t('fieldWork.complete.normBelowServer')}
            </p>
            <Input
              {...form.register('belowNormReason')}
              maxLength={REASON_MAX}
              aria-label={t('fieldWork.complete.normReason')}
              aria-invalid={Boolean(errors.belowNormReason)}
              placeholder={t('fieldWork.complete.normReason')}
              className="mt-2 min-h-0 rounded-[8px] border-warning-border px-[10px] py-2 text-label"
            />
            {errors.belowNormReason && (
              <p role="alert" className="mt-1.5 text-label text-danger-strong">
                {fieldError(errors.belowNormReason)}
              </p>
            )}
          </div>
        )}

        {needsMaterial && (
          <div className="rounded-[10px] border border-divider bg-canvas px-[13px] py-[11px]">
            <p className={cn(sectionLabel, 'mb-2 text-subtle')}>
              {t('fieldWork.complete.materialsTitle')}
            </p>
            {isMaterialGateOpen && (
              <div className="mb-2 rounded-[9px] border border-caution-border bg-caution-tint px-3 py-[10px]">
                <p className="flex items-start gap-[7px] text-[11.5px] leading-normal text-caution-ink">
                  <TriangleAlert aria-hidden className="mt-px size-[14px] shrink-0 text-caution" />
                  {isFertSys
                    ? t('fieldWork.complete.fertSysGate')
                    : t('fieldWork.complete.materialGate', { task: lookups.taskName(entry) })}
                </p>
                {/* No «Materialsız tamamla» for the system fertigation (P:4794 `cNoMatAllowed`). */}
                {!isFertSys && (
                  <label className="mt-2 flex cursor-pointer items-center gap-[7px] text-label font-semibold text-caution-ink">
                    <input
                      type="checkbox"
                      {...form.register('noMaterial')}
                      className="accent-caution"
                    />
                    {t('fieldWork.complete.noMaterial')}
                  </label>
                )}
                {noMaterial && (
                  <Input
                    {...form.register('noMaterialReason')}
                    maxLength={REASON_MAX}
                    aria-label={t('fieldWork.complete.noMaterialPlaceholder')}
                    aria-invalid={Boolean(errors.noMaterialReason)}
                    placeholder={t('fieldWork.complete.noMaterialPlaceholder')}
                    className="mt-[7px] min-h-0 rounded-[8px] border-caution-border px-[10px] py-2 text-label"
                  />
                )}
                {errors.noMaterialReason && (
                  <p role="alert" className="mt-1.5 text-label text-danger-strong">
                    {fieldError(errors.noMaterialReason)}
                  </p>
                )}
              </div>
            )}
            {!readsStock && (
              <p className="mb-1.5 text-[11.5px] leading-normal text-caution-ink">
                {t(`fieldWork.complete.${isFertSys ? 'fertSysNoRight' : 'materialNoRight'}`)}
              </p>
            )}
            {readsStock && stock.isSuccess && spendable.length === 0 && (
              <p className="mb-1.5 text-[11.5px] leading-normal text-caution-ink">
                {t(isFertSys ? 'fieldWork.complete.fertSysNoStock' : 'fieldWork.complete.noStock')}
              </p>
            )}
            {materialRows.fields.map((row, index) => {
              const line = materials[index];
              const batch = line ? batchOf(line.batchId) : undefined;
              const short = line && linesOf(line.batchId) === 1 ? shortOf(line.batchId) : undefined;
              const rowError = errors.materials?.[index];
              const message = short
                ? t('fieldWork.complete.lineOverStock', {
                    available: formatQuantity(short.availableMilli, batch?.unit ?? null),
                  })
                : fieldError(rowError?.quantity ?? rowError?.batchId);
              return (
                <div key={row.id} className="py-[5px]">
                  <div className="flex items-center gap-[7px]">
                    {/* Search picker «material axtar…» (cm.sel, P:4720). */}
                    <div className="min-w-0 flex-1">
                      <label htmlFor={`${pickerId}-mat-${row.id}`} className="sr-only">
                        {t('fieldWork.complete.materialPick')}
                      </label>
                      <FormSearchSelect
                        control={form.control}
                        name={`materials.${index}.batchId`}
                        id={`${pickerId}-mat-${row.id}`}
                        aria-invalid={Boolean(rowError?.batchId)}
                        options={batchOptions}
                        placeholder={t('fieldWork.complete.materialPlaceholder')}
                        emptyText={t('fieldWork.complete.noMatch')}
                        inputClassName="min-h-0 rounded-[8px] px-[9px] py-[7px] text-compact"
                      />
                    </div>
                    <Input
                      {...form.register(`materials.${index}.quantity`)}
                      inputMode="decimal"
                      aria-label={t('fieldWork.complete.quantity')}
                      aria-invalid={Boolean(short ?? rowError?.quantity)}
                      placeholder={t('fieldWork.complete.quantityPlaceholder')}
                      className="min-h-0 w-[74px] flex-none rounded-[7px] px-[9px] py-2 text-end text-compact tnum"
                    />
                    <span className="w-[34px] flex-none text-badge font-semibold text-muted">
                      {batch?.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => materialRows.remove(index)}
                      aria-label={t('fieldWork.complete.removeMaterial')}
                      className="flex size-8 flex-none items-center justify-center rounded-[7px] text-subtle hover:brightness-[0.955]"
                    >
                      <X aria-hidden className="size-[15px]" />
                    </button>
                  </div>
                  {message && (
                    <p
                      role="alert"
                      className="mt-[3px] flex items-center gap-1.5 text-[11px] font-semibold text-danger"
                    >
                      <CircleAlert aria-hidden className="size-3 shrink-0" />
                      {message}
                    </p>
                  )}
                </div>
              );
            })}
            {sharedShort.length > 0 && (
              <div
                role="alert"
                className="mt-1.5 rounded-[9px] border border-danger-border bg-danger-tint px-3 py-[9px]"
              >
                <p className="mb-[3px] flex items-center gap-[7px] text-[11.5px] font-bold text-danger-strong">
                  <CircleAlert aria-hidden className="size-[13px] shrink-0 text-danger" />
                  {t('fieldWork.complete.stockBlocked')}
                </p>
                {sharedShort.map((item) => (
                  <p
                    key={item.batchId ?? item.materialId}
                    className="ps-5 text-[11.5px] leading-normal text-danger-strong tnum"
                  >
                    {t('fieldWork.complete.stockBlockedLine', {
                      name: batchOfRow(item)?.materialName ?? '—',
                      requested: rowQuantity(item, item.requestedMilli),
                      available: rowQuantity(item, item.availableMilli),
                    })}
                  </p>
                ))}
              </div>
            )}
            {spendable.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const [first] = spendable;
                  if (first) materialRows.append({ batchId: first.id, quantity: '' });
                }}
                className="mt-1.5 flex w-full items-center justify-center gap-[7px] rounded-[9px] border border-dashed border-disabled bg-surface p-[9px] text-label font-semibold text-brand-700 hover:brightness-[0.955]"
              >
                <Plus aria-hidden className="size-[13px]" />
                {t('fieldWork.complete.addMaterial')}
              </button>
            )}
            <p className="mt-1.5 text-caption leading-[1.4] text-subtle">
              {t('fieldWork.complete.materialsNote', term)}
            </p>
          </div>
        )}

        {showDose && (
          <div className="rounded-[10px] border border-divider bg-canvas px-[13px] py-3">
            <div className="mb-[9px] flex items-center justify-between">
              <span className={cn(sectionLabel, 'flex items-center gap-1 text-subtle')}>
                {t('fieldWork.dose.title')}
                <InfoTip>{t('fieldWork.dose.note', term)}</InfoTip>
              </span>
              {dosePct !== undefined && (
                <span className="text-[11px] font-semibold text-subtle tnum">
                  {t('fieldWork.dose.threshold', { pct: dosePct })}
                </span>
              )}
            </div>
            {hasTank ? (
              <>
                <p className="mb-[9px] flex items-start gap-1.5 rounded-[8px] border border-divider bg-surface px-[10px] py-[7px] text-[11px] leading-normal text-muted">
                  <ListOrdered aria-hidden className="mt-px size-3 shrink-0" />
                  <span>
                    <Trans i18nKey="fieldWork.dose.tankOrder" components={{ b: <b /> }} />
                  </span>
                </p>
                <div className="mb-1 grid grid-cols-2 gap-[9px]">
                  {(
                    [
                      ['solution', 'fieldWork.dose.solution', 'fieldWork.dose.solutionPlaceholder'],
                      ['tankCount', 'fieldWork.dose.tanks', 'fieldWork.dose.tanksPlaceholder'],
                    ] as const
                  ).map(([name, label, placeholder]) => (
                    <div key={name}>
                      <label
                        htmlFor={`work-complete-${name}`}
                        className="mb-[5px] block text-badge font-semibold text-ink-2"
                      >
                        {t(label)}{' '}
                        <span className="font-medium text-subtle">
                          {t('fieldWork.dose.optional')}
                        </span>
                      </label>
                      <Input
                        id={`work-complete-${name}`}
                        {...form.register(name)}
                        inputMode={name === 'solution' ? 'decimal' : 'numeric'}
                        aria-invalid={Boolean(errors[name])}
                        placeholder={t(placeholder)}
                        className="min-h-0 rounded-[8px] px-[10px] py-[9px] text-compact tnum"
                      />
                      {errors[name] && (
                        <p role="alert" className="mt-1 text-label text-danger-strong">
                          {fieldError(errors[name])}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mb-2 rounded-[8px] border border-info-border bg-info-tint px-[10px] py-[7px] text-[11.5px] leading-normal text-info">
                {t('fieldWork.dose.fertigation', term)}
              </p>
            )}
            {dose?.rows.map((row, index) => (
              <p
                key={`${row.batchId}-${String(index)}`}
                className={cn(
                  'flex items-start gap-[7px] py-1 text-label leading-normal font-semibold tnum',
                  DOSE_TONE[row.check],
                )}
              >
                <Droplets aria-hidden className="mt-0.5 size-[13px] shrink-0" />
                {doseText(row)}
              </p>
            ))}
            {needsDoseReason && (
              <div className="mt-2 rounded-[9px] border border-warning-border bg-warning-tint px-3 py-[10px]">
                <p className="flex items-start gap-[7px] text-[11.5px] leading-normal font-semibold text-warning-strong tnum">
                  <Droplets aria-hidden className="mt-px size-[14px] shrink-0 text-warning" />
                  {dose?.deviation
                    ? t('fieldWork.dose.deviation', {
                        pct: dose.thresholdPct,
                        list: deviationList,
                      })
                    : doseRefusalList
                      ? t('fieldWork.dose.deviationRefusal', { list: doseRefusalList })
                      : t('fieldWork.dose.deviationServer')}
                </p>
                <Input
                  {...form.register('doseReason')}
                  maxLength={REASON_MAX}
                  aria-label={t('fieldWork.dose.reason')}
                  aria-invalid={Boolean(errors.doseReason)}
                  placeholder={t('fieldWork.dose.reason')}
                  className="mt-2 min-h-0 rounded-[8px] border-warning-border px-[10px] py-2 text-label"
                />
                {errors.doseReason && (
                  <p role="alert" className="mt-1.5 text-label text-danger-strong">
                    {fieldError(errors.doseReason)}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {showsAgronomy && (
          <CompleteAgronomyGate register={form.register} errors={errors} agronomy={agronomy} />
        )}

        {isPiece && (
          <div className="flex flex-col gap-[10px] rounded-[10px] border border-brand-200 bg-surface px-[13px] py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn(sectionLabel, 'flex-1 text-brand-700')}>
                {t('fieldWork.piece.title')}
              </span>
              {entry.pieceRate !== null && (
                <span
                  title={t('fieldWork.piece.rateTitle')}
                  className="text-body font-bold text-ink tnum"
                >
                  {t('fieldWork.piece.rate', {
                    rate: formatRate(entry.pieceRate),
                    unit: pieceUnit,
                  })}
                </span>
              )}
            </div>
            {entry.pieceUnit === 'TREE' && unit === 'cərgə' && (
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="work-complete-piece-rows"
                    className="text-label font-semibold text-ink-2"
                  >
                    {t('fieldWork.piece.rows')}{' '}
                    <span className="font-medium text-subtle">{t('fieldWork.dose.optional')}</span>:
                  </label>
                  <Input
                    id="work-complete-piece-rows"
                    {...form.register('pieceRowsText')}
                    aria-invalid={Boolean(errors.pieceRowsText)}
                    placeholder={t('fieldWork.piece.rowsPlaceholder')}
                    className="min-h-11 min-w-0 flex-[1_1_160px] rounded-[8px] px-[10px] py-0 text-input"
                  />
                </div>
                {errors.pieceRowsText && (
                  <p role="alert" className="text-label text-danger-strong">
                    {fieldError(errors.pieceRowsText)}
                  </p>
                )}
                {treesText && (
                  <p
                    className={cn(
                      'rounded-[8px] border px-[10px] py-[7px] text-label leading-[1.45] tnum',
                      isTreesWarn
                        ? 'border-warning-border bg-warning-tint text-warning-strong'
                        : 'border-brand-200 bg-brand-50 text-brand-800',
                    )}
                  >
                    {treesText}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="work-complete-trees"
                    className="text-label font-semibold text-ink-2"
                  >
                    {t('fieldWork.piece.trees')}
                  </label>
                  <Input
                    id="work-complete-trees"
                    {...form.register('treesOverride')}
                    aria-invalid={Boolean(errors.treesOverride)}
                    // The computed count reads as the value until a hand count is typed (P:4781).
                    placeholder={trees ? String(trees.count) : ''}
                    inputMode="numeric"
                    className="min-h-11 w-[100px] flex-none rounded-[8px] border-brand-600 px-[10px] py-0 text-end text-[15px] font-bold tnum placeholder:text-ink"
                  />
                  <span className="text-label text-muted">{t('fieldWork.piece.tree')}</span>
                  {trees && treesTyped !== undefined && treesTyped !== trees.count && (
                    <>
                      <span className="text-[11.5px] font-semibold text-warning-strong">
                        {t('fieldWork.piece.manual', { trees: trees.count })}
                      </span>
                      <button
                        type="button"
                        onClick={() => form.setValue('treesOverride', '')}
                        className="min-h-8 rounded-[8px] border border-border bg-surface px-[10px] text-[11.5px] font-semibold text-ink-2"
                      >
                        {t('fieldWork.piece.reset')}
                      </button>
                    </>
                  )}
                </div>
                {errors.treesOverride && (
                  <p role="alert" className="text-label text-danger-strong">
                    {fieldError(errors.treesOverride)}
                  </p>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!isEach}
                onClick={() => form.setValue('pieceMode', 'CREW')}
                className={wageSegment(!isEach)}
              >
                {t('fieldWork.piece.crew')}
              </button>
              <button
                type="button"
                aria-pressed={isEach}
                onClick={startEach}
                className={wageSegment(isEach)}
              >
                {t('fieldWork.piece.each')}
              </button>
            </div>
            {!isEach && piece && (
              <p className="text-compact leading-normal text-ink-2 tnum">
                {piece.rateE4 === null || piece.amount === null
                  ? pieceQuantity(piece.payQuantityMilli)
                  : t(trees ? 'fieldWork.piece.crewLineTrees' : 'fieldWork.piece.crewLine', {
                      quantity: pieceQuantity(piece.payQuantityMilli),
                      rate: formatRate(piece.rateE4 / 100),
                      amount: formatMoney(piece.amount),
                    }) +
                    (piece.perHead !== null
                      ? t('fieldWork.piece.perHead', {
                          count: piece.headcount,
                          amount: formatMoney(piece.perHead),
                        })
                      : '')}
              </p>
            )}
            {isEach && (
              <div className="flex flex-col gap-1.5">
                {pieceRows.fields.map((row, index) => (
                  <div key={row.id} className="flex items-center gap-1.5">
                    <Input
                      {...form.register(`pieceRows.${index}.name`)}
                      maxLength={PIECE_NAME_MAX}
                      aria-label={t('fieldWork.piece.workerName')}
                      placeholder={t('fieldWork.piece.workerName')}
                      className="min-h-11 min-w-0 flex-1 rounded-[8px] px-[10px] py-0 text-input"
                    />
                    <Input
                      {...form.register(`pieceRows.${index}.quantity`)}
                      inputMode="decimal"
                      aria-label={t('fieldWork.piece.quantity')}
                      placeholder="0"
                      className="min-h-11 w-[76px] flex-none rounded-[8px] px-2 py-0 text-end text-input tnum"
                    />
                    <span className="w-[70px] flex-none text-end text-compact font-bold text-brand-700 tnum">
                      {rowAmount(index) === undefined ? '—' : formatMoney(rowAmount(index) ?? 0)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        pieceRows.fields.length > 1
                          ? pieceRows.remove(index)
                          : pieceRows.replace([{ name: '', quantity: '' }])
                      }
                      aria-label={t('fieldWork.piece.removeWorker')}
                      className="flex size-11 flex-none items-center justify-center text-subtle"
                    >
                      <X aria-hidden className="size-[15px]" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => pieceRows.append({ name: '', quantity: '' })}
                  className="min-h-10 self-start rounded-[8px] border border-dashed border-disabled bg-surface px-3 text-compact font-semibold text-ink-2"
                >
                  {t('fieldWork.piece.addWorker')}
                </button>
                {piece && validPieceRows.length > 0 && (
                  <p className="text-compact font-bold text-ink tnum">
                    {piece.amount === null
                      ? pieceQuantity(piece.payQuantityMilli)
                      : t('fieldWork.piece.eachSum', {
                          quantity: pieceQuantity(piece.payQuantityMilli),
                          amount: formatMoney(piece.amount),
                        })}
                  </p>
                )}
                {piece?.mismatch && (
                  <p className="rounded-[8px] border border-warning-border bg-warning-tint px-[10px] py-[7px] text-label font-semibold text-warning-strong tnum">
                    {t('fieldWork.piece.mismatch', {
                      sum: pieceQuantity(piece.payQuantityMilli),
                      fact: pieceQuantity(piece.factQuantityMilli),
                    })}
                  </p>
                )}
              </div>
            )}
            {errors.pieceRows && (
              <p role="alert" className="text-label font-semibold text-danger-strong">
                {errors.pieceRows.message ?? errors.pieceRows.root?.message}
              </p>
            )}
            {piece?.zeroPay && (
              <p
                role="alert"
                className="rounded-[8px] border border-danger-border bg-danger-tint px-[10px] py-2 text-compact font-semibold text-danger-strong"
              >
                {t('fieldWork.piece.zeroPay')}
              </p>
            )}
          </div>
        )}

        {hasWage && (
          <div className="rounded-[10px] border border-divider bg-canvas px-[13px] py-3">
            <div className="mb-[9px] flex items-center justify-between">
              <span className={cn(sectionLabel, 'text-subtle')}>
                {t(isPiece ? 'fieldWork.piece.wageTitle' : 'fieldWork.complete.wageTitle')}
              </span>
              {wageAmount !== null && (
                <span className="text-input font-bold text-brand-700 tnum">
                  {formatMoney(wageAmount)}
                </span>
              )}
            </div>
            {canSetWage ? (
              <>
                {canPayWage ? (
                  <div className="mb-[9px] flex gap-2">
                    <button
                      type="button"
                      aria-pressed={wageStatus === 'PAID'}
                      onClick={() => form.setValue('wageStatus', 'PAID')}
                      className={wageSegment(wageStatus === 'PAID')}
                    >
                      {t('fieldWork.complete.paid')}
                    </button>
                    <button
                      type="button"
                      aria-pressed={wageStatus === 'PAYABLE'}
                      onClick={() => form.setValue('wageStatus', 'PAYABLE')}
                      className={wageSegment(wageStatus === 'PAYABLE')}
                    >
                      {t('fieldWork.complete.payable')}
                    </button>
                  </div>
                ) : (
                  <div className="mb-[9px]">{owedNote}</div>
                )}
                {errors.wageStatus && (
                  <p role="alert" className="-mt-1 mb-[9px] text-label text-danger-strong">
                    {fieldError(errors.wageStatus)}
                  </p>
                )}
                <div className="mb-[9px] grid grid-cols-2 gap-[9px]">
                  <Field
                    label={t('fieldWork.complete.assignedBy')}
                    size="compact"
                    required
                    error={fieldError(errors.assignedById)}
                  >
                    {(control) => (
                      // Search picker «işçi axtar…» (selCwT, P:4809).
                      <FormSearchSelect
                        {...control}
                        control={form.control}
                        name="assignedById"
                        options={personOptions}
                        placeholder={t('fieldWork.complete.personPlaceholder')}
                        emptyText={t('fieldWork.complete.noMatch')}
                        add={staff.add(entry.farmId, (id) =>
                          form.setValue('assignedById', id, {
                            shouldDirty: true,
                            shouldValidate: true,
                          }),
                        )}
                        inputClassName="text-compact"
                      />
                    )}
                  </Field>
                  {wageStatus === 'PAID' && (
                    <Field
                      label={t('fieldWork.complete.paidBy')}
                      size="compact"
                      required
                      error={fieldError(errors.paidById)}
                    >
                      {(control) => (
                        // Search picker «işçi axtar…» (selCwO, P:4810). A new person has no kassa permission yet
                        // (R-53): the add row saves them, the picker stays as it was (Q349 a), as every payer list.
                        <FormSearchSelect
                          {...control}
                          control={form.control}
                          name="paidById"
                          options={payerOptions}
                          placeholder={t('fieldWork.complete.personPlaceholder')}
                          emptyText={t('fieldWork.complete.noMatch')}
                          add={staff.add(entry.farmId)}
                          inputClassName="text-compact"
                        />
                      )}
                    </Field>
                  )}
                </div>
                {canPayWage && (
                  <label className="flex cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      {...form.register('isCapex')}
                      className="mt-0.5 accent-brand-600"
                    />
                    <span className="text-[11.5px] leading-normal text-ink-3">
                      <b>{t('fieldWork.complete.capexTitle')}</b>{' '}
                      {t('fieldWork.complete.capexText', term)}
                    </span>
                  </label>
                )}
              </>
            ) : (
              owedNote
            )}
            <p className="mt-2 text-[11px] text-subtle">{t('fieldWork.complete.wageNote')}</p>
          </div>
        )}

        {isIrrigation && (
          <CompleteWaterBlock
            term={term}
            register={form.register}
            errors={errors}
            lakes={lakeChoice.query.data}
            lakesError={lakeChoice.query.isError ? lakeChoice.query.error : null}
            onLakesRetry={() => void lakeChoice.query.refetch()}
            servingLakeId={servingLakeId}
            lakeId={waterLakeId}
            onLakeChange={(id) => {
              form.setValue('waterLakeId', id);
              form.clearErrors('waterLakeId');
            }}
          />
        )}

        {hasMachine && (
          <CompleteMachineBlock
            entry={entry}
            driverName={entry.driverName ?? lookups.personName(entry.driverId, entry.names)}
            term={term}
            register={form.register}
            errors={errors}
            tanks={fuelTanks.data}
            tanksError={fuelTanks.isError ? fuelTanks.error : null}
            onTanksRetry={() => void fuelTanks.refetch()}
            tankId={fuelTankId}
            onTankChange={(id) => form.setValue('fuelTankId', id)}
            fuel={fuelAnswer}
            // Only an answer for the current hours: no stale amount while they change.
            driverPay={hasDriver && isCurrent ? (shown?.driverPay ?? null) : null}
          />
        )}

        {needsPhiReason && (
          <CompleteSprayGate
            register={form.register}
            errors={errors}
            name="phiReason"
            text={phiText}
            label={t('fieldWork.phi.reason')}
            placeholder={t('fieldWork.phi.reasonPlaceholder')}
          />
        )}
        {needsReEntryReason && (
          <CompleteSprayGate
            register={form.register}
            errors={errors}
            name="reEntryReason"
            text={reEntryText}
            label={t('fieldWork.reEntry.reason')}
            placeholder={t('fieldWork.reEntry.reasonPlaceholder')}
          />
        )}

        {attendeeChoices.length > 0 && (
          <div>
            <p className="mb-1.5 text-label font-semibold text-ink-2">
              {t('fieldWork.complete.attendees')}{' '}
              <span className="font-medium text-subtle">
                {t('fieldWork.complete.attendeesHint', { count: attendeeIds.length })}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {attendeeChoices.map((person) => {
                const isOn = attendeeIds.includes(person.id);
                return (
                  <button
                    key={person.id}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => {
                      setAttendeeError(null);
                      form.setValue(
                        'attendeeIds',
                        isOn
                          ? attendeeIds.filter((id) => id !== person.id)
                          : [...attendeeIds, person.id],
                      );
                    }}
                    className={cn(
                      'rounded-full border px-3 py-[7px] text-label font-semibold pointer-coarse:min-h-11',
                      isOn
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-border bg-surface text-ink-3',
                    )}
                  >
                    {person.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {attendeeError && (
          <p role="alert" className="-mt-2 text-label text-danger-strong">
            {attendeeError}
          </p>
        )}

        <CompleteSeasonGates
          register={form.register}
          errors={errors}
          businessDate={entry.businessDate}
          doneNames={doneIds.map((id) => lookups.varietyName(id))}
          windowNames={windowIds.map((id) => lookups.varietyName(id))}
          needsDoneReason={needsDoneReason}
          lateSeason={
            // The closed season is the kvartal's product's; its stored name is English (BR-24).
            lateSeason && {
              ...lateSeason,
              productName: lookups.parcelProductName(entry.parcelId, lateSeason.productName),
            }
          }
          isLate={isLateGated}
        />

        <Field
          label={t('fieldWork.complete.note')}
          labelHint={t(
            isObservation
              ? 'fieldWork.complete.noteRequired'
              : needsLateReason
                ? 'fieldWork.complete.noteLate'
                : 'fieldWork.complete.noteOptional',
          )}
          size="compact"
          error={fieldError(errors.note)}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('note')}
              placeholder={t(
                isObservation
                  ? 'fieldWork.complete.notePlaceholderObs'
                  : 'fieldWork.complete.notePlaceholder',
                term,
              )}
            />
          )}
        </Field>
        {isObservation && (
          <p className="-mt-2 flex items-start gap-[7px] rounded-[8px] border border-view-border bg-selected px-[10px] py-2 text-[11.5px] leading-normal text-view-ink">
            <Eye aria-hidden className="mt-px size-[13px] shrink-0 text-view" />
            {t('fieldWork.observationNote')}
          </p>
        )}
        <p className="-mt-1 flex items-start gap-[7px] text-[11px] text-subtle">
          <Info aria-hidden className="mt-px size-[13px] shrink-0" />
          {t('fieldWork.complete.factNote')}
        </p>
      </form>
      {staff.dialog}
    </Modal>
  );
}
