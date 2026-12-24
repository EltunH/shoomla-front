import { Archive, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useWriteErrorText } from '@/features/farm-scope';
import {
  isDecimal,
  MILLI,
  QEPIK_PER_MANAT,
  toScaled,
  useEmployeesQuery,
} from '@/features/field-work';
import { useProductsQuery } from '@/features/land';
import { todayIso, useVarietiesQuery } from '@/features/plantings';
import { useNewStaff, usePartyPickerQuery } from '@/features/registry';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatKg, formatWeight } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  Field,
  Input,
  Modal,
  SearchSelect,
  Select,
  Textarea,
  toast,
} from '@/shared/ui';
import { useCreateStorageLotMutation } from '../api/useFinanceMutations';
import {
  useCashPayerOptions,
  useStorageLotOptionsQuery,
  useStorageLotPreviewQuery,
} from '../api/useFinanceQueries';
import { FORM_INPUT, FORM_LABEL, SEG, SEG_OFF, SEG_ON } from '../formInput';
import { useQuickParty } from '../hooks/useQuickParty';
import { useFinancePermissions } from '../permissions';
import { isRefusal, moneyText } from '../records';
import { isMoney, isOverAmount } from '../schemas';
import type {
  PurchaseLotRequest,
  StorageLotPreview,
  StorageLotPreviewRequest,
  StorageLotRequest,
} from '../types';

/** The over-remainder reason (QS-054, P:12204). */
const OVER_REASON = 5;
/** openapi `CreateLotRequestDTO` / `CreateStorageLotRequestDTO`. */
const MAX_TEXT = 500;
const MAX_PLACE = 200;
const MAX_WARN_DAYS = 366;
const LINE_INPUT =
  'min-h-0 rounded-control px-[10px] py-[9px] text-compact pointer-coarse:min-h-11';

type Line = { key: string; varietyId: string; kg: string; price: string };
const newLine = (): Line => ({ key: crypto.randomUUID(), varietyId: '', kg: '', price: '' });
type Option = { value: string; label: string };
/** Typed kg as grams (three decimals), 0 when not a number. */
const gramOf = (value: string) => (isDecimal(value) ? toScaled(value, MILLI) : 0);
/** Typed ₼/kq as qəpik, 0 when not a number. */
const priceOf = (value: string) => (isMoney(value) ? toScaled(value, QEPIK_PER_MANAT) : 0);

/**
 * «Yeni saxlama lotu» (FINANCE_SPEC 2.7, P:4180-4248, logic P:12149-12216): an own-harvest batch or bought trade goods
 * kept without a sale, one product per lot, one line per variety, all by catalogue id (owner Q567 a). The free
 * remainder, the total, the old-date note and a purchase's sum and kassa check are the backend's preview: a refused one
 * says why and shuts the save, one that never came does not (D-j1). A purchase is `POST /v1/finance/lots` from the farm
 * catalogue; an own lot `POST /v1/finance/storage-lots` from the sorts the farm grows.
 */
