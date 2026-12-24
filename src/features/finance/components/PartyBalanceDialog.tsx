import { ArrowDownLeft, ChevronRight, Info } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatMoney, formatWeight } from '@/shared/lib/format';
import { Button, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import { usePartyBalanceQuery } from '../api/useFinanceQueries';
import type { PartyBalance, PayeeItem, PaymentPayee } from '../types';
import { LateChip } from './BalanceBits';
import { ExpenseDetailDialog } from './ExpenseDetailDialog';
import { NisyeDetailDialog } from './NisyeDetailDialog';
import { PaymentDialog } from './PaymentDialog';

type OpenItem = Pick<PayeeItem, 'id' | 'kind' | 'docNo' | 'description'>;

/** A summary line the backend does not send yet (AN-104) is «—»; a zero one is left out like the prototype's. */
const amountLine = (value: number | null) =>
  value === null ? '—' : value > 0 ? formatMoney(value) : null;

/**
 * «Alacaq — kənar tərəf» detail (F-B6, P:3370-3392, logic P:12795-12838): what the party's open receivable is made
 * of. Every line is the backend's (`GET /v1/balances/{partyId}`, BW8j2: the debts with what is open, the opening among
 * them); sales total, payments in, the last movement and the advance block are pending extras, «—» without (AN-104). An open sale opens its nisyə detail, a
 * record or credit purchase its record detail (P:12828, audit M-1); the nisyə «Ödəniş al» pays that sale (M-3). A
 * party that is not a customer holding our advance gets the advance version (P:12802-12817, audit M-4, AN-147).
 */
export function PartyBalanceDialog({
  farmId,
  partyId,
  partyName,
  onClose,
}: {
  farmId: string;
  partyId: string;
  /** From the list row: the title also while loading or after an error. */
  partyName: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const balance = usePartyBalanceQuery(farmId, partyId);
  const data = balance.data;
  const [item, setItem] = useState<OpenItem | null>(null);
  const [payee, setPayee] = useState<PaymentPayee | null>(null);
  const opening = data?.opening;
  const advance = data?.advance ?? null;
  const advanceLines = (
    adv: NonNullable<typeof advance>,
    party: PartyBalance,
  ): [string, string | null][] => [
    [
      t('finance.partyBalance.party'),
      `${party.partyName} · ${t(`finance.balances.types.${party.partyType}`)}`,
    ],
    [t('finance.partyBalance.kassa'), t('finance.movement.kassaOf', { farm: party.farmName })],
    [
      t('finance.partyBalance.advance.paidOut'),
      adv.paidOut > 0
        ? t('finance.partyBalance.advance.receipts', {
            amount: formatMoney(adv.paidOut),
            count: adv.paidOutCount,
          })
        : null,
    ],
    [
      t('finance.partyBalance.advance.refunded'),
      adv.refunded > 0
        ? `− ${t('finance.partyBalance.advance.receipts', {
            amount: formatMoney(adv.refunded),
            count: adv.refundedCount,
          })}`
        : null,
    ],
    [
      t('finance.partyBalance.advance.owed'),
      adv.owed > 0
        ? `− ${t('finance.partyBalance.advance.records', {
            amount: formatMoney(adv.owed),
            count: adv.owedCount,
          })}`
        : null,
    ],
    [
      t('finance.partyBalance.advance.opening'),
      adv.opening !== 0 ? formatMoney(adv.opening) : null,
    ],
    [
      t('finance.partyBalance.advance.creditIncome'),
      adv.creditIncome > 0 ? formatMoney(adv.creditIncome) : null,
    ],
    [t('finance.partyBalance.advance.left'), formatMoney(party.amount)],
    [
      t('finance.partyBalance.advance.lastMove'),
      party.lastMovementDate ? formatDate(party.lastMovementDate) : '—',
    ],
  ];
  // The rows under the lines: open items, or the advance's covered records (booked amount, coverage).
  const rows = advance
    ? advance.records.map((record) => ({
        item: {
          id: record.id,
          kind: 'EVENT' as const,
          docNo: record.docNo,
          description: record.description,
        },
        businessDate: record.businessDate,
        sub: `${record.description} · ${t(`finance.partyBalance.advance.coverage.${record.coverage}`)}`,
        amount: record.amount,
        overdueDays: null,
      }))
    : (data?.items ?? [])
        .filter((item) => item.kind !== 'OPENING')
        .map((item) => ({
          item,
          businessDate: item.businessDate,
          sub: [
            item.description,
            item.kind === 'SALE' ? item.docNo : null,
            item.quantityGram ? formatWeight(item.quantityGram) : null,
          ]
            .filter(Boolean)
            .join(' · '),
          amount: item.remaining,
          overdueDays: item.overdueDays,
        }));
  const lines: [string, string | null][] =
    advance && data
      ? advanceLines(advance, data)
      : data
        ? [
            [
              t(
                data.partyType === 'CUSTOMER'
                  ? 'finance.partyBalance.customer'
                  : 'finance.partyBalance.party',
              ),
              data.partyName,
            ],
            [
              t('finance.partyBalance.kassa'),
              t('finance.movement.kassaOf', { farm: data.farmName }),
            ],
            [
              t('finance.partyBalance.opening'),
              opening
                ? opening.remaining === 0
                  ? t('finance.partyBalance.openingPaid', { amount: formatMoney(opening.amount) })
                  : t('finance.partyBalance.openingOpen', {
                      remaining: formatMoney(opening.remaining),
                      amount: formatMoney(opening.amount),
                    })
                : null,
            ],
            [t('finance.partyBalance.sales'), amountLine(data.salesTotal)],
            [t('finance.partyBalance.paymentsIn'), amountLine(data.paymentsIn)],
            [
              t('finance.partyBalance.lastMove'),
              data.lastMovementDate ? formatDate(data.lastMovementDate) : '—',
            ],
            [
              t('finance.partyBalance.age'),
              data.ageBucket ? t(`finance.balances.ages.${data.ageBucket}`) : '—',
            ],
            [t('finance.partyBalance.current'), formatMoney(data.amount)],
          ]
        : [];

  // An opened item replaces this dialog (`set({ arDetail:null, … })`, P:12828); closing it ends on the list.
  if (item || payee) {
    return (
      <>
        {item?.kind === 'SALE' && data && (
          <NisyeDetailDialog
            saleId={item.id}
            farmId={data.farmId}
            docNo={item.docNo}
            onClose={onClose}
            onPay={(sale) => {
              // The nisyə detail closes; the payment names the sale (P:12770).
              setItem(null);
              setPayee({
                partyId: data.partyId,
                partyName: data.partyName,
                partyType: data.partyType,
                farmId: data.farmId,
                direction: 'IN',
                open: sale.remaining,
                target: sale.id,
                targetKind: 'EVENT',
                targetDocNo: sale.docNo ?? undefined,
              });
            }}
          />
        )}
        {item && item.kind !== 'SALE' && (
          <ExpenseDetailDialog
            row={{
              id: item.id,
              docNo: item.docNo,
              categoryName: item.description,
              farmId: data?.farmId ?? farmId,
            }}
            onClose={onClose}
          />
        )}
        {payee && <PaymentDialog payee={payee} onClose={onClose} />}
      </>
    );
  }

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="partyBalance"
      grows
      maxHeight="85vh"
      variant="confirm"
      title={partyName}
      description={t(advance ? 'finance.partyBalance.advance.sub' : 'finance.partyBalance.sub')}
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-control bg-brand-50">
          <ArrowDownLeft aria-hidden className="size-[17px] text-brand-600" />
        </span>
      }
      footer={
        <Button variant="secondary" className="px-4 py-[9px] text-[12.5px]" onClick={onClose}>
          {t('common.actions.close')}
        </Button>
      }
    >
      {balance.isError && (
        <ErrorState error={balance.error} onRetry={() => void balance.refetch()} />
      )}
      {balance.isPending && <ListSkeleton rows={4} />}
      {data && (
        <>
          <div className="mt-0.5 mb-[10px] text-[20px] font-extrabold text-brand-700 tnum">
            {t(advance ? 'finance.partyBalance.advance.amount' : 'finance.partyBalance.amount', {
              amount: formatMoney(data.amount),
            })}
          </div>
          <dl>
            {lines
              .filter((line): line is [string, string] => Boolean(line[1]))
              .map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between gap-[14px] border-t border-canvas py-[7px]"
                >
                  <dt className="flex-none text-badge text-subtle">{label}</dt>
                  <dd className="min-w-0 text-end text-compact font-semibold text-ink tnum">
                    {value}
                  </dd>
                </div>
              ))}
          </dl>
          {rows.length > 0 && (
            <div className="mt-3">
              <h4 className="mb-[6px] text-[10.5px] font-bold tracking-[0.4px] text-muted">
                {t(
                  advance
                    ? 'finance.partyBalance.advance.header'
                    : rows.every((row) => row.item.kind === 'SALE')
                      ? 'finance.partyBalance.openSales'
                      : 'finance.partyBalance.openRecords',
                )}
              </h4>
              <ul>
                {rows.map((row) => (
                  <li key={row.item.id}>
                    <button
                      type="button"
                      // Sales, records and credit purchases have a detail; an opening or an advance has none.
                      disabled={!OPENS.includes(row.item.kind)}
                      onClick={() => setItem(row.item)}
                      title={t('finance.partyBalance.itemHint')}
                      className="mb-[6px] flex w-full items-center gap-[10px] rounded-[10px] border border-divider px-[11px] py-[9px] text-start enabled:hover:bg-canvas"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-compact font-semibold text-ink">
                          {[row.item.docNo, formatDate(row.businessDate)]
                            .filter(Boolean)
                            .join(' · ')}
                          {row.overdueDays !== null && (
                            <LateChip
                              text={t('finance.balances.late', { count: row.overdueDays })}
                            />
                          )}
                        </div>
                        <div className="mt-px text-[11px] text-subtle">{row.sub}</div>
                      </div>
                      <span className="flex-none text-body font-bold text-danger tnum">
                        {formatMoney(row.amount)}
                      </span>
                      <ChevronRight aria-hidden className="size-[15px] flex-none text-disabled" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-[10px] flex items-start gap-[9px] rounded-[10px] bg-canvas px-[13px] py-[11px] text-badge leading-[1.55] text-muted">
            <Info aria-hidden className="mt-px size-[14px] flex-none text-muted" />
            <span>
              {t(advance ? 'finance.partyBalance.advance.info' : 'finance.partyBalance.info')}
            </span>
          </p>
        </>
      )}
    </Modal>
  );
}

const OPENS: OpenItem['kind'][] = ['SALE', 'EVENT'];
