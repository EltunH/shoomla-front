import { ArrowDownLeft, ArrowUpRight, Check, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useWorkerCategoriesQuery } from '@/features/field-work';
import { formatMoney } from '@/shared/lib/format';
import { todayIso } from '@/features/plantings';
import { ErrorState, InfoTip, ListSkeleton } from '@/shared/ui';
import { useTodayQuery } from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import type { BalancePartyType, PaymentPayee } from '../types';
import { payScheduleLabel } from '../payScheduleLabel';
import { moneyText } from '../records';
import { DueChip, HiddenDebts, PayButton, TypeChip } from './BalanceBits';
import { PaymentDialog } from './PaymentDialog';
import { SalaryDialog } from './SalaryDialog';

/**
 * «Bu gün» (FINANCE_SPEC 2.3 item 2, P:2026-2070; owner Q557 a): what is due by the farm's today, as the backend lists
 * it. «Verəcəyik»: the salary months not booked yet (`/finance/salaries/pending?dueOnly`, audit F-2, they open the
 * salary modal), the crews' wages per pay schedule and the monthly employees (`/finance/payroll-today`), the parties'
 * dues (`/balances/today`, owner Q596 b, BR-62). «Alacağıq»: the open credits due today or late, record by record
 * (`/balances/nisye`). The card sums are the summary's (BR-62). Without the money only the salary months are listed.
 */
