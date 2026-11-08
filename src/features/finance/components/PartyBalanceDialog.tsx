import { ArrowDownLeft, ChevronRight, Info } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatMoney, formatWeight } from '@/shared/lib/format';
import { Button, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import { usePartyBalanceQuery } from '../api/useFinanceQueries';
import type { PartyBalance, PaymentPayee } from '../types';
import { LateChip } from './BalanceBits';
import { ExpenseDetailDialog } from './ExpenseDetailDialog';
import { NisyeDetailDialog } from './NisyeDetailDialog';
import { PaymentDialog } from './PaymentDialog';

type OpenItem = PartyBalance['items'][number];

/**
 * «Alacaq — kənar tərəf» detail (F-B6, P:3370-3392, logic P:12795-12838): what the party's open receivable is made
 * of. Every line is the backend's (`GET /v1/balances/{partyId}`, AN-104). An open sale opens its nisyə detail, a
 * record or credit purchase its record detail (P:12828, audit M-1); the nisyə «Ödəniş al» pays that sale (M-3).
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
  const lines: [string, string | null][] = data
    ? [
        [
          t(
            data.partyType === 'CUSTOMER'
              ? 'finance.partyBalance.customer'
              : 'finance.partyBalance.party',
          ),
          data.partyName,
        ],
        [t('finance.partyBalance.kassa'), t('finance.movement.kassaOf', { farm: data.farmName })],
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
        [
          t('finance.partyBalance.sales'),
          data.salesTotal > 0 ? formatMoney(data.salesTotal) : null,
        ],
        [
          t('finance.partyBalance.paymentsIn'),
          data.paymentsIn > 0 ? formatMoney(data.paymentsIn) : null,
        ],
        [
          t('finance.partyBalance.lastMove'),
          data.lastMovementDate ? formatDate(data.lastMovementDate) : null,
        ],
        [t('finance.partyBalance.age'), t(`finance.balances.ages.${data.ageBucket}`)],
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
                targetDocNo: sale.docNo ?? undefined,
              });
            }}
          />
        )}
        {item && item.kind !== 'SALE' && (
          <ExpenseDetailDialog
            row={{ id: item.id, docNo: item.docNo, categoryName: item.description }}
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
      description={t('finance.partyBalance.sub')}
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
            {t('finance.partyBalance.amount', { amount: formatMoney(data.amount) })}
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
          {data.items.length > 0 && (
            <div className="mt-3">
              <h4 className="mb-[6px] text-[10.5px] font-bold tracking-[0.4px] text-muted">
                {t(
                  data.items.every((item) => item.kind === 'SALE')
                    ? 'finance.partyBalance.openSales'
                    : 'finance.partyBalance.openRecords',
                )}
              </h4>
              <ul>
                {data.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      // Sales, records and credit purchases have a detail; an opening or an advance has none.
                      disabled={!OPENS.includes(item.kind)}
                      onClick={() => setItem(item)}
                      title={t('finance.partyBalance.itemHint')}
                      className="mb-[6px] flex w-full items-center gap-[10px] rounded-[10px] border border-divider px-[11px] py-[9px] text-start enabled:hover:bg-canvas"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-compact font-semibold text-ink">
                          {[item.docNo, formatDate(item.businessDate)].filter(Boolean).join(' · ')}
                          {item.overdueDays !== null && (
                            <LateChip
                              text={t('finance.balances.late', { count: item.overdueDays })}
                            />
                          )}
                        </div>
                        <div className="mt-px text-[11px] text-subtle">
                          {[
                            item.description,
                            item.kind === 'SALE' ? item.docNo : null,
                            item.quantityGram ? formatWeight(item.quantityGram) : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </div>
                      <span className="flex-none text-body font-bold text-danger tnum">
                        {formatMoney(item.remaining)}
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
            <span>{t('finance.partyBalance.info')}</span>
          </p>
        </>
      )}
    </Modal>
  );
}

const OPENS: OpenItem['kind'][] = ['SALE', 'EVENT', 'PURCHASE'];
