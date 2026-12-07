import type { TFunction } from 'i18next';
import { AlertCircle, Receipt } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAccess, useWriteErrorText } from '@/features/farm-scope';
import {
  isDecimal,
  MILLI,
  QEPIK_PER_MANAT,
  toScaled,
  useEmployeesQuery,
} from '@/features/field-work';
import { financePermissions, type TaraIncomeState } from '@/features/finance';
import { todayIso } from '@/features/plantings';
import { isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  DialogClose,
  ErrorState,
  Field,
  Input,
  ListSkeleton,
  Modal,
  SearchSelect,
  Select,
  toast,
} from '@/shared/ui';
import {
  isMissingRoute,
  leftBody,
  TARA_MOVE_KINDS,
  useCreateTaraMove,
  useTaraMoveFallback,
  useTaraMovePreviewQuery,
  type CreateTaraMoveRequest,
  type TaraMoveDraft,
  type TaraMoveKind,
  type TaraMovePreview,
  type TaraReturnLink,
} from '../api/taraApi';
import { taraQty, taraRaw } from '../format';
import { AlisMoneyBlock, MoneyToggleRow, type TaraMoneyState } from './TaraMoneyBlock';

/** What an opener fills in (P:11613 «Yeni tara qəbzi», P:11561 the location detail «Qaytar»). */
export type TaraMovePrefill = {
  kind: TaraMoveKind;
  typeId: string;
  qty: string;
  /** A location `f:{farmId}` / `p:{party}`, or ''. */
  from: string;
  to: string;
  /** The inter-farm «Qaytar» (P:11478): its note «Qaytarma — {owner}-dan köçürülmüş tara». */
  note?: string;
  /** The inter-farm «Qaytar»: the owner farm's type and the return flag (P:11478). */
  link?: TaraReturnLink | null;
};

/**
 * `finOn`: the alış money toggle (P:11632, default on); `maya`: the qaldı income toggle (`maya !== false`, P:11663), kept
 * over a kind change like every other field (P:11620). satış has no toggle: no expense for tara (owner Q453 b).
 * `depositPersonId`: who takes the deposit into / pays it out of the kassa (BR-50, owner Q460 a, Q467 a).
 */
type FormState = TaraMovePrefill &
  TaraMoneyState & {
    date: string;
    deposit: string;
    depositPersonId: string;
    note: string;
    finOn: boolean;
    maya: boolean;
    link: TaraReturnLink | null;
  };

/** The kinds whose «Haradan» lists only the places holding the type (P:11624-11626). */
const HOLDER_KINDS: readonly TaraMoveKind[] = ['qayit', 'qaldi', 'itki'];
/** The kinds with a «Haradan» / «Hara» field (P:11624-11629); the backend fills their lists. */
const FROM_KINDS: readonly TaraMoveKind[] = ['gonder', 'qayit', 'satis', 'qaldi', 'itki', 'kocur'];
const TO_KINDS: readonly TaraMoveKind[] = ['gonder', 'qayit', 'satis', 'alis', 'kocur'];
/** A typed figure as a positive integer of `scale`, else 0 (`nn`, P:11630). */
const positive = (text: string, scale: number) => Math.max(0, toScaled(text, scale)) || 0;
const CONTROL = 'px-[11px] py-[9px] text-[13.5px]';
/** A deposit on these kinds is taken from the party (kassa in); on qayıt / qaldı it is paid back (kassa out). */
const isDepositTaken = (kind: TaraMoveKind) => kind === 'gonder' || kind === 'satis';
/** The kassa a deposit moves (BR-50): the receipt's farm side, else the active farm (qaldı). */
const kassaFarmOf = (from: string, to: string, homeLoc: string) =>
  ([from, to].find((loc) => loc.startsWith('f:')) ?? homeLoc).slice(2);

type Props = {
  /** The active farm (a receipt is written in one farm only, owner OQ-2 c). */
  farmId: string;
  /** `_actFarmLoc` (P:11463): the active farm (a receipt needs one farm, owner OQ-2 c). */
  homeLoc: string;
  prefill: TaraMovePrefill;
  onClose: () => void;
};

