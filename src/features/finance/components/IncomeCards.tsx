import type { TFunction } from 'i18next';
import { useState, type ReactNode } from 'react';
import { HandCoins, Receipt, Scale, Tags, TriangleAlert, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useVarietyNames } from '@/features/plantings';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatKg, formatMoney, formatPerKg, formatTons } from '@/shared/lib/format';
import { ErrorState, ListSkeleton } from '@/shared/ui';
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
 * «Satış xülasəsi» (FINANCE_SPEC 2.1 item 1, P:1403-1423): server totals only (Q50, AN-100); the frontend subtracts
 * nothing. The amber lines are the backend's warning and the Ziyan year line (→ tab Ziyan).
 */
export function SalesSummaryCard({
  summary,
  isError,
  error,
  onRetry,
  onOpenWriteOffs,
  children,
}: {
  summary: IncomeSummary | undefined;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  onOpenWriteOffs: () => void;
  /** The season blocks (owner Q565 re-decided a). */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const money = (value: number | null | undefined) =>
    value === null || value === undefined ? '—' : formatMoney(value);
  // «Canlı maya» per orchard × fruit (owner Q54 a 2026-11-08, Q71 a 2026-11-09): one keeps the prototype sentence
  // (P:12705) with its figure and sold weight; several list each («Quba Bağı · Alma» under «Bütün bağlar»); none (no
  // harvest fact) the empty note (P:10197).
  const costNote = ({ costPerKgByFruit: fruits }: IncomeSummary) => {
    const [only] = fruits;
    if (!only) return t('finance.income.costNoteEmpty');
    // Under «Bütün bağlar» even one clause names its orchard (Q71 a): the list form.
    if (fruits.length === 1 && only.farmName === null) {
      return t('finance.income.costNote', {
        perKg: formatPerKg(only.costPerKgE4),
        tons: formatTons(only.quantityGram),
      });
    }
    return t('finance.income.costNoteFruits', {
      list: fruits
        .map((row) =>
          t('finance.income.costNoteFruit', {
            fruit: row.farmName ? `${row.farmName} · ${row.productName}` : row.productName,
            perKg: formatPerKg(row.costPerKgE4),
            tons: formatTons(row.quantityGram),
          }),
        )
        .join('; '),
    });
  };
  const denominator = summary?.denominator;
  const writeOffs = summary?.writeOffs;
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
            <div className={cn(FIGURE, 'text-brand-700')}>{money(summary?.salesTotal)}</div>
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
            <div className={FIGURE_LABEL}>{t('finance.income.cost')}</div>
            <div className={cn(FIGURE, 'text-danger')}>{money(summary?.cost)}</div>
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
              {money(summary?.margin)}
            </div>
          </div>
        </div>
      )}
      {summary && <p className="mt-[11px] text-[11px] text-subtle">{costNote(summary)}</p>}
      {/* The sales with no maya are out of the maya of sold and the margin (owner Q70 a): say so. */}
      {summary?.uncosted && (
        <p className="mt-1 text-[11px] text-warning-strong">
          {t('finance.income.uncostedNote', {
            tons: formatTons(summary.uncosted.quantityGram),
            products: summary.uncosted.products.join(', '),
          })}
        </p>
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
      {writeOffs && (
        <button
          type="button"
          onClick={onOpenWriteOffs}
          title={t('finance.income.writeOffsTitle')}
          className="mt-[9px] inline-flex rounded-[9px] border border-warning-border bg-warning-tint px-3 py-[7px] text-start text-label leading-[1.4] text-warning-strong"
        >
          {/* One flex item: the note's leading « · » keeps its space after the bold part. */}
          <span>
            <span className="font-bold">
              {t('finance.income.writeOffs', {
                amount: formatMoney(writeOffs.amount),
                count: writeOffs.count,
              })}
            </span>
            {t('finance.income.writeOffsNote')}
          </span>
        </button>
      )}
      {children}
    </section>
  );
}

const SEASON_HEAD = 'px-[10px] py-2 text-end text-caption font-semibold text-subtle uppercase';
const SEASON_CELL = 'px-[10px] py-2 text-end text-compact text-ink-3 tnum';

/**
 * «Satış xülasəsi» per open season (owner Q565 re-decided a, J5-10, J5-18): one `GET /v1/finance/income-summary` per
 * season, its varieties with revenue, average price, live cost price, the cost of what was sold and the margin, and the
 * sale types; the figures as sent, nothing added across seasons.
 */
