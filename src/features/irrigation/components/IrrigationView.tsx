import { Plus } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import type { Lake } from '@/features/land';
import { Button, Callout, PageHeader } from '@/shared/ui';
import { todayIso } from '@/features/plantings';
import { NO_FILTER, type JournalFilter, type PlanSegment } from '../api/irrigationApi';
import { irrigationPermissions } from '../permissions';
import { useIrrigationViewStore, type IrrigationTab } from '../store/useIrrigationViewStore';
import type { JournalRow } from '../schemas';
import { CancelLogDialog } from './CancelLogDialog';
import { JournalTab } from './JournalTab';
import { LakesTab } from './LakesTab';
import { LogDialog } from './LogDialog';
import type { PlanDraft } from './PlanForm';
import { ScheduleTab } from './ScheduleTab';

const TABS: readonly IrrigationTab[] = ['schedule', 'journal', 'lakes'];
type Tab = IrrigationTab;

/** `?tab=journal` (the kvartal detail «Bu sezon su», P:10701 `irTab jurnal`); else «Suvarma qrafiki» (P:10324). */
const tabOf = (value: string | null): Tab => TABS.find((tab) => tab === value) ?? 'schedule';

/** The filters bound to a farm: its products, kvartals and lakes do not exist on another farm. */
const FARM_BOUND = { productId: '', parcelId: '', lakeId: '' } as const;

/**
 * «Suvarma & Göllər» (P:2362-2517, map wiki/prototype/Irrigation Logic.md): the head, the three tabs, the add button of
 * the open tab, the read-only banner. IR1 built «Jurnal», IR2 «Suvarma qrafiki», IR3 «Göllər».
 */
