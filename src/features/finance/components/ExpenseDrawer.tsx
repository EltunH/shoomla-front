import { CalendarX } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { termVars, useAccess, useTerm, useWriteErrorText } from '@/features/farm-scope';
import {
  QEPIK_PER_MANAT,
  toScaled,
  useEmployeesQuery,
  useMachineOptionsQuery,
} from '@/features/field-work';
import { useParcelLabel, useProductName } from '@/features/land';
import { loadMachineFormDialog, machineryPermissions } from '@/features/machinery';
import {
  distinctVarietyIds,
  todayIso,
  useActiveParcels,
  useArchivedParcels,
  usePlantingsByParcel,
} from '@/features/plantings';
import {
  FinCategoryFormDialog,
  PartyFormDialog,
  QuickSimilarChoice,
  usePartyPickerQuery,
  useNewStaff,
  useQuickFinCategory,
} from '@/features/registry';
import { isApiError, isFieldRefusal } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  Drawer,
  Field,
  InfoTip,
  Input,
  SearchSelect,
  Select,
  toast,
} from '@/shared/ui';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { useCreateExpenseMutation } from '../api/useFinanceMutations';
import {
  useCashPayerOptions,
  useExpensePreviewQuery,
  useFinanceCategoriesQuery,
  useStorageLotsQuery,
} from '../api/useFinanceQueries';
import { FORM_INPUT, FORM_LABEL, SEG, SEG_OFF, SEG_ON } from '../formInput';
import { useQuickParty } from '../hooks/useQuickParty';
import { useFinancePermissions } from '../permissions';
import { isRefusal, moneyText, retroText } from '../records';
import { isMoney, isOverAmount } from '../schemas';
import type {
  ExpenseLink,
  ExpenseLineRequest,
  ExpensePreview,
  ExpensePayment,
  ExpensePreviewRequest,
  ExpenseRequest,
} from '../types';
import { LotLinks, LotOptions } from './LotLinks';
import { OverdraftBox, RetroDateNote, type TopUp } from './MoneyFormNotes';
import { ShipmentLinks } from './ShipmentLinks';

// «+ Yeni texnika əlavə et…» loads the machine form on first open (gate TX G-7: the finance chunk at its budget).
const MachineFormDialog = lazy(() =>
  loadMachineFormDialog().then((component) => ({ default: component })),
);

/** Prototype order of the payment segments (P:5925). */
const PAYMENTS: ExpensePayment[] = ['PAID', 'OWED', 'RETRO'];
/** The reason a record in a closed season needs (prototype `xcLateBad`, P:15663). */
const MIN_REASON = 3;
const MAX_REASON = 200;
/** The split line controls (P:5869-5878): 12.5px, 9px 10px. */
const LINE_INPUT =
  'min-h-0 rounded-control px-[10px] py-[9px] text-compact pointer-coarse:min-h-11';
const OPEN_LOTS = { status: 'OPEN', q: '' } as const;

type LateSeason = ExpensePreview['lateSeasons'][number];
/** `parcelId` holds one kvartal or a group value: `group:ALL` or `group:{productId}` (AN-170). */
type Line = { key: string; parcelId: string; amount: string; varietyId: string; rows: string };
const GROUP_PREFIX = 'group:';
const GROUP_ALL = `${GROUP_PREFIX}ALL`;
const isGroup = (value: string) => value.startsWith(GROUP_PREFIX);

/**
 * A line's typed rows «1-15, 20» as openapi `WorkRowRangeDTO[]` (comma, space or semicolon between); '' → none. A
 * token that is no row or range, row 0 or a range from high to low («15-1») is not one: null (R-05, «5» or «1-15»,
 * P:15549-15556). Whether the rows are inside the kvartal is the backend's check.
 */
function rowRangesOf(text: string): NonNullable<ExpenseLineRequest['rowRanges']> | null {
  const ranges: NonNullable<ExpenseLineRequest['rowRanges']> = [];
  for (const part of text
    .replace(/\s*[-–]\s*/g, '-')
    .split(/[\s,;]+/)
    .filter(Boolean)) {
    const match = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!match) return null;
    const [fromRow, toRow] = [Number(match[1]), Number(match[2] ?? match[1])];
    if (fromRow < 1 || toRow < fromRow) return null;
    ranges.push({ fromRow, toRow });
  }
  return ranges;
}
type Errors = Partial<
  Record<
    | 'amount'
    | 'date'
    | 'category'
    | 'party'
    | 'lines'
    | 'assignedById'
    | 'paidById'
    | 'machine'
    | 'shipments'
    | 'lots'
    | 'note',
    string
  >
>;

/** Request fields the backend blames (`details.field`) -> form field. */
const FORM_FIELD: Record<string, keyof Errors> = {
  amount: 'amount',
  businessDate: 'date',
  categoryId: 'category',
  partyId: 'party',
  lines: 'lines',
  assignedById: 'assignedById',
  paidById: 'paidById',
  machineId: 'machine',
  lateReason: 'note',
  shipmentIds: 'shipments',
  lotIds: 'lots',
};

const newLine = (): Line => ({
  key: crypto.randomUUID(),
  parcelId: '',
  amount: '',
  varietyId: '',
  rows: '',
});

