import type { TFunction } from 'i18next';
import { TriangleAlert, XCircle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAccess, useWriteErrorText } from '@/features/farm-scope';
import { MILLI } from '@/features/field-work';
import { materialPermissions } from '@/features/materials';
import { MODULE_PATHS } from '@/shared/config/routes';
import { isApiError, isFieldRefusal } from '@/shared/api';
import { formatDate, formatMoney, formatUpTo } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, DialogClose, Modal, Textarea, toast } from '@/shared/ui';
import { checkedKassa, moneyText, refusalDetail, spentKassa, type SpentKassa } from '../records';
import { useVoidExpenseMutation } from '../api/useFinanceMutations';
import { useVoidCheckQuery } from '../api/useFinanceQueries';
import type { ExpenseRow } from '../types';

/**
 * The void reason: 3 .. 200 letters (`fcReason`, P:16069; openapi `VoidFinanceRequestDTO` / `VoidPurchaseRequestDTO`
 * reason, owner Q572 a; BG6 G-24).
 */
const MIN_REASON = 3;
const MAX_REASON = 200;
/** The backend's rule of a closed shipment (`BEf:finance.constant.ts:63`): its sale is not voided until reopened. */
const SHIPMENT_CLOSED = '3.8.5-shipment';

/** A bought lot a sale took from (423), and one the Sahib closed (409): BE `lot.service.ts` cancel. */
const LOT_SOLD = '3.8.5-lot';
const LOT_CLOSED = 'lot-closed';
/** A cost of a load the Sahib closed (409, BE finance.constant.ts:168). */
const SHIP_CLOSED = 'ship-closed';

/** A purchase on credit whose supplier was deleted since: its debt cannot be moved back. */
const PARTY_DELETED = '3.8.5-party';
/** A record its own document wrote, and one whose employee was deleted (BE fin-event.service.ts cancel). */
const BY_SOURCE = '3.8.5-source';
const EMPLOYEE_DELETED = '3.9.5-employee';
/** A salary whose month could not be booked again: its employee is not, or was not yet, paid by the month. */
const NOT_MONTHLY = '3.8.5-payroll';

/** The refusals with a text of their own, by the backend's rule. */
const OWN_TEXT: Partial<
  Record<
    string,
    | 'shipmentClosed'
    | 'partyDeleted'
    | 'lotSold'
    | 'lotClosed'
    | 'bySource'
    | 'employeeDeleted'
    | 'notMonthly'
  >
> = {
  [SHIPMENT_CLOSED]: 'shipmentClosed',
  [PARTY_DELETED]: 'partyDeleted',
  [LOT_SOLD]: 'lotSold',
  [LOT_CLOSED]: 'lotClosed',
  [BY_SOURCE]: 'bySource',
  [EMPLOYEE_DELETED]: 'employeeDeleted',
  [NOT_MONTHLY]: 'notMonthly',
};

/** The refusals that name the document to put right first: a closed lot or load, or tara the customer no longer holds. */
function namedRefusal(error: unknown, t: TFunction): string | null {
  if (!isApiError(error)) return null;
  const docNo = refusalDetail(error, 'docNo');
  if (docNo !== null && error.rule === LOT_CLOSED)
    return t('finance.voidExpense.lotClosedNamed', { docNo });
  if (docNo !== null && error.rule === SHIP_CLOSED)
    return t('finance.voidExpense.shipClosedNamed', { docNo });
  const { details } = error;
  const short: unknown =
    error.field === 'taraLines' && typeof details === 'object' && details !== null
      ? Reflect.get(details, 'shortMilli')
      : null;
  return typeof short === 'number' && short > 0
    ? t('finance.voidExpense.taraShort', { count: formatUpTo(short / MILLI, 3) })
    : null;
}

/** Blocks the backend answers with 423 (S8:199, PMt:41): a payment that names the debt, or a touched purchase batch. */
type Block = { kind: 'PAID'; docNo: string | null } | { kind: 'BATCH' };

function blockOf(error: unknown): Block | null {
  if (!isApiError(error) || error.code !== 'LOCKED') return null;
  if (error.rule === '3.9.5-named')
    return { kind: 'PAID', docNo: refusalDetail(error, 'paymentDocNo') };
  if (error.rule === 'R-13') return { kind: 'BATCH' };
  return null;
}