export function IrrigationView() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const { farmId, farms } = useSelectedFarm();
  const access = useAccess();
  const rights = irrigationPermissions(access, farmId);
  const { canWrite, canWriteLakes, canVoidLakes } = rights;
  // The tab, the filters and the segment stay for the session, on a farm switch and when the user leaves the module and
  // comes back (map §1; P:10324, P:10338 root state; gate BG4 G-4), except the farm's own lists. `?tab=` (the kvartal
  // detail «Bu sezon su») opens its tab.
  const { view, setView } = useIrrigationViewStore();
  const linked = params.get('tab');
  useLayoutEffect(() => {
    if (linked) setView({ tab: tabOf(linked) });
  }, [linked, setView]);
  const tab = view?.tab ?? tabOf(linked);
  const setTab = (next: Tab) => setView({ tab: next });
  const isViewOnly = tab === 'lakes' ? rights.isLakesViewOnly : rights.isViewOnly;
  const filterState = view?.filterState ?? { farmId, filter: NO_FILTER };
  const filter: JournalFilter =
    filterState.farmId === farmId ? filterState.filter : { ...filterState.filter, ...FARM_BOUND };
  const onFilter = (next: Partial<JournalFilter>) =>
    setView({ filterState: { farmId, filter: { ...filter, ...next } } });
  // «Aktiv» by default (P:10338 `irFSt`).
  const segment = view?.segment ?? 'ACTIVE';
  const setSegment = (next: PlanSegment) => setView({ segment: next });
  // The new-schedule panel of one farm; `id` remounts it on every open (a fresh, untried form).
  const [planForm, setPlanForm] = useState<{ farmId: string; draft: PlanDraft; id: number } | null>(
    null,
  );
  const openPlanForm = (draft: PlanDraft | null) =>
    setPlanForm(draft && farmId ? { farmId, draft, id: Date.now() } : null);
  // The lake dialog of one farm: a lake to edit, or null for «Yeni göl» (P:10475 `lkNew`).
  const [lakeForm, setLakeForm] = useState<{ farmId: string; lake: Lake | null } | null>(null);
  const openLakeForm = (form: { lake: Lake | null } | null) =>
    setLakeForm(form && farmId ? { farmId, lake: form.lake } : null);
  const [isLogOpen, setLogOpen] = useState(false);
  const [cancelOf, setCancelOf] = useState<{ row: JournalRow; parcelName: string } | null>(null);
  const farmNames = Object.fromEntries(farms.map((farm) => [farm.id, farm.name]));

  return (
    <>
      {/* LT IRT-1: no subtitle, it repeated the tabs. */}
      <PageHeader title={t('shell.nav.irrigation')} />
      {isViewOnly && <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>}
      {/* Not in the prototype (it writes to the first farm, P:10393): why a writer finds no write here (OQ-2 c). */}
      {farmId === null && !isViewOnly && (
        <Callout tone="info" className="mb-[14px]">
          {t('irrigation.allFarmsNotice')}
        </Callout>
      )}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-border">
        <div role="tablist" className="-mb-px flex flex-wrap gap-0.5">
          {TABS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
              // P:10416 `_irTabS`: 44 high, 13.5px, the open tab bold with a 2px green underline.
              className={cn(
                'min-h-11 cursor-pointer border-b-2 px-[14px] text-control',
                tab === item
                  ? 'border-brand-600 font-bold text-ink'
                  : 'border-transparent font-medium text-muted',
              )}
            >
              {t(`irrigation.tabs.${item}`)}
            </button>
          ))}
        </div>
        <div className="flex gap-2 pb-2">
          {tab === 'schedule' && canWrite && (
            // P:10432 `irOpenAdd`: every day, from today.
            <Button
              size="page"
              className="min-h-11"
              onClick={() =>
                openPlanForm({
                  parcelId: '',
                  every: '1',
                  hours: '',
                  start: todayIso(),
                  end: '',
                  note: '',
                })
              }
            >
              <Plus aria-hidden className="size-[15px]" />
              {t('irrigation.plans.add')}
            </Button>
          )}
          {tab === 'journal' && canWrite && (
            <Button size="page" className="min-h-11" onClick={() => setLogOpen(true)}>
              <Plus aria-hidden className="size-[15px]" />
              {t('irrigation.log.add')}
            </Button>
          )}
          {tab === 'lakes' && canWriteLakes && (
            <Button size="page" className="min-h-11" onClick={() => openLakeForm({ lake: null })}>
              <Plus aria-hidden className="size-[15px]" />
              {t('irrigation.lakes.add')}
            </Button>
          )}
        </div>
      </div>
      {tab === 'schedule' ? (
        <ScheduleTab
          // Another farm is another list: its dialogs start fresh.
          key={farmId ?? 'all'}
          farmId={farmId}
          farmIds={farmId ? [farmId] : farms.map((farm) => farm.id)}
          farmNames={farmNames}
          filter={filter}
          onFilter={onFilter}
          segment={segment}
          onSegment={setSegment}
          canWrite={canWrite}
          form={planForm?.farmId === farmId && canWrite ? planForm : null}
          onForm={openPlanForm}
        />
      ) : tab === 'journal' ? (
        <JournalTab
          // Another farm is another journal: its pages and dialogs start fresh.
          key={farmId ?? 'all'}
          farmId={farmId}
          farmIds={farmId ? [farmId] : farms.map((farm) => farm.id)}
          farmNames={farmNames}
          filter={filter}
          onFilter={onFilter}
          canWrite={canWrite}
          onCancel={(row, parcelName) => setCancelOf({ row, parcelName })}
        />
      ) : (
        <LakesTab
          key={farmId ?? 'all'}
          farmId={farmId}
          farmIds={farmId ? [farmId] : farms.map((farm) => farm.id)}
          farmNames={farmNames}
          canWrite={canWriteLakes}
          canVoid={canVoidLakes}
          form={lakeForm?.farmId === farmId && canWriteLakes ? lakeForm : null}
          onForm={openLakeForm}
        />
      )}
      {isLogOpen && farmId && <LogDialog farmId={farmId} onClose={() => setLogOpen(false)} />}
      {cancelOf && (
        <CancelLogDialog
          row={cancelOf.row}
          parcelName={cancelOf.parcelName}
          onClose={() => setCancelOf(null)}
        />
      )}
    </>
  );
}
