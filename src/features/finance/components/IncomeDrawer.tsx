import type { TFunction } from 'i18next';
import { CircleAlert, Plus, Scale, ShieldAlert, TriangleAlert, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { termVars, useTerm, useWriteErrorText, type TermVars } from '@/features/farm-scope';
import { isDecimal, QEPIK_PER_MANAT, QUANTITY_MAX, toScaled } from '@/features/field-work';
import { useProductName } from '@/features/land';
import {
  distinctVarietyIds,
  todayIso,
  useActiveParcels,
  usePlantingsByParcel,
  useVarietiesQuery,
} from '@/features/plantings';
import {
  FinCategoryFormDialog,
  PartyFormDialog,
  useNewStaff,
  usePartyPickerQuery,
} from '@/features/registry';
import { isApiError, isFieldRefusal, type ApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { cn } from '@/shared/lib/cn';
import {
  formatDate,
  formatKg,
  formatKgExact,
  formatMoney,
  formatNumber,
  formatWeight,
} from '@/shared/lib/format';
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
import { useCreateIncomeMutation } from '../api/useFinanceMutations';
import {
  useCashPayerOptions,
  useFinanceCategoriesQuery,
  useIncomePreviewQuery,
  useProductBalanceQuery,
  usePurchaseLotsQuery,
} from '../api/useFinanceQueries';
import { FORM_INPUT, FORM_LABEL, SEG, SEG_OFF, SEG_ON } from '../formInput';
import { useQuickParty } from '../hooks/useQuickParty';
import { isRefusal, moneyText, refusalDetail } from '../records';
import { isMoney, isOverAmount, MAX_RECORD_AMOUNT } from '../schemas';
import type {
  IncomePayment,
  IncomePreview,
  IncomePreviewRequest,
  IncomeRequest,
  SaleRequest,
  TaraIncomePending,
} from '../types';
import { isLotOk, lotStateFor, NO_LOTS, type LotState } from '../lotTake';
import { IncomeLotBlock } from './IncomeLotBlock';
import { RetroDateNote } from './MoneyFormNotes';

const PAYMENTS: IncomePayment[] = ['PAID', 'OWED', 'RETRO'];
/** Why a past due date or a PHI harvest is sold anyway (P:15378, P:15471). */
const MIN_REASON = 5;
const GRAM_PER_KG = 1000;
/** R-44: a real destination, not a stray letter (P:15456). */
const MIN_DEST = 2;
/** Reminder days when the field is empty or unreadable (P:15520). */
const DEFAULT_SHIP_DAYS = 30;
/** openapi `CreateSaleRequestDTO`: destination and product name, PHI reason, reminder days. */
const MAX_DEST = 100;
const MAX_TEXT = 200;
const MAX_SHIP_DAYS = 3650;
/** Fields only the preview can explain: on their 422 the form asks it again. */
const PREVIEW_FIELDS = new Set(['phiReason', 'advance']);
const LOT_BACKDATE = '3.8.5-lot-backdate';
const ZERO_SUM = '3.8.5-sale';
/** The sale is of its lots' season: another one named, or own lots of two seasons (422). */
const LOT_SEASON = '3.8.5-season';
/** A sort only in the farm's open purchase lots (P:15502-15515): `lot:{varietyId}` (`LotLineResponseDTO.varietyId`). */
const LOT_ONLY = 'lot:';
const lotVarietyOf = (key: string) =>
  key.startsWith(LOT_ONLY) ? key.slice(LOT_ONLY.length) : null;
/** The `sortKey` of «Digər məhsul…» (P:15336): a free name, out of the cost price. */
const OTHER_PRODUCT = 'other';
/** The «+ Yeni gəlir kateqoriyası…» option of the category select (P:15526). */
const NEW_CATEGORY = '__new-category';
/** A tara line of the sale (P:15688-15699): an empty type is the farm's first, «Qayıdır» by default. */
type TaraLine = { typeId: string; qty: string; returns: boolean };
const NEW_TARA_LINE: TaraLine = { typeId: '', qty: '', returns: true };
const MILLI = 1000;
/** A tara count in milli-units; decimals pass like the prototype and the tara receipt (P:5899). */
const taraMilli = (qty: string) => (isDecimal(qty) ? toScaled(qty, MILLI) : 0);

type Errors = Partial<
  Record<
    | 'amount'
    | 'date'
    | 'category'
    | 'party'
    | 'product'
    | 'quantity'
    | 'price'
    | 'dest'
    | 'due'
    | 'dueReason'
    | 'receivedBy'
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
  varietyId: 'product',
  quantityGram: 'quantity',
  price: 'price',
  destCountry: 'dest',
  dueDate: 'due',
  dueLateReason: 'dueReason',
  receivedById: 'receivedBy',
  note: 'note',
};
/** openapi `CreateSaleRequestDTO.note` maxLength 200 (owner Q572 a; BG6 G-26). */
const MAX_NOTE = 200;

/** The PHI warning of a harvest cut to 80 characters (P:15651); the backend sends the spray date and days (AN-383). */
const PHI_MSG_CHARS = 80;

/** A save refused for PHI (owner Q617 b): the FIFO range of the backend's 422 `details`, when it sends one. */
type PhiRefusal = { fromGram: number | null; toGram: number | null };

function parsePhiRefusal(details: unknown): PhiRefusal {
  if (typeof details !== 'object' || details === null) return { fromGram: null, toGram: null };
  const from =
    'fromGram' in details && typeof details.fromGram === 'number' ? details.fromGram : null;
  const to = 'toGram' in details && typeof details.toGram === 'number' ? details.toGram : null;
  return { fromGram: from, toGram: to };
}

function phiRefusalText(refusal: PhiRefusal, isExport: boolean, t: TFunction): string {
  return [
    t(isExport ? 'finance.incomeForm.phiExport' : 'finance.incomeForm.phiLocal'),
    refusal.fromGram !== null && refusal.toGram !== null
      ? t('finance.incomeForm.phiRefusalRange', {
          from: formatKg(refusal.fromGram),
          to: formatKg(refusal.toGram),
        })
      : t('finance.incomeForm.phiRefusalPlain'),
    t(isExport ? 'finance.incomeForm.phiTailExport' : 'finance.incomeForm.phiTailLocal'),
  ].join('');
}

/** The amber PHI text (P:15651): every figure and batch is the backend's. */
function phiText(
  phi: NonNullable<IncomePreview['phi']>,
  isExport: boolean,
  term: TermVars,
  t: TFunction,
) {
  const entries = phi.entries
    .slice(0, 3)
    .map((entry) => {
      const head = {
        docNo: entry.docNo,
        date: formatDate(entry.businessDate),
        from: formatKg(entry.fromGram),
        to: formatKg(entry.toGram),
      };
      // Owner Q715 a: the field-work PHI warning (P:15047) when both values came, else the short text.
      return entry.sprayedOn !== null && entry.phiDays !== null
        ? t('finance.incomeForm.phiEntryWarn', {
            ...head,
            warn: t('fieldWork.phi.warn', {
              ...term,
              name: entry.materialName,
              sprayed: formatDate(entry.sprayedOn),
              days: entry.phiDays,
              safe: formatDate(entry.safeFrom),
            }).slice(0, PHI_MSG_CHARS),
          })
        : t('finance.incomeForm.phiEntry', {
            ...head,
            material: entry.materialName,
            safeFrom: formatDate(entry.safeFrom),
          });
    })
    .join(' | ');
  const more = phi.entries.length > 3 ? ` +${String(phi.entries.length - 3)}` : '';
  return [
    t(isExport ? 'finance.incomeForm.phiExport' : 'finance.incomeForm.phiLocal'),
    t('finance.incomeForm.phiText', {
      from: formatKg(phi.fromGram),
      to: formatKg(phi.toGram),
      variety: phi.varietyName,
      entries: `${entries}${more}`,
    }),
    t(isExport ? 'finance.incomeForm.phiTailExport' : 'finance.incomeForm.phiTailLocal'),
  ].join('');
}

/**
 * F1 «Yeni gəlir» (FINANCE_SPEC 3.1, P:5664-5832, logic P:15340-15500): a product sale or income without a product, paid,
 * on credit (due date, beh) or an old record. The amount, the stock line, the PHI gate and the due and beh checks are
 * the backend's preview (AN-96, AN-122); the lot block «Lotdan götür» is R-43 (AN-111); the tara block's types,
 * balances too (AN-90), the save writes its receipts and no expense (owner Q453 b).
 */
export function IncomeDrawer({
  activeFarmId,
  tara,
  onClose,
}: {
  /** The orchard picked in the header: a write needs one («Bütün bağlar» is view only, OQ-2 c). */
  activeFarmId: string;
  /**
   * A pending «qaldı» tara receipt (P:11663-11670): «Xidmət / Digər gəlir» with the value, the party and the note; the
   * save writes the receipt with the income (P:15713-15725), closing without a save writes neither (P:8486-8490).
   */
  tara?: TaraIncomePending | undefined;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const user = useCurrentUser();
  const save = useCreateIncomeMutation();
  const retryKey = useRetryKey();
  const [isSale, setIsSale] = useState(!tara);
  const [farmId, setFarmId] = useState(tara?.farmId ?? activeFarmId);
  // The form orchard's term (owner Q128): the PHI warning names it.
  const term = termVars(useTerm(farmId));
  // The tara income opens without a date, like the prototype (owner Q92 a).
  const [date, setDate] = useState(tara ? '' : todayIso());
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState(tara ? String(tara.amount / QEPIK_PER_MANAT) : '');
  const [productKey, setProductKey] = useState('');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [isExport, setIsExport] = useState(false);
  const [partyId, setPartyId] = useState(tara?.party?.id ?? '');
  const [destCountry, setDestCountry] = useState('');
  const [destMarket, setDestMarket] = useState('');
  const [payment, setPayment] = useState<IncomePayment>('PAID');
  const [shipDays, setShipDays] = useState('30');
  const [isShipDaysSet, setIsShipDaysSet] = useState(false);
  const [dueDate, setDueDate] = useState('');
  const [dueReason, setDueReason] = useState('');
  const [advance, setAdvance] = useState('');
  const [receivedById, setReceivedById] = useState('');
  const [phiReason, setPhiReason] = useState('');
  // Owner Q617 b (OC3): a sale refused for PHI the preview did not show (422 `phiReason`) opens the PHI box from
  // `details` so the sale can be re-sent.
  const [phiRefusal, setPhiRefusal] = useState<PhiRefusal | null>(null);
  const [note, setNote] = useState(tara?.note ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [isAddingParty, setIsAddingParty] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [lots, setLots] = useState<LotState>(NO_LOTS);
  const [isTaraOn, setIsTaraOn] = useState(false);
  const [taraLines, setTaraLines] = useState<TaraLine[]>([]);

  const categories = useFinanceCategoriesQuery(farmId, 'OTHER_INCOME');
  const customers = usePartyPickerQuery(farmId, 'CUSTOMER');
  // R-53 «in» (P:15428, AN-116): the farm's cash list, who may take money into the kassa.
  const receiverOptions = useCashPayerOptions(farmId, 'IN');
  const staff = useNewStaff();
  const parcels = useActiveParcels(farmId);
  const plantings = usePlantingsByParcel(farmId);
  const balance = useProductBalanceQuery(farmId);
  const purchaseLots = usePurchaseLotsQuery(farmId);
  const productNameOf = useProductName(farmId);
  const touch = () => setErrors({});
  const pickParty = (id: string) => {
    setPartyId(id);
    touch();
  };
  const quickCustomer = useQuickParty(farmId, 'CUSTOMER', pickParty);

  const isOtherProduct = productKey === OTHER_PRODUCT;
  // A purchase lot's sort is a sort of the farm's catalogue (openapi `LotLineDTO.varietyId`): the sale names it by id.
  const lotVarietyId = lotVarietyOf(productKey);
  const catalogue = useVarietiesQuery(farmId);
  const varietyNameOf = (id: string) => catalogue.data?.find((item) => item.id === id)?.name ?? '—';
  const isOwed = payment === 'OWED';
  const gram = isMoney(quantity) ? toScaled(quantity, GRAM_PER_KG) : 0;
  const pricePerKg = isMoney(price) ? toScaled(price, QEPIK_PER_MANAT) : 0;
  const otherAmount = isMoney(amount) ? toScaled(amount, QEPIK_PER_MANAT) : 0;
  const advanceAmount = isOwed && isMoney(advance) ? toScaled(advance, QEPIK_PER_MANAT) : 0;
  // An unreadable beh must not pass as no beh: the sale would book the whole debt while the customer has paid part.
  const isAdvanceInvalid =
    isOwed && advance.trim() !== '' && (!isMoney(advance) || isOverAmount(advance));
  const isQuantityOver = gram > QUANTITY_MAX;
  // Any decimals: the lot lines take kq as typed (P:5826, a plain number input).
  const lineGram = (qty: string) => (isDecimal(qty) ? toScaled(qty, GRAM_PER_KG) : 0);
  // The last lot block the backend answered for this sort (its own query state is below; this one decides the body).
  const [lastLots, setLastLots] = useState<IncomePreview['lots']>(null);
  const lotState = lotStateFor(lastLots, lots, gram);
  // The farm's tara types from the last answer for this farm; a line without one of them shows the first (P:15698).
  const [lastTara, setLastTara] = useState<IncomePreview['tara']>(null);
  const taraTypes = lastTara?.types ?? [];
  const shownTara = taraLines.map((line) => ({
    ...line,
    typeId: taraTypes.some((type) => type.id === line.typeId)
      ? line.typeId
      : (taraTypes[0]?.id ?? ''),
  }));
  const saleFields: Partial<IncomePreviewRequest> = isSale
    ? {
        ...(productKey && !isOtherProduct ? { varietyId: lotVarietyId ?? productKey } : {}),
        ...(isOtherProduct && productName.trim() ? { productName: productName.trim() } : {}),
        quantityGram: gram,
        price: pricePerKg,
        isExport,
        // The lines with a lot, in order: the backend answers each (R-43).
        ...(lotState.isOn
          ? {
              lotTake: lotState.lines
                .filter((line) => line.lotId)
                .map((line) => ({ lotId: line.lotId, quantityGram: lineGram(line.qty) })),
            }
          : {}),
        ...(lotState.source ? { lotSource: lotState.source } : {}),
        ...(isTaraOn
          ? {
              // A farm without a type has nothing to ask about: an empty type is a 422.
              taraLines: shownTara
                .filter((line) => line.typeId !== '')
                .map((line) => ({
                  typeId: line.typeId,
                  quantityMilli: taraMilli(line.qty),
                  returns: line.returns,
                })),
            }
          : {}),
      }
    : { amount: otherAmount };
  const previewBody: IncomePreviewRequest | null =
    farmId && date
      ? {
          farmId,
          businessDate: date,
          payment,
          ...saleFields,
          ...(isOwed && dueDate ? { dueDate } : {}),
          ...(advanceAmount > 0 ? { advance: advanceAmount } : {}),
        }
      : null;
  const { debounced, isCurrent } = useDebouncedBody(previewBody);
  const preview = useIncomePreviewQuery(debounced);
  const isFresh = isFreshAnswer(preview, isCurrent);
  const figures = isFresh ? preview.data : undefined;
  // Refused (4xx): the reason shows and the save stays shut.
  const refusal = isFresh && isRefusal(preview.error) ? preview.error : null;
  // No answer (a server error, no connection) is no figure: «—», and the save goes, the backend decides (D-j1).
  const isPreviewMissing = isFresh && preview.isError && refusal === null;
  // The last answer stays while a figure is retyped, but another farm's balance never shows under this name.
  const shown = debounced?.farmId === farmId ? preview.data : undefined;
  // Kept for the next render's body (React's «information from previous renders»): a lot-only sort's first line.
  const blockLots = shown?.lots ?? null;
  if (blockLots !== lastLots) setLastLots(blockLots);
  const answeredTara = shown?.tara ?? null;
  // A failed answer for this farm keeps the last answered types (gate BG5 G-31): the lines stay, their figures «—».
  const isFailedHere = isFresh && preview.isError && debounced?.farmId === farmId;
  if (answeredTara !== lastTara && !isFailedHere) setLastTara(answeredTara);
  const stock = shown?.stock ?? null;
  const phi = shown?.phi ?? null;
  const needsPhi = phi !== null || phiRefusal !== null;
  const dueLateDays = shown?.dueLateDays ?? null;
  // Owner Q600 a: a due day already past (sale day <= due < today) asks the reason from the dates as typed, also without
  // the preview (BE sale.service.ts:319); the days are the preview's. A backend refusal on it shows the field too.
  const isDueLate =
    isOwed &&
    ((dueDate !== '' && dueDate >= date && dueDate < todayIso()) ||
      dueLateDays !== null ||
      errors.dueReason !== undefined);

  const needsReceiver = payment === 'PAID' || advanceAmount > 0;
  const isReady =
    farmId !== '' &&
    date !== '' &&
    partyId !== '' &&
    (isSale
      ? (isOtherProduct ? productName.trim() !== '' : productKey !== '') &&
        gram > 0 &&
        !isQuantityOver &&
        pricePerKg > 0 &&
        !isOverAmount(price) &&
        (!isExport || destCountry.trim().length >= MIN_DEST)
      : categoryId !== '' && otherAmount > 0 && !isOverAmount(amount)) &&
    (!isOwed || dueDate !== '') &&
    !isAdvanceInvalid &&
    (!needsReceiver || receivedById !== '');
  const isNoteLong = note.trim().length > MAX_NOTE;
  // As it is sent: an empty or unreadable field is the default.
  const shipReminderDays = Math.max(
    1,
    Math.round(Number(shipDays.replace(',', '.')) || DEFAULT_SHIP_DAYS),
  );
  const isShipDaysLong = isShipDaysSet && shipReminderDays > MAX_SHIP_DAYS;
  const canSave =
    isReady &&
    refusal === null &&
    !isNoteLong &&
    !(isSale && isShipDaysLong) &&
    (!isDueLate || dueReason.trim().length >= MIN_REASON) &&
    ((isPreviewMissing && (!isSale || !needsPhi || phiReason.trim().length >= MIN_REASON)) ||
      (figures !== undefined &&
        !figures.dueBeforeSale &&
        !figures.advanceOver &&
        (!isSale || !needsPhi || phiReason.trim().length >= MIN_REASON) &&
        (!isSale || isLotOk(figures.lots, lotState, lineGram)) &&
        // Tara (`giTaraOk2` P:15565): off, or every line a type and a count the backend finds within the farm balance.
        (!isSale ||
          !isTaraOn ||
          (shownTara.length > 0 &&
            shownTara.every(
              (line, index) =>
                line.typeId !== '' &&
                taraMilli(line.qty) > 0 &&
                figures.tara?.lines[index]?.isOver === false,
            ))))) &&
    !save.isPending;

  const toOptions = (people: { id: string; name: string }[]) =>
    people.map((person) => ({ value: person.id, label: person.name }));
  const customerOptions = toOptions(customers.data ?? []);
  // The tara party stays offered on its farm, also when it is no customer (P:11667).
  const taraParty = tara?.party;
  if (
    taraParty &&
    farmId === tara.farmId &&
    !customerOptions.some((o) => o.value === taraParty.id)
  ) {
    customerOptions.push({ value: taraParty.id, label: taraParty.name });
  }
  const varieties = [
    ...new Map(
      parcels.parcels.flatMap((parcel) =>
        distinctVarietyIds(plantings.plantingsOf(parcel.id)).map((id) => [
          id,
          {
            id,
            name: plantings.varietyName(id),
            product: productNameOf(parcel.productId, parcel.productName),
          },
        ]),
      ),
    ).values(),
  ].toSorted((a, b) => a.name.localeCompare(b.name, 'az'));
  const productOptions: { value: string; label: string }[] = [
    ...varieties.map(({ id, name, product }) => {
      // The season's product balance by variety id (owner Q565 re-decided a).
      const line = balance.data?.find((row) => row.farmId === farmId && row.varietyId === id);
      return {
        value: id,
        label: [
          t('finance.incomeForm.productOption', { variety: name, product }),
          line && line.harvestGram > 0
            ? t('finance.incomeForm.productStock', {
                harvested: formatKg(line.harvestGram),
                left: formatKg(Math.max(0, line.balanceGram)),
              })
            : '',
        ].join(''),
      };
    }),
    // Sorts of the farm's open purchase lots not grown there (P:15502-15515), by id, sorted with the rest by label.
    ...[
      ...new Map(
        (purchaseLots.data ?? [])
          .filter((lot) => lot.farmId === farmId && lot.status !== 'CLOSED')
          .flatMap((lot) =>
            lot.lines
              .filter((line) => !varieties.some((item) => item.id === line.varietyId))
              .map((line) => [
                line.varietyId,
                {
                  value: `${LOT_ONLY}${line.varietyId}`,
                  label: t('finance.incomeForm.productLotOnly', {
                    variety: varietyNameOf(line.varietyId),
                    product: productNameOf(lot.productId),
                  }),
                },
              ]),
          ),
      ).values(),
    ],
  ].toSorted((a, b) => a.label.localeCompare(b.label, 'az'));
  productOptions.push({ value: OTHER_PRODUCT, label: t('finance.incomeForm.productOther') });
  // A failed read says nothing about the plantings: an «empty farm» warning would be a wrong claim.
  const hasNoPlanting =
    !parcels.isPending &&
    !plantings.isPending &&
    !parcels.isError &&
    plantings.error === null &&
    varieties.length === 0;
  // First match (P:15664-15668): the free name stays after a switch to «Xidmət / Digər gəlir», as its product is kept.
  const journal = isSale ? (shown?.journal ?? null) : null;
  const warning = hasNoPlanting
    ? t('finance.incomeForm.warnNoPlanting')
    : isOtherProduct
      ? t('finance.incomeForm.warnOtherProduct')
      : journal
        ? t('finance.incomeForm.warnJournal', {
            harvested: formatWeight(journal.harvestedGram),
            sold: formatWeight(journal.soldGram),
          })
        : null;

  /** The field a refusal of the preview or the save blames, with its text; null = none on this form. */
  const fieldRefusal = (error: unknown): { field: keyof Errors; text: string } | null => {
    if (!isFieldRefusal(error)) return null;
    // A day to come names no field on a sale and other income.
    if (error.rule === '3.0.9-3')
      return { field: 'date', text: t('finance.payment.errors.futureDate') };
    // A sort sold only from its lot, before the lot was bought (BE sale.service.ts:285); a line's lot blames `lotTakes`.
    if (error.rule === LOT_BACKDATE && error.field === 'businessDate')
      return { field: 'date', text: lotBackdateText(error) };
    const field = error.field ? FORM_FIELD[error.field] : undefined;
    if (!field) return null;
    const text =
      error.rule === 'R-53'
        ? t('finance.incomeForm.errors.noCashPermission')
        : error.rule === ZERO_SUM && field === 'quantity'
          ? // The same rule for a sum below one qəpik and one past the limit (BE sale-figures.helper.ts:29).
            t(
              gram * pricePerKg > MAX_RECORD_AMOUNT * GRAM_PER_KG
                ? 'validation.overLimit'
                : 'finance.incomeForm.errors.zeroSum',
            )
          : field === 'category'
            ? t('finance.incomeForm.errors.category')
            : field === 'party'
              ? t('finance.incomeForm.errors.party')
              : field === 'dest'
                ? t('finance.incomeForm.destNeeded')
                : field === 'due'
                  ? t('finance.incomeForm.dueBeforeSale')
                  : field === 'dueReason'
                    ? t('finance.incomeForm.errors.dueReason')
                    : field === 'note'
                      ? t(isNoteLong ? 'validation.textTooLong' : 'validation.textRefused')
                      : t('validation.required');
    return { field, text };
  };
  const lotBackdateText = (error: ApiError) => {
    const on = refusalDetail(error, 'lotOn');
    return t('finance.incomeForm.errors.lotBackdate', { date: on === null ? '—' : formatDate(on) });
  };
  /** Why the backend refused the lots taken. */
  const lotTakesText = (error: ApiError) =>
    error.rule === LOT_BACKDATE
      ? lotBackdateText(error)
      : t(
          error.rule === LOT_SEASON
            ? 'finance.incomeForm.errors.lotSeason'
            : 'finance.incomeForm.errors.lotTakes',
        );
  const refusedField = refusal && fieldRefusal(refusal);
  const shownErrors: Errors = {
    ...(refusedField ? { [refusedField.field]: refusedField.text } : {}),
    ...errors,
  };

  const handleError = (error: Error) => {
    // The farm balance moved meanwhile (R-54): the fresh answer marks the line, the lines stay.
    if (isApiError(error) && error.field === 'taraLines') {
      void preview.refetch();
      toast.error(t('finance.incomeForm.taraRefused'));
      return;
    }
    if (
      isApiError(error) &&
      error.status === 422 &&
      (error.field === 'phiReason' || error.rule === 'R-30') &&
      (isPreviewMissing || phi === null)
    ) {
      if (!isPreviewMissing) void preview.refetch();
      setPhiRefusal(parsePhiRefusal(error.details));
      return;
    }
    // A lot was sold or bought meanwhile: the reason in words, the fresh rests beside it.
    if (isApiError(error) && (error.field === 'lotTakes' || error.rule === LOT_SEASON)) {
      void preview.refetch();
      toast.error(lotTakesText(error));
      return;
    }
    if (isApiError(error) && error.field === 'taraMove') {
      toast.error(t('finance.incomeForm.errors.taraMove'));
      return;
    }
    if (isApiError(error) && error.field && PREVIEW_FIELDS.has(error.field) && !isPreviewMissing) {
      // The form was answered for an older state (another sale moved the batches): show the fresh gate.
      void preview.refetch();
      return;
    }
    const refused = fieldRefusal(error);
    if (refused) {
      setErrors({ [refused.field]: refused.text });
      return;
    }
    toast.error(writeErrorText(error));
  };

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  // Owner Q717 a: a form changed from its start values (a tara prefill included, Q722 a) asks first.
  const dirty = useChanged(
    isSale,
    farmId,
    date,
    categoryId,
    amount.trim(),
    productKey,
    productName.trim(),
    quantity.trim(),
    price.trim(),
    isExport,
    partyId,
    destCountry.trim(),
    destMarket.trim(),
    payment,
    shipDays.trim(),
    isShipDaysSet,
    dueDate,
    dueReason.trim(),
    advance.trim(),
    receivedById,
    phiReason.trim(),
    note.trim(),
    lots,
    isTaraOn,
    taraLines,
  );
  // Closed without a save, by any way out (Escape, outside click, ×, «Ləğv et», the ask's «Bəli, bağla»): a pending
  // tara receipt is dropped with its notice (P:8486-8490).
  const cancel = () => {
    if (tara) toast.success(t('finance.incomeForm.taraDropped'));
    onClose();
  };
  /** openapi `CreateSaleRequestDTO` and the keys kept inside the sale (owner Q563 b BR-67, Q564 b BR-53). */
  const saleBody = (): Omit<SaleRequest, 'clientUuid'> => ({
    farmId,
    businessDate: date,
    payment,
    partyId,
    // A lot-only sort is named by its catalogue id (the lot line's `varietyId`), a grown one by the picked id.
    ...(productKey && !isOtherProduct ? { varietyId: lotVarietyId ?? productKey } : {}),
    ...(isOtherProduct && productName.trim() ? { productName: productName.trim() } : {}),
    quantityGram: gram,
    price: pricePerKg,
    saleType: isExport ? 'EXPORT' : 'LOCAL',
    ...(isExport
      ? {
          destCountry: destCountry.trim(),
          ...(destMarket.trim() ? { destMarket: destMarket.trim() } : {}),
        }
      : {}),
    ...(isOwed && dueDate ? { dueDate } : {}),
    ...(isDueLate ? { dueLateReason: dueReason.trim() } : {}),
    ...(needsPhi ? { phiReason: phiReason.trim() } : {}),
    // Cash in names its receiver (R-26); on credit the beh's receiver goes with the beh.
    ...(payment === 'PAID' ? { receivedById } : {}),
    ...(advanceAmount > 0 ? { advance: { amount: advanceAmount, receivedById } } : {}),
    ...(note.trim() ? { note: note.trim() } : {}),
    // «Öz yığımı» takes nothing from the lots; «Lotdan» the lines with a lot (R-43).
    ...(lotState.isOn
      ? {
          lotTakes: lotState.lines
            .filter((line) => line.lotId)
            .map((line) => ({ lotId: line.lotId, quantityGram: lineGram(line.qty) })),
        }
      : {}),
    // Only a reminder the user set (Q614 default b, BG6 G-27; as Q594 b).
    ...(isShipDaysSet ? { shipReminderDays } : {}),
    ...(isTaraOn
      ? {
          taraLines: shownTara.map((line) => ({
            typeId: line.typeId,
            quantityMilli: taraMilli(line.qty),
            returns: line.returns,
          })),
        }
      : {}),
  });
  const submit = () => {
    if (!canSave || !previewBody) return;
    const content: Omit<SaleRequest, 'clientUuid'> | Omit<IncomeRequest, 'clientUuid'> = isSale
      ? saleBody()
      : {
          ...previewBody,
          categoryId,
          amount: otherAmount,
          partyId,
          ...(isDueLate ? { dueLateReason: dueReason.trim() } : {}),
          ...(needsReceiver ? { receivedById } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(tara ? { taraMove: tara.move } : {}),
        };
    // The key is of what was typed. A sale that was written but whose answer was lost changes the next preview: other
    // automatic lot rows, a PHI or late reason asked. The repeat is still the same sale.
    const clientUuid = retryKey({
      ...content,
      phiReason: undefined,
      dueLateReason: undefined,
      lotTakes: isSale ? lots : undefined,
      taraLines: isSale && isTaraOn ? taraLines : undefined,
    });
    return save.mutateAsync(
      { ...content, clientUuid },
      {
        onSuccess: (record) => {
          toast.success(
            tara
              ? t('finance.incomeForm.taraSaved')
              : t('finance.incomeForm.saved', { docNo: record.docNo }),
          );
          onClose();
        },
        onError: handleError,
      },
    );
  };

  const money = (value: number | null | undefined) =>
    value === null || value === undefined || value <= 0 ? '—' : formatMoney(value);
  const signed = (value: number) => `${value < 0 ? '−' : ''}${formatKg(Math.abs(value))}`;

  const phiBox = needsPhi && (
    <div className="flex flex-col gap-[9px] rounded-[10px] border border-warning-ring bg-warning-tint px-[14px] py-3">
      <div className="flex items-start gap-2">
        <ShieldAlert aria-hidden className="mt-px size-4 flex-none text-warning" />
        <p className="text-label leading-[1.55] text-warning-strong">
          {phi
            ? phiText(phi, isExport, term, t)
            : phiRefusal
              ? phiRefusalText(phiRefusal, isExport, t)
              : null}
        </p>
      </div>
      <Input
        aria-label={t('finance.incomeForm.phiReason')}
        maxLength={MAX_TEXT}
        value={phiReason}
        onChange={(event) => setPhiReason(event.target.value)}
        placeholder={t('finance.incomeForm.phiReason')}
        className={cn(FORM_INPUT, 'min-h-11 border-warning-border')}
      />
    </div>
  );

  return (
    <Drawer
      open
      onOpenChange={(open) => !open && cancel()}
      dirty={dirty}
      // A pending save keeps the drawer: its answer (toast, field errors) needs it mounted.
      busy={inFlight.pending || quickCustomer.isPending}
      width="wide"
      title={t('finance.incomeForm.title')}
      description={t('finance.incomeForm.subtitle')}
      footer={
        <>
          <DialogClose asChild>
            <Button
              variant="secondary"
              size="lg"
              disabled={inFlight.pending || quickCustomer.isPending}
            >
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="finance-income"
            size="lg"
            // The amount and the checks are the backend's answer for this form: the save waits for it.
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t('finance.incomeForm.save')}
          </Button>
        </>
      }
    >
      <form
        id="finance-income"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-[15px] md:gap-[19px]"
      >
        {refusal && !refusedField && (
          <Callout tone="danger">
            {refusal.rule === LOT_SEASON ? lotTakesText(refusal) : writeErrorText(refusal)}
          </Callout>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('finance.expenseForm.farm')} size="compact">
            {(control) => (
              <Select
                {...control}
                value={farmId}
                // A customer being added belongs to this farm: the farm waits for it.
                disabled={quickCustomer.isPending}
                onChange={(event) => {
                  // Another farm, other registers: what was picked for the old one is asked again.
                  setFarmId(event.target.value);
                  setCategoryId('');
                  setProductKey('');
                  setProductName('');
                  setPhiReason('');
                  setPhiRefusal(null);
                  setLots(NO_LOTS);
                  // Tara types are per farm (P:15563): the lines start again with the new farm's first type.
                  setTaraLines(isTaraOn ? [NEW_TARA_LINE] : []);
                  setPartyId('');
                  setReceivedById('');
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
                    setPhiRefusal(null);
                    touch();
                  }}
                  className={FORM_INPUT}
                />
                <RetroDateNote date={date} />
              </div>
            )}
          </Field>
        </div>

        <div>
          <span className={FORM_LABEL}>{t('finance.incomeForm.kind')}</span>
          <div className="flex gap-2">
            {[true, false].map((sale) => (
              <button
                key={String(sale)}
                type="button"
                aria-pressed={isSale === sale}
                onClick={() => {
                  setIsSale(sale);
                  setPhiRefusal(null);
                  touch();
                }}
                className={cn(SEG, isSale === sale ? SEG_ON : SEG_OFF)}
              >
                {t(sale ? 'finance.incomeForm.kindSale' : 'finance.incomeForm.kindOther')}
              </button>
            ))}
          </div>
        </div>

        {!isSale && (
          <div className="grid grid-cols-2 gap-3">
            <Field
              label={t('finance.expenseForm.category')}
              size="compact"
              required
              error={shownErrors.category}
            >
              {(control) => (
                <Select
                  {...control}
                  value={categoryId}
                  onChange={(event) => {
                    // The last option opens the registry's `fincat` form, Tip fixed to Gəlir (P:15526; Q267 a).
                    if (event.target.value === NEW_CATEGORY) {
                      setIsAddingCategory(true);
                      return;
                    }
                    setCategoryId(event.target.value);
                    touch();
                  }}
                  className={FORM_INPUT}
                >
                  <option value="">{t('finance.incomeForm.categoryPick')}</option>
                  {categories.data?.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                  <option value={NEW_CATEGORY}>{t('finance.incomeForm.categoryAdd')}</option>
                </Select>
              )}
            </Field>
            <Field
              label={t('finance.expenseForm.amount')}
              size="compact"
              required
              error={isOverAmount(amount) ? t('validation.overLimit') : shownErrors.amount}
            >
              {(control) => (
                <Input
                  {...control}
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    touch();
                  }}
                  inputMode="decimal"
                  placeholder="0.00"
                  className={cn(FORM_INPUT, 'tnum')}
                />
              )}
            </Field>
          </div>
        )}

        {isSale && (
          <>
            <Field
              label={t('finance.incomeForm.product')}
              labelNote={t('finance.incomeForm.productHint')}
              size="compact"
              required
              error={shownErrors.product}
            >
              {(control) => (
                <div>
                  <SearchSelect
                    {...control}
                    options={productOptions}
                    value={productKey}
                    onChange={(id) => {
                      setProductKey(id);
                      // The reason is for that batch, not for the next product's; the lots are the sort's (P:15674-15675).
                      setPhiReason('');
                      setPhiRefusal(null);
                      setLots(NO_LOTS);
                      touch();
                    }}
                    placeholder={t('finance.incomeForm.productPlaceholder')}
                    emptyText={t('finance.incomeForm.noProduct')}
                    inputClassName="px-3 py-[10px]"
                  />
                  {isOtherProduct && (
                    <Input
                      aria-label={t('finance.incomeForm.productNamePlaceholder')}
                      maxLength={MAX_TEXT}
                      value={productName}
                      onChange={(event) => setProductName(event.target.value)}
                      placeholder={t('finance.incomeForm.productNamePlaceholder')}
                      className={cn(FORM_INPUT, 'mt-2')}
                    />
                  )}
                </div>
              )}
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field
                label={t('finance.incomeForm.quantity')}
                size="compact"
                required
                error={isQuantityOver ? t('validation.overLimit') : shownErrors.quantity}
              >
                {(control) => (
                  <Input
                    {...control}
                    value={quantity}
                    onChange={(event) => {
                      setQuantity(event.target.value);
                      setPhiRefusal(null);
                      touch();
                    }}
                    inputMode="decimal"
                    placeholder="0"
                    className={cn(FORM_INPUT, 'tnum')}
                  />
                )}
              </Field>
              <Field
                label={t('finance.incomeForm.price')}
                size="compact"
                required
                error={isOverAmount(price) ? t('validation.overLimit') : shownErrors.price}
              >
                {(control) => (
                  <Input
                    {...control}
                    value={price}
                    onChange={(event) => {
                      setPrice(event.target.value);
                      touch();
                    }}
                    inputMode="decimal"
                    placeholder="0.00"
                    className={cn(FORM_INPUT, 'tnum')}
                  />
                )}
              </Field>
              <div>
                <span className={FORM_LABEL}>{t('finance.incomeForm.amount')}</span>
                <div
                  className={cn(
                    'rounded-control border border-brand-100 bg-brand-50 px-3 py-[10px] text-control font-bold text-brand-700 tnum',
                    !isFresh && 'opacity-60',
                  )}
                  aria-busy={!isFresh}
                >
                  {money(shown?.amount)}
                </div>
              </div>
            </div>
          </>
        )}

        {isSale && stock && (
          <div className="flex items-start gap-2 rounded-control border border-border bg-canvas px-3 py-[9px]">
            <Scale aria-hidden className="mt-px size-3.5 flex-none text-muted" />
            <div className="min-w-0">
              <div className="text-label font-semibold text-ink-3">
                {t('finance.incomeForm.stock', {
                  harvested: formatKg(stock.harvestedGram),
                  sold: formatKg(stock.soldGram),
                  left: signed(stock.remainingGram),
                })}
                {stock.inLotsGram > 0 &&
                  t('finance.incomeForm.stockLots', {
                    // The lot rest as it is (797,5): the free part is rounded (P:15578, P:15621).
                    inLots: formatKgExact(stock.inLotsGram),
                    free: formatKg(stock.freeGram),
                  })}
              </div>
              {(stock.overGram > 0 || stock.nonLotOverGram > 0 || stock.withLotsOverGram > 0) && (
                <div className="mt-1 text-label leading-[1.45] font-semibold text-warning">
                  {stock.overGram > 0
                    ? t('finance.incomeForm.stockOver', {
                        quantity: formatKg(gram),
                        over: formatKg(stock.overGram),
                      })
                    : stock.nonLotOverGram > 0
                      ? t('finance.incomeForm.stockOverNonLot', {
                          quantity: formatKg(stock.nonLotGram),
                          over: formatKg(stock.nonLotOverGram),
                        })
                      : t('finance.incomeForm.stockOverWithLots', {
                          over: formatKg(stock.withLotsOverGram),
                          left: signed(stock.remainingGram),
                        })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* The PHI box sits between the lot hint and the choice / lot box (P:5790-5809). */}
        {isSale && blockLots ? (
          <IncomeLotBlock
            lots={blockLots}
            varietyName={varietyNameOf(lotVarietyId ?? productKey)}
            saleGram={gram}
            lineGram={lineGram}
            state={lotState}
            onChange={(next) => {
              setLots(next);
              setPhiRefusal(null);
            }}
          >
            {needsPhi && phiBox}
          </IncomeLotBlock>
        ) : (
          isSale && needsPhi && phiBox
        )}

        <div className="grid grid-cols-2 gap-3">
          {isSale && (
            <div>
              <span className={FORM_LABEL}>{t('finance.incomeForm.channel')}</span>
              <div className="grid grid-cols-2 gap-1.5">
                {[false, true].map((exported) => (
                  <button
                    key={String(exported)}
                    type="button"
                    aria-pressed={isExport === exported}
                    onClick={() => {
                      setIsExport(exported);
                      touch();
                    }}
                    // `_giSeg2` (P:15634): 13px, radius 9, no padding, off text #475569.
                    className={cn(
                      'min-h-[42px] flex-1 rounded-control border p-0 text-center text-body font-semibold',
                      isExport === exported ? SEG_ON : 'border-border bg-surface text-ink-3',
                    )}
                  >
                    {t(`finance.income.channel.${exported ? 'EXPORT' : 'LOCAL'}`)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Field
            label={t('finance.incomeForm.customer')}
            labelNote={t('finance.incomeForm.customerHint')}
            size="compact"
            required
            error={shownErrors.party}
          >
            {(control) => (
              <SearchSelect
                {...control}
                options={customerOptions}
                value={partyId}
                onChange={pickParty}
                placeholder={t('finance.incomeForm.customerPlaceholder')}
                emptyText={t('finance.incomeForm.noCustomer')}
                add={{
                  fullLabel: t('finance.incomeForm.addCustomer'),
                  onFull: () => setIsAddingParty(true),
                  quickLabel: (name) => t('finance.incomeForm.quickCustomer', { name }),
                  onQuick: quickCustomer.add,
                }}
                loading={quickCustomer.isPending}
                inputClassName="px-3 py-[10px]"
              />
            )}
          </Field>
        </div>

        {isSale && isExport && (
          <div className="grid grid-cols-2 gap-3">
            <Field
              label={t('finance.incomeForm.dest')}
              size="compact"
              required
              error={shownErrors.dest}
            >
              {(control) => (
                <div>
                  <Input
                    {...control}
                    maxLength={MAX_DEST}
                    value={destCountry}
                    onChange={(event) => {
                      setDestCountry(event.target.value);
                      touch();
                    }}
                    placeholder={t('finance.incomeForm.destPlaceholder')}
                    className={FORM_INPUT}
                  />
                  {destCountry.trim().length < MIN_DEST && !shownErrors.dest && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-danger">
                      <CircleAlert aria-hidden className="size-3 flex-none" />
                      {t('finance.incomeForm.destNeeded')}
                    </p>
                  )}
                </div>
              )}
            </Field>
            <Field
              label={t('finance.incomeForm.market')}
              labelNote={t('finance.incomeForm.marketHint')}
              size="compact"
            >
              {(control) => (
                <Input
                  {...control}
                  maxLength={MAX_DEST}
                  value={destMarket}
                  onChange={(event) => setDestMarket(event.target.value)}
                  placeholder={t('finance.incomeForm.marketPlaceholder')}
                  className={FORM_INPUT}
                />
              )}
            </Field>
          </div>
        )}

        <div className="grid grid-cols-[1fr_1fr] gap-3">
          <div>
            <span className={FORM_LABEL}>{t('finance.expenseForm.payment')}</span>
            <div className="flex gap-2">
              {PAYMENTS.map((item) => (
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
                  {t(`finance.incomeForm.pay.${item}`)}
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
                farm: user.farms.find((farm) => farm.id === farmId)?.name ?? '',
                amount: shown ? moneyText(shown.cashBalance) : isFailedHere ? '—' : '…',
              })}
            </div>
          </div>
        </div>

        {isSale && (
          <Field
            label={t('finance.incomeForm.shipDays')}
            labelNote={t('finance.incomeForm.shipDaysHint')}
            size="compact"
            error={isShipDaysLong ? t('finance.shipments.card.reminderMin') : undefined}
          >
            {(control) => (
              <Input
                {...control}
                value={shipDays}
                onChange={(event) => {
                  setShipDays(event.target.value);
                  setIsShipDaysSet(true);
                }}
                inputMode="numeric"
                placeholder="30"
                className={cn(FORM_INPUT, 'min-h-11 tnum')}
              />
            )}
          </Field>
        )}

        {isOwed && (
          <Field
            label={t('finance.incomeForm.due')}
            size="compact"
            required
            error={shownErrors.due}
          >
            {(control) => (
              <div>
                <Input
                  {...control}
                  type="date"
                  value={dueDate}
                  onChange={(event) => {
                    setDueDate(event.target.value);
                    touch();
                  }}
                  className={FORM_INPUT}
                />
                <p className="mt-1 text-caption text-subtle">{t('finance.incomeForm.dueNote')}</p>
                {shown?.dueBeforeSale && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-badge font-semibold text-danger">
                    <CircleAlert aria-hidden className="size-3 flex-none" />
                    {t('finance.incomeForm.dueBeforeSale')}
                  </p>
                )}
                {isDueLate && (
                  <div className="mt-1.5 flex flex-col gap-2 rounded-control border border-warning-border bg-warning-tint px-3 py-[10px]">
                    <div className="flex items-start gap-1.5">
                      <TriangleAlert
                        aria-hidden
                        className="mt-0.5 size-[13px] flex-none text-warning"
                      />
                      <span className="text-badge leading-[normal] font-semibold text-warning-strong">
                        {t('finance.incomeForm.dueLate', {
                          date: formatDate(dueDate),
                          days: dueLateDays ?? '—',
                        })}
                      </span>
                    </div>
                    <Input
                      aria-label={t('finance.incomeForm.dueReason')}
                      aria-invalid={shownErrors.dueReason ? true : undefined}
                      value={dueReason}
                      onChange={(event) => setDueReason(event.target.value)}
                      placeholder={t('finance.incomeForm.dueReason')}
                      maxLength={120}
                      className={cn(FORM_INPUT, 'min-h-11 border-warning-ring')}
                    />
                    {shownErrors.dueReason && (
                      <p className="flex items-center gap-1.5 text-badge font-semibold text-danger">
                        <CircleAlert aria-hidden className="size-3 flex-none" />
                        {shownErrors.dueReason}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </Field>
        )}

        {isOwed && (
          <Field
            label={t('finance.incomeForm.advance')}
            labelNote={t('finance.incomeForm.advanceHint')}
            size="compact"
          >
            {(control) => (
              <div>
                <Input
                  {...control}
                  value={advance}
                  onChange={(event) => setAdvance(event.target.value)}
                  inputMode="decimal"
                  placeholder="0.00"
                  className={cn(FORM_INPUT, 'tnum')}
                />
                <p className="mt-1 text-caption text-subtle">
                  {t('finance.incomeForm.advanceNote')}
                </p>
                {isAdvanceInvalid && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-badge font-semibold text-danger">
                    <CircleAlert aria-hidden className="size-3 flex-none" />
                    {t(
                      isOverAmount(advance)
                        ? 'validation.overLimit'
                        : 'finance.incomeForm.advanceInvalid',
                    )}
                  </p>
                )}
                {shown?.advanceOver && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-badge font-semibold text-danger">
                    <CircleAlert aria-hidden className="size-3 flex-none" />
                    {t('finance.incomeForm.advanceOver', { amount: moneyText(shown.amount) })}
                  </p>
                )}
              </div>
            )}
          </Field>
        )}

        {needsReceiver && (
          <Field
            label={t('finance.incomeForm.receivedBy')}
            labelNote={t('finance.incomeForm.receivedByHint')}
            size="compact"
            required
            error={shownErrors.receivedBy}
          >
            {(control) => (
              <div>
                <SearchSelect
                  {...control}
                  options={receiverOptions}
                  value={receivedById}
                  onChange={(id) => {
                    setReceivedById(id);
                    touch();
                  }}
                  placeholder={t('finance.payment.personPlaceholder')}
                  emptyText={t('finance.payment.noPerson')}
                  add={staff.add(farmId)}
                  inputClassName="px-3 py-[10px]"
                />
                <p className="mt-1 text-caption text-subtle">
                  {t('finance.incomeForm.receivedByNote')}
                </p>
              </div>
            )}
          </Field>
        )}

        {warning && (
          <div className="flex items-start gap-[9px] rounded-[10px] border border-warning-border bg-warning-tint px-[13px] py-[11px]">
            <TriangleAlert
              aria-hidden
              className="mt-px size-[15px] flex-none text-warning-accent"
            />
            <p className="text-label leading-normal text-warning-strong">{warning}</p>
          </div>
        )}

        {isSale && (
          // The tara that went with the load (P:5883-5914): its balances and values are the preview's (AN-90, AN-122).
          <div className="rounded-[10px] border border-border bg-canvas px-[14px] py-3">
            <div className="flex items-start gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={isTaraOn}
                onClick={() => {
                  // On again keeps the lines; with none, one fresh line (`giTaraTgl` P:15700).
                  if (!isTaraOn && taraLines.length === 0) setTaraLines([NEW_TARA_LINE]);
                  setIsTaraOn(!isTaraOn);
                }}
                className="flex w-full items-start gap-[10px] text-start text-compact leading-[1.45] font-semibold text-ink-2"
              >
                <span
                  aria-hidden
                  className={cn(
                    'mt-px flex h-5 w-9 flex-none items-center rounded-[10px] p-0.5 transition-colors',
                    isTaraOn ? 'justify-end bg-brand-600' : 'bg-disabled',
                  )}
                >
                  <span className="size-4 rounded-full bg-white" />
                </span>
                {t('finance.incomeForm.tara')}
              </button>
              {isTaraOn && <InfoTip>{t('finance.incomeForm.taraHelp')}</InfoTip>}
            </div>
            {isTaraOn && (
              <>
                {lastTara && taraTypes.length === 0 && (
                  <p className="mt-2 text-badge font-semibold text-warning">
                    {t('finance.incomeForm.taraNoTypes')}
                  </p>
                )}
                {shownTara.map((line, index) => {
                  const answer = lastTara?.lines[index];
                  // A figure only from the answer to the lines as typed now: a retyped count shows «—» until then.
                  const residual = figures?.tara?.lines[index]?.residualValueQepik ?? null;
                  const balance = taraTypes.find((type) => type.id === line.typeId)?.inFarmMilli;
                  const change = (patch: Partial<TaraLine>) =>
                    setTaraLines(
                      shownTara.map((item, at) => (at === index ? { ...item, ...patch } : item)),
                    );
                  return (
                    <div key={index}>
                      <div className="mt-[10px] flex flex-wrap items-center gap-2 md:flex-nowrap">
                        <select
                          aria-label={t('finance.incomeForm.taraType')}
                          value={line.typeId}
                          onChange={(event) => change({ typeId: event.target.value })}
                          className="min-w-0 flex-1 rounded-control border border-border bg-surface px-[10px] py-2 text-compact text-ink"
                        >
                          {taraTypes.map((type) => (
                            <option key={type.id} value={type.id}>
                              {type.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={0}
                          aria-label={t('finance.incomeForm.taraQty')}
                          placeholder={t('finance.incomeForm.taraQtyPlaceholder')}
                          value={line.qty}
                          onChange={(event) => change({ qty: event.target.value })}
                          className="w-[78px] flex-none rounded-control border border-border bg-surface px-[10px] py-2 text-compact text-ink tnum"
                        />
                        <span className="inline-flex flex-none overflow-hidden rounded-lg border border-border bg-surface">
                          {([true, false] as const).map((returns) => (
                            <button
                              key={String(returns)}
                              type="button"
                              aria-pressed={line.returns === returns}
                              onClick={() => change({ returns })}
                              className={cn(
                                'px-[10px] py-[7px] text-[11px] font-bold',
                                line.returns !== returns
                                  ? 'bg-surface text-muted'
                                  : returns
                                    ? 'bg-brand-600 text-white'
                                    : 'bg-warning text-white',
                              )}
                            >
                              {t(
                                returns
                                  ? 'finance.incomeForm.taraReturns'
                                  : 'finance.incomeForm.taraNoReturn',
                              )}
                            </button>
                          ))}
                        </span>
                        <span className="w-[90px] flex-none text-badge font-bold text-ink-2 tnum">
                          {balance === undefined
                            ? ''
                            : t('finance.incomeForm.taraBalance', {
                                qty: formatNumber(balance / MILLI),
                              })}
                        </span>
                        <button
                          type="button"
                          title={t('finance.incomeForm.taraRemove')}
                          aria-label={t('finance.incomeForm.taraRemove')}
                          onClick={() => setTaraLines(shownTara.filter((_, at) => at !== index))}
                          className="inline-flex flex-none rounded-lg border border-border bg-surface px-2 py-1.5"
                        >
                          <X aria-hidden className="size-3 text-muted" />
                        </button>
                      </div>
                      {answer?.isOver && (
                        <p className="mt-1 text-[11px] font-semibold text-danger">
                          {t('finance.incomeForm.taraOver')}
                        </p>
                      )}
                      {/* «Qayıtmır»: the residual value line once a count is typed, or no price (owner Q373 a): the
                          preview's residual value as sent, «—» while there is none, then the explanation; no expense
                          (owner Q453 b, Q464 b, BR-08). */}
                      {!line.returns &&
                        line.typeId !== '' &&
                        (answer?.hasPrice === false ? (
                          <p className="mt-1 text-caption font-semibold text-warning">
                            {t('finance.incomeForm.taraNoPrice')}
                          </p>
                        ) : (
                          taraMilli(line.qty) > 0 && (
                            <p className="mt-1 text-caption font-semibold text-warning">
                              <span className="tnum">
                                {t('finance.incomeForm.taraResidualValue', {
                                  amount: residual === null ? '—' : formatMoney(residual),
                                })}
                              </span>{' '}
                              <span>{t('finance.incomeForm.taraResidual')}</span>
                            </p>
                          )
                        ))}
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setTaraLines([...shownTara, NEW_TARA_LINE])}
                  className="mt-[10px] inline-flex items-center gap-[5px] rounded-lg border border-border bg-surface px-[11px] py-1.5 text-badge font-semibold text-ink-2"
                >
                  <Plus aria-hidden className="size-3" />
                  {t('finance.incomeForm.taraAdd')}
                </button>
              </>
            )}
          </div>
        )}

        <Field
          label={t('finance.expenseForm.note')}
          labelNote={t('finance.expenseForm.noteHint')}
          size="compact"
          error={shownErrors.note ?? (isNoteLong ? t('validation.textTooLong') : undefined)}
        >
          {(control) => (
            <Input
              {...control}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                touch();
              }}
              placeholder={t('finance.incomeForm.notePlaceholder')}
              className={FORM_INPUT}
            />
          )}
        </Field>
      </form>
      {isAddingParty && (
        <PartyFormDialog
          open
          onOpenChange={setIsAddingParty}
          type="CUSTOMER"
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
          drawer={{
            kind: 'INCOME',
            farmId,
            onSaved: (id) => {
              setCategoryId(id);
              setErrors({});
            },
          }}
        />
      )}
      {staff.dialog}
    </Drawer>
  );
}