export function TodaySection({
  farmId,
  totals,
}: {
  farmId: string | null;
  /** The summary's «Bu gün» sums (AN-103); null while it loads or for a reader without the money («—»). */
  totals: { payable: number; receivable: number } | null;
}) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const { canSettle, canReadSalaries } = useFinancePermissions();
  const today = useTodayQuery(farmId, canReadSalaries);
  const [salary, setSalary] = useState<{ farmId: string; month: string } | null>(null);
  const [payee, setPayee] = useState<PaymentPayee | null>(null);
  if (today.isError) return <ErrorState error={today.error} onRetry={() => void today.refetch()} />;
  if (!today.data) return <ListSkeleton rows={3} />;
  const { payroll, credits, salaries, parties, more } = today.data;
  // The farm is named under «Bütün bağlar» only.
  const farmOf = (id: string) =>
    farmId === null ? (farms.find((farm) => farm.id === id)?.name ?? null) : null;
  const sub = (...parts: (string | null)[]) => parts.filter(Boolean).join(' · ');
  // P:9257: «{N} ay maaş ({Avq, Sen…})[ + k qeyd] | {n} qeyd» from the pending months / count (AN-377); none served, none.
  const dueText = (months: string[], others: number) => {
    const more = others > 0 ? t('finance.balances.records', { count: others }) : null;
    if (months.length === 0) return more;
    const names = months.map((month) =>
      t(`finance.balances.monthShort.m${month.slice(5, 7)}` as 'finance.balances.monthShort.m01'),
    );
    const salary = t('finance.balances.salaryMonths', {
      count: months.length,
      months: names.join(', '),
    });
    return more ? `${salary} + ${more}` : salary;
  };

  return (
    <>
      <div className="mt-[14px] grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-[14px]">
        <DueCard
          icon={ArrowUpRight}
          iconClass="text-danger"
          title={t('finance.balances.payToday')}
          totalClass="text-danger"
          note={
            <span className="flex flex-col gap-1.5">
              <span>{t('finance.balances.payTodayNote')}</span>
              <span>{t('finance.balances.scheduleHint')}</span>
            </span>
          }
          total={totals?.payable ?? null}
          isEmpty={
            salaries.length + payroll.wages.length + payroll.employees.length + parties.length === 0
          }
        >
          {salaries.map((group) => (
            // P:2074-2081: amber row, before the debts.
            <div
              key={`${group.farmId}-${group.month}`}
              data-salary-group=""
              className="flex items-center gap-[10px] border-t border-canvas bg-warning-tint px-[18px] py-[11px]"
            >
              <div className="min-w-0 flex-1">
                <div className="text-body font-semibold text-ink">
                  {t('finance.balances.salaryGroup', {
                    month: t(
                      `finance.salary.months.m${group.month.slice(5, 7)}` as 'finance.salary.months.m01',
                    ),
                    year: group.month.slice(0, 4),
                    count: group.employeeCount,
                  })}
                </div>
                <div className="mt-[3px] flex flex-wrap items-center gap-[6px] text-[11px] text-muted">
                  <span className="inline-block rounded-[6px] bg-warning-soft px-[9px] py-[2px] text-[11px] font-semibold text-warning-strong">
                    {t('finance.balances.salaryChip')}
                  </span>
                  {/* The read lists the due months only; null = due today, not past (BE aging.helper.ts:33). */}
                  <DueChip overdueDays={group.overdueDays ?? 0} />
                  <span>{sub(farmOf(group.farmId), t('finance.balances.salarySub'))}</span>
                </div>
              </div>
              <span className="flex-none text-control font-bold text-warning-strong tnum">
                {moneyText(group.amount)}
              </span>
              {canSettle && (
                <button
                  type="button"
                  onClick={() => setSalary({ farmId: group.farmId, month: group.month })}
                  className="inline-flex min-h-11 flex-none cursor-pointer items-center gap-[5px] rounded-[8px] border border-warning-border bg-surface px-3 text-label font-semibold whitespace-nowrap text-warning-strong hover:brightness-[0.955]"
                >
                  <Check aria-hidden className="size-3" />
                  {t('finance.balances.approve')}
                </button>
              )}
            </div>
          ))}
          {payroll.wages.map((group) => (
            <DueRow
              key={`${group.farmId}-${group.scheduleCategoryId ?? 'general'}`}
              name={<CrewName farmId={group.farmId} categoryId={group.scheduleCategoryId} />}
              type="WORKER"
              overdueDays={group.overdueDays}
              sub={sub(
                farmOf(group.farmId),
                t('finance.balances.records', { count: group.count }),
                t('finance.balances.scheduleOf', { schedule: payScheduleLabel(t, group.schedule) }),
              )}
              amount={group.open}
            >
              {/* A crew is paid by its category (Q556 b); the general schedule spans several: none to name. */}
              {group.scheduleCategoryId && (
                <CrewPay
                  farmId={group.farmId}
                  categoryId={group.scheduleCategoryId}
                  open={group.open}
                />
              )}
            </DueRow>
          ))}
          {payroll.employees.map((person) => {
            const name = [person.name, person.surname].filter(Boolean).join(' ') || '—';
            return (
              <DueRow
                key={`${person.farmId}-${person.employeeId ?? 'hidden'}`}
                name={name}
                type="EMPLOYEE"
                overdueDays={person.overdueDays}
                sub={sub(
                  farmOf(person.farmId),
                  dueText(person.months ?? [], person.otherCount ?? 0),
                )}
                amount={person.open}
              >
                {/* Who and how much are left out for a reader without the farm's salaries (OQ2 §77.1). */}
                {person.employeeId !== undefined && person.open !== undefined && (
                  <PayButton
                    payee={{
                      partyId: person.employeeId,
                      partyName: name,
                      partyType: 'EMPLOYEE',
                      farmId: person.farmId,
                      direction: 'OUT',
                      open: person.open,
                    }}
                  />
                )}
              </DueRow>
            );
          })}
          {/* The parties' dues (owner Q596 b, BR-62, P:9244-9258). */}
          {parties.map((row) => (
            <DueRow
              key={`${row.partyId}-${row.farmId}`}
              name={row.partyName}
              type={row.partyType}
              overdueDays={row.overdueDays}
              sub={sub(
                farmOf(row.farmId),
                t('finance.balances.records', { count: row.openCount }),
                row.partyTotal > row.amount
                  ? t('finance.balances.partyOwes', { amount: formatMoney(row.partyTotal) })
                  : null,
              )}
              amount={row.amount}
            >
              <PayButton
                payee={{
                  partyId: row.partyId,
                  partyName: row.partyName,
                  partyType: row.partyType,
                  farmId: row.farmId,
                  direction: 'OUT',
                  open: row.partyTotal,
                }}
              />
            </DueRow>
          ))}
          {more && (
            // Each list comes largest first, 100 rows at most.
            <p className="border-t border-canvas px-[18px] py-[11px] text-compact text-muted">
              {t('finance.balances.more')}
            </p>
          )}
        </DueCard>
        <DueCard
          icon={ArrowDownLeft}
          iconClass="text-brand-600"
          title={t('finance.balances.collectToday')}
          totalClass="text-brand-700"
          note={t('finance.balances.collectTodayNote')}
          total={totals?.receivable ?? null}
          isEmpty={credits.length === 0}
        >
          {credits.map((credit) => (
            <DueRow
              key={credit.id}
              name={credit.partyName}
              type="CUSTOMER"
              overdueDays={credit.overdueDays ?? 0}
              sub={sub(
                farmOf(credit.farmId ?? ''),
                credit.docNo ?? t('finance.payment.itemKinds.OPENING'),
              )}
              amount={credit.open}
            >
              <PayButton
                payee={{
                  partyId: credit.partyId,
                  partyName: credit.partyName,
                  partyType: 'CUSTOMER',
                  farmId: credit.farmId ?? farmId ?? '',
                  direction: 'IN',
                  open: credit.open,
                  target: credit.id,
                  targetKind: credit.kind,
                  ...(credit.docNo ? { targetDocNo: credit.docNo } : {}),
                }}
              />
            </DueRow>
          ))}
        </DueCard>
      </div>
      {salary && (
        <SalaryDialog
          farmId={salary.farmId}
          month={salary.month}
          today={todayIso()}
          onPay={(next) => {
            setSalary(null);
            setPayee(next);
          }}
          onClose={() => setSalary(null)}
        />
      )}
      {payee && <PaymentDialog payee={payee} onClose={() => setPayee(null)} />}
    </>
  );
}