/**
 * F7 «Maliyyə qeydini ləğv et?» for a Məsrəf row (FINANCE_SPEC 3.6, P:3906-3925, logic P:16060-16110): a typed-in or
 * salary event or a tara purchase's money (`/finance/events/{id}/cancel`), a material purchase (`/purchases/{id}/void`,
 * Q45 a), a fuel one (`/fuel-moves/{id}/void`) or a bought lot (`/finance/lots/{id}/cancel`). Only a payment that names
 * the debt holds it (423 `3.9.5-named`, with its number): a share of a general payment becomes the party's advance. A
 * touched batch is the other 423 (R-13).
 */
export function VoidExpenseDialog({
  row,
  covered = 0,
  onClose,
}: {
  row: ExpenseRow;
  /** A sale: what payments closed of it, the amber F-S3 line (P:16071); null = not sent (AN-93), no line. */
  covered?: number | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const cancel = useVoidExpenseMutation();
  const [reason, setReason] = useState('');
  const [block, setBlock] = useState<Block | null>(null);
  const [spentAnswer, setSpent] = useState<SpentKassa | null>(null);
  // A sale paid in cash takes its money back out: checked when the dialog opens (audit M-18).
  const isChecked = row.kind === 'INCOME' && row.source !== 'PURCHASE' && row.state === 'PAID';
  const check = useVoidCheckQuery(
    isChecked ? { kind: 'finance/events', id: row.id, farmId: row.farmId } : null,
  );
  const spent = spentAnswer ?? checkedKassa(check.data?.block);
  const isChecking = isChecked && check.isPending;
  const trimmed = reason.trim();
  // The backend's 422 on `reason` lands on the field (Q572 a); a new reason clears it.
  const [isRefused, setIsRefused] = useState(false);
  const isTooLong = trimmed.length > MAX_REASON;
  const isComplete = trimmed.length >= MIN_REASON && !isTooLong && !isRefused;
  // A record tied to a tara receipt: «Say balansı köhnə qaldı» follows the void (P:16312-16315).
  const [staleOf, setStaleOf] = useState<string | null>(null);
  const isPurchase = row.source === 'PURCHASE';

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const confirm = () => {
    if (!isComplete || block) return;
    // The promise, not mutate's callbacks: voiding the last row of a card that hides when empty (other income) unmounts
    // this dialog before the other refetches end, and TanStack drops the callbacks of an unmounted observer (MX-4).
    return cancel.mutateAsync({ row, reason: trimmed }).then(
      () => {
        toast.success(t('finance.voidExpense.done', { docNo: row.docNo ?? '' }));
        // The backend names a tara purchase by its module; its number is the receipt's.
        if (row.sourceModule === 'tara' && row.docNo) setStaleOf(row.docNo);
        else onClose();
      },
      (error: unknown) => {
        const found = blockOf(error);
        if (found) {
          setBlock(found);
          return;
        }
        const kassa = spentKassa(error);
        if (kassa !== null) {
          setSpent(kassa);
          return;
        }
        if (isFieldRefusal(error) && error.field === 'reason') {
          setIsRefused(true);
          return;
        }
        // A sale whose load the Sahib closed (OQ2 §49 Y9): reopened first (409 `3.8.5-shipment`).
        // Its tara moved since (owner Q628 a / Q630 a: 409 STOCK_INSUFFICIENT on `taraLines`): the return comes first.
        const own =
          isApiError(error) &&
          (OWN_TEXT[error.rule ?? ''] ?? (error.field === 'taraLines' && 'taraMoved'));
        toast.error(
          namedRefusal(error, t) ?? (own ? t(`finance.voidExpense.${own}`) : writeErrorText(error)),
        );
        // A second void (409 STALE_UPDATE) has nothing left to do here.
        if (isApiError(error) && error.code === 'STALE_UPDATE') onClose();
      },
    );
  };

  if (staleOf) {
    return <TaraStaleDialog docNo={row.docNo ?? ''} receiptId={staleOf} onClose={onClose} />;
  }

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={trimmed !== ''}
      busy={inFlight.pending}
      width="narrow"
      grows
      // 22px at the sides below 960 px (P:3995, audit M-23).
      className="max-lg:px-[22px]"
      variant="confirm"
      title={t('finance.voidPayment.title')}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-danger-soft">
          <XCircle aria-hidden className="size-[18px] text-danger" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('finance.payment.dismiss')}
            </Button>
          </DialogClose>
          <Button
            variant="danger"
            size="lg"
            onClick={() => inFlight.run(confirm)}
            disabled={!isComplete || block !== null || spent !== null || isChecking}
            loading={inFlight.pending}
          >
            {t('finance.voidPayment.confirm')}
          </Button>
        </>
      }
    >
      <div className="-mt-1 -mb-0.5 flex flex-col gap-2">
        <p className="text-compact font-semibold text-ink-3 tnum">
          {[
            row.docNo ?? '—',
            isPurchase
              ? t(
                  row.sourceModule === 'lot'
                    ? 'finance.voidExpense.lot'
                    : row.sourceModule === 'fuel'
                      ? 'finance.voidExpense.fuel'
                      : 'finance.voidExpense.purchase',
                )
              : t(`finance.voidExpense.kind.${row.kind}`),
            isPurchase ? row.description : null,
            moneyText(row.amount),
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <p className="mb-1 text-compact leading-[1.55] text-muted">
          {t('finance.voidPayment.text')}
        </p>
        <Textarea
          rows={2}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            setIsRefused(false);
          }}
          aria-label={t('finance.voidPayment.reasonLabel')}
          placeholder={t('finance.voidPayment.reason')}
          className="rounded-control px-3 py-[10px] text-body"
        />
        {(isTooLong || isRefused) && (
          <p role="alert" className="text-label text-danger">
            {/* The length text only for a length refusal; another 422 on `reason` says only that it was refused
                (BG6 G-50). */}
            {t(
              isTooLong
                ? 'validation.textTooLong'
                : trimmed.length < MIN_REASON
                  ? 'validation.reasonTooShort'
                  : 'validation.textRefused',
            )}
          </p>
        )}
        {covered !== null && covered > 0 && (
          <Callout tone="warning" className="text-label">
            {t('finance.voidExpense.coveredWarn', {
              amount: formatMoney(covered),
              party: row.partyName ?? t('finance.voidExpense.partyFallback'),
            })}
          </Callout>
        )}
        {spent !== null && (
          <Callout tone="danger" className="text-label">
            {spent.code === 'HARD_CAP_RETRO' && spent.day !== null && spent.closing !== null
              ? t('finance.voidPayment.spentRetro', {
                  farm: row.farmName,
                  day: formatDate(spent.day),
                  closing: formatMoney(spent.closing),
                })
              : spent.balance === null
                ? t('finance.voidExpense.spentNoFigure', { farm: row.farmName })
                : t('finance.voidExpense.spent', {
                    farm: row.farmName,
                    balance: formatMoney(spent.balance),
                    amount: moneyText(row.amount),
                  })}
          </Callout>
        )}
        {block && (
          <Callout tone="danger" className="text-label">
            {block.kind === 'BATCH'
              ? t(
                  row.sourceModule === 'fuel'
                    ? 'finance.voidExpense.fuelBlock'
                    : 'finance.voidExpense.batchBlock',
                )
              : block.docNo === null
                ? t('finance.voidExpense.paidBlockNoNumber')
                : t('finance.voidExpense.paidBlock', { docNo: block.docNo })}
          </Callout>
        )}
      </div>
    </Modal>
  );
}

