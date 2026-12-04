import { FileOutput, Plus } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { allowsToggle, isArchived, useCurrentUser } from '@/features/auth';
import { useAccess, useFarmLockDates, useSelectedFarm } from '@/features/farm-scope';
import { farmScopeQuery } from '@/shared/api';
import { formatDate } from '@/shared/lib/format';
import { ExportDrawer } from '@/features/exports';
import { Button, Callout, ComingSoon, PageHeader } from '@/shared/ui';
import { financePermissions, useFinancePermissions } from '../permissions';
import { toFinanceTab, type FinanceTab } from '../tabs';
import { CashOperationDrawer } from './CashOperationDrawer';
import { CapexDrawer } from './CapexDrawer';
import { CapexView } from './CapexView';
import { ExpenseDrawer } from './ExpenseDrawer';
import { CashView } from './CashView';
import { CostPriceView } from './CostPriceView';
import { ExpenseView } from './ExpenseView';
import { FinanceTabs } from './FinanceTabs';
import { IncomeDrawer } from './IncomeDrawer';
import { IncomeView } from './IncomeView';
import { WriteOffRecordDialog } from './WriteOffRecordDialog';
import { WriteOffsView } from './WriteOffsView';
import { PeriodLockDialog } from './PeriodLockDialog';
import { ShipmentsView } from './ShipmentsView';
import { StorageLotDialog } from './StorageLotDialog';
import { StorageLotForm } from './StorageLotForm';
import { StorageLotsView } from './StorageLotsView';
import { expenseLinkStateSchema, taraIncomeStateSchema } from '../schemas';
import type { TopUp } from './MoneyFormNotes';
import type { ExpenseLink, InterFarmPair, TaraIncomePending } from '../types';
import { fromScaled, QEPIK_PER_MANAT } from '@/features/field-work';
import { todayIso } from '@/features/plantings';

/** Header primary per sub-tab (P:8562); Maya has only «İxrac» and Ziyan has no entry in the map. */
const PRIMARY = {
  income: 'finance.tabs.income.action',
  opex: 'finance.tabs.opex.action',
  cash: 'finance.tabs.cash.action',
  'cost-price': null,
  capex: 'finance.tabs.capex.action',
  shipments: 'finance.tabs.shipments.action',
  'storage-lots': 'finance.tabs.storage-lots.action',
  // «Yeni» opens the Ziyan modal: `actionMap.maliyye` has no ziyan entry (P:8684, P:16758, audit F2-09).
  'write-offs': 'finance.tabs.write-offs.action',
} as const satisfies Record<FinanceTab, string | null>;

/** The navigation state of the alerts' lock row (`{ openLock: true }`, `features/alerts`). */
const isLockAsk = (state: unknown) =>
  typeof state === 'object' && state !== null && 'openLock' in state && state.openLock === true;
const isMachineLink = (state: unknown) =>
  expenseLinkStateSchema.safeParse(state).data?.expenseFor.kind === 'MACHINE';

/** Sub-tabs whose header form is built (FINANCE_SPEC 8): the others show «tezliklə». */
const LIVE: ReadonlySet<FinanceTab> = new Set([
  'income',
  'cash',
  'opex',
  'capex',
  'shipments',
  'storage-lots',
  'write-offs',
]);

/** The header primary's drawer on the tabs that have one besides Məsrəf. */
const DRAWER_OF: Partial<Record<FinanceTab, 'cash' | 'capex' | 'income' | 'writeOff' | 'lot'>> = {
  'write-offs': 'writeOff',
  cash: 'cash',
  capex: 'capex',
  income: 'income',
  // «Yeni satış (göndərmə)»: a sale is a load, so it is the Gəlir drawer (P:16434).
  shipments: 'income',
  // «Yeni lot» (P:16433).
  'storage-lots': 'lot',
};

/**
 * Subtitle per sub-tab (P:8536-8559); Ziyan has none in the prototype's title map (FINANCE_SPEC 1.1). Göndərmələr and
 * Saxlama lotları show none either: their map entries are written after the Maliyyə line reads it (P:8556-8559), so the
 * rendered page has no line.
 */