export function SeasonSales({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const scope = useMayaScope(farmId, false);
  const reads = useSeasonIncomeQueries(scope.seasons);
  const varietyName = useVarietyNames(farmId ? [farmId] : user.farms.map((farm) => farm.id));
  const money = (value: number | null) => (value === null ? '—' : formatMoney(value));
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
    const data = read?.data;
    if (!data) return null;
    if (data.varieties.length === 0) {
      return (
        <p key={season.seasonId} className="mt-[14px] text-compact text-muted">
          {t('finance.income.season.empty', { season: name })}
        </p>
      );
    }
    return (
      <div key={season.seasonId} className="mt-[14px] overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse">
          <caption className="pb-1.5 text-start text-compact font-semibold text-ink">
            {t('finance.income.season.title', { season: name })}
          </caption>
          <thead>
            <tr>
              <th className="px-[10px] py-2 text-start text-caption font-semibold text-subtle uppercase">
                {t('finance.income.season.variety')}
              </th>
              {(['sold', 'revenue', 'average', 'maya', 'costOfSold', 'margin'] as const).map(
                (key) => (
                  <th key={key} className={SEASON_HEAD}>
                    {t(`finance.income.season.${key}`)}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {data.varieties.map((row) => (
              <tr key={row.varietyId} className="border-t border-divider">
                <td className="px-[10px] py-2 text-compact font-semibold text-ink">
                  {varietyName(row.varietyId)}
                  {row.denominatorSuspect && (
                    <span className="ms-1.5 rounded-md border border-warning-border bg-warning-tint px-1.5 py-px text-[10px] font-bold text-warning-strong">
                      {t('finance.income.season.suspect')}
                    </span>
                  )}
                </td>
                <td className={SEASON_CELL}>{formatTons(row.soldGram)}</td>
                <td className={SEASON_CELL}>{formatMoney(row.revenue)}</td>
                {/* ₼/kq × 10⁴ shown as qəpik / kq, formatting only. */}
                <td className={SEASON_CELL}>
                  {row.averagePriceE4 === null ? '—' : perKg(row.averagePriceE4 / 100, t)}
                </td>
                <td className={SEASON_CELL}>
                  {row.costPerKgE4 === null ? '—' : formatPerKg(row.costPerKgE4)}
                </td>
                <td className={SEASON_CELL}>{money(row.costOfSold)}</td>
                <td
                  className={cn(
                    SEASON_CELL,
                    'font-semibold',
                    row.margin !== null && row.margin < 0 ? 'text-danger' : 'text-brand-700',
                  )}
                >
                  {money(row.margin)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.saleTypes.length > 0 && (
          <p className="mt-1 text-badge text-subtle tnum">
            {data.saleTypes
              .map((row) =>
                t('finance.income.season.saleType', {
                  type: t(`finance.income.channel.${row.saleType}`),
                  revenue: formatMoney(row.revenue),
                  tons: formatTons(row.soldGram),
                  count: row.saleCount,
                }),
              )
              .join(' · ')}
          </p>
        )}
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
        {t('finance.income.channelsTitle')}{' '}
        <span className="text-label font-medium text-muted">
          {t('finance.income.channelsHint')}
        </span>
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
              <div
                className={cn(
                  'h-2 rounded-md',
                  channel.key === 'EXPORT' ? 'bg-variety' : 'bg-brand-600',
                )}
                // The bar's length is the backend's share; a tiny share keeps a visible sliver (P:10833).
                style={{ width: `${Math.max(2, channel.sharePercent)}%` }}
              />
            </div>
            <div className="text-badge text-subtle">
              {t('finance.income.channelNote', {
                count: channel.count,
                amount: formatMoney(channel.amount),
                share: channel.sharePercent,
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
  const { canSettle: settles, canDelete } = useFinancePermissions();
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
        <span className="ms-auto text-label text-muted tnum">
          {t('finance.income.otherSum', {
            count: other.data?.total ?? 0,
            amount: moneyText(other.data?.groupTotal ?? null),
          })}
        </span>
      </div>
      <p className="mb-1.5 text-badge text-subtle">{t('finance.income.otherNote')}</p>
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
            <span className="text-body font-bold text-brand-700 tnum">
              {formatMoney(row.amount)}
            </span>
            {canSettle && (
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
      <h2 className="mb-1 flex items-center gap-2 text-input font-bold text-ink">
        <Scale aria-hidden className="size-[15px] text-brand-600" />
        {t('finance.income.stockTitle')}
      </h2>
      <p className="mb-[10px] text-badge text-subtle">{t('finance.income.stockNote')}</p>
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