export function StorageLotForm({
  activeFarmId,
  onClose,
  onCreated,
}: {
  /** The orchard picked in the header: a write needs one («Bütün bağlar» is view only, OQ-2 c). */
  activeFarmId: string;
  onClose: () => void;
  onCreated: (lot: {
    id: string;
    docNo: string;
    product: string;
    farmId: string;
    isPurchase: boolean;
  }) => void;
}) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const writeErrorText = useWriteErrorText();
  const save = useCreateStorageLotMutation();
  const retryKey = useRetryKey();
  const [isPurchase, setIsPurchase] = useState(false);
  const [date, setDate] = useState(todayIso());
  const [farmId, setFarmId] = useState(activeFarmId);
  const [product, setProduct] = useState('');
  const [lines, setLines] = useState<Line[]>(() => [newLine()]);
  const [overReason, setOverReason] = useState('');
  const [isExternal, setIsExternal] = useState(false);
  const [partyName, setPartyName] = useState('');
  // Empty until the backend's default arrives with the options.
  const [warnDays, setWarnDays] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [sellerId, setSellerId] = useState('');
  // A writer without the money buys on credit only: the backend refuses them a purchase paid from the box (403).
  const { seesMoney } = useFinancePermissions();
  const [pickedPayment, setPayment] = useState<'PAID' | 'OWED'>('PAID');
  const payment = seesMoney ? pickedPayment : 'OWED';
  const [dueDate, setDueDate] = useState('');
  const [assignedById, setAssignedById] = useState('');
  // «Ödəyən» starts as the signed-in user when the farm's cash list has them (P:12322 `buyOd`, R-53); a pick or a
  // clear replaces it (null = untouched).
  const [pickedPayer, setPaidById] = useState<string | null>(null);
  const payers = useCashPayerOptions(isPurchase ? farmId : '');
  const paidById = pickedPayer ?? payers.find((option) => option.isMe)?.value ?? '';

  // The own lot's products and sorts and the orchard's warning days; a purchase picks from the catalogue.
  const options = useStorageLotOptionsQuery(farmId);
  const products = useProductsQuery(farmId);
  const catalogue = useVarietiesQuery(farmId);
  const productName = (id: string) => products.data?.find((item) => item.id === id)?.name ?? '—';
  const varietyName = (id: string) => catalogue.data?.find((item) => item.id === id)?.name ?? '—';
  const defaultWarn = options.data?.defaultWarnDays;
  const warnText = warnDays ?? String(defaultWarn ?? '');
  // A purchase: the farm's live products with a live sort (`CreateLotRequestDTO.productId`, P:12329); by name.
  const productOptions: Option[] = (
    isPurchase
      ? (products.data ?? [])
          .filter(
            (item) =>
              item.active &&
              (catalogue.data ?? []).some((sort) => sort.productId === item.id && sort.active),
          )
          .map((item) => ({ value: item.id, label: item.name }))
      : (options.data?.products ?? []).map((item) => ({
          value: item.id,
          label: productName(item.id),
        }))
  ).toSorted((a, b) => a.label.localeCompare(b.label, 'az'));
  const varieties: Option[] = (
    isPurchase
      ? (catalogue.data ?? [])
          .filter((item) => item.productId === product && item.active)
          .map((item) => ({ value: item.id, label: item.name }))
      : (options.data?.products.find((item) => item.id === product)?.varieties ?? []).map(
          (item) => ({ value: item.id, label: varietyName(item.id) }),
        )
  ).toSorted((a, b) => a.label.localeCompare(b.label, 'az'));
  const requestLines = lines
    .filter((line) => line.varietyId)
    .map((line) => ({
      varietyId: line.varietyId,
      quantityGram: gramOf(line.kg),
      ...(isPurchase && priceOf(line.price) > 0 ? { price: priceOf(line.price) } : {}),
    }));
  const previewBody: StorageLotPreviewRequest | null =
    farmId && date && product
      ? {
          farmId,
          businessDate: date,
          isPurchase,
          productId: product,
          lines: requestLines,
          ...(isPurchase ? { payment } : {}),
        }
      : null;
  const previewJson = JSON.stringify(previewBody);
  const { debounced, isCurrent } = useDebouncedBody(previewBody);
  const preview = useStorageLotPreviewQuery(debounced);
  // Only the answer of this very form: a kept answer of another farm, product or line order would mislead.
  const isFresh = isFreshAnswer(preview, isCurrent);
  const figures = isFresh ? preview.data : undefined;
  const refusal = isFresh && isRefusal(preview.error) ? preview.error : null;
  // No answer (a server error, no connection) is no figure: «—», and the save goes, the backend decides (D-j1).
  const isPreviewMissing = isFresh && preview.isError && refusal === null;

  const isFuture = date > todayIso();
  const picked = lines.map((line) => line.varietyId).filter(Boolean);
  const hasDuplicate = new Set(picked).size !== picked.length;
  // Without the preview the save's own 422 asks the reason, for the form it was sent with.
  const [overAskedFor, setOverAskedFor] = useState<string | null>(null);
  const needsReason = isPreviewMissing ? overAskedFor === previewJson : (figures?.isOver ?? false);
  const warn = Number(warnText);
  // A whole number of days (R-45); a purchase without the orchard default (its read missing) may leave it to the backend.
  const isWarnOk =
    (Number.isInteger(warn) && warn > 0 && warn <= MAX_WARN_DAYS) ||
    (isPurchase && warnText === '' && defaultWarn === undefined);
  const linesOk = lines.every(
    (line) =>
      line.varietyId &&
      gramOf(line.kg) > 0 &&
      (!isPurchase || (priceOf(line.price) > 0 && !isOverAmount(line.price))),
  );
  const purchaseOk =
    !isPurchase ||
    (sellerId !== '' &&
      assignedById !== '' &&
      (payment === 'OWED' ? dueDate !== '' : paidById !== '') &&
      (isPreviewMissing || figures?.purchase?.overdraft === null));
  const canSave =
    refusal === null &&
    !isFuture &&
    product !== '' &&
    linesOk &&
    !hasDuplicate &&
    isWarnOk &&
    (!isExternal || partyName.trim().length >= 2) &&
    (!needsReason || overReason.trim().length >= OVER_REASON) &&
    purchaseOk &&
    (figures !== undefined || isPreviewMissing) &&
    !save.isPending;

  const updateLine = (key: string, patch: Partial<Line>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  const resetGoods = () => {
    setProduct('');
    setLines([newLine()]);
    setSellerId('');
    setAssignedById('');
    setPaidById(null);
  };

  /** A refusal of the preview or the save in words; the rest through the shared write-error text. */
  const refusalText = (error: unknown) => {
    const field = isApiError(error) ? error.field : undefined;
    if (isApiError(error) && error.rule === '3.0.9-3')
      return t('finance.payment.errors.futureDate');
    if (field === 'overReason') return t('finance.lotForm.errors.over');
    if (field?.endsWith('.varietyId'))
      return t(
        isPurchase ? 'finance.lotForm.errors.varietyOff' : 'finance.lotForm.errors.varietyNotGrown',
      );
    if (field?.endsWith('.quantityGram')) return t('finance.lotForm.errors.zeroSum');
    if (field === 'dueDate') return t('finance.lotForm.errors.dueDate');
    return writeErrorText(error);
  };
  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  // The seller quick add lives here, so a close cannot drop its pick (gate G-4).
  const quickSeller = useQuickParty(farmId, 'SUPPLIER', setSellerId);
  const isBusy = inFlight.pending || quickSeller.isPending;
  // The start values (Q717 a, Q722 a): the backend's warning days count only once typed over; a line without its key.
  const dirty = useChanged(
    isPurchase,
    date,
    farmId,
    product,
    lines.map(({ varietyId, kg, price }) => [varietyId, kg, price]),
    overReason.trim(),
    isExternal,
    partyName.trim(),
    warnText === String(defaultWarn ?? '') ? null : warnText,
    note.trim(),
    sellerId,
    payment,
    dueDate,
    assignedById,
    pickedPayer,
  );
  const submit = () => {
    if (!canSave) return;
    const outside = { kind: 'EXTERNAL' as const, partyName: partyName.trim() };
    const withNote = note.trim() ? { note: note.trim() } : {};
    const lot = isPurchase
      ? {
          isPurchase: true as const,
          content: {
            farmId,
            businessDate: date,
            productId: product,
            lines: requestLines.map((line) => ({ ...line, price: line.price ?? 0 })),
            partyId: sellerId,
            payMethod: payment === 'OWED' ? 'CREDIT' : 'CASH',
            ...(payment === 'OWED' ? { dueDate } : { paidById }),
            assignedById,
            ...withNote,
            ...(isExternal ? { location: outside } : {}),
            ...(warnText !== '' && warn !== defaultWarn ? { warnDays: warn } : {}),
          } satisfies Omit<PurchaseLotRequest, 'clientUuid'>,
        }
      : {
          isPurchase: false as const,
          content: {
            farmId,
            businessDate: date,
            productId: product,
            lines: requestLines,
            location: isExternal ? outside : { kind: 'OWN' as const },
            warnDays: warn,
            ...withNote,
            ...(needsReason ? { overReason: overReason.trim() } : {}),
          } satisfies Omit<StorageLotRequest, 'clientUuid'>,
        };
    // The key is of what was typed: the reason over the harvest is asked by the preview, which a written lot changes.
    const clientUuid = retryKey({ ...lot.content, isPurchase, overReason: undefined });
    const request = lot.isPurchase
      ? { isPurchase: true as const, body: { ...lot.content, clientUuid } }
      : { isPurchase: false as const, body: { ...lot.content, clientUuid } };
    return save.mutateAsync(request, {
      onSuccess: (created) => {
        toast.success(t('finance.lotForm.saved', { docNo: created.docNo }));
        onCreated({
          id: created.id,
          docNo: created.docNo,
          product: productName(product),
          farmId,
          isPurchase,
        });
      },
      onError: (error) => {
        // The harvest or the stock moved meanwhile: the fresh answer asks the reason.
        if (isApiError(error) && error.field === 'overReason') {
          setOverAskedFor(previewJson);
          void preview.refetch();
        }
        toast.error(refusalText(error));
      },
    });
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={isBusy}
      width="lot"
      grows
      variant="list"
      icon={
        <span className="flex size-[38px] flex-none items-center justify-center rounded-callout bg-info-tint">
          <Archive aria-hidden className="size-[18px] text-info" />
        </span>
      }
      title={t('finance.lotForm.title')}
      description={t('finance.lotForm.subtitle')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={isBusy}>
              {t('finance.lotForm.cancel')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            onClick={() => inFlight.run(submit)}
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t('finance.lotForm.save')}
          </Button>
        </>
      }
    >
      {/* The prototype header keeps 14px under it (P:4184): 7px more than the list header. */}
      <div className="mt-[7px] flex flex-col gap-3">
        {/* A day to come and a sort typed twice have their own line below. */}
        {refusal && !isFuture && !hasDuplicate && (
          <Callout tone="danger">{refusalText(refusal)}</Callout>
        )}
        <div>
          <span className={FORM_LABEL}>
            {t('finance.lotForm.source')} <span className="text-danger">*</span>
          </span>
          <div className="flex overflow-hidden rounded-[10px] border border-border">
            {[false, true].map((purchase) => (
              <button
                key={String(purchase)}
                type="button"
                aria-pressed={isPurchase === purchase}
                onClick={() => {
                  setIsPurchase(purchase);
                  resetGoods();
                }}
                className={cn(
                  'min-h-11 flex-1 text-body font-bold',
                  isPurchase === purchase ? 'bg-brand-600 text-white' : 'bg-surface text-ink-3',
                )}
              >
                {t(purchase ? 'finance.lotForm.sourcePurchase' : 'finance.lotForm.sourceOwn')}
              </button>
            ))}
          </div>
          {isPurchase && (
            <p className="mt-[5px] text-[11px] leading-[1.45] text-muted">
              {t('finance.lotForm.purchaseNote')}
            </p>
          )}
        </div>
        {/* `1fr 1fr` like the prototype (P:4192): the date keeps its width on a phone. */}
        <div className="grid grid-cols-[1fr_1fr] gap-3">
          <Field label={t('finance.lotForm.date')} size="compact" required>
            {(control) => (
              <div>
                <Input
                  {...control}
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className={FORM_INPUT}
                />
                {isFuture && (
                  <p className="mt-1 text-[11px] font-semibold text-danger">
                    {t('finance.lotForm.future')}
                  </p>
                )}
                {!isFuture && figures?.isOldDate && (
                  <p className="mt-1 text-[11px] font-semibold text-warning">
                    {t('finance.lotForm.oldDate')}
                  </p>
                )}
              </div>
            )}
          </Field>
          <Field label={t('finance.lotForm.farm')} size="compact" required>
            {(control) => (
              <Select
                {...control}
                value={farmId}
                onChange={(event) => {
                  setFarmId(event.target.value);
                  resetGoods();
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
        </div>
        <Field
          label={t('finance.lotForm.product')}
          labelNote={t('finance.lotForm.productHint')}
          size="compact"
          required
        >
          {(control) => (
            <Select
              {...control}
              value={product}
              onChange={(event) => {
                setProduct(event.target.value);
                setLines([newLine()]);
              }}
              className={FORM_INPUT}
            >
              <option value="">{t('finance.lotForm.productPick')}</option>
              {productOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <LotLines
          lines={lines}
          varieties={varieties}
          isPurchase={isPurchase}
          figures={figures}
          onChange={updateLine}
          onAdd={() => setLines((current) => [...current, newLine()])}
          onRemove={(key) => setLines((current) => current.filter((line) => line.key !== key))}
        />
        {hasDuplicate && (
          <p className="-mt-1 text-[11px] font-semibold text-danger">
            {t('finance.lotForm.duplicate')}
          </p>
        )}
        {needsReason && (
          <div className="flex flex-col gap-1.5 rounded-control border border-warning-ring bg-warning-tint px-3 py-[10px]">
            <span className="text-label font-bold text-warning-strong">
              {t('finance.lotForm.overTitle')}
            </span>
            <span className="text-badge leading-[1.45] text-warning-strong">
              {t('finance.lotForm.overText')}
            </span>
            <Textarea
              rows={2}
              value={overReason}
              maxLength={MAX_TEXT}
              onChange={(event) => setOverReason(event.target.value)}
              aria-label={t('finance.lotForm.overTitle')}
              placeholder={t('finance.lotForm.overPlaceholder')}
              className="min-h-11 rounded-[8px] border-warning-ring px-[11px] py-[9px] text-body"
            />
          </div>
        )}
        {isPurchase && (
          <PurchaseBlock
            farmId={farmId}
            sellerId={sellerId}
            onSeller={setSellerId}
            quick={quickSeller}
            payment={payment}
            canPayCash={seesMoney}
            onPayment={setPayment}
            dueDate={dueDate}
            onDueDate={setDueDate}
            assignedById={assignedById}
            onAssigned={setAssignedById}
            paidById={paidById}
            onPaid={setPaidById}
            figures={figures?.purchase ?? null}
          />
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className={FORM_LABEL}>{t('finance.lotForm.place')}</span>
            <div className="flex gap-2">
              {[false, true].map((external) => (
                <button
                  key={String(external)}
                  type="button"
                  aria-pressed={isExternal === external}
                  onClick={() => setIsExternal(external)}
                  className={cn(SEG, isExternal === external ? SEG_ON : SEG_OFF)}
                >
                  {t(external ? 'finance.lotForm.placeExternal' : 'finance.lotForm.placeOwn')}
                </button>
              ))}
            </div>
          </div>
          <Field label={t('finance.lotForm.warnDays')} size="compact" required>
            {(control) => (
              <div>
                <Input
                  {...control}
                  type="number"
                  min={1}
                  max={MAX_WARN_DAYS}
                  value={warnText}
                  onChange={(event) => setWarnDays(event.target.value)}
                  className={cn(FORM_INPUT, 'tnum')}
                />
                <p className="mt-1 text-caption text-subtle">{t('finance.lotForm.warnHint')}</p>
                {warnText !== '' && !isWarnOk && (
                  <p className="mt-1 text-[11px] font-semibold text-danger">
                    {t('finance.lotForm.warnRange')}
                  </p>
                )}
              </div>
            )}
          </Field>
        </div>
        {isExternal && (
          <Field
            label={t('finance.lotForm.externalParty')}
            labelNote={t('finance.lotForm.externalHint')}
            size="compact"
            required
          >
            {(control) => (
              <Input
                {...control}
                maxLength={MAX_PLACE}
                value={partyName}
                onChange={(event) => setPartyName(event.target.value)}
                placeholder={t('finance.lotForm.externalPlaceholder')}
                className={FORM_INPUT}
              />
            )}
          </Field>
        )}
        <Field
          label={t('finance.lotForm.note')}
          labelNote={t('finance.lotForm.optional')}
          size="compact"
        >
          {(control) => (
            <Input
              {...control}
              maxLength={MAX_TEXT}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('finance.lotForm.notePlaceholder')}
              className={FORM_INPUT}
            />
          )}
        </Field>
        <p className="text-badge leading-normal text-subtle">{t('finance.lotForm.info')}</p>
        {isApiError(save.error) && save.error.code === 'OVERDRAFT' && (
          <Callout tone="danger">{t('finance.lotForm.overdraft')}</Callout>
        )}
      </div>
    </Modal>
  );
}

/** «Sortlar və çəki» (P:4199-4215): one variety per line, its kg (and a purchase's price), the free remainder note. */
function LotLines({
  lines,
  varieties,
  isPurchase,
  figures,
  onChange,
  onAdd,
  onRemove,
}: {
  lines: Line[];
  varieties: Option[];
  isPurchase: boolean;
  figures: StorageLotPreview | undefined;
  onChange: (key: string, patch: Partial<Line>) => void;
  onAdd: () => void;
  onRemove: (key: string) => void;
}) {
  const { t } = useTranslation();
  // The preview numbers the lines with a variety, in order.
  const picked = lines.filter((line) => line.varietyId);
  return (
    <div>
      <span className={FORM_LABEL}>
        {t('finance.lotForm.lines')} <span className="text-danger">*</span>{' '}
        <span className="font-medium text-subtle">{t('finance.lotForm.linesHint')}</span>
      </span>
      {lines.map((line, index) => {
        const stock = figures?.lines.find((item) => item.index === picked.indexOf(line));
        const kg = gramOf(line.kg);
        const isPriceOver = isPurchase && isOverAmount(line.price);
        const isPriceBad =
          isPriceOver || (isPurchase && line.price.trim() !== '' && !isMoney(line.price));
        return (
          <div key={line.key} className="mb-2">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <SearchSelect
                  aria-label={t('finance.lotForm.lineVariety', { n: index + 1 })}
                  options={varieties}
                  value={line.varietyId}
                  onChange={(id) => onChange(line.key, { varietyId: id })}
                  placeholder={t('finance.lotForm.varietyPlaceholder')}
                  emptyText={t('finance.lotForm.noVariety')}
                  inputClassName="px-[10px] py-[9px] text-compact"
                />
              </div>
              <Input
                value={line.kg}
                onChange={(event) => onChange(line.key, { kg: event.target.value })}
                inputMode="decimal"
                aria-label={t('finance.lotForm.lineKg', { n: index + 1 })}
                placeholder={t('finance.lotForm.kgPlaceholder')}
                className={cn(LINE_INPUT, 'w-[100px] flex-none tnum')}
              />
              {isPurchase && (
                <Input
                  value={line.price}
                  onChange={(event) => onChange(line.key, { price: event.target.value })}
                  inputMode="decimal"
                  aria-label={t('finance.lotForm.linePrice', { n: index + 1 })}
                  placeholder={t('finance.lotForm.pricePlaceholder')}
                  aria-invalid={isPriceBad}
                  className={cn(LINE_INPUT, 'w-[92px] flex-none tnum')}
                />
              )}
              {lines.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(line.key)}
                  title={t('finance.lotForm.removeLine')}
                  aria-label={t('finance.lotForm.removeLine')}
                  className="flex size-[30px] flex-none items-center justify-center rounded-[8px] border border-danger-border bg-surface text-danger pointer-coarse:size-11"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              )}
            </div>
            {isPriceBad && (
              <p role="alert" className="mt-1 text-label text-danger">
                {t(isPriceOver ? 'validation.overLimit' : 'validation.moneyDecimals')}
              </p>
            )}
            {stock?.freeGram !== null && stock?.freeGram !== undefined && (
              <p
                className={cn(
                  'mt-1 text-caption leading-[1.45] font-semibold',
                  stock.isOver || stock.harvestedGram === 0 ? 'text-warning' : 'text-subtle',
                )}
              >
                {stock.harvestedGram === 0
                  ? t('finance.lotForm.noHarvest')
                  : stock.isOver
                    ? t('finance.lotForm.freeOver', {
                        free: formatKg(stock.freeGram),
                        typed: formatKg(kg),
                      })
                    : t('finance.lotForm.free', { free: formatKg(stock.freeGram) })}
              </p>
            )}
          </div>
        );
      })}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-[5px] rounded-[8px] border border-dashed border-disabled bg-surface px-3 py-[7px] text-badge font-semibold text-ink-3 hover:bg-canvas"
        >
          <Plus aria-hidden className="size-3" />
          {t('finance.lotForm.addLine')}
        </button>
        {figures && figures.totalGram > 0 && (
          <span className="ms-auto text-label font-bold text-brand-700 tnum">
            {/* `qtyKgStr` (P:12376): tons from 1 000 kq (owner OQ-15), two kq decimals below. */}
            {t('finance.lotForm.total', {
              total: formatWeight(figures.totalGram, { exactKg: true }),
            })}
          </span>
        )}
      </div>
    </div>
  );
}

/** «Alış» (P:4219-4231): seller, cash or nisyə, persons (R-26) and the sum with the kassa check from the preview. */
function PurchaseBlock(props: {
  farmId: string;
  sellerId: string;
  onSeller: (id: string) => void;
  quick: ReturnType<typeof useQuickParty>;
  payment: 'PAID' | 'OWED';
  /** Without the money only nisyə is offered. */
  canPayCash: boolean;
  onPayment: (payment: 'PAID' | 'OWED') => void;
  dueDate: string;
  onDueDate: (date: string) => void;
  assignedById: string;
  onAssigned: (id: string) => void;
  paidById: string;
  onPaid: (id: string) => void;
  figures: StorageLotPreview['purchase'];
}) {
  const { t } = useTranslation();
  const suppliers = usePartyPickerQuery(props.farmId, 'SUPPLIER');
  const employees = useEmployeesQuery(props.farmId);
  const { quick } = props;

  const people = (employees.data ?? []).filter((person) => person.active);
  const personOptions = people.map((person) => ({ value: person.id, label: person.name }));
  // «Ödəyən»: the farm's cash list, system users too (R-53, J1-18; BW8j7 override 3).
  const payerOptions = useCashPayerOptions(props.farmId);
  // «+ Yeni işçi əlavə et… (tam forma)» in both person pickers (P:4312-4313, P:16172-16173 `_wOpt`; BG1b G-7).
  const staff = useNewStaff();
  const figures = props.figures;
  return (
    <div className="rounded-card-sm border border-border bg-canvas px-[14px] py-3">
      {staff.dialog}
      <div className="mb-[10px] text-compact font-bold text-ink">
        {t('finance.lotForm.purchaseTitle')}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-[10px]">
        <Field label={t('finance.lotForm.seller')} size="compact" required>
          {(control) => (
            <SearchSelect
              {...control}
              options={(suppliers.data ?? []).map((party) => ({
                value: party.id,
                label: party.name,
              }))}
              value={props.sellerId}
              onChange={props.onSeller}
              placeholder={t('finance.lotForm.sellerPlaceholder')}
              emptyText={t('finance.lotForm.noSeller')}
              // The full supplier form is the registry's (not opened from here yet): quick add by name only.
              add={{
                fullLabel: t('finance.expenseForm.addParty'),
                quickLabel: (name) => t('finance.expenseForm.quickParty', { name }),
                onQuick: quick.add,
              }}
              loading={quick.isPending}
              inputClassName="px-3 py-[10px]"
            />
          )}
        </Field>
        <Field label={t('finance.lotForm.payment')} size="compact" required>
          {(control) => (
            <Select
              {...control}
              value={props.payment}
              onChange={(event) => props.onPayment(event.target.value === 'OWED' ? 'OWED' : 'PAID')}
              className={FORM_INPUT}
            >
              {props.canPayCash && <option value="PAID">{t('finance.lotForm.payCash')}</option>}
              <option value="OWED">{t('finance.lotForm.payCredit')}</option>
            </Select>
          )}
        </Field>
        {props.payment === 'OWED' && (
          <Field label={t('finance.lotForm.dueDate')} size="compact" required>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={props.dueDate}
                onChange={(event) => props.onDueDate(event.target.value)}
                className={FORM_INPUT}
              />
            )}
          </Field>
        )}
        <Field label={t('finance.lotForm.assignedBy')} size="compact" required>
          {(control) => (
            <SearchSelect
              {...control}
              options={personOptions}
              value={props.assignedById}
              onChange={props.onAssigned}
              placeholder={t('finance.payment.personPlaceholder')}
              emptyText={t('finance.payment.noPerson')}
              inputClassName="px-3 py-[10px]"
              add={staff.add(props.farmId, props.onAssigned)}
            />
          )}
        </Field>
        {props.payment === 'PAID' && (
          <Field label={t('finance.lotForm.paidBy')} size="compact" required>
            {(control) => (
              <SearchSelect
                {...control}
                options={payerOptions}
                value={props.paidById}
                onChange={props.onPaid}
                placeholder={t('finance.payment.personPlaceholder')}
                emptyText={t('finance.payment.noPerson')}
                inputClassName="px-3 py-[10px]"
                // A new person has no kassa permission yet: not put into the payer picker (Q349 a).
                add={staff.add(props.farmId)}
              />
            )}
          </Field>
        )}
      </div>
      {figures && figures.amount !== 0 && (
        <div className="mt-[10px] text-compact font-bold text-ink tnum">
          {props.payment === 'OWED'
            ? t('finance.lotForm.sumCredit', { amount: moneyText(figures.amount) })
            : t('finance.lotForm.sumCash', {
                amount: moneyText(figures.amount),
                balance: moneyText(figures.cashBalance),
              })}
        </div>
      )}
      {figures?.overdraft && (
        <p className="mt-1 text-badge font-semibold text-danger">
          {t('finance.lotForm.overdraft')}
        </p>
      )}
    </div>
  );
}
