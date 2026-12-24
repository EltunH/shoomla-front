import type { TFunction } from 'i18next';
import { useState, type ReactNode } from 'react';
import { HandCoins, Receipt, Scale, Tags, TriangleAlert, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useVarietyNames } from '@/features/plantings';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatKg, formatMoney, formatTons } from '@/shared/lib/format';
import { ErrorState, InfoTip, ListSkeleton } from '@/shared/ui';
import {
  useMayaScope,
  useOtherIncomeQuery,
  useProductBalanceQuery,
  useSeasonIncomeQueries,
} from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import { moneyText } from '../records';
import type { IncomeSummary, SaleRow } from '../types';
import { VoidExpenseDialog } from './VoidExpenseDialog';

const CARD = 'mb-4 rounded-card border border-border bg-surface';
const TITLE = 'flex items-center gap-2 text-input font-semibold text-ink';
const FIGURE_LABEL = 'text-[11px] text-subtle';
const FIGURE = 'mt-0.5 text-[18px] font-bold tnum';

const perKg = (price: number | null, t: TFunction) =>
  price === null ? '—' : t('finance.income.perKg', { price: formatMoney(price) });

/**
 * «Satış xülasəsi» (FINANCE_SPEC 2.1 item 1, P:1445-1455): server totals only (Q50, AN-100), «—» for a reader without
 * the money; the frontend subtracts nothing. The amber box is the backend's warning. LT3 (owner 2026-12-20): the Ziyan year line left (the Ziyan tab has
 * it); the maya rule and the uncosted sales sit in the «i» of «Maya dəyəri».
 */