/**
 * «Say balansı köhnə qaldı» (P:6448-6462, Modals map §8): the void took back the money only, the tara receipt still
 * stands. «Sayıma keç» opens the Tara count (P:11770), for a role that writes tara.
 */
function TaraStaleDialog({
  docNo,
  receiptId,
  onClose,
}: {
  docNo: string;
  receiptId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canCount = materialPermissions(useAccess()).canWrite;
  return (
    <Modal
      open
      // No input: Escape and an outside click close it (owner Q717 a).
      onOpenChange={(open) => !open && onClose()}
      width="movement"
      // Card padding 22 (P:6450) under 960 px.
      className="max-lg:px-[22px]"
      variant="confirm"
      overlay="agri"
      title={t('finance.voidExpense.taraStale.title')}
      icon={
        // 11px to the title (P:6451).
        <span className="me-px flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-warning-soft">
          <TriangleAlert aria-hidden className="size-[18px] text-warning" />
        </span>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('finance.voidExpense.taraStale.ok')}
          </Button>
          {canCount && (
            <Button
              size="lg"
              onClick={() => {
                onClose();
                void navigate(MODULE_PATHS.materials, { state: { taraCount: true } });
              }}
            >
              {t('finance.voidExpense.taraStale.count')}
            </Button>
          )}
        </>
      }
    >
      {/* 16px above the buttons (P:6455). */}
      <p className="-mb-[6px] text-body leading-[1.6] text-ink-3">
        {t('finance.voidExpense.taraStale.text', { docNo, receiptId })}
      </p>
    </Modal>
  );
}
