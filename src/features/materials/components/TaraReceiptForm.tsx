import type { TFunction } from 'i18next';
import { AlertCircle, Receipt } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { accessOf, useCurrentUser } from '@/features/auth';
import { useAccess, useWriteErrorText } from '@/features/farm-scope';
import { isDecimal, MILLI, QEPIK_PER_MANAT, toScaled } from '@/features/field-work';
import { financePermissions, useCashPayerOptions, type TaraIncomeState } from '@/features/finance';
import { todayIso } from '@/features/plantings';
import { isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { isMoney } from '@/shared/lib/isMoney';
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
  leftBody,
  TARA_MOVE_KINDS,
  useCreateTaraMove,
  useTaraMovePreviewQuery,
  useTaraTypesQuery,
  type CreateTaraMoveRequest,
  type TaraMoveDraft,
  type TaraMoveKind,
  type TaraMovePreview,
  type TaraReturnLink,
} from '../api/taraApi';
import { taraQty, taraRaw } from '../format';
import { materialPermissions } from '../permissions';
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
/** The farm whose types the backend takes (`receiptFields`): a side's farm, else the active one; qayıt the active one. */
const typeFarmOf = (
  { kind, from, to }: Pick<FormState, 'kind' | 'from' | 'to'>,
  homeLoc: string,
) => (kind === 'qayit' ? homeLoc.slice(2) : kassaFarmOf(from, to, homeLoc));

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
  // A type belongs to one farm and the backend refuses another's: a place in another farm drops it (and the «Qaytar» link),
  // then the answer names the new farm's same-name type, or it stays empty (owner Q89 a, Q762 a). So does a party of
  // another «Haradan» farm.
  const set = (patch: Partial<FormState>) =>
    setForm((current) => {
      const next = { ...current, ...patch };
      // The tara goes to another farm: the backend refuses the same one, so its answer would name no types.
      if (next.kind === 'kocur' && next.from !== '' && next.to === next.from) next.to = '';
      if (typeFarmOf(next, homeLoc) === typeFarmOf(current, homeLoc)) return next;
      return {
        ...next,
        typeId: '',
        link: null,
        ...(patch.to === undefined && next.to.startsWith('p:') ? { to: '' } : {}),
      };
    });
  // The opener's prefill and today are start values (owner Q717 a, Q722 a); text as the save trims it.
  const dirty = useChanged(
    ...Object.values(form).map((value) => (typeof value === 'string' ? value.trim() : value)),
  );
  const qtyMilli = positive(form.qty, MILLI);
  const [lastAnswer, setLastAnswer] = useState<TaraMovePreview | undefined>();
  // The money toggles write finance records: a role without finance write gets the receipt alone (gate G-4; owner Q3:
  // write rules follow the backend RBAC, finance writes are Sahib and Mühasib, AC-7).
  const canMoney = financePermissions(useAccess()).canWrite;
  const depositFarm = kassaFarmOf(form.from, form.to, homeLoc);
  // The deposit follows the rights on its kassa's farm; the Menecer writes it too (owner Q757 a).
  const kassaAccess = accessOf(useCurrentUser(), depositFarm);
  const isDepositShown = depositShownFor(form.kind, lastAnswer, {
    canDeposit: financePermissions(kassaAccess).canWriteTaraDeposits,
    seesMoney: materialPermissions(kassaAccess).seesMoney,
  });
  // A hidden deposit counts as empty (owner Q90 a, gate B11d1 G-7): only a shown field sends or checks it.
  const depositSent = isDepositShown ? positive(form.deposit, QEPIK_PER_MANAT) || null : null;
  // A text field taking «,» and «.» (owner Q612 b): typed text that is no number is the field's error, nothing is sent.
  const isDepositInvalid = isDepositShown && form.deposit.trim() !== '' && !isMoney(form.deposit);
  // The backend's refusal of a deposit (BR-50: over the open deposit, or R-01 the kassa cannot pay it back, owner Q467 c)
  // stays under the field for that figure and kassa (gate BG5 G-27).
  const [depositRefused, setDepositRefused] = useState<{ key: string; text: string } | null>(null);
  const shortKey = `${String(depositSent)}|${depositFarm}|${form.kind}|${form.date}`;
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
  // The backend's preview refuses the inter-farm «Qaytar» of a switched-off type that its save takes (BR-84, owner Q97 a):
  // the places are then asked without the type; its name and price come from the types, its balance is the save's check.
  const [isOffReturn, setIsOffReturn] = useState(false);
  const isLinkedMove = !!form.link && form.kind === 'kocur';
  const asksNoType = isOffReturn && isLinkedMove;
  const offType = useTaraTypesQuery(farmId, isOffReturn).data?.find(
    (type) => type.id === form.typeId,
  );
  const draft: TaraMoveDraft = {
    farmId,
    kind: form.kind,
    typeId: asksNoType ? '' : form.typeId,
    from: form.from || null,
    to: form.to || null,
    qtyMilli: typed.debounced.qtyMilli,
    // A kind without a deposit is refused with one: a field just hidden never waits for the typing.
    depositQepik: depositSent === null ? null : typed.debounced.depositQepik,
  };
  // openapi: the same `clientUuid` returns the move it wrote.
  const retryKey = useRetryKey();
  const preview = useTaraMovePreviewQuery(draft);
  // A draft the backend refuses (422) keeps the form with its last answer and says why; any other failure is an error.
  const refusal =
    isApiError(preview.error) && preview.error.status === 422 && preview.isError
      ? preview.error
      : null;
  if (refusal?.rule === '3.7.5-tara-inactive' && isLinkedMove && !isOffReturn) setIsOffReturn(true);
  const shown = preview.data ?? (refusal ? lastAnswer : undefined);
  const data =
    shown && offType && (asksNoType || refusal)
      ? { ...shown, type: { ...offType, price: offType.price ?? null } }
      : shown;
  const isFresh = isFreshAnswer(preview, typed.isCurrent) && !preview.isError;
  const isOwnAnswer = !!preview.data && !preview.isPlaceholderData;
  // The last type's name: a cleared type comes back as the new farm's same-name one (owner Q89 a).
  const [typeName, setTypeName] = useState('');
  // «Haradan» lists depend on the kind (the holders on the type too), «Hara» lists on the kind (P:11622-11629): each
  // answer is kept by that key, so a typed figure or a place pick keeps the list, and a new kind or type never offers the
  // previous one's (gate B11d1 G-2, G-18).
  const fromKey = HOLDER_KINDS.includes(form.kind) ? `${form.kind}|${form.typeId}` : form.kind;
  const [fromFor, setFromFor] = useState<Record<string, TaraMovePreview['fromOptions']>>({});
  const [toFor, setToFor] = useState<Record<string, TaraMovePreview['toOptions']>>({});
  // Derived while rendering (React «adjusting state on a prop change»): each own answer is kept for the deposit rule and
  // the lists; a place in another farm takes that farm's same-name type, else none (owner Q89 a, Q762 a, gate B11d1 G-6),
  // and that type change clears a holder «Haradan» and the «Qaytar» link like a picked one (P:11774, gate B11d1 G-19,
  // B11e2b G-1). The «Qaytar» of an off holder type keeps it (`_ttOfF`, P:11446, gate B11e2b G-1).
  const keepsLinkedType =
    !!form.link &&
    // A kind change that empties «Haradan» picks no other farm (P:11620, gate G-9).
    (form.from === prefill.from || form.from === '') &&
    (asksNoType || data?.type?.id === form.typeId);
  if (isOwnAnswer && data && lastAnswer !== preview.data) {
    setLastAnswer(preview.data);
    if (data.type) setTypeName(data.type.name);
    setFromFor({ ...fromFor, [fromKey]: data.fromOptions });
    setToFor({ ...toFor, [form.kind]: data.toOptions });
    if (
      data.types.length &&
      !keepsLinkedType &&
      !data.types.some((type) => type.id === form.typeId)
    ) {
      const name = (data.type?.name ?? typeName).trim().toLocaleLowerCase('az');
      const next =
        data.types.find((type) => type.name.trim().toLocaleLowerCase('az') === name)?.id ??
        (name === '' ? (data.types[0]?.id ?? '') : '');
      if (next !== form.typeId)
        setForm({
          ...form,
          typeId: next,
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
  // The alış money record (P:11632-11634): the typed amount, else the receipt value; 0 writes none.
  const isTyped = !!form.amount.trim();
  // Finer than a qepik; 0 or less stays «no money record» (rules 10-11).
  const isAmountBad =
    canMoney &&
    form.kind === 'alis' &&
    form.finOn &&
    Number(form.amount) > 0 &&
    !isMoney(form.amount);
  const moneyQepik =
    canMoney && form.kind === 'alis' && form.finOn
      ? isTyped
        ? positive(form.amount, QEPIK_PER_MANAT)
        : (data?.value ?? 0)
      : 0;
  // qaldı with a value and the toggle on opens the Gəlir drawer (P:11663).
  const link =
    canMoney && form.kind === 'qaldi' && form.maya && data?.value ? data.moneyLink : null;
  // The backend's refusal of a field (409 STOCK_INSUFFICIENT, 422 3.7.5-tara-backdate / -inactive, 3.0.9-3) stays under
  // that field until the draft changes.
  const serverKey = JSON.stringify([
    form.kind,
    form.typeId,
    form.qty,
    form.date,
    form.from,
    form.to,
  ]);
  const [refused, setRefused] = useState<(FieldRefusal & { key: string }) | null>(null);
  const place = data?.balance && data.balance.mode !== 'NO_FROM' ? data.balance.label : '';
  const draftRefused = refusal && fieldRefusal(refusal, place, t);
  const refusedOn = (field: FieldRefusal['field']) =>
    refused?.key === serverKey && refused.field === field
      ? refused.text
      : draftRefused?.field === field
        ? draftRefused.text
        : undefined;
  // A farm without an active type has nothing to pick.
  const hasNoType = isOwnAnswer && !asksNoType && data?.types.length === 0;
  const needsType = isOwnAnswer && !asksNoType && form.typeId === '';

  const failed = data
    ? firstError(form, qtyMilli, moneyQepik, depositSent, isDepositShown, data, fromList, toList)
    : null;
  const error = failed
    ? t(`materials.tara.move.errors.${failed.key}`, failed.values)
    : refusal && !draftRefused
      ? refusal.field === 'partyId'
        ? t(`materials.tara.move.errors.${isDepositTaken(form.kind) ? 'to' : 'from'}`)
        : writeErrorText(refusal)
      : null;
  const canSave =
    !!data &&
    isFresh &&
    error === null &&
    depositRefusedText === null &&
    !isDepositInvalid &&
    !isAmountBad &&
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
    // The type's price comes with the preview, not from the person: it may move between two clicks of one receipt.
    const clientUuid = retryKey({ ...body, unitPrice: undefined });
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
          const field = fieldRefusal(failure, place, t);
          if (field) {
            setRefused({ key: serverKey, ...field });
            return;
          }
          const deposit = depositSent === null ? null : depositRefusal(failure, t);
          if (deposit) {
            setDepositRefused({ key: shortKey, text: deposit });
            return;
          }
          toast.error((body.money && purchaseRefusal(failure, t)) || writeErrorText(failure));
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
      {preview.isError && !data ? (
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
              error={
                refusedOn('type') ??
                (hasNoType
                  ? t('materials.tara.move.noType')
                  : needsType
                    ? t('materials.tara.move.errors.type')
                    : undefined)
              }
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
                  {form.typeId === '' && <option value="">—</option>}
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
          {isDepositShown && (
            <DepositField
              form={form}
              data={data}
              error={
                isDepositInvalid
                  ? t(
                      isDecimal(form.deposit)
                        ? 'validation.moneyDecimals'
                        : 'validation.positiveNumber',
                    )
                  : depositRefusedText
              }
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
                  amountError={isAmountBad ? t('validation.moneyDecimals') : undefined}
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
          {error && (data.type || refusal) && (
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
 * «Qəbul edən» / «Ödəyən» of a typed deposit (owner Q467 a): the kassa's cash list, who may take money in / pay out
 * (R-53): employees with the grant and system users.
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
  const options = useCashPayerOptions(farmId, isTaken ? 'IN' : 'OUT');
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
 * Sent with gonder / satış; with qayıt / qaldı only when the «Haradan» party has an open deposit (P:11777-11779). A
 * payback also needs the money seen on the kassa's farm (the backend refuses it blind, 403).
 */
function depositShownFor(
  kind: TaraMoveKind,
  data: TaraMovePreview | undefined,
  { canDeposit, seesMoney }: { canDeposit: boolean; seesMoney: boolean },
) {
  if (!canDeposit) return false;
  if (isDepositTaken(kind)) return true;
  return seesMoney && (kind === 'qayit' || kind === 'qaldi') && (data?.openDeposit ?? 0) > 0;
}

/** The form field and text of a backend refusal (openapi `POST /v1/tara-moves/*` and the preview). */
type FieldRefusal = { field: 'qty' | 'date' | 'type'; text: string };
function fieldRefusal(failure: unknown, place: string, t: TFunction): FieldRefusal | null {
  if (!isApiError(failure)) return null;
  if (failure.code === 'STOCK_INSUFFICIENT')
    return { field: 'qty', text: t('materials.tara.move.errors.overServer', { place }) };
  // The purchase's date rule names no field, so the rule does.
  if (failure.rule === '3.0.9-3')
    return { field: 'date', text: t('materials.tara.move.errors.futureDate') };
  if (failure.rule === '3.7.5-tara-backdate')
    return { field: 'date', text: t('materials.tara.move.errors.backdate') };
  if (failure.rule === '3.7.5-tara-inactive')
    return { field: 'type', text: t('materials.tara.move.errors.inactive') };
  // A transfer into a farm whose type of this name counts in another unit.
  if (failure.field === 'toTypeId')
    return { field: 'type', text: t('materials.tara.move.errors.otherUnit') };
  return failure.field === 'typeId'
    ? { field: 'type', text: t('materials.tara.move.errors.type') }
    : null;
}

/** The text of a refused alış payment (the purchase drawer's own for the kassa and the due date). */
function purchaseRefusal(failure: unknown, t: TFunction): string | null {
  if (!isApiError(failure)) return null;
  if (failure.code === 'OVERDRAFT') return t('materials.purchaseForm.errors.overdraft');
  if (failure.code === 'HARD_CAP_RETRO') return t('materials.tara.move.errors.pastDay');
  return failure.rule === 'R-28' ? t('materials.purchaseForm.errors.duePast') : null;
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
  if (failure.code === 'HARD_CAP_RETRO') return t('materials.tara.move.errors.pastDay');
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
  isDepositShown: boolean,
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
  if (data.depositOver && isDepositShown)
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
