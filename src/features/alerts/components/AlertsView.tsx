import { BellRing, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { isArchived, isOwner, levelIn, useCurrentUser } from '@/features/auth';
import { useAccess, useSelectedFarm, useUpdateFarmSettingsMutation } from '@/features/farm-scope';
import { SalaryFlow, useFinancePermissions } from '@/features/finance';
import { errorMessageKey } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Callout,
  ErrorState,
  InfoTip,
  ListSkeleton,
  LoadingLabel,
  PageHeader,
  toast,
} from '@/shared/ui';
import { alertTarget, canOpenAlert } from '../alertRoutes';
import {
  useAlertsQuery,
  useAlertSummaryQuery,
  useBelowNormWindow,
  useSeenMutation,
} from '../api/alertsApi';
import { ALERT_CATEGORIES, type Alert, type AlertCategory } from '../schemas';
import { AlertRow } from './AlertRow';

/** The period chips (P:2315-2322): «Bu gün», «Son 7 gün», «Son 30 gün», «Hamısı» = the backend's 1 / 7 / 30 / 0. */
const PERIODS = [1, 7, 30, 0] as const;

/** A green chip when on, white when off (P:2318-2321, P:2326-2327). */
const chipClasses = (isOn: boolean) =>
  isOn ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-border bg-surface';

/**
 * «Xəbərdarlıqlar» (P:2312-2359, map `Alerts Logic.md` §4): the period row, the category chips (owner Q633 a «Suvarma»
 * instead of «Göllər», Q634 a no «Aqronom»), the «Görüldü» toggle (Q632 a), the list card with its rows, pages of 20
 * (Q636 a). Every alert, count and order is the backend's (`GET /v1/alerts`, `/summary`).
 */
export function AlertsView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const { farms } = user;
  const { farmId } = useSelectedFarm();
  const access = useAccess();
  const [category, setCategory] = useState<AlertCategory | null>(null);
  const [isSeenView, setIsSeenView] = useState(false);
  const period = useBelowNormWindow(farmId);
  const ask = { farmId, belowNormDays: period.days, seen: isSeenView };
  const active = useAlertSummaryQuery({ ...ask, seen: false }, { enabled: period.ready });
  const seenCounts = useAlertSummaryQuery({ ...ask, seen: true }, { enabled: period.ready });
  const shown = isSeenView ? seenCounts : active;
  const list = useAlertsQuery({ ...ask, category }, period.ready);
  const rows = list.data?.pages.flatMap((page) => page.items) ?? [];
  const seenMark = useSeenMutation();
  const farmNameOf = (id: string) => farms.find((farm) => farm.id === id)?.name ?? '';
  // The salary row opens its month's dialog over this page (P:14660) where the caller may approve salaries on one farm;
  // else the Kassa «Bu gün» list of the salary months (a reader, «Bütün bağlar»: view only, OQ-2 c).
  const canApproveSalary = useFinancePermissions().canSettle;
  const [salary, setSalary] = useState<{ farmId: string; month: string } | null>(null);

  const open = (row: Alert) => {
    const target = alertTarget(row);
    if (target?.kind === 'path') void navigate(target.to, { state: target.state });
    else if (target?.kind === 'salary') {
      if (canApproveSalary) setSalary({ farmId: target.farmId, month: target.month });
      else void navigate(`${MODULE_PATHS.finance}?tab=cash`);
    }
  };
  const onSeen = (row: Alert) =>
    seenMark
      .mutateAsync({ farmId: row.farmId, key: row.seenKey ?? '', seen: !isSeenView })
      .catch((failure: unknown) => toast.error(t(errorMessageKey(failure))));

  const counts = shown.data?.byCategory;
  const countOf = (item: AlertCategory | null) =>
    item === null ? shown.data?.total : counts?.[item.toLowerCase() as keyof typeof counts];
  const pickCategory = (item: AlertCategory | null) =>
    // A click on the active chip clears the filter (P:14775).
    setCategory((current) => (current === item ? null : item));
  const seenTotal = seenCounts.data?.total ?? 0;
  const isError = list.isError || active.isError;
  // The shell's view-only banner on every view a «Baxır» reader opens (P:286, P:16791 `!_cwCur`; gate NT G-2); on an
  // archived farm the shell's notice gives the reason (owner decision 6a).
  const isViewOnly = levelIn(access, 'alerts') === 'view' && !isArchived(access);

  return (
    <>
      <PageHeader title={t('shell.nav.alerts')} />
      {isViewOnly && <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>}
      {salary && (
        <SalaryFlow farmId={salary.farmId} month={salary.month} onClose={() => setSalary(null)} />
      )}
      {category === 'FIELD' && (active.data?.belowNormRows ?? 1) > 0 && (
        <PeriodRow
          farmId={farmId}
          value={period.days}
          updatedAt={period.settings.data?.updatedAt ?? null}
          canPick={farmId !== null && isOwner(access) && !isArchived(access)}
        />
      )}
      <div
        role="group"
        aria-label={t('alerts.chipsLabel')}
        className="mb-[14px] flex flex-wrap gap-2"
      >
        {[null, ...ALERT_CATEGORIES].map((item) => {
          const label = item === null ? t('alerts.all') : t(`alerts.categories.${item}`);
          return (
            <button
              key={item ?? 'all'}
              type="button"
              aria-pressed={category === item}
              onClick={() => pickCategory(item)}
              className={cn(
                'cursor-pointer rounded-full border px-[14px] py-[7px] text-compact font-semibold',
                category === item ? chipClasses(true) : 'border-border bg-surface text-ink-3',
              )}
            >
              {t('alerts.chip', { label, n: countOf(item) ?? '—' })}
            </button>
          );
        })}
      </div>
      {(seenTotal > 0 || isSeenView) && (
        <div className="-mt-1.5 mb-[10px] flex justify-end">
          <button
            type="button"
            onClick={() => setIsSeenView((value) => !value)}
            className="min-h-9 cursor-pointer rounded-[8px] border border-border bg-surface px-3 py-1.5 text-label font-semibold text-muted"
          >
            {isSeenView ? t('alerts.backToActive') : t('alerts.seenToggle', { n: seenTotal })}
          </button>
        </div>
      )}
      {list.isPending || shown.isPending ? (
        <ListSkeleton />
      ) : isError ? (
        <ErrorState
          error={list.error ?? active.error}
          onRetry={() => void Promise.all([list.refetch(), active.refetch(), seenCounts.refetch()])}
        />
      ) : rows.length === 0 ? (
        // No alert unseen at all, or none in this view (a category, the seen view) (P:2332-2337, P:16878).
        <EmptyCard
          text={t((active.data?.total ?? 0) === 0 ? 'alerts.empty' : 'alerts.emptyCategory')}
        />
      ) : (
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <div className="flex flex-wrap items-center gap-2 bg-canvas px-4 py-[13px]">
            <BellRing aria-hidden className="size-[15px] text-warning" />
            <span className="text-compact font-bold text-ink-2">
              {isSeenView
                ? t('alerts.headSeen', { n: seenTotal })
                : t('alerts.headActive', { n: active.data?.total ?? 0 })}
            </span>
          </div>
          <ul aria-label={t('alerts.list')}>
            {rows.map((row, index) => (
              <AlertRow
                key={`${row.seenKey ?? row.code}-${String(index)}`}
                row={row}
                farmName={farmNameOf(row.farmId)}
                showFarm={farmId === null}
                isSeenView={isSeenView}
                canOpen={canOpenAlert(row, user)}
                onOpen={open}
                onSeen={onSeen}
              />
            ))}
          </ul>
          {list.hasNextPage && (
            <button
              type="button"
              disabled={list.isFetchingNextPage}
              aria-busy={list.isFetchingNextPage || undefined}
              onClick={() => void list.fetchNextPage()}
              className="relative min-h-11 w-full cursor-pointer border-t border-divider bg-canvas text-compact font-semibold text-ink-2"
            >
              <LoadingLabel loading={list.isFetchingNextPage}>
                {t('common.actions.loadMore')}
              </LoadingLabel>
            </button>
          )}
        </div>
      )}
    </>
  );
}