const SUBTITLE = {
  income: 'finance.tabs.income.subtitle',
  opex: 'finance.tabs.opex.subtitle',
  cash: 'finance.tabs.cash.subtitle',
  'cost-price': 'finance.tabs.cost-price.subtitle',
  capex: 'finance.tabs.capex.subtitle',
  shipments: null,
  'storage-lots': null,
  'write-offs': null,
} as const satisfies Record<FinanceTab, string | null>;

/**
 * «Maliyyə» screen (FINANCE_SPEC 8.1, sub-phase 17b): header per sub-tab, the sticky sub-tab strip with the period-lock
 * chip, and the sub-tab bodies (17c-17r). The tab lives in the URL so a reload or a shared link keeps it;
 * switching replaces the entry, like the prototype, which keeps no tab history.
 */
export function FinanceView() {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const access = useAccess();
  const { farmId } = useSelectedFarm();
  // «Bütün bağlar» is view only (OQ-2 c, BW7): every write here, in the tabs and in the cards needs one orchard.
  const permissions = useFinancePermissions();
  // Not in the prototype (it writes there, P:16623-16645): why a finance writer finds no write (Q478 a; as Materiallar).
  const roleRights = financePermissions(access);
  const isAllFarmsWriter = farmId === null && roleRights.canWrite;
  // P:285-286, P:16791 `roBannerHas`: a role that writes nothing here (the Menecer pays wages, AC-7); on an archived
  // farm the shell's notice gives the reason (owner decision 6a), as in the other modules (BG6 G-19).
  const isViewOnly = !roleRights.canWrite && !roleRights.canPayWages && !isArchived(access);
  const [params, setParams] = useSearchParams();
  const tab = toFinanceTab(params.get('tab'));
  const primary = PRIMARY[tab];
  // A cash operation settles: an archived farm takes it (owner decision 6a); the other tabs' forms do not.
  const canWriteTab = tab === 'cash' ? permissions.canSettle : permissions.canWrite;
  // One drawer at a time: «Sahibkar qoyuluşu yaz» swaps the money drawer for a prefilled kassa one (P:15606).
  const [drawer, setDrawer] = useState<
    | { kind: 'cash'; topUp?: TopUp; returnOf?: InterFarmPair }
    | { kind: 'expense'; link?: ExpenseLink }
    | { kind: 'capex' }
    | { kind: 'income'; tara?: TaraIncomePending }
    | { kind: 'writeOff' }
    | { kind: 'lot' }
    | null
  >(null);
  const [isLockOpen, setIsLockOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  // The Ziyan tab opens its own drawer, with the journal filters it holds (gate G-1).
  const [exportRequest, setExportRequest] = useState(0);
  // A lot just created opens its card, like the prototype (P:12216).
  const [createdLot, setCreatedLot] = useState<{
    id: string;
    docNo: string;
    product: string;
    farmId: string;
    isPurchase: boolean;
  } | null>(null);
  // A load or lot card's «+ Xərc əlavə et» navigates here with its target: the drawer opens once per navigation
  // (React's «adjust state on change»), not again on a reload.
  const location = useLocation();
  const navigate = useNavigate();
  // A «Tara qəbzi» arrives from another module: its prefill is read on the first render too (S3 B11d2).
  // The alerts' lock row asks for the lock modal on arrival too (P:14657 `lockAsk`, group BF, BF2b).
  // A machine card's «Xərc yaz» arrives from Texnika the same way (TX2-22).
  const [seenKey, setSeenKey] = useState<string | null>(() =>
    taraIncomeStateSchema.safeParse(location.state).success ||
    isLockAsk(location.state) ||
    isMachineLink(location.state)
      ? null
      : location.key,
  );
  if (location.key !== seenKey) {
    setSeenKey(location.key);
    const link = expenseLinkStateSchema.safeParse(location.state);
    // A «Tara qəbzi» qaldı hands its prefill here (P:11667; S3 B11d2). Its satış opens no Məsrəf (owner Q453 b).
    const taraIncome = taraIncomeStateSchema.safeParse(location.state);
    if (link.success && permissions.canWrite) {
      setDrawer({ kind: 'expense', link: link.data.expenseFor });
      // A just-created lot's card lives here, not in the tab: it closes with the move to Məsrəf.
      setCreatedLot(null);
    } else if (taraIncome.success && permissions.canWrite) {
      setDrawer({ kind: 'income', tara: taraIncome.data.taraIncome });
    } else if (isLockAsk(location.state)) {
      setIsLockOpen(true);
    }
  }
  const subtitle = SUBTITLE[tab];
  // A tara prefill is used once: the history entry drops it, so a reload or Back / Forward never opens it again.
  // So is a machine card's link (it came from another module, like the tara prefill).
  const hasTaraState =
    drawer !== null &&
    (('tara' in drawer && drawer.tara !== undefined) ||
      ('link' in drawer && drawer.link?.kind === 'MACHINE'));
  useEffect(() => {
    if (hasTaraState && location.state !== null) {
      void navigate({ search: location.search }, { replace: true, state: null });
    }
  }, [hasTaraState, location.state, location.search, navigate]);

  // «Bütün bağlar»: one date when every farm has the same lock, else «Kilid: bağ-bağ» (P:15937).
  const lockDates = useFarmLockDates(farmId ? [farmId] : farms.map((farm) => farm.id));
  const first = lockDates?.[0] ?? null;
  const differ = lockDates?.some((date) => date !== first) ?? false;
  const lockText = differ
    ? t('finance.lockPerFarm')
    : first
      ? t('finance.lockedUntil', { date: formatDate(first) })
      : t('finance.lock');

  // key: another farm (or «Bütün bağlar») starts each tab with fresh filters.
  const view = farmId ?? 'all';
  let body: ReactNode;
  switch (tab) {
    case 'cash':
      body = (
        <CashView
          key={view}
          farmId={farmId}
          canCount={permissions.canWrite}
          onReturn={
            permissions.canSettle
              ? (pair) => setDrawer({ kind: 'cash', returnOf: pair })
              : undefined
          }
        />
      );
      break;
    case 'opex':
      body = <ExpenseView key={view} farmId={farmId} />;
      break;
    case 'income':
      body = (
        <IncomeView
          key={view}
          farmId={farmId}
          onOpenWriteOffs={() => setParams({ tab: 'write-offs' }, { replace: true })}
        />
      );
      break;
    case 'cost-price':
      body = <CostPriceView key={view} farmId={farmId} />;
      break;
    case 'capex':
      body = <CapexView key={view} farmId={farmId} />;
      break;
    case 'shipments':
      body = <ShipmentsView key={view} farmId={farmId} />;
      break;
    case 'storage-lots':
      body = <StorageLotsView key={view} farmId={farmId} />;
      break;
    case 'write-offs':
      body = (
        <WriteOffsView
          key={view}
          farmId={farmId}
          canWrite={permissions.canWrite}
          // The × of a record is a delete: also Maliyyə «Silə bilər» (owner Q580 a; BG1b G-31).
          canSettle={permissions.canSettle && permissions.canDelete}
          exportRequest={exportRequest}
        />
      );
      break;
    default:
      // Every tab has its body: a new one fails the typecheck here until it gets one.
      body = tab satisfies never;
  }

  return (
    <>
      <PageHeader
        title={t('shell.nav.finance')}
        {...(subtitle ? { subtitle: t(subtitle) } : {})}
        actions={
          <>
            {/* P:274-276, P:17127-17129: the export drawer, on the Ziyan journal with its filters on that tab, on
                «Maya dəyəri cədvəli» on Maya and on «Maliyyə qeydləri» elsewhere (their files are AN-115). Alone in the
                header on a phone it keeps its width (P:275, gate R2-2). */}
            <Button
              variant="secondary"
              title={t('finance.exportTitle')}
              className="max-md:grow-0! max-md:basis-auto!"
              onClick={() =>
                tab === 'write-offs'
                  ? setExportRequest((count) => count + 1)
                  : setIsExportOpen(true)
              }
            >
              <FileOutput aria-hidden className="size-[15px]" />
              {t('finance.export')}
            </Button>
            {canWriteTab && primary && LIVE.has(tab) && (
              <Button size="page" onClick={() => setDrawer({ kind: DRAWER_OF[tab] ?? 'expense' })}>
                <Plus aria-hidden className="size-[15px]" />
                {t(primary)}
              </Button>
            )}
            {canWriteTab && primary && !LIVE.has(tab) && (
              // Each sub-tab's form comes with its sub-phase (FINANCE_SPEC 8).
              <ComingSoon className="*:flex-1">
                <Button size="page" disabled>
                  <Plus aria-hidden className="size-[15px]" />
                  {t(primary)}
                </Button>
              </ComingSoon>
            )}
          </>
        }
      />
      {isViewOnly && <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>}
      <FinanceTabs
        tab={tab}
        onSelect={(next) => setParams(next === 'income' ? {} : { tab: next }, { replace: true })}
        // A failed lock read shows no chip: an unlocked look would be a wrong claim.
        lockText={lockDates === null ? null : lockText}
        isLocked={differ || first !== null}
        onLockOpen={() => setIsLockOpen(true)}
      />
      {isExportOpen && (
        <ExportDrawer
          initialType={tab === 'cost-price' ? 'maya' : 'fin'}
          farmName={farms.find((farm) => farm.id === farmId)?.name ?? null}
          query={farmScopeQuery(farmId)}
          // «Pul məbləğlərini görür» keeps the money files away (P:14231 `_exM`, R-63, Q488 a; BG1b G-29).
          seesMoney={allowsToggle(access, 'finance.SEE_MONEY')}
          onClose={() => setIsExportOpen(false)}
        />
      )}
      {isLockOpen && <PeriodLockDialog farmId={farmId} onClose={() => setIsLockOpen(false)} />}
      {isAllFarmsWriter && (
        <Callout tone="info" className="mb-[14px]">
          {t('finance.allFarmsNotice')}
        </Callout>
      )}
      {body}
      {/* The drawers open from writes, which need one orchard (OQ-2 c): `farmId` is set whenever one is open. */}
      {drawer?.kind === 'cash' && farmId !== null && (
        <CashOperationDrawer
          // The top-up is for the expense's farm: its kassa is the one shown.
          activeFarmId={drawer.topUp?.farmId ?? farmId}
          {...(drawer.topUp
            ? {
                initial: {
                  op: 'CASH_IN' as const,
                  amount: drawer.topUp.amount,
                  note: t('finance.expenseForm.topUpNote'),
                  date: drawer.topUp.date,
                },
              }
            : drawer.returnOf
              ? {
                  // «Qaytar» (P:12574-12578): the debtor sends the NET back, still a debt transfer.
                  initial: {
                    op: 'TRANSFER' as const,
                    amount: fromScaled(drawer.returnOf.amount, QEPIK_PER_MANAT),
                    note: t('finance.interFarm.returnNote'),
                    date: todayIso(),
                    from: drawer.returnOf.debtorFarmId,
                    to: drawer.returnOf.creditorFarmId,
                  },
                }
              : {})}
          onClose={() => setDrawer(null)}
        />
      )}
      {drawer?.kind === 'expense' && farmId !== null && (
        <ExpenseDrawer
          activeFarmId={farmId}
          link={drawer.link}
          onClose={() => {
            setDrawer(null);
            // The target stays in the history entry: Back / Forward must not open it again.
            if (drawer.link) {
              void navigate({ search: location.search }, { replace: true, state: null });
            }
          }}
          onTopUp={(topUp) => setDrawer({ kind: 'cash', topUp })}
        />
      )}
      {drawer?.kind === 'lot' && farmId !== null && (
        <StorageLotForm
          activeFarmId={farmId}
          onClose={() => setDrawer(null)}
          onCreated={(lot) => {
            setDrawer(null);
            setCreatedLot(lot);
          }}
        />
      )}
      {createdLot && (
        <StorageLotDialog
          row={{ ...createdLot, status: 'OPEN' }}
          onClose={() => setCreatedLot(null)}
        />
      )}
      {drawer?.kind === 'writeOff' && farmId !== null && (
        <WriteOffRecordDialog activeFarmId={farmId} onClose={() => setDrawer(null)} />
      )}
      {drawer?.kind === 'income' && farmId !== null && (
        <IncomeDrawer
          activeFarmId={farmId}
          tara={drawer.tara}
          onClose={() => {
            setDrawer(null);
            // A pending tara receipt must not come back with Back / Forward (P:8486-8490).
            if (drawer.tara) {
              void navigate({ search: location.search }, { replace: true, state: null });
            }
          }}
        />
      )}
      {drawer?.kind === 'capex' && farmId !== null && (
        <CapexDrawer
          activeFarmId={farmId}
          onClose={() => setDrawer(null)}
          onTopUp={(topUp) => setDrawer({ kind: 'cash', topUp })}
        />
      )}
    </>
  );
}