/**
 * F2 «Yeni məsrəf» (FINANCE_SPEC 3.2, P:5834-5944, logic P:15542-15665): a whole-farm expense or a split over
 * kvartals (variety and rows narrow the target), paid / to pay / old record with the R-26 persons, optional machine.
 * The line Σ, the kassa overdraft, the closed-season gate and the line row checks are the backend's preview (AN-96);
 * `POST /v1/finance/events` (FN-4). Opened from a load card it is a shipment cost (17q-3, P:16014), from a lot card or
 * the «Lota bağla» pick a lot cost (17r-3b, P:12266, P:15641): farm-level, shared by weight over the linked loads or lots
 * (never both, R-41a), out of the cost price, no machine (AN-112, AN-111).
 */
export function ExpenseDrawer({
  activeFarmId,
  link,
  onClose,
  onTopUp,
}: {
  /** The orchard picked in the header: a write needs one («Bütün bağlar» is view only, OQ-2 c). */
  activeFarmId: string;
  /** «+ Xərc əlavə et» of a load or lot card: its farm, the Logistika category and the target linked (P:16015, P:12267). */
  link?: ExpenseLink | undefined;
  onClose: () => void;
  onTopUp: (topUp: TopUp) => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const user = useCurrentUser();
  const save = useCreateExpenseMutation();
  const retryKey = useRetryKey();
  const [farmId, setFarmId] = useState(link?.farmId ?? activeFarmId);
  const [date, setDate] = useState(todayIso());
  // null = the backend's first category, like the prototype's «Əməliyyat» default (P:16436).
  const [categoryId, setCategoryId] = useState<string | null>(
    link?.kind === 'MACHINE' ? null : (link?.categoryId ?? null),
  );
  const [partyId, setPartyId] = useState('');
  const [isSplit, setIsSplit] = useState(false);
  const [amount, setAmount] = useState('');
  const [lines, setLines] = useState<Line[]>(() => [newLine()]);
  // A writer without the money records a debt or an old record: the backend refuses them a paid one (403).
  const { seesMoney } = useFinancePermissions();
  const payments = seesMoney ? PAYMENTS : PAYMENTS.filter((item) => item !== 'PAID');
  const [pickedPayment, setPayment] = useState<ExpensePayment>('PAID');
  const payment = !seesMoney && pickedPayment === 'PAID' ? 'OWED' : pickedPayment;
  const [assignedById, setAssignedById] = useState('');
  const [paidById, setPaidById] = useState('');
  // A machine card's «Xərc yaz» picks the machine (TX2-22).
  const [machineId, setMachineId] = useState(link?.kind === 'MACHINE' ? link.id : '');
  const linkNote =
    link && link.kind !== 'MACHINE'
      ? t(
          link.kind === 'LOT' ? 'finance.expenseForm.lotNote' : 'finance.expenseForm.shipmentNote',
          {
            docNo: link.docNo,
          },
        )
      : '';
  const [note, setNote] = useState(linkNote);
  const [shipmentIds, setShipmentIds] = useState<string[]>(
    link?.kind === 'SHIPMENT' ? [link.id] : [],
  );
  const [lotIds, setLotIds] = useState<string[]>(link?.kind === 'LOT' ? [link.id] : []);
  const isShipment = shipmentIds.length > 0;
  const isLot = lotIds.length > 0;
  // A load or lot cost goes on that card's full cost, not the variety cost: farm-level, no kvartal split, no machine.
  const isLinked = isShipment || isLot;
  // R-41a: loads or lots, never both (P:15635, P:15649). Without links it is a plain expense again: the untouched
  // «Göndərmə / Lot xərci — …» note goes with them.
  const linkShipments = (ids: string[]) => {
    setShipmentIds(ids);
    setLotIds([]);
    if (ids.length === 0 && note === linkNote) setNote('');
  };
  const linkLots = (ids: string[]) => {
    setLotIds(ids);
    setShipmentIds([]);
    if (ids.length > 0) {
      setIsSplit(false);
      setMachineId('');
    }
    if (ids.length === 0 && note === linkNote) setNote('');
  };
  const [errors, setErrors] = useState<Errors>({});
  const [isAddingParty, setIsAddingParty] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  // The save's 409 (the kassa moved, or a day after the date goes below zero), for the body it was sent with.
  const [refusedFor, setRefusedFor] = useState<{ json: string; text: string } | null>(null);

  const categories = useFinanceCategoriesQuery(farmId, 'EXPENSE');
  const pickCategory = (id: string) => {
    setCategoryId(id);
    setErrors({});
  };
  // The registry's quick add and `xcat` form (P:15484-15487, P:16348; audit D-8): the drawer's orchard (Q266 a).
  const categoryOptions = (categories.data ?? []).map((category) => ({
    value: category.id,
    label: category.name,
  }));
  const quickCategory = useQuickFinCategory(farmId, 'EXPENSE', pickCategory, categoryOptions);
  const suppliers = usePartyPickerQuery(farmId, 'SUPPLIER');
  const landowners = usePartyPickerQuery(farmId, 'LANDOWNER');
  const quickSupplier = useQuickParty(farmId, 'SUPPLIER', pickParty);
  const employees = useEmployeesQuery(farmId);
  const machines = useMachineOptionsQuery(farmId);
  // «+ Yeni texnika əlavə et…» (P:6021-6023, TX4-37): the machinery add modal for a machinery writer.
  const canAddMachine = machineryPermissions(useAccess(), farmId || null).canWrite;
  const [isAddingMachine, setIsAddingMachine] = useState(false);
  const parcels = useActiveParcels(farmId);
  const archivedParcels = useArchivedParcels(farmId);
  const plantings = usePlantingsByParcel(farmId);
  // The form's own orchard names the parcels and the texts, also when it is not the header's (owner Q128, F2f I-18 / I-19).
  const parcelLabel = useParcelLabel(farmId || undefined);
  const terms = termVars(useTerm(farmId || undefined));
  const productName = useProductName(farmId);
  const openLots = useStorageLotsQuery(farmId, OPEN_LOTS);
  // Another farm's lots must not stand in while this farm's are read.
  const lotRows = openLots.isPlaceholderData ? undefined : openLots.data?.rows;
  const lotsAnswered = !openLots.isPending && !openLots.isPlaceholderData;

  const pickedCategory = categoryId ?? categories.data?.[0]?.id ?? '';
  const farmName = (id: string) => user.farms.find((farm) => farm.id === id)?.name ?? '';

  // A group line has no rows (P:5970).
  const rangesOf = (line: Line) => (isGroup(line.parcelId) ? [] : rowRangesOf(line.rows));
  const toRequest = (line: Line): ExpenseLineRequest => {
    const rowRanges = rangesOf(line);
    return {
      ...(isGroup(line.parcelId)
        ? { objectGroup: line.parcelId.slice(GROUP_PREFIX.length) }
        : { parcelId: line.parcelId }),
      amount: isMoney(line.amount) ? toScaled(line.amount, QEPIK_PER_MANAT) : 0,
      ...(line.varietyId ? { varietyId: line.varietyId } : {}),
      ...(rowRanges?.length ? { rowRanges } : {}),
    };
  };
  // A line without its kvartal is not a backend line yet: the preview gets the picked ones, in order.
  const pickedLines = lines.filter((line) => line.parcelId !== '');
  const previewLines = pickedLines.map(toRequest);
  const previewBody: ExpensePreviewRequest | null =
    farmId && date
      ? {
          farmId,
          businessDate: date,
          payment,
          ...(isSplit
            ? { lines: previewLines }
            : isMoney(amount)
              ? { amount: toScaled(amount, QEPIK_PER_MANAT) }
              : {}),
          ...(isShipment ? { shipmentIds } : {}),
          ...(isLot ? { lotIds } : {}),
        }
      : null;
  const previewJson = JSON.stringify(previewBody);
  const { debounced, isCurrent } = useDebouncedBody(previewBody);
  const preview = useExpensePreviewQuery(debounced);
  const isFresh = isFreshAnswer(preview, isCurrent);
  const figures = isFresh ? preview.data : undefined;
  // Refused (4xx): the reason shows and the save stays shut.
  const refusal = isFresh && isRefusal(preview.error) ? preview.error : null;
  // No answer (a server error, no connection) is no figure: «—», and the save goes, the backend decides (D-j1).
  const isPreviewMissing = isFresh && preview.isError && refusal === null;
  // The last answer stays on screen while the next one is asked; the save waits for a fresh one.
  const shown = preview.data;
  // Never another farm's balance under this name.
  const cashBalance = debounced?.farmId === farmId ? shown?.cashBalance : undefined;
  const overdraft = figures?.overdraft ?? null;
  // The closed seasons hang on the farm, the date and the kvartals: the last fresh answer for those stays while an
  // amount is retyped, and goes with any of them.
  const lateKey = [farmId, date, ...(isSplit ? pickedLines.map((line) => line.parcelId) : [])].join(
    '|',
  );
  const [lateFor, setLateFor] = useState<{ key: string; seasons: LateSeason[] } | null>(null);
  if (figures && (lateFor?.key !== lateKey || lateFor.seasons !== figures.lateSeasons)) {
    setLateFor({ key: lateKey, seasons: figures.lateSeasons });
  }
  const late = lateFor?.key === lateKey ? lateFor.seasons : [];
  // Without the preview the backend's R-07f refusal asks the reason (422 `lateReason`) for this farm and date.
  const [lateAskedFor, setLateAskedFor] = useState<string | null>(null);
  const isLate = late.length > 0 || lateAskedFor === lateKey;
  const isReasonShort = isLate && note.trim().length < MIN_REASON;
  const isReasonLong = note.trim().length > MAX_REASON;
  // Errors by position belong to the answer of these very lines: a stale one could name another kvartal's rows.
  const lineError = (key: string) => {
    const index = pickedLines.findIndex((line) => line.key === key);
    return figures?.lineErrors.find((item) => item.index === index);
  };

  const needsAssigned = payment !== 'RETRO';
  const needsPayer = payment === 'PAID';
  const linesOk =
    !isSplit ||
    (pickedLines.length === lines.length &&
      previewLines.every((line) => line.amount > 0) &&
      !lines.some((line) => isOverAmount(line.amount)) &&
      lines.every((line) => rangesOf(line) !== null));
  const isOverLimit = !isSplit && isOverAmount(amount);
  const isComplete =
    !isOverLimit &&
    farmId !== '' &&
    date !== '' &&
    pickedCategory !== '' &&
    (payment !== 'OWED' || partyId !== '') &&
    (isSplit ? linesOk : isMoney(amount) && toScaled(amount, QEPIK_PER_MANAT) > 0) &&
    (!needsAssigned || assignedById !== '') &&
    (!needsPayer || paidById !== '');
  // A closed load takes no new expense (P:15665): the link goes, or the Sahib reopens it. The save says so in a toast
  // and writes nothing; the button stays on (P:15848, audit F2-16).
  const hasClosedLoad = figures?.shipments.some((item) => item.isClosed) ?? false;
  // Nor a gone or other-farm load (owner Q714 b, like R-42): the backend leaves those out of the split. A farm change
  // keeps the links (P:15800), so this is how the old farm's load shows.
  const isLoadMissing = figures !== undefined && figures.shipments.length < shipmentIds.length;
  // Nor does a closed, gone or other-farm lot (R-42, P:15650): the backend leaves those out of the split.
  const isLotBad =
    figures !== undefined &&
    (figures.lots.length < lotIds.length || figures.lots.some((item) => item.isClosed));
  const canSave =
    isComplete &&
    refusal === null &&
    !isReasonLong &&
    (isPreviewMissing ||
      (figures !== undefined &&
        // Hidden from a reader without the money.
        (figures.total === null || figures.total > 0) &&
        figures.lineErrors.length === 0 &&
        !isLoadMissing &&
        !isLotBad &&
        overdraft === null)) &&
    !save.isPending;

  const touch = () => setErrors({});
  const updateLine = (key: string, patch: Partial<Line>) => {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
    touch();
  };

  const toOptions = (people: { id: string; name: string; active: boolean }[]) =>
    people
      .filter((person) => person.active)
      .map((person) => ({ value: person.id, label: person.name }));
  const personOptions = toOptions(employees.data ?? []);
  // «Ödəyən» is the farm's cash list: people with the grant and the system users (R-53, P:15954).
  const payerOptions = useCashPayerOptions(needsPayer ? farmId : '');
  // Rent is booked as a Məsrəf to the landowner (owner 19.10, P:15583): suppliers and landowners of the farm.
  const partyOptions = [...(suppliers.data ?? []), ...(landowners.data ?? [])].map((party) => ({
    value: party.id,
    label: party.name,
  }));
  // The farm-wide and per-product groups (P:15488-15499, AN-170) and every active kvartal, sorted together (P:7765).
  // A group counts and reads its archived kvartals too (`_groupOptsFor`, P:15495-15500, as owner OQ-27 b).
  const everyParcel = [...parcels.parcels, ...archivedParcels.parcels];
  const productIds = [...new Set(everyParcel.map((parcel) => parcel.productId))];
  const membersOf = (value: string) =>
    value === GROUP_ALL
      ? everyParcel
      : isGroup(value)
        ? everyParcel.filter((parcel) => `${GROUP_PREFIX}${parcel.productId}` === value)
        : parcels.parcels.filter((parcel) => parcel.id === value);
  const parcelOptions = [
    ...(everyParcel.length > 0
      ? [
          {
            value: GROUP_ALL,
            label: t('finance.capexForm.objectAll', {
              ...terms,
              farm: farmName(farmId),
              count: everyParcel.length,
            }),
          },
        ]
      : []),
    ...productIds.map((id) => ({
      value: `${GROUP_PREFIX}${id}`,
      label: t('finance.capexForm.objectProduct', {
        ...terms,
        product: productName(id),
        count: membersOf(`${GROUP_PREFIX}${id}`).length,
      }),
    })),
    ...parcels.parcels.map((parcel) => ({
      value: parcel.id,
      label: t('fieldWork.parcelName', {
        product: productName(parcel.productId, parcel.productName),
        label: parcelLabel(parcel),
      }),
    })),
  ].toSorted((a, b) => a.label.localeCompare(b.label, 'az', { numeric: true }));
  // A group lists the sorts of its kvartals (P:5966).
  const varietyOptions = (value: string) =>
    distinctVarietyIds(membersOf(value).flatMap((parcel) => plantings.plantingsOf(parcel.id))).map(
      (id) => ({ value: id, label: plantings.varietyName(id) }),
    );
  const staff = useNewStaff();

  function pickParty(id: string) {
    setPartyId(id);
    touch();
  }

  /** The field a refusal of the preview or the save blames, with its text; null = none on this form. */
  const fieldRefusal = (error: unknown): { field: keyof Errors; text: string } | null => {
    if (!isFieldRefusal(error)) return null;
    // A day to come names no field.
    if (error.rule === '3.0.9-3')
      return { field: 'date', text: t('finance.payment.errors.futureDate') };
    const field = error.field ? FORM_FIELD[error.field] : undefined;
    if (!field) return null;
    const text =
      error.rule === 'R-53'
        ? t('finance.expenseForm.errors.noCashPermission')
        : field === 'category'
          ? t('finance.expenseForm.errors.category')
          : field === 'party'
            ? error.rule
              ? t('finance.expenseForm.errors.party')
              : t('finance.expenseForm.partyNeeded')
            : field === 'lines'
              ? t('finance.expenseForm.errors.lines', terms)
              : field === 'machine'
                ? t('finance.expenseForm.errors.machine')
                : field === 'shipments'
                  ? t(
                      error.rule === 'ship-closed'
                        ? 'finance.expenseForm.shipClosed'
                        : 'finance.expenseForm.shipLink',
                    )
                  : field === 'lots'
                    ? t(
                        error.rule === 'lot-closed'
                          ? 'finance.expenseForm.lotClosed'
                          : 'finance.expenseForm.lotLink',
                      )
                    : field === 'note'
                      ? t('finance.expenseForm.lateNeeded')
                      : field === 'amount'
                        ? t('validation.positiveNumber')
                        : t('validation.required');
    return { field, text };
  };
  const refusedField = refusal && fieldRefusal(refusal);
  const shownErrors: Errors = {
    ...(refusedField ? { [refusedField.field]: refusedField.text } : {}),
    ...errors,
  };

  const handleError = (error: Error) => {
    const retro = retroText(t, error);
    if (retro !== null || (isApiError(error) && error.code === 'OVERDRAFT')) {
      setRefusedFor({
        json: previewJson,
        text: retro ?? t('finance.payment.errors.overdraftSaved'),
      });
      return;
    }
    const blamed = fieldRefusal(error);
    if (blamed) {
      if (isApiError(error) && error.field === 'lateReason') setLateAskedFor(lateKey);
      setErrors({ [blamed.field]: blamed.text });
      return;
    }
    toast.error(writeErrorText(error));
  };

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  // Owner Q717 a: a form changed from its start values (a link's prefill included, Q722 a) asks first. A line's key is
  // no value: a farm change back to the start farm with an untouched line is clean.
  const dirty = useChanged(
    farmId,
    date,
    categoryId,
    partyId,
    isSplit,
    amount.trim(),
    lines.map(({ key: _key, ...line }) => line),
    payment,
    assignedById,
    paidById,
    machineId,
    note.trim(),
    shipmentIds,
    lotIds,
  );
  const submit = () => {
    if (!canSave) return;
    // The prototype checks a closed load first, then the closed season (P:15848).
    if (hasClosedLoad) {
      toast.error(t('finance.expenseForm.shipClosed'));
      return;
    }
    // A closed season asks the reason at the save, the button stays on (owner Q711 a, P:15848): nothing is written.
    if (isReasonShort) {
      toast.error(t('finance.expenseForm.lateNeeded'));
      return;
    }
    setRefusedFor(null);
    // A split's total is the backend's (C13; owner Q561 re-decided b): the preview's Σ, else left out and the backend
    // sums the lines (pending BR-79). A whole-farm expense is the typed amount.
    const total = isSplit ? figures?.total : toScaled(amount, QEPIK_PER_MANAT);
    const content: Omit<ExpenseRequest, 'clientUuid'> = {
      kind: 'EXPENSE',
      farmId,
      businessDate: date,
      categoryId: pickedCategory,
      ...(total === undefined || total === null ? {} : { amount: total }),
      payment,
      ...(partyId ? { partyId } : {}),
      ...(isSplit ? { lines: previewLines } : {}),
      ...(needsAssigned ? { assignedById } : {}),
      ...(needsPayer ? { paidById } : {}),
      ...(machineId ? { machineId } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(isLate ? { lateReason: note.trim() } : {}),
      ...(isShipment ? { shipmentIds } : {}),
      ...(isLot ? { lotIds } : {}),
    };
    // The key is of what was typed: a split's total and the late season come from the preview, which may change between
    // two identical clicks (the late reason is the note).
    const clientUuid = retryKey({
      ...content,
      amount: isSplit ? undefined : content.amount,
      lateReason: undefined,
    });
    return save.mutateAsync(
      { ...content, clientUuid },
      {
        onSuccess: (record) => {
          toast.success(t('finance.expenseForm.saved', { docNo: record.docNo }));
          onClose();
        },
        onError: handleError,
      },
    );
  };

  const personPicker = (
    options: typeof personOptions,
    value: string,
    onChange: (id: string) => void,
    control: object,
    // A new person has no kassa permission yet (P:9596): not put into the payer picker (owner Q310 a).
    handOver = true,
  ) => (
    <SearchSelect
      {...control}
      options={options}
      value={value}
      onChange={(id) => {
        onChange(id);
        touch();
      }}
      placeholder={t('finance.payment.personPlaceholder')}
      emptyText={t('finance.payment.noPerson')}
      add={staff.add(
        farmId,
        handOver
          ? (id) => {
              onChange(id);
              touch();
            }
          : undefined,
      )}
      inputClassName="px-3 py-[10px]"
    />
  );

  return (
    <Drawer
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      // A pending save keeps the drawer: its answer (toast, field errors) needs it mounted.
      busy={inFlight.pending || quickSupplier.isPending}
      width="wide"
      title={t('finance.expenseForm.title')}
      description={t('finance.expenseForm.subtitle', terms)}
      footer={
        <>
          <DialogClose asChild>
            <Button
              variant="secondary"
              size="lg"
              disabled={inFlight.pending || quickSupplier.isPending}
            >
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="finance-expense"
            size="lg"
            // The Σ, the row checks and R-01 are the backend's answer for this form: the save waits for it.
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t('finance.expenseForm.save')}
          </Button>
        </>
      }
    >
      <form
        id="finance-expense"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        // The prototype's blocks sit 15px apart on a phone and 19px from 768px up (measured, as the kassa drawer).
        className="flex flex-col gap-[15px] md:gap-[19px]"
      >
        {refusedFor?.json === previewJson && <Callout tone="danger">{refusedFor.text}</Callout>}
        {refusal && !refusedField && <Callout tone="danger">{writeErrorText(refusal)}</Callout>}
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('finance.expenseForm.farm')} size="compact">
            {(control) => (
              <Select
                {...control}
                value={farmId}
                // A supplier being added belongs to this farm: the farm waits for it.
                disabled={quickSupplier.isPending}
                onChange={(event) => {
                  // Another farm, other registers: what was picked for the old one is asked again.
                  setFarmId(event.target.value);
                  setCategoryId(null);
                  setPartyId('');
                  setLines([newLine()]);
                  setAssignedById('');
                  setPaidById('');
                  setMachineId('');
                  // The load / lot links stay: another farm's one shows red and blocks the save (P:15800, P:15832).
                  touch();
                }}
                className={FORM_INPUT}
              >
                {user.farms.map((farm) => (
                  <option key={farm.id} value={farm.id}>
                    {farm.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field
            label={t('finance.expenseForm.date')}
            size="compact"
            required
            error={shownErrors.date}
          >
            {(control) => (
              <div>
                <Input
                  {...control}
                  type="date"
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    touch();
                  }}
                  className={FORM_INPUT}
                />
                <RetroDateNote date={date} />
              </div>
            )}
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('finance.expenseForm.category')}
            labelNote={t('finance.expenseForm.categoryHint')}
            size="compact"
            required
            error={shownErrors.category}
          >
            {(control) => (
              <SearchSelect
                {...control}
                options={categoryOptions}
                value={pickedCategory}
                onChange={(id) => {
                  setCategoryId(id);
                  quickCategory.clear();
                  touch();
                }}
                placeholder={t('finance.expenseForm.categoryPlaceholder')}
                emptyText={t('finance.expenseForm.noCategory')}
                add={{
                  fullLabel: t('finance.expenseForm.addCategory'),
                  onFull: () => setIsAddingCategory(true),
                  quickLabel: (name) => t('finance.expenseForm.quickCategory', { name }),
                  onQuick: quickCategory.add,
                }}
                loading={quickCategory.isPending}
                inputClassName="px-3 py-[10px]"
              />
            )}
          </Field>
          <QuickSimilarChoice quick={quickCategory} />
          <Field
            label={t('finance.expenseForm.party')}
            labelNote={t('finance.expenseForm.partyHint')}
            size="compact"
            error={shownErrors.party}
          >
            {(control) => (
              <SearchSelect
                {...control}
                options={partyOptions}
                value={partyId}
                onChange={pickParty}
                placeholder={t('finance.expenseForm.partyPlaceholder')}
                emptyText={t('finance.expenseForm.noParty')}
                add={{
                  fullLabel: t('finance.expenseForm.addParty'),
                  onFull: () => setIsAddingParty(true),
                  quickLabel: (name) => t('finance.expenseForm.quickParty', { name }),
                  onQuick: quickSupplier.add,
                }}
                loading={quickSupplier.isPending}
                inputClassName="px-3 py-[10px]"
              />
            )}
          </Field>
        </div>

        {/* A load or lot cost is farm-level: it goes on the card, so it has no kvartal split (P:5858, P:16560). */}
        {!isLinked && (
          <div>
            <span className={cn(FORM_LABEL, 'flex items-center gap-1')}>
              {t('finance.expenseForm.scope')}
              <InfoTip>{t('finance.expenseForm.scopeNote', terms)}</InfoTip>
            </span>
            <div className="flex gap-2">
              {[false, true].map((split) => (
                <button
                  key={String(split)}
                  type="button"
                  aria-pressed={isSplit === split}
                  onClick={() => {
                    setIsSplit(split);
                    touch();
                  }}
                  className={cn(SEG, isSplit === split ? SEG_ON : SEG_OFF)}
                >
                  {t(
                    split ? 'finance.expenseForm.scopeSplit' : 'finance.expenseForm.scopeFarm',
                    terms,
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {!isSplit && (
          <Field
            label={t('finance.expenseForm.amount')}
            size="compact"
            required
            error={shownErrors.amount ?? (isOverLimit ? t('validation.overLimit') : undefined)}
          >
            {(control) => (
              <Input
                {...control}
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  touch();
                }}
                // Text with a decimal keyboard, not type=number: a number input drops «1,2» (the app's decimal comma).
                inputMode="decimal"
                placeholder="0.00"
                className={cn(FORM_INPUT, 'tnum')}
              />
            )}
          </Field>
        )}
        {isSplit && (
          <div className="flex flex-col gap-[10px]">
            {shownErrors.lines && <Callout tone="danger">{shownErrors.lines}</Callout>}
            {lines.map((line, index) => {
              const n = index + 1;
              const problem = lineError(line.key);
              const varieties = varietyOptions(line.parcelId);
              return (
                <div
                  key={line.key}
                  className="flex flex-col gap-[9px] rounded-[11px] border border-divider bg-canvas p-3"
                >
                  <div className="flex items-center gap-[9px]">
                    <div className="min-w-0 flex-1">
                      <SearchSelect
                        aria-label={t('finance.expenseForm.lineParcel', { ...terms, n })}
                        options={parcelOptions}
                        value={line.parcelId}
                        onChange={(id) =>
                          updateLine(line.key, { parcelId: id, varietyId: '', rows: '' })
                        }
                        placeholder={t('finance.expenseForm.parcelPlaceholder', terms)}
                        emptyText={t('finance.expenseForm.noParcel', terms)}
                        inputClassName={LINE_INPUT}
                      />
                    </div>
                    <Input
                      aria-label={t('finance.expenseForm.lineAmount', { n })}
                      value={line.amount}
                      onChange={(event) => updateLine(line.key, { amount: event.target.value })}
                      inputMode="decimal"
                      placeholder={t('finance.expenseForm.lineAmountPlaceholder')}
                      className={cn(LINE_INPUT, 'w-[110px] flex-none tnum')}
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setLines((current) => current.filter((item) => item.key !== line.key));
                          touch();
                        }}
                        title={t('finance.expenseForm.removeLine')}
                        aria-label={t('finance.expenseForm.removeLine')}
                        className="flex size-[30px] flex-none items-center justify-center rounded-lg border border-danger-border bg-surface text-[15px] font-bold text-danger pointer-coarse:size-11"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-[9px]">
                    {varieties.length > 0 && (
                      <div className="min-w-0 flex-1">
                        <SearchSelect
                          aria-label={t('finance.expenseForm.lineVariety', { n })}
                          options={[
                            { value: '', label: t('finance.expenseForm.allVarieties') },
                            ...varieties,
                          ]}
                          value={line.varietyId}
                          onChange={(id) => updateLine(line.key, { varietyId: id })}
                          placeholder={t('finance.expenseForm.varietyPlaceholder')}
                          emptyText={t('finance.expenseForm.noVariety')}
                          inputClassName={LINE_INPUT}
                        />
                      </div>
                    )}
                    {isGroup(line.parcelId) ? (
                      <p className="min-w-0 flex-1 text-badge text-subtle">
                        {t('finance.expenseForm.groupHint', terms)}
                      </p>
                    ) : (
                      <Input
                        aria-label={t('finance.expenseForm.lineRows', { n })}
                        value={line.rows}
                        onChange={(event) => updateLine(line.key, { rows: event.target.value })}
                        placeholder={t('finance.expenseForm.rowsPlaceholder')}
                        className={cn(LINE_INPUT, 'min-w-0 flex-1')}
                      />
                    )}
                  </div>
                  {isOverAmount(line.amount) && (
                    <p className="text-badge font-semibold text-danger">
                      {t('validation.overLimit')}
                    </p>
                  )}
                  {(problem?.rowsInvalid || rangesOf(line) === null) && (
                    <p className="text-badge font-semibold text-danger">
                      {t('finance.expenseForm.rowsInvalid', terms)}
                    </p>
                  )}
                  {problem && problem.missingRows.length > 0 && (
                    <p className="text-badge font-semibold text-danger">
                      {t('finance.expenseForm.missingRows', {
                        ...terms,
                        variety: plantings.varietyName(line.varietyId),
                        // Up to eight rows, then «…» (P:15556).
                        rows:
                          problem.missingRows.slice(0, 8).join(', ') +
                          (problem.missingRows.length > 8 ? '…' : ''),
                      })}
                    </p>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => setLines((current) => [...current, newLine()])}
              className="rounded-[10px] border border-dashed border-disabled bg-surface p-[10px] text-compact font-semibold text-ink-3 hover:bg-canvas"
            >
              {t('finance.expenseForm.addLine', terms)}
            </button>
            <div className="flex items-center justify-between rounded-[10px] border border-brand-100 bg-brand-50 px-[13px] py-[10px]">
              <span className="text-label font-bold text-brand-700">
                {t('finance.expenseForm.total')}
              </span>
              <span
                className={cn(
                  'text-[14px] font-bold text-brand-700 tnum',
                  !isFresh && 'opacity-60',
                )}
                aria-busy={!isFresh}
              >
                {/* Nothing typed yet is «—», like `finMoneyStr` (P:15561). */}
                {shown?.total ? formatMoney(shown.total) : '—'}
              </span>
            </div>
          </div>
        )}

        {isShipment && (
          <ShipmentLinks
            farmId={farmId}
            ids={shipmentIds}
            shares={shown?.shipments}
            error={
              shownErrors.shipments ??
              (isLoadMissing ? t('finance.expenseForm.shipLink') : undefined)
            }
            onChange={(ids) => {
              linkShipments(ids);
              touch();
            }}
          />
        )}
        {isLot && (
          <LotLinks
            ids={lotIds}
            terms={terms}
            open={lotRows}
            openAnswered={lotsAnswered}
            shares={shown?.lots}
            isBad={isLotBad}
            error={shownErrors.lots}
            onChange={(ids) => {
              linkLots(ids);
              touch();
            }}
          />
        )}
        {/* «Lota bağla» only while nothing is linked and the farm has an open lot (P:15651). */}
        {!isLinked && lotRows && lotRows.length > 0 && (
          <Field
            label={t('finance.expenseForm.lotEntry')}
            labelNote={t('finance.expenseForm.lotEntryHint')}
            size="compact"
          >
            {(control) => (
              <Select
                {...control}
                value=""
                onChange={(event) => {
                  if (!event.target.value) return;
                  linkLots([event.target.value]);
                  touch();
                }}
                className={FORM_INPUT}
              >
                <option value="">{t('finance.expenseForm.lotAdd')}</option>
                <LotOptions rows={lotRows} ids={[]} />
              </Select>
            )}
          </Field>
        )}

        {/* `1fr 1fr` like the prototype (P:5924), not `minmax(0,1fr)`: on a phone the three segments keep their width
            and the kassa box narrows. */}
        <div className="grid grid-cols-[1fr_1fr] gap-3">
          <div>
            <span className={FORM_LABEL}>{t('finance.expenseForm.payment')}</span>
            <div className="flex gap-2">
              {payments.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={payment === item}
                  onClick={() => {
                    setPayment(item);
                    touch();
                  }}
                  className={cn(SEG, payment === item ? SEG_ON : SEG_OFF)}
                >
                  {t(`finance.expenseForm.pay.${item}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className={FORM_LABEL}>
              {t('finance.payment.kassa')}{' '}
              <span className="font-medium text-subtle">{t('finance.expenseForm.kassaHint')}</span>
            </span>
            <div className="rounded-control border border-divider bg-canvas px-3 py-[10px] text-compact font-semibold text-muted tnum">
              {t('finance.cashOp.kassaOf', {
                farm: farmName(farmId),
                amount:
                  cashBalance === undefined && !(isFresh && preview.isError)
                    ? '…'
                    : moneyText(cashBalance),
              })}
            </div>
          </div>
        </div>

        {needsAssigned && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={t('finance.cashOp.assignedBy')}
                size="compact"
                required
                error={shownErrors.assignedById}
              >
                {(control) => personPicker(personOptions, assignedById, setAssignedById, control)}
              </Field>
              {needsPayer && (
                <Field
                  label={t('finance.payment.paidBy')}
                  size="compact"
                  required
                  error={shownErrors.paidById}
                >
                  {(control) => personPicker(payerOptions, paidById, setPaidById, control, false)}
                </Field>
              )}
            </div>
            <p className="text-caption text-subtle">
              {t('finance.expenseForm.personsNote', { name: user.name })}
            </p>
          </>
        )}

        {!isLinked && (machines.data?.length ?? 0) > 0 && (
          <Field
            label={t('finance.expenseForm.machine')}
            labelNote={t('finance.expenseForm.machineHint')}
            size="compact"
            error={shownErrors.machine}
          >
            {(control) => (
              <Select
                {...control}
                value={machineId}
                onChange={(event) => {
                  if (event.target.value === NEW_MACHINE) {
                    setIsAddingMachine(true);
                    return;
                  }
                  setMachineId(event.target.value);
                  touch();
                }}
                className={FORM_INPUT}
              >
                <option value="">{t('finance.expenseForm.noMachine')}</option>
                {machines.data?.map((machine) => (
                  <option key={machine.id} value={machine.id}>
                    {`${machine.name} (${farmName(farmId)})`}
                  </option>
                ))}
                {canAddMachine && (
                  <option value={NEW_MACHINE}>{t('finance.expenseForm.newMachine')}</option>
                )}
              </Select>
            )}
          </Field>
        )}

        {overdraft && (
          <OverdraftBox overdraft={overdraft} farmId={farmId} date={date} onTopUp={onTopUp} />
        )}
        {isLate && (
          <div className="flex items-start gap-[9px] rounded-[10px] border border-warning-border bg-warning-tint px-[13px] py-[11px]">
            <CalendarX aria-hidden className="mt-0.5 size-[15px] flex-none text-warning" />
            <p className="text-compact leading-[1.55] text-warning-strong">
              {t('finance.expenseForm.late', {
                seasons: late
                  .map((season) =>
                    t('finance.expenseForm.lateSeason', {
                      product: season.productName,
                      from: formatDate(season.startOn),
                      to: formatDate(season.endOn),
                    }),
                  )
                  .join(', '),
              })}
            </p>
          </div>
        )}

        <Field
          label={t('finance.expenseForm.note')}
          labelNote={t('finance.expenseForm.noteHint')}
          size="compact"
          error={shownErrors.note ?? (isReasonLong ? t('validation.textTooLong') : undefined)}
        >
          {(control) => (
            <Input
              {...control}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                touch();
              }}
              placeholder={t('finance.expenseForm.notePlaceholder')}
              className={FORM_INPUT}
            />
          )}
        </Field>
      </form>
      {isAddingParty && (
        <PartyFormDialog
          open
          onOpenChange={setIsAddingParty}
          type="SUPPLIER"
          farmId={farmId}
          party={null}
          canDelete={false}
          onDelete={() => undefined}
          onSaved={(party) => pickParty(party.id)}
        />
      )}
      {isAddingCategory && (
        <FinCategoryFormDialog
          row={null}
          onClose={() => setIsAddingCategory(false)}
          drawer={{ kind: 'EXPENSE', farmId, onSaved: pickCategory }}
        />
      )}
      {staff.dialog}
      {isAddingMachine && (
        <Suspense fallback={null}>
          <MachineFormDialog
            farmId={farmId}
            machineClass="SELF_PROPELLED"
            onClose={() => setIsAddingMachine(false)}
            // P:11173 `mxFromXc`: the drawer's select holds the new machine once its list has it.
            onCreated={(id) =>
              void machines.refetch().then(() => {
                setMachineId(id);
                touch();
              })
            }
          />
        </Suspense>
      )}
    </Drawer>
  );
}

/** The «Texnika» select's add row (not a machine id). */
const NEW_MACHINE = '__new-machine';