/** The green card (P:2332-2337): no alert at all, or none in the picked category. */
function EmptyCard({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-[10px] rounded-card-sm border border-brand-200 bg-brand-50 px-[18px] py-4">
      <ShieldCheck aria-hidden className="size-[18px] shrink-0 text-brand-600" />
      <span className="text-control font-semibold text-brand-700">{text}</span>
    </div>
  );
}

/**
 * «Norma-altı siqnalların dövrü» (P:2315-2322, P:14764): the farm's own window (owner Q635 a, the Settings row's key,
 * P:10022). The Sahib picks it for one farm; the others and «Bütün bağlar» see it read only (each farm its own, BR-92).
 */
function PeriodRow({
  farmId,
  value,
  updatedAt,
  canPick,
}: {
  farmId: string | null;
  value: number | null;
  updatedAt: string | null;
  canPick: boolean;
}) {
  const { t } = useTranslation();
  const save = useUpdateFarmSettingsMutation();
  const flight = useInFlight();
  const pick = (days: (typeof PERIODS)[number]) => {
    if (!farmId || !updatedAt || days === value) return;
    const label = t(
      `registry.settings.windowOptions.${days}` as 'registry.settings.windowOptions.7',
    );
    flight.run(() =>
      save.mutateAsync({ farmId, updatedAt, patch: { belowNormWindowDays: days } }).then(
        () => toast.success(t('alerts.period.toast', { label })),
        (failure: unknown) => toast.error(t(errorMessageKey(failure))),
      ),
    );
  };
  return (
    <div className="mb-[10px] flex flex-wrap items-center gap-2">
      <span className="text-label font-semibold text-muted">{t('alerts.period.label')}:</span>
      {/* LT ALT-3: the setting's scope in the «i» beside its label. */}
      <InfoTip>{t('alerts.period.hint')}</InfoTip>
      {PERIODS.map((days) => {
        const isOn = value === days;
        return (
          <button
            key={days}
            type="button"
            aria-pressed={isOn}
            disabled={!canPick || flight.pending}
            onClick={() => pick(days)}
            className={cn(
              'rounded-[8px] border px-3 py-1.5 text-label font-semibold enabled:cursor-pointer',
              isOn ? chipClasses(true) : cn(chipClasses(false), 'text-muted'),
            )}
          >
            {t(`registry.settings.windowOptions.${days}` as 'registry.settings.windowOptions.7')}
          </button>
        );
      })}
    </div>
  );
}
