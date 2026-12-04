import { Info, Plus } from 'lucide-react';
import { lazy, Suspense, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { Button, Callout, ListSkeleton } from '@/shared/ui';
import { useMachineCounts } from '../api/useMachineryQueries';
import { machineryPermissions } from '../permissions';
import { CLASS_OF, type DetailTab, type HistoryPeriod, type MachineClass } from '../schemas';
import { MachineFormDialog } from './MachineFormDialog';
import { MachineList } from './MachineList';

// TX6: the «Yanacaq» body loads on first open, so its code stays out of the finance chunk (the ExpenseDrawer imports
// the machinery barrel).
const FuelTab = lazy(() => import('./FuelTab').then((module) => ({ default: module.FuelTab })));

const TABS = ['machines', 'implements', 'fuel'] as const;
type Tab = (typeof TABS)[number];

/** `?tab=` (the alerts' links, P:14722-14738); else «Özügedən» (P:11203). */
const tabOf = (value: string | null): Tab => TABS.find((tab) => tab === value) ?? 'machines';

/**
 * «Texnika» (P:2521-2598, map wiki/prototype/Machinery Logic.md §1 .. §5): the read-only banner, the tab chips with
 * their counts, the add button, the machine list and the footer. No page title (no `titleMap` entry, P:8656-8670).
 * TX1 built the shell and the list; the card is TX2, the add modal TX4 (`MachineFormDialog`), the «Yanacaq» body TX6 .. TX8.
 */
export function MachineryView() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { farmId, farms } = useSelectedFarm();
  const { canWrite, isViewOnly } = machineryPermissions(useAccess(), farmId);
  const tab = tabOf(params.get('tab'));
  // One card open at a time (P:2541); a tab change closes it (P:11203).
  const [openId, setOpenId] = useState<string | null>(null);
  // The card's detail tab is page-wide: another card opens on the tab last chosen (P:11229 `s.mxDetTab`, TX2-17).
  const [detailTab, setDetailTab] = useState<DetailTab>('history');
  // «İş tarixçəsi»'s period is page-wide too (P:11258 `s.mxHistPer`, TX3-11), default «Hamısı».
  const [historyPeriod, setHistoryPeriod] = useState<HistoryPeriod>('all');
  const closeCard = useCallback(() => setOpenId(null), []);
  // The add modal's class (TX4); null while closed.
  const [adding, setAdding] = useState<MachineClass | null>(null);
  const farmIds = farmId ? [farmId] : farms.map((farm) => farm.id);
  const counts = useMachineCounts(farmIds);
  const hasMachines = (counts.SELF_PROPELLED ?? 0) + (counts.IMPLEMENT ?? 0) > 0;

  const setTab = (next: Tab) => {
    setOpenId(null);
    setParams({ tab: next }, { replace: true });
  };
  const chipLabel = (item: Tab) =>
    item === 'fuel'
      ? t('machinery.tabs.fuel')
      : t('machinery.tabCount', {
          label: t(`machinery.tabs.${item}`),
          n: counts[CLASS_OF[item]] ?? '—',
        });

  return (
    <>
      {isViewOnly && <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>}
      {/* Not in the prototype (it writes to the first farm, P:11173): why a writer finds no write here (OQ-2 c). */}
      {farmId === null && !isViewOnly && (
        <Callout tone="info" className="mb-[14px]">
          {t('machinery.allFarmsNotice')}
        </Callout>
      )}
      <div className="mb-[14px] flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label={t('shell.nav.machinery')}
          className="inline-flex overflow-hidden rounded-[10px] border border-border bg-surface"
        >
          {TABS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
              // P:11269-11270: 8px 18px, 12.5px / 700, the open chip green.
              className={cn(
                'cursor-pointer px-[18px] py-2 text-[12.5px] font-bold',
                tab === item ? 'bg-brand-600 text-white' : 'bg-surface text-muted',
              )}
            >
              {chipLabel(item)}
            </button>
          ))}
        </div>
        {tab !== 'fuel' && canWrite && hasMachines && (
          // P:2526 `mxAddTopHas`: the add modal on the tab's class (TX4).
          <Button
            size="page"
            className="min-h-10 gap-1.5 px-4"
            onClick={() => setAdding(CLASS_OF[tab])}
          >
            <Plus aria-hidden className="size-[15px]" />
            {t(`machinery.add.${tab}`)}
          </Button>
        )}
      </div>
      {tab !== 'fuel' && (
        <>
          <MachineList
            tab={tab}
            farmIds={farmIds}
            farms={farms}
            counts={counts}
            canWrite={canWrite}
            onAdd={() => setAdding(CLASS_OF[tab])}
            openId={openId}
            onToggle={(id) => setOpenId((open) => (open === id ? null : id))}
            card={{
              isAllFarms: farmId === null,
              detailTab,
              onDetailTab: setDetailTab,
              historyPeriod,
              onHistoryPeriod: setHistoryPeriod,
              onClose: closeCard,
            }}
          />
          {/* P:2598: under the list and under the empty boxes, for every role. */}
          <p className="mt-[14px] flex gap-[7px] text-[11px] leading-normal text-subtle">
            <Info aria-hidden className="mt-px size-[13px] flex-none" />
            {t('machinery.footer')}
          </p>
        </>
      )}
      {tab === 'fuel' && (
        <Suspense fallback={<ListSkeleton />}>
          <FuelTab farmIds={farmIds} farms={farms} canWrite={canWrite} />
        </Suspense>
      )}
      {adding && farmId && (
        <MachineFormDialog farmId={farmId} machineClass={adding} onClose={() => setAdding(null)} />
      )}
    </>
  );
}