export function SalesSummaryCard({
  summary,
  isError,
  error,
  onRetry,
  children,
}: {
  summary: IncomeSummary | undefined;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  /** The season blocks (owner Q565 re-decided a). */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  // The note states how «Maya dəyəri» is made (owner Q730 a, after Q616 b): the sum of the sold varieties' own maya,
  // with no per-fruit ₼/kq clause beside it; no harvest fact keeps the empty note (P:10197).
  const costNote = ({ costPerKgByFruit: fruits }: IncomeSummary) =>
    t(fruits.length === 0 ? 'finance.income.costNoteEmpty' : 'finance.income.costNote');
  const denominator = summary?.denominator;
  const isLoss = (summary?.margin ?? 0) < 0;
  return (
    <section className={cn(CARD, 'p-[18px]')}>
      <h2 className={cn(TITLE, 'mb-[14px]')}>
        <Receipt aria-hidden className="size-4 text-brand-600" />
        {t('finance.income.summaryTitle')}
      </h2>
      {isError ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div>
            <div className={FIGURE_LABEL}>{t('finance.income.sales')}</div>
            <div className={cn(FIGURE, 'text-brand-700')}>{moneyText(summary?.salesTotal)}</div>
          </div>
          <div>
            <div className={FIGURE_LABEL}>{t('finance.income.quantity')}</div>
            <div className={cn(FIGURE, 'text-ink')}>
              {summary ? formatTons(summary.quantityGram) : '—'}
            </div>
          </div>
          <div>
            <div className={FIGURE_LABEL}>{t('finance.income.average')}</div>
            <div className={cn(FIGURE, 'text-ink')}>{perKg(summary?.averagePrice ?? null, t)}</div>
          </div>
          <span aria-hidden className="text-base font-bold text-disabled">
            −
          </span>
          <div>
            <div className={cn(FIGURE_LABEL, 'flex items-center gap-1')}>
              {t('finance.income.cost')}
              {summary && (
                <InfoTip>
                  <span className="flex flex-col gap-1.5">
                    <span>{costNote(summary)}</span>
                    {/* The sales with no maya are out of the maya of sold and the margin (owner Q70 a): say so. */}
                    {summary.uncosted && (
                      <span className="text-warning-strong">
                        {t('finance.income.uncostedNote', {
                          tons: formatTons(summary.uncosted.quantityGram),
                          products: summary.uncosted.products.join(', '),
                        })}
                      </span>
                    )}
                  </span>
                </InfoTip>
              )}
            </div>
            <div className={cn(FIGURE, 'text-danger')}>{moneyText(summary?.cost)}</div>
          </div>
          <span aria-hidden className="text-base font-bold text-disabled">
            =
          </span>
          {/* A negative margin is red (owner OQ-4 a; the prototype keeps it green, P:1453). */}
          <div
            className={cn(
              'ms-auto rounded-[10px] border px-4 py-2',
              isLoss ? 'border-danger-border bg-danger-tint' : 'border-brand-100 bg-brand-50',
            )}
          >
            <div
              className={cn('text-[11px] font-semibold', isLoss ? 'text-danger' : 'text-brand-700')}
            >
              {t('finance.income.margin')}
            </div>
            <div className={cn(FIGURE, isLoss ? 'text-danger' : 'text-brand-700')}>
              {moneyText(summary?.margin)}
            </div>
          </div>
        </div>
      )}
      {denominator && (
        <div className="mt-[10px] flex items-start gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[9px]">
          <TriangleAlert aria-hidden className="mt-0.5 size-[15px] flex-none text-warning" />
          <p className="text-label leading-[1.55] text-warning-strong">
            {denominator.harvestedGram === 0
              ? t('finance.income.denominatorNone', { sold: formatKg(denominator.soldGram) })
              : t('finance.income.denominatorHigh', {
                  ratio: String(denominator.ratio).replace('.', ','),
                  harvested: formatKg(denominator.harvestedGram),
                  sold: formatKg(denominator.soldGram),
                })}
          </p>
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * «Satış xülasəsi» per open season (owner Q565 re-decided a, J5-10, J5-18): one `GET /v1/finance/income-summary` per
 * season. LT3 (owner 2026-12-20): one short line per sold variety (sold, revenue, margin, as sent; nothing added); the
 * varieties with nothing sold and the per-variety maya columns left (the maya tab has them).
 */
export function SeasonSales({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const scope = useMayaScope(farmId, false);
  const reads = useSeasonIncomeQueries(scope.seasons);
  const varietyName = useVarietyNames(farmId ? [farmId] : user.farms.map((farm) => farm.id));
  return scope.seasons.map((season, index) => {
    const read = reads[index];
    const farm = user.farms.find((item) => item.id === season.farmId)?.name ?? '';
    const name = farmId === null ? `${farm} · ${season.productName}` : season.productName;
    if (read?.isError) {
      return (
        <div key={season.seasonId} className="mt-[14px]">
          <ErrorState error={read.error} onRetry={() => void read.refetch()} />
        </div>
      );
    }
    const sold = read?.data?.varieties.filter((row) => row.soldGram > 0) ?? [];
    if (sold.length === 0) return null;
    return (
      <div key={season.seasonId} className="mt-[14px]">
        <p className="pb-1.5 text-compact font-semibold text-ink">{name}</p>
        <ul aria-label={name}>
          {sold.map((row) => (
            <li
              key={row.varietyId}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-divider px-[10px] py-2 text-compact text-ink-3 tnum"
            >
              <span className="min-w-[120px] font-semibold text-ink">
                {varietyName(row.varietyId)}
                {row.denominatorSuspect && (
                  <span className="ms-1.5 rounded-md border border-warning-border bg-warning-tint px-1.5 py-px text-[10px] font-bold text-warning-strong">
                    {t('finance.income.season.suspect')}
                  </span>
                )}
              </span>
              <span>
                {formatTons(row.soldGram)} · {moneyText(row.revenue)}
              </span>
              <span className="ms-auto">
                {t('finance.income.season.margin')}{' '}
                <span
                  className={cn(
                    'font-semibold',
                    row.margin !== null && row.margin < 0 ? 'text-danger' : 'text-brand-700',
                  )}
                >
                  {moneyText(row.margin)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  });
}

/** «Yerli / İxrac satış» (FINANCE_SPEC 2.1 item 2, P:1425-1437): cards and shares are the backend's (AN-100). */
export function ChannelsCard({ summary }: { summary: IncomeSummary | undefined }) {
  const { t } = useTranslation();
  const channels = summary?.channels ?? [];
  return (
    <section className={cn(CARD, 'p-[18px]')}>
      <h2 className={cn(TITLE, 'mb-[14px]')}>
        <Tags aria-hidden className="size-4 text-brand-600" />
        {t('finance.income.channelsTitle')}
      </h2>
      {summary && channels.length === 0 && (
        <p className="text-compact text-muted">{t('finance.income.channelsEmpty')}</p>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[14px]">
        {channels.map((channel) => (
          <div key={channel.key} className="rounded-card-sm border border-divider p-[14px]">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-body font-semibold">
                {t(`finance.income.channel.${channel.key}`)}
              </span>
              <span className="text-input font-bold text-brand-700 tnum">
                {perKg(channel.averagePrice, t)}
              </span>
            </div>
            <div className="mb-1.5 h-2 overflow-hidden rounded-md bg-divider">
              {channel.sharePercent !== null && (
                <div
                  className={cn(
                    'h-2 rounded-md',
                    channel.key === 'EXPORT' ? 'bg-variety' : 'bg-brand-600',
                  )}
                  // The bar's length is the backend's share; a tiny share keeps a visible sliver (P:10833).
                  style={{ width: `${Math.max(2, channel.sharePercent)}%` }}
                />
              )}
            </div>
            <div className="text-badge text-subtle">
              {t('finance.income.channelNote', {
                count: channel.count,
                amount: moneyText(channel.amount),
                share: channel.sharePercent ?? '—',
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** «Xidmət / Digər gəlir» (FINANCE_SPEC 2.1 item 3, P:1438-1457): only when rows exist (AN-97). */
export function OtherIncomeCard({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  // The void of a record settles: an archived farm takes it too (owner decision 6a); it also needs Maliyyə «Silə bilər»
  // (owner Q580 a; BG1b G-31).
  const { canSettle: settles, canDelete, seesMoney } = useFinancePermissions();
  const canSettle = settles && canDelete;
  const other = useOtherIncomeQuery(farmId);
  const [voiding, setVoiding] = useState<SaleRow | null>(null);
  const rows = other.data?.items ?? [];
  if (other.isError) {
    return (
      <section className={cn(CARD, 'px-[18px] py-4')}>
        <ErrorState error={other.error} onRetry={() => void other.refetch()} />
      </section>
    );
  }
  if (rows.length === 0) return null;
  return (
    <section className={cn(CARD, 'px-[18px] py-4')}>
      <div className="mb-1 flex items-center gap-2">
        <HandCoins aria-hidden className="size-[15px] text-brand-600" />
        <h2 className="text-input font-bold text-ink">{t('finance.income.otherTitle')}</h2>
        <InfoTip>{t('finance.income.otherNote')}</InfoTip>
        <span className="ms-auto text-label text-muted tnum">
          {t('finance.income.otherSum', {
            count: other.data?.total ?? 0,
            amount: moneyText(other.data?.groupTotal),
          })}
        </span>
      </div>
      {rows.map((row) => {
        const isCredit = row.payment === 'OWED';
        return (
          <div
            key={row.id}
            className="flex flex-wrap items-center gap-[10px] border-t border-canvas py-2"
          >
            <span className="flex-none text-label text-muted tnum">
              {row.docNo} · {formatDate(row.businessDate)}
            </span>
            <span className="min-w-[140px] flex-1 text-body font-semibold text-ink">
              {[row.categoryName, row.partyName].filter(Boolean).join(' — ')}
            </span>
            <span
              className={cn(
                'inline-block rounded-md px-[9px] py-0.5 text-[11px] font-semibold',
                isCredit ? 'bg-danger-soft text-danger-strong' : 'bg-brand-100 text-brand-700',
              )}
            >
              {t(isCredit ? 'finance.income.pay.OWED' : 'finance.income.pay.PAID')}
            </span>
            <span className="text-body font-bold text-brand-700 tnum">{moneyText(row.amount)}</span>
            {/* A paid one's void takes the money back out of the box (BE fin-event.service.ts:330). */}
            {canSettle && (isCredit || seesMoney) && (
              <button
                type="button"
                onClick={() => setVoiding(row)}
                title={t('finance.expenses.void')}
                aria-label={t('finance.expenses.voidOf', { docNo: row.docNo ?? '' })}
                className="flex size-6 flex-none items-center justify-center rounded-md border border-danger-border bg-surface hover:bg-danger-tint pointer-coarse:size-11"
              >
                <X aria-hidden className="size-3 text-danger" />
              </button>
            )}
            {/* A long word wraps here, not past the 390 page (BG6 G-49). */}
            {row.note && (
              <span className="basis-full text-badge text-subtle wrap-anywhere">{row.note}</span>
            )}
          </div>
        );
      })}
      {voiding && (
        <VoidExpenseDialog
          row={voiding}
          covered={voiding.covered}
          onClose={() => setVoiding(null)}
        />
      )}
    </section>
  );
}

/**
 * «Məhsul qalığı — bu sezon» (FINANCE_SPEC 2.1 item 4, P:1458-1474): one `GET /v1/finance/product-balance` per open
 * season (owner Q565 re-decided a), each variety named by its id.
 */
export function ProductBalanceCard({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const balance = useProductBalanceQuery(farmId);
  const varietyName = useVarietyNames(farmId ? [farmId] : user.farms.map((farm) => farm.id));
  const rows = balance.data ?? [];
  return (
    <section className={cn(CARD, 'px-[18px] py-4')}>
      <div className="mb-[10px] flex items-center gap-1.5">
        <h2 className="flex items-center gap-2 text-input font-bold text-ink">
          <Scale aria-hidden className="size-[15px] text-brand-600" />
          {t('finance.income.stockTitle')}
        </h2>
        <InfoTip>{t('finance.income.stockNote')}</InfoTip>
      </div>
      {balance.isError && <ErrorState error={balance.error} onRetry={balance.refetch} />}
      {balance.isPending && <ListSkeleton rows={2} />}
      {balance.data && rows.length === 0 && (
        <p className="py-1.5 text-compact text-muted">{t('finance.income.stockEmpty')}</p>
      )}
      {rows.map((row) => {
        const isOver = row.balanceGram < 0;
        const left = Math.abs(row.balanceGram);
        return (
          <div
            key={`${row.seasonId}-${row.varietyId}`}
            className="flex flex-wrap items-center gap-[10px] border-t border-canvas py-2"
          >
            <span className="min-w-[150px] flex-1 text-body font-semibold text-ink">
              {user.farms.find((farm) => farm.id === row.farmId)?.name ?? ''} ·{' '}
              {varietyName(row.varietyId)}
            </span>
            <span className="text-compact text-muted tnum">
              {t('finance.income.stockHarvested', { value: formatKg(row.harvestGram) })}
            </span>
            <span className="text-compact text-muted tnum">
              {t('finance.income.stockSold', { value: formatKg(row.soldGram) })}
            </span>
            <span
              className={cn('text-body font-bold tnum', isOver ? 'text-danger' : 'text-brand-700')}
            >
              {t('finance.income.stockLeft', {
                value: `${isOver ? '−' : ''}${formatKg(left)}`,
              })}
            </span>
            {isOver && (
              <span className="basis-full text-badge font-semibold text-warning">
                {t('finance.income.stockOver', { value: formatKg(left) })}
              </span>
            )}
          </div>
        );
      })}
    </section>
  );
}