/**
 * «Tara qəbzi» (P:6199-6294, map `Materials Tara Modals Logic.md` §4, AN-90): the seven kinds with their options, the
 * balance line, the value and the checks of the backend preview, the alış Sərmayə block and the satış / qaldı toggles
 * into the Məsrəf / Gəlir drawer (S3 B11d2).
 */
export function TaraReceiptForm({ farmId, homeLoc, prefill, onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const [form, setForm] = useState<FormState>(() => ({
    ...prefill,
    date: todayIso(),
    deposit: '',
    depositPersonId: '',
    note: prefill.note ?? '',
    link: prefill.link ?? null,
    finOn: true,
    maya: true,
    amount: '',
    partyId: '',
    payment: 'PAID',
    dueDate: '',
    assignedById: '',
    paidById: '',
  }));
  const set = (patch: Partial<FormState>) => setForm((current) => ({ ...current, ...patch }));
  // The opener's prefill and today are start values (owner Q717 a, Q722 a); text as the save trims it.
  const dirty = useChanged(
    ...Object.values(form).map((value) => (typeof value === 'string' ? value.trim() : value)),
  );
  const qtyMilli = positive(form.qty, MILLI);
  const [lastAnswer, setLastAnswer] = useState<TaraMovePreview | undefined>();
  // The money toggles and the kassa deposit write finance records: a role without finance write gets the receipt alone
  // (gate G-4, owner Q467 b; owner Q3: write rules follow the backend RBAC, finance writes are Sahib and Mühasib, AC-7).
  const canMoney = financePermissions(useAccess()).canWrite;
  // A hidden deposit counts as empty (owner Q90 a, gate B11d1 G-7): only a shown field sends or checks it.
  const depositSent = depositShownFor(form.kind, lastAnswer, canMoney)
    ? positive(form.deposit, QEPIK_PER_MANAT) || null
    : null;
  // A text field taking «,» and «.» (owner Q612 b): typed text that is no number is the field's error, nothing is sent.
  const isDepositInvalid =
    depositShownFor(form.kind, lastAnswer, canMoney) &&
    form.deposit.trim() !== '' &&
    !isDecimal(form.deposit);
  const depositFarm = kassaFarmOf(form.from, form.to, homeLoc);
  // The backend's refusal of a deposit (BR-50: over the open deposit, or R-01 the kassa cannot pay it back, owner Q467 c)
  // stays under the field for that figure and kassa (gate BG5 G-27).
  const [depositRefused, setDepositRefused] = useState<{ key: string; text: string } | null>(null);
  const shortKey = `${String(depositSent)}|${depositFarm}|${form.kind}`;
  const depositRefusedText = depositRefused?.key === shortKey ? depositRefused.text : null;
  /** A place pick; a new kassa farm offers other persons, so the picked one goes. */
  const setPlace = (patch: { from?: string; to?: string }, extra: Partial<FormState> = {}) =>
    set({
      ...patch,
      ...extra,
      ...(kassaFarmOf(patch.from ?? form.from, patch.to ?? form.to, homeLoc) === depositFarm
        ? {}
        : { depositPersonId: '' }),
    });
  // Only the typed figures wait for the typing to stop; a kind, type or place change asks at once.
  const typed = useDebouncedBody({ qtyMilli, depositQepik: depositSent });
  const draft: TaraMoveDraft = {
    farmId,
    kind: form.kind,
    typeId: form.typeId,
    from: form.from || null,
    to: form.to || null,
    ...typed.debounced,
  };
  // One retry key per open form (openapi: the same `clientUuid` returns the move it wrote).
  const [clientUuid] = useState(() => crypto.randomUUID());
  // A preview the backend does not serve (404, BR-08) is not asked again: the form reads the backend lists instead and
  // leaves the figures to the save (owner Q545 a).
  const [noPreview, setNoPreview] = useState(false);
  const preview = useTaraMovePreviewQuery(draft, !noPreview);
  if (!noPreview && preview.isError && isMissingRoute(preview.error)) setNoPreview(true);
  const fallback = useTaraMoveFallback(draft, noPreview);
  const data = noPreview ? fallback : preview.data;
  const isFresh = noPreview ? !!fallback : isFreshAnswer(preview, typed.isCurrent);
  const isOwnAnswer = noPreview ? !!fallback : !!data && !preview.isPlaceholderData;
  // «Haradan» lists depend on the kind and the type only, «Hara» lists on the kind (P:11622-11629): each answer is kept
  // by that key, so a typed figure or a place pick keeps the list, and a new kind or type never offers the previous one's
  // (gate B11d1 G-2, G-18).
  const fromKey = `${form.kind}|${form.typeId}`;
  const [fromFor, setFromFor] = useState<Record<string, TaraMovePreview['fromOptions']>>({});
  const [toFor, setToFor] = useState<Record<string, TaraMovePreview['toOptions']>>({});
  // Derived while rendering (React «adjusting state on a prop change»): each own answer is kept for the deposit rule and
  // the lists; a place in another farm takes that farm's same-name type, else its first (owner Q89 a, gate B11d1 G-6),
  // and that type change clears a holder «Haradan» and the «Qaytar» link like a picked one (P:11774, gate B11d1 G-19,
  // B11e2b G-1). The «Qaytar» of an off holder type keeps it (`_ttOfF`, P:11446, gate B11e2b G-1).
  const keepsLinkedType =
    !!form.link &&
    // A kind change that empties «Haradan» picks no other farm (P:11620, gate G-9).
    (form.from === prefill.from || form.from === '') &&
    data?.type?.id === form.typeId;
  if (isOwnAnswer && data && lastAnswer !== data) {
    setLastAnswer(data);
    setFromFor({ ...fromFor, [fromKey]: data.fromOptions });
    setToFor({ ...toFor, [form.kind]: data.toOptions });
    if (
      data.types.length &&
      !keepsLinkedType &&
      !data.types.some((type) => type.id === form.typeId)
    ) {
      const name = data.type?.name.trim().toLocaleLowerCase('az');
      const next =
        data.types.find((type) => type.name.trim().toLocaleLowerCase('az') === name) ??
        data.types[0];
      if (next)
        setForm({
          ...form,
          typeId: next.id,
          link: null,
          ...(HOLDER_KINDS.includes(form.kind) ? { from: '' } : {}),
        });
    }
  }
  const fromList = isOwnAnswer && data ? data.fromOptions : fromFor[fromKey];
  const toList = (isOwnAnswer && data ? data.toOptions : toFor[form.kind]) ?? [];
  const save = useCreateTaraMove();
  const inFlight = useInFlight();
  const navigate = useNavigate();
  // The alış money record (P:11632-11634): the typed amount, else the receipt value; 0 writes none. Without a preview
  // the value is the backend's: the record goes with the type's price (owner Q545 a).
  const isTyped = !!form.amount.trim();
  const moneyQepik =
    canMoney && form.kind === 'alis' && form.finOn
      ? isTyped
        ? positive(form.amount, QEPIK_PER_MANAT)
        : (data?.value ?? (noPreview ? (data?.type?.price ?? 0) : 0))
      : 0;
  // qaldı with a value and the toggle on opens the Gəlir drawer (P:11663).
  const link =
    canMoney && form.kind === 'qaldi' && form.maya && data?.value ? data.moneyLink : null;
  // The backend's refusal of a field (409 STOCK_INSUFFICIENT, 422 3.7.5-tara-backdate / -inactive) stays under that
  // field until the draft changes.
  const serverKey = JSON.stringify([
    form.kind,
    form.typeId,
    form.qty,
    form.date,
    form.from,
    form.to,
  ]);
  const [refused, setRefused] = useState<{
    key: string;
    field: 'qty' | 'date' | 'type';
    text: string;
  } | null>(null);
  const refusedOn = (field: 'qty' | 'date' | 'type') =>
    refused?.key === serverKey && refused.field === field ? refused.text : undefined;

  const failed = data
    ? firstError(form, qtyMilli, moneyQepik, depositSent, canMoney, data, fromList, toList)
    : null;
  const error = failed && t(`materials.tara.move.errors.${failed.key}`, failed.values);
  const canSave =
    !!data &&
    isFresh &&
    error === null &&
    depositRefusedText === null &&
    !isDepositInvalid &&
    refused?.key !== serverKey &&
    (keepsLinkedType || data.types.some((type) => type.id === form.typeId));
  // A holder list without a place hides «Haradan» (P:6230); the kind decides at once, the list comes with the answer and
  // stays while a typed figure is asked again.
  const fromShown =
    FROM_KINDS.includes(form.kind) && (fromList === undefined || fromList.length > 0);
  const toShown = TO_KINDS.includes(form.kind);

  const submit = () => {
    if (!canSave) return;
    const body: CreateTaraMoveRequest = {
      farmId,
      kind: form.kind,
      typeId: form.typeId,
      qtyMilli,
      date: form.date,
      from: form.kind === 'alis' ? null : form.from || null,
      to: toShown ? form.to || null : null,
      depositQepik: depositSent,
      ...(depositSent ? { depositPersonId: form.depositPersonId } : {}),
      note: form.note.trim(),
      ...form.link,
      // The purchase's `unitPrice`; the typed «Cəm məbləğ» goes as `totalQepik` (owner Q544 b, BR-77).
      ...(form.kind === 'alis' ? { unitPrice: data.type?.price ?? null } : {}),
      ...(moneyQepik > 0
        ? {
            money: {
              totalQepik: isTyped ? moneyQepik : null,
              partyId: form.partyId || null,
              payment: form.payment,
              dueDate: form.payment === 'OWED' && form.dueDate ? form.dueDate : null,
              assignedById: form.assignedById,
              paidById: form.payment === 'PAID' ? form.paidById : null,
            },
          }
        : {}),
    };
    const homeFarm = homeLoc.slice(2);
    const noteValues = { qty: taraRaw(qtyMilli), name: data.type?.name ?? '' };
    // qaldı with the income toggle: nothing is written here; the Gəlir drawer writes the receipt with the income
    // (P:11663-11670, P:15713-15725).
    if (link) {
      toast.success(t('materials.tara.money.incomeOpened'));
      onClose();
      void navigate(`${MODULE_PATHS.finance}?tab=income`, {
        state: {
          taraIncome: {
            farmId: homeFarm,
            party: link.party,
            amount: data.value ?? 0,
            note: t('materials.tara.money.incomeNote', { ...noteValues, id: link.nextId }),
            move: leftBody(body, clientUuid),
          },
        } satisfies TaraIncomeState,
      });
      return;
    }
    inFlight.run(() =>
      save.mutateAsync({ body, clientUuid }).then(
        (saved) => {
          // The Sərmayə event shares the receipt's TA- number (openapi `POST /v1/tara-moves/purchases`).
          toast.success(
            body.money
              ? t(
                  body.money.payment === 'OWED'
                    ? 'materials.tara.money.savedCapexOwed'
                    : 'materials.tara.money.savedCapex',
                  { id: saved.docNo, docNo: saved.docNo },
                )
              : t(saved.isLoss ? 'materials.tara.move.savedLoss' : 'materials.tara.move.saved', {
                  id: saved.docNo,
                }),
          );
          onClose();
        },
        (failure: unknown) => {
          // A pending key the backend does not take yet (BR-50, BR-77, BR-83) is refused by name: say which.
          const pending = pendingKeyRefused(failure);
          if (pending) {
            toast.error(t(`materials.tara.move.refused.${pending}`));
            return;
          }
          const field = refusedField(failure);
          if (field) {
            const place = data.balance && data.balance.mode !== 'NO_FROM' ? data.balance.label : '';
            setRefused({
              key: serverKey,
              field,
              text:
                field === 'qty'
                  ? t('materials.tara.move.errors.overServer', { place })
                  : t(`materials.tara.move.errors.${field === 'date' ? 'backdate' : 'inactive'}`),
            });
            return;
          }
          const deposit = depositSent === null ? null : depositRefusal(failure, t);
          if (deposit) {
            setDepositRefused({ key: shortKey, text: deposit });
            return;
          }
          toast.error(writeErrorText(failure));
        },
      ),
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={inFlight.pending}
      width="list"
      maxHeight="90vh"
      variant="confirm"
      overlay="agri"
      sections
      icon={
        <span className="flex size-[38px] flex-none items-center justify-center rounded-[10px] bg-brand-100">
          <Receipt aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      title={t('materials.tara.move.title')}
      description={
        <span className="text-badge font-normal text-subtle">
          {t('materials.tara.move.subtitle')}
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('materials.tara.move.cancel')}
            </Button>
          </DialogClose>
          <Button size="lg" disabled={!canSave} loading={inFlight.pending} onClick={submit}>
            {t('materials.tara.move.submit')}
          </Button>
        </>
      }
    >
      {/* A failed read keeps what was typed: the form comes back with it after the retry. */}
      {!noPreview && preview.isError ? (
        <ErrorState error={preview.error} onRetry={() => void preview.refetch()} />
      ) : !data ? (
        <ListSkeleton rows={5} />
      ) : (
        // The body pads 14px 22px (P:6206): 8px of the sectioned card + 6.
        <div className="pt-[6px]">
          <div className="mb-3">
            <Field label={t('materials.tara.move.kind')} size="compact">
              {(control) => (
                <Select
                  {...control}
                  className={CONTROL}
                  value={form.kind}
                  onChange={(event) => {
                    const kind = event.target.value as TaraMoveKind;
                    // P:11620: «Haradan» empty for alış / qayıt / qaldı, else the home farm; «Hara» the home farm for
                    // alış / qayıt, else empty; every other field stays.
                    // A new kind turns the deposit's direction, so its person list: the picked one goes.
                    set({
                      kind,
                      from: kind === 'alis' || kind === 'qayit' || kind === 'qaldi' ? '' : homeLoc,
                      to: kind === 'alis' || kind === 'qayit' ? homeLoc : '',
                      depositPersonId: '',
                    });
                  }}
                >
                  {TARA_MOVE_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {t(`materials.tara.move.kinds.${kind}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          <div className="mb-3 grid grid-cols-2 gap-3">
            <Field
              label={t('materials.tara.move.type')}
              required
              size="compact"
              error={refusedOn('type')}
            >
              {(control) => (
                <Select
                  {...control}
                  className={CONTROL}
                  value={form.typeId}
                  // A type change clears the «Qaytar» link and «Haradan» where it lists holders of the type (P:11774).
                  onChange={(event) =>
                    set({
                      typeId: event.target.value,
                      link: null,
                      ...(HOLDER_KINDS.includes(form.kind) ? { from: '' } : {}),
                    })
                  }
                >
                  {/* An off holder type of the «Qaytar» shows under its own name (owner Q97 a; the prototype's
                      select falls back to its first option, P:11630). */}
                  {[
                    ...data.types,
                    ...(keepsLinkedType &&
                    data.type &&
                    !data.types.some((type) => type.id === form.typeId)
                      ? [data.type]
                      : []),
                  ].map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.price ? `${type.name} · ${formatMoney(type.price)}` : type.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field
              label={t('materials.tara.move.qty')}
              required
              size="compact"
              error={refusedOn('qty')}
            >
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  min={0}
                  className={cn(CONTROL, 'tnum')}
                  placeholder={t('materials.tara.move.qtyPlaceholder')}
                  value={form.qty}
                  onChange={(event) => set({ qty: event.target.value })}
                />
              )}
            </Field>
          </div>
          {data.balance && <BalanceLine data={data} />}
          <div className="mb-3 grid grid-cols-2 items-end gap-3">
            <Field
              label={t('materials.tara.move.date')}
              required
              size="compact"
              error={refusedOn('date')}
            >
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  className={cn(CONTROL, 'tnum')}
                  value={form.date}
                  onChange={(event) => set({ date: event.target.value })}
                />
              )}
            </Field>
            {data.value !== null && data.type?.price ? (
              <div
                data-testid="tara-value"
                className="rounded-control border border-border bg-canvas px-[11px] py-[9px] text-compact font-bold text-info tnum"
              >
                {t('materials.tara.move.value', {
                  value: formatMoney(data.value),
                  qty: taraRaw(qtyMilli),
                  price: formatMoney(data.type.price),
                })}
              </div>
            ) : (
              <span />
            )}
          </div>
          {(fromShown || toShown) && (
            <div className="mb-3 grid grid-cols-2 gap-3">
              {fromShown && (
                <Field label={t('materials.tara.move.from')} required size="compact">
                  {(control) => (
                    <SearchSelect
                      {...control}
                      compact
                      inputClassName={CONTROL}
                      options={fromList ?? []}
                      value={form.from}
                      onChange={(from) => setPlace({ from })}
                      placeholder={t('materials.tara.move.placePlaceholder')}
                      emptyText={t('materials.tara.move.noPlace')}
                    />
                  )}
                </Field>
              )}
              {toShown && (
                <Field label={t('materials.tara.move.to')} required size="compact">
                  {(control) => (
                    <SearchSelect
                      {...control}
                      compact
                      inputClassName={CONTROL}
                      options={toList}
                      value={form.to}
                      // An alış farm has its own suppliers and persons: the picks start over (P:16187).
                      onChange={(to) =>
                        setPlace(
                          { to },
                          form.kind === 'alis'
                            ? { partyId: '', assignedById: '', paidById: '' }
                            : {},
                        )
                      }
                      placeholder={t('materials.tara.move.placePlaceholder')}
                      emptyText={t('materials.tara.move.noPlace')}
                    />
                  )}
                </Field>
              )}
            </div>
          )}
          {depositShownFor(form.kind, data, canMoney) && (
            <DepositField
              form={form}
              data={data}
              error={isDepositInvalid ? t('validation.positiveNumber') : depositRefusedText}
              onChange={(deposit) => set({ deposit })}
            />
          )}
          {depositSent !== null && (
            <DepositPersonField
              farmId={depositFarm}
              isTaken={isDepositTaken(form.kind)}
              value={form.depositPersonId}
              onChange={(depositPersonId) => set({ depositPersonId })}
            />
          )}
          {canMoney && form.kind === 'alis' && (
            <>
              <MoneyToggleRow
                text={t('materials.tara.move.moneyToggle')}
                checked={form.finOn}
                onChange={(finOn) => set({ finOn })}
              />
              {form.finOn && (
                <AlisMoneyBlock
                  farmId={(form.to || homeLoc).slice(2)}
                  value={data.value}
                  money={form}
                  onChange={set}
                />
              )}
            </>
          )}
          {canMoney && form.kind === 'qaldi' && data.value ? (
            <MoneyToggleRow
              text={t('materials.tara.move.incomeToggle', { amount: formatMoney(data.value) })}
              checked={form.maya}
              onChange={(maya) => set({ maya })}
            />
          ) : null}
          <Field
            label={t(
              form.kind === 'itki' ? 'materials.tara.move.lossNote' : 'materials.tara.move.note',
            )}
            required={form.kind === 'itki'}
            size="compact"
          >
            {(control) => (
              <Input
                {...control}
                className={CONTROL}
                placeholder={t('materials.tara.move.notePlaceholder')}
                // openapi tara-moves `reason` maxLength 200 (FF-e-4).
                maxLength={200}
                value={form.note}
                onChange={(event) => set({ note: event.target.value })}
              />
            )}
          </Field>
          {/* Shown only with a type (P:6284). */}
          {error && data.type && (
            <div
              role="alert"
              className="mt-3 flex items-center gap-[7px] rounded-control border border-danger-border bg-danger-tint px-3 py-[9px]"
            >
              <AlertCircle aria-hidden className="size-[14px] flex-none text-danger" />
              <span className="text-label font-semibold text-danger">{error}</span>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/** The balance under «Tara növü» / «Say» (P:6219-6221, P:11636-11644): the backend figures, red when over. */
function BalanceLine({ data }: { data: TaraMovePreview }) {
  const { t } = useTranslation();
  const balance = data.balance;
  const unit = data.type?.unit ?? '';
  if (!balance) return null;
  const isOver = balance.mode === 'FROM' && balance.isOver;
  const text =
    balance.mode === 'NO_FROM'
      ? t('materials.tara.move.balanceNoFrom')
      : balance.mode === 'ALIS'
        ? `${t('materials.tara.move.balanceNow', { place: balance.label, qty: taraQty(balance.haveMilli, unit) })}${
            balance.afterMilli === null
              ? ''
              : t('materials.tara.move.balanceAfter', { qty: taraRaw(balance.afterMilli) })
          }`
        : `${t(
            balance.side === 'PARTY'
              ? 'materials.tara.move.balanceParty'
              : 'materials.tara.move.balanceFarm',
            {
              place: balance.label,
              qty: taraQty(balance.haveMilli, unit),
            },
          )}${isOver ? t('materials.tara.move.balanceOver') : ''}`;
  return (
    <div
      data-testid="tara-balance"
      className={cn(
        '-mt-1 mb-3 rounded-lg border px-[11px] py-2 text-badge font-bold tnum',
        isOver
          ? 'border-danger-border bg-danger-tint text-danger-strong'
          : 'border-brand-100 bg-brand-50 text-brand-700',
      )}
    >
      {text}
    </div>
  );
}

/**
 * «Depozit alındı / qaytarıldı» (P:6239-6243, P:11777-11779) with its hint: the deposit is kassa money (owner Q460 a,
 * BR-50; overrides the P:6242 «yalnız izlənir» hint). `error`: a typed text that is no number (owner Q612 b), else the
 * backend's R-01 refusal (owner Q467 c).
 */
function DepositField({
  form,
  data,
  error,
  onChange,
}: {
  form: FormState;
  data: TaraMovePreview;
  error: string | null;
  onChange: (deposit: string) => void;
}) {
  const { t } = useTranslation();
  const hintId = useId();
  return (
    <div className="mb-3">
      <Field
        label={
          isDepositTaken(form.kind)
            ? t('materials.tara.move.depositIn')
            : t('materials.tara.move.depositBack', { amount: formatMoney(data.openDeposit ?? 0) })
        }
        error={error ?? undefined}
        size="compact"
      >
        {(control) => (
          <Input
            {...control}
            aria-describedby={[control['aria-describedby'], hintId].filter(Boolean).join(' ')}
            // Text, so «12,5» stays 12,5 (a number input drops the comma: 125 ₼; owner Q612 b).
            type="text"
            inputMode="decimal"
            className={cn(CONTROL, 'tnum')}
            placeholder="0"
            value={form.deposit}
            onChange={(event) => onChange(event.target.value)}
          />
        )}
      </Field>
      {/* 10.5px, 4px under the input (P:6242). */}
      <p id={hintId} className="mt-1 text-[10.5px] text-subtle">
        {t('materials.tara.move.depositHint')}
      </p>
    </div>
  );
}

/**
 * «Qəbul edən» / «Ödəyən» of a typed deposit (owner Q467 a): the active persons of that kassa who may take money in /
 * pay out (R-53, AN-91, AN-116).
 */
function DepositPersonField({
  farmId,
  isTaken,
  value,
  onChange,
}: {
  farmId: string;
  isTaken: boolean;
  value: string;
  onChange: (personId: string) => void;
}) {
  const { t } = useTranslation();
  const employees = useEmployeesQuery(farmId);
  const options = (employees.data ?? [])
    .filter((person) => person.active && (isTaken ? person.canReceive : person.canPayOut))
    .map((person) => ({ value: person.id, label: person.name }));
  return (
    <div className="mb-3">
      <Field
        label={t(
          isTaken ? 'materials.tara.move.depositReceiver' : 'materials.tara.move.depositPayer',
        )}
        required
        size="compact"
      >
        {(control) => (
          <SearchSelect
            {...control}
            compact
            inputClassName={CONTROL}
            options={options}
            value={value}
            onChange={onChange}
            placeholder={t('materials.tara.money.personPlaceholder')}
            emptyText={t('materials.tara.move.noPlace')}
          />
        )}
      </Field>
    </div>
  );
}

/**
 * Sent with gonder / satış; with qayıt / qaldı only when the «Haradan» party has an open deposit (P:11777-11779); only
 * for a role that writes finance, the deposit being kassa money (owner Q467 b).
 */
function depositShownFor(kind: TaraMoveKind, data: TaraMovePreview | undefined, canMoney: boolean) {
  if (!canMoney) return false;
  if (isDepositTaken(kind)) return true;
  return (kind === 'qayit' || kind === 'qaldi') && (data?.openDeposit ?? 0) > 0;
}

/** The pending body keys (whitelist refusal by name, no rule) and the text that says which feature waits. */
const PENDING_KEYS: Record<string, 'deposit' | 'toFarm' | 'purchase'> = {
  depositQepik: 'deposit',
  depositPersonId: 'deposit',
  toFarmId: 'toFarm',
  totalQepik: 'purchase',
  noMoneyRecord: 'purchase',
};
function pendingKeyRefused(failure: unknown) {
  if (!isApiError(failure) || failure.code !== 'VALIDATION' || failure.rule) return null;
  return PENDING_KEYS[failure.field ?? ''] ?? null;
}
/** The form field of a backend refusal (openapi `POST /v1/tara-moves/*`): over the place, too early, an off type. */
function refusedField(failure: unknown): 'qty' | 'date' | 'type' | null {
  if (!isApiError(failure)) return null;
  if (failure.code === 'STOCK_INSUFFICIENT') return 'qty';
  if (failure.rule === '3.7.5-tara-backdate') return 'date';
  if (failure.rule === '3.7.5-tara-inactive') return 'type';
  return null;
}

/**
 * The text of a backend refusal of the deposit (BR-50 «422 with a rule», gate BG5 G-27): over the party's open deposit
 * (`3.7.5-tara-deposit`, its `details.openDeposit` when sent), or the kassa cannot pay it back (R-01 / OVERDRAFT, its
 * `details.balance` when sent). null for any other refusal.
 */
function depositRefusal(failure: unknown, t: TFunction): string | null {
  if (!isApiError(failure)) return null;
  const details = (failure.details ?? {}) as Record<string, unknown>;
  const figure = (key: string) => {
    const value = details[key];
    return typeof value === 'number' ? value : null;
  };
  if (failure.rule === '3.7.5-tara-deposit') {
    const open = figure('openDeposit');
    if (open === null) return t('materials.tara.move.depositOverServer');
    return open > 0
      ? t('materials.tara.move.errors.depositOver', { amount: formatMoney(open) })
      : t('materials.tara.move.errors.depositNone');
  }
  if (failure.code === 'OVERDRAFT' || failure.rule === 'R-01') {
    const balance = figure('balance');
    return balance === null
      ? t('materials.tara.move.depositKassaShortNoFigure')
      : t('materials.tara.move.depositKassaShort', { amount: formatMoney(balance) });
  }
  return null;
}

/** The first failing rule (P:11645-11658). */
type ErrorKey =
  | 'type'
  | 'noHolder'
  | 'qty'
  | 'date'
  | 'from'
  | 'to'
  | 'same'
  | 'lossNote'
  | 'over'
  | 'depositOver'
  | 'depositNone'
  | 'depositReceiver'
  | 'depositPayer'
  | 'assigned'
  | 'payer';
function firstError(
  form: FormState,
  qtyMilli: number,
  /** The alış money record amount; 0 = none, so no person is needed. */
  moneyQepik: number,
  /** The deposit sent (null = none): it needs its kassa person (owner Q467 a). */
  depositQepik: number | null,
  canMoney: boolean,
  data: TaraMovePreview,
  /** undefined while the kind / type is first asked. */
  fromList: TaraMovePreview['fromOptions'] | undefined,
  toList: TaraMovePreview['toOptions'],
): { key: ErrorKey; values?: Record<string, string> } | null {
  const key = (name: ErrorKey, values?: Record<string, string>) => ({
    key: name,
    ...(values ? { values } : {}),
  });
  if (!data.type) return key('type');
  if (HOLDER_KINDS.includes(form.kind) && fromList?.length === 0) return key('noHolder');
  if (qtyMilli <= 0) return key('qty');
  if (!form.date) return key('date');
  if (fromList?.length && !form.from) return key('from');
  if (toList.length && !form.to) return key('to');
  if (form.from && form.to && form.from === form.to) return key('same');
  if (form.kind === 'itki' && form.note.trim().length < 3) return key('lossNote');
  if (data.balance?.mode === 'FROM' && data.balance.isOver)
    return key('over', {
      place: data.balance.label,
      qty: taraQty(data.balance.haveMilli, data.type.unit),
    });
  // Only a shown deposit is checked (owner Q90 a, gate B11d1 G-17).
  if (data.depositOver && depositShownFor(form.kind, data, canMoney))
    return data.openDeposit
      ? key('depositOver', { amount: formatMoney(data.openDeposit) })
      : key('depositNone');
  if (depositQepik && !form.depositPersonId)
    return key(isDepositTaken(form.kind) ? 'depositReceiver' : 'depositPayer');
  // Rules 10-11 (P:11656-11658): the persons of an alış money record.
  if (moneyQepik > 0 && !form.assignedById) return key('assigned');
  if (moneyQepik > 0 && form.payment === 'PAID' && !form.paidById) return key('payer');
  return null;
}