/** A day-labour category by its id (the payroll names the schedule's category, D-j3), or the farm's general schedule. */
function CrewName({ farmId, categoryId }: { farmId: string; categoryId: string | null }) {
  const { t } = useTranslation();
  const categories = useWorkerCategoriesQuery(farmId);
  return (
    <>
      {categoryId === null
        ? t('finance.balances.generalSchedule')
        : (categories.data?.find((item) => item.id === categoryId)?.name ?? '—')}
    </>
  );
}

/** «Ödə» of a crew's due wages: the category is the payee (owner Q556 re-decided b, BR-78). */
function CrewPay({
  farmId,
  categoryId,
  open,
}: {
  farmId: string;
  categoryId: string;
  open: number;
}) {
  const categories = useWorkerCategoriesQuery(farmId);
  const name = categories.data?.find((item) => item.id === categoryId)?.name ?? '—';
  return (
    <PayButton
      payee={{
        partyId: categoryId,
        partyName: name,
        partyType: 'WORKER',
        farmId,
        direction: 'OUT',
        open,
      }}
    />
  );
}

function DueRow({
  name,
  type,
  overdueDays,
  sub,
  amount,
  children,
}: {
  name: ReactNode;
  type: BalancePartyType;
  overdueDays: number;
  sub: string;
  amount: number | undefined;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-[10px] border-t border-canvas px-[18px] py-[11px]">
      <div className="min-w-0 flex-1">
        <div className="text-body font-semibold text-ink">{name}</div>
        <div className="mt-[3px] flex flex-wrap items-center gap-[6px] text-[11px] text-muted">
          <TypeChip type={type} />
          <DueChip overdueDays={overdueDays} />
          {sub && <span>{sub}</span>}
        </div>
      </div>
      <span className="flex-none text-control font-bold text-ink tnum">{moneyText(amount)}</span>
      {children}
    </div>
  );
}

type DueCardProps = {
  icon: LucideIcon;
  iconClass: string;
  title: string;
  totalClass: string;
  /** The caption, in the «i» beside the title (owner 2026-12-20, LT3). */
  note: ReactNode;
  /** Null while the summary loads or for a reader without the money. */
  total: number | null;
  isEmpty: boolean;
  children: ReactNode;
};

function DueCard({
  icon: Icon,
  iconClass,
  title,
  totalClass,
  note,
  total,
  isEmpty,
  children,
}: DueCardProps) {
  const { t } = useTranslation();
  const { seesMoney } = useFinancePermissions();
  return (
    <section className="min-w-0 overflow-hidden rounded-card border border-border bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-[10px] border-b border-divider px-[18px] py-[14px]">
        <div className="flex items-center gap-1.5">
          <h3 className="flex items-center gap-2 text-input font-semibold text-ink">
            <Icon aria-hidden className={`size-4 ${iconClass}`} />
            {title}
          </h3>
          <InfoTip>{note}</InfoTip>
        </div>
        <span className={`text-input font-bold tnum ${totalClass}`}>{moneyText(total)}</span>
      </header>
      {!seesMoney && <HiddenDebts />}
      {seesMoney && isEmpty && (
        <p className="px-[18px] pt-[6px] pb-4 text-compact text-muted">
          {t('finance.balances.nothingToday')}
        </p>
      )}
      {children}
    </section>
  );
}
