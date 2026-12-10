import { FileInput, FileOutput, Plus } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { accessOf, isArchived, levelIn, useCurrentUser } from '@/features/auth';
import { ExportDrawer } from '@/features/exports';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { errorMessageKey, farmScopeQuery } from '@/shared/api';
import { Button, Callout, ErrorState, ListSkeleton, PageHeader, toast } from '@/shared/ui';
import { useEntryQuery } from '../api/useFieldWorkQueries';
import { useFieldWorkLookups, type FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { fieldWorkPermissions } from '../permissions';
import type { WorkEntry } from '../types';
import { AttendanceView } from './AttendanceView';
import { CancelDialog } from './CancelDialog';
import { CompleteDialog } from './CompleteDialog';
import { EntryDetailDialog } from './EntryDetailDialog';
import { JournalImportDialog } from './JournalImportDialog';
import { todayIso } from '../format';
import { defaultJournalView, type JournalView } from '../journalView';
import { useJournalViewStore } from '../store/useJournalViewStore';
import { JournalCard } from './JournalCard';
import { PlanDrawer } from './PlanDrawer';

type Permissions = ReturnType<typeof fieldWorkPermissions>;
type Tab = 'journal' | 'attendance';

/** The navigation state of a header search work hit (`features/search`, AU5). */
const arrivalSchema = z.object({ openEntry: z.object({ id: z.string(), farmId: z.string() }) });
/** The navigation state of an attendance alert (`features/alerts`, BF2c): its day, or null for today. */
const attendanceArrivalSchema = z.object({
  openAttendance: z.object({ farmId: z.string(), day: z.string().nullable() }),
});
/**
 * The navigation state of a dashboard signal (DS2): S3 opens the journal with the «Norma altı» status
 * (`fwStatusFilter '__norm'`, P:14375), S5 the tabel on the backend's month (`davAy`, P:14377; null: this month).
 */
/** The navigation state of «İş qeydinə çevir» (agronomy AG6, map §8): the plan drawer opens prefilled. */
const planArrivalSchema = z.object({
  openPlan: z.object({
    recommendationId: z.string(),
    farmId: z.string(),
    parcelId: z.string().nullable(),
    taskKey: z.string().nullable(),
    varietyIds: z.array(z.string()),
    planText: z.string(),
  }),
});
const signalArrivalSchema = z.union([
  z.object({ journalStatus: z.literal('BELOW_NORM') }),
  z.object({ attendanceMonth: z.string().nullable() }),
]);

/**
 * A line's detail, read by id (`GET /v1/work-entries/{id}`): from the attendance sheet, which knows only the id, and
 * from the journal, whose row stands in while the detail loads (a journal row has no crew lines, harvest split,
 * materials or fuel, BW8g1).
 */
function EntryDetailById({
  farmId,
  entryId,
  row,
  lookups,
  canWriteWater,
  canResolvePhi,
  onClose,
  onComplete,
}: {
  farmId: string;
  entryId: string;
  row?: WorkEntry;
  lookups: FieldWorkLookups;
  canWriteWater: boolean;
  canResolvePhi: boolean;
  onClose: () => void;
  /** «Tamamla» in the detail; the attendance sheet opens it without (undefined). */
  onComplete?: ((entry: WorkEntry) => void) | undefined;
}) {
  const { t } = useTranslation();
  const entry = useEntryQuery(farmId, entryId, row);
  const { isError, error } = entry;
  useEffect(() => {
    if (!isError) return;
    toast.error(t(errorMessageKey(error)));
    onClose();
  }, [isError, error, onClose, t]);
  if (!entry.data) return null;
  return (
    <EntryDetailDialog
      entry={entry.data}
      lookups={lookups}
      onClose={onClose}
      onComplete={onComplete}
      canWriteWater={canWriteWater}
      canResolvePhi={canResolvePhi}
    />
  );
}

/** One work entry's detail over any screen, with the viewer's rights (the season close «İlk qeydi aç», P:14494). */
export function FieldWorkEntryDetail({
  farmId,
  entryId,
  onClose,
}: {
  farmId: string;
  entryId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const lookups = useFieldWorkLookups(farmId);
  // The rights on the entry's own farm (group RE5).
  const permissions = fieldWorkPermissions(accessOf(user, farmId));
  const [completeOf, setCompleteOf] = useState<WorkEntry | null>(null);
  const { error } = lookups;
  // A failed read says so and gives the screen back, like a failed entry read (gate S1 G-14).
  useEffect(() => {
    if (!error) return;
    toast.error(t(errorMessageKey(error)));
    onClose();
  }, [error, onClose, t]);
  if (lookups.isPending || lookups.error) return null;
  if (completeOf) {
    return (
      <CompleteDialog
        farmId={farmId}
        entry={completeOf}
        lookups={lookups}
        canSetWage={permissions.canSetWage}
        onClose={onClose}
      />
    );
  }
  return (
    <EntryDetailById
      farmId={farmId}
      entryId={entryId}
      lookups={lookups}
      canWriteWater={permissions.canWriteWater}
      canResolvePhi={permissions.canResolvePhi}
      onClose={onClose}
      onComplete={permissions.canComplete ? setCompleteOf : undefined}
    />
  );
}

/**
 * The catalogues of every orchard of the view, one hook per orchard: a component per farm keeps the hook order fixed.
 * «Bütün bağlar» needs each row's own orchard catalogues (FW-01).
 */
function FarmLookups({
  farmIds,
  found = {},
  children,
}: {
  farmIds: string[];
  found?: Record<string, FieldWorkLookups>;
  children: (lookupsOf: (farmId: string) => FieldWorkLookups) => ReactNode;
}) {
  const [first, ...rest] = farmIds;
  if (!first) {
    return children((farmId) => {
      const lookups = found[farmId];
      if (!lookups) throw new Error(`No catalogues for ${farmId}`);
      return lookups;
    });
  }
  return (
    <OneFarmLookups farmId={first} rest={rest} found={found}>
      {children}
    </OneFarmLookups>
  );
}

function OneFarmLookups({
  farmId,
  rest,
  found,
  children,
}: {
  farmId: string;
  rest: string[];
  found: Record<string, FieldWorkLookups>;
  children: (lookupsOf: (farmId: string) => FieldWorkLookups) => ReactNode;
}) {
  const lookups = useFieldWorkLookups(farmId);
  if (lookups.isPending) return <ListSkeleton rows={6} />;
  if (lookups.error) return <ErrorState error={lookups.error} onRetry={lookups.retry} />;
  return (
    <FarmLookups farmIds={rest} found={{ ...found, [farmId]: lookups }}>
      {children}
    </FarmLookups>
  );
}

function OrchardFieldWork({
  view,
  onView,
  farmId,
  farmIds,
  permissions,
  tab,
  isPlanOpen,
  onPlanClose,
}: {
  /** null: «Bütün bağlar» (the journal of every orchard, FW-01). */
  farmId: string | null;
  farmIds: string[];
  permissions: Permissions;
  tab: Tab;
  isPlanOpen: boolean;
  onPlanClose: () => void;
  view: JournalView;
  onView: (patch: Partial<JournalView>) => void;
}) {
  return (
    <>
      {/* Every orchard's catalogues load at once; the chain below then reads them from the cache (FW-01 G-6). */}
      {farmIds.map((id) => (
        <PrefetchLookups key={id} farmId={id} />
      ))}
      <FarmLookups farmIds={farmIds}>
        {(lookupsOf) => (
          <FieldWorkBody
            view={view}
            onView={onView}
            farmId={farmId}
            farmIds={farmIds}
            lookupsOf={lookupsOf}
            permissions={permissions}
            tab={tab}
            isPlanOpen={isPlanOpen}
            onPlanClose={onPlanClose}
          />
        )}
      </FarmLookups>
    </>
  );
}

function PrefetchLookups({ farmId }: { farmId: string }) {
  useFieldWorkLookups(farmId);
  return null;
}

function FieldWorkBody({
  view,
  onView,
  farmId,
  farmIds,
  lookupsOf,
  permissions,
  tab,
  isPlanOpen,
  onPlanClose,
}: {
  farmId: string | null;
  farmIds: string[];
  lookupsOf: (farmId: string) => FieldWorkLookups;
  permissions: Permissions;
  tab: Tab;
  isPlanOpen: boolean;
  onPlanClose: () => void;
  view: JournalView;
  onView: (patch: Partial<JournalView>) => void;
}) {
  const [detailOf, setDetailOf] = useState<WorkEntry | null>(null);
  const [completeOf, setCompleteOf] = useState<WorkEntry | null>(null);
  const [cancelOf, setCancelOf] = useState<WorkEntry | null>(null);
  // A header search hit arrives with its entry (`detailId`, P:14339): the detail opens once per navigation.
  const location = useLocation();
  const navigate = useNavigate();
  const arrival = arrivalSchema.safeParse(location.state).data?.openEntry ?? null;
  const [detailOfId, setDetailId] = useState<{ id: string; farmId: string } | null>(arrival);
  const [seenKey, setSeenKey] = useState(location.key);
  if (seenKey !== location.key) {
    setSeenKey(location.key);
    if (arrival) setDetailId(arrival);
  }
  // Read once: a reload or Back does not open it again.
  const hasArrival = arrival !== null;
  useEffect(() => {
    if (hasArrival) void navigate({ search: location.search }, { replace: true, state: null });
  }, [hasArrival, location.search, navigate]);

  return (
    <>
      {tab === 'journal' ? (
        <JournalCard
          farmId={farmId}
          farmIds={farmIds}
          lookupsOf={lookupsOf}
          view={view}
          onView={onView}
          onOpen={setDetailOf}
          onComplete={permissions.canComplete ? setCompleteOf : undefined}
          onCancel={permissions.canCancel ? setCancelOf : undefined}
        />
      ) : (
        <AttendanceView
          view={view.attendance}
          onView={(attendance) => onView({ attendance: { ...view.attendance, ...attendance } })}
          farmId={farmId}
          farmIds={farmIds}
          lookupsOf={lookupsOf}
          permissions={permissions}
          onOpenEntry={(id, entryFarm) => setDetailId({ id, farmId: entryFarm })}
        />
      )}
      {detailOfId && (
        <EntryDetailById
          farmId={detailOfId.farmId}
          entryId={detailOfId.id}
          lookups={lookupsOf(detailOfId.farmId)}
          canWriteWater={permissions.canWriteWater}
          canResolvePhi={permissions.canResolvePhi}
          onClose={() => setDetailId(null)}
        />
      )}
      {detailOf && (
        <EntryDetailById
          farmId={detailOf.farmId}
          entryId={detailOf.id}
          row={detailOf}
          lookups={lookupsOf(detailOf.farmId)}
          canWriteWater={permissions.canWriteWater}
          canResolvePhi={permissions.canResolvePhi}
          onClose={() => setDetailOf(null)}
          onComplete={
            permissions.canComplete
              ? (entry) => {
                  setDetailOf(null);
                  setCompleteOf(entry);
                }
              : undefined
          }
        />
      )}
      {completeOf && (
        <CompleteDialog
          farmId={completeOf.farmId}
          entry={completeOf}
          lookups={lookupsOf(completeOf.farmId)}
          canSetWage={permissions.canSetWage}
          onClose={() => setCompleteOf(null)}
        />
      )}
      {cancelOf && (
        <CancelDialog
          farmId={cancelOf.farmId}
          entry={cancelOf}
          lookups={lookupsOf(cancelOf.farmId)}
          onClose={() => setCancelOf(null)}
        />
      )}
      {/* Opened from a concrete orchard only (owner Q397 b, OQ-2 c); its «Bağ» may pick another one (Q396 a). */}
      {isPlanOpen && farmId && <PlanDrawer farmId={farmId} onClose={onPlanClose} />}
    </>
  );
}

/** Segment button of «Jurnal» / «Davamiyyət tabeli» (P:1160-1163, style `_fwSeg` P:14469). */
const segmentClasses = (isOn: boolean) =>
  cn(
    'px-4 py-2 text-compact font-bold',
    isOn ? 'bg-brand-600 text-white' : 'bg-surface text-muted',
  );

/** «Sahə işləri» screen (FIELD_WORK_SPEC section 8.1, iteration 1) for the selected orchard. */
export function FieldWorkView() {
  const { t } = useTranslation();
  const { farm, farmId, farms } = useSelectedFarm();
  const access = useAccess();
  const rolePermissions = fieldWorkPermissions(access);
  // «Bütün bağlar» is view only (OQ-2 c, owner Q407 b, as Q397 b): no row «Tamamla» or cancel, no water fact or PHI
  // resolve, no «Davamiyyət yaz»; the user picks an orchard in the header first (the prototype writes there,
  // P:1397-1415, P:1175, P:1228-1232).
  const permissions = farmId
    ? rolePermissions
    : {
        ...rolePermissions,
        canPlan: false,
        canComplete: false,
        canCancel: false,
        canWriteWater: false,
        canResolvePhi: false,
        canSetWage: false,
        canWriteAttendance: false,
        canApproveAttendance: false,
      };
  const [isPlanOpen, setPlanOpen] = useState(false);
  const [isExportOpen, setExportOpen] = useState(false);
  const [isImportOpen, setImportOpen] = useState(false);
  // Kept across a header farm change and a visit to another module, like the prototype's `fwFrom` / `fwKvFilter` …
  // (P:8652, FW-01 G-3; journal range gate G-1).
  const { view, setView: setJournalView } = useJournalViewStore();
  const journalView = view ?? defaultJournalView();
  const tab: Tab = journalView.tab;
  const setTab = (next: Tab) => setJournalView({ tab: next });
  // An attendance alert arrives with its day (`fwTab:'davamiyyet', attDate`, P:14672-14673; group BF, BF2c): the
  // attendance tab on that day and its month, read once.
  const location = useLocation();
  const navigate = useNavigate();
  const attendanceArrival = attendanceArrivalSchema.safeParse(location.state).data;
  const attendanceDay = attendanceArrival ? attendanceArrival.openAttendance.day : undefined;
  useEffect(() => {
    if (attendanceDay === undefined) return;
    setJournalView({
      tab: 'attendance',
      ...(attendanceDay === null
        ? {}
        : { attendance: { day: attendanceDay, month: attendanceDay.slice(0, 7) } }),
    });
    void navigate({ search: location.search }, { replace: true, state: null });
  }, [attendanceDay, location.search, navigate, setJournalView]);
  // A dashboard signal arrives with its journal status or tabel month (DS2), read once like the alerts' arrival.
  const signalArrival = signalArrivalSchema.safeParse(location.state).data;
  const arrivalStatus =
    signalArrival && 'journalStatus' in signalArrival ? signalArrival.journalStatus : undefined;
  const arrivalMonth =
    signalArrival && 'attendanceMonth' in signalArrival ? signalArrival.attendanceMonth : undefined;
  useEffect(() => {
    if (arrivalStatus === undefined && arrivalMonth === undefined) return;
    // The other filters stay (the prototype sets only the status); read at arrival, not as a dependency.
    const { filters } = useJournalViewStore.getState().view ?? defaultJournalView();
    setJournalView(
      arrivalStatus
        ? { tab: 'journal', filters: { ...filters, status: arrivalStatus } }
        : { tab: 'attendance', attendance: { day: null, month: arrivalMonth ?? null } },
    );
    void navigate({ search: location.search }, { replace: true, state: null });
  }, [arrivalStatus, arrivalMonth, location.search, navigate, setJournalView]);
  // «İş qeydinə çevir» (AG6): the drawer on the card's orchard (the agronomy screen offers it on a picked orchard only,
  // OQ-2 c, gate AG G-1); read once.
  const [planFrom, setPlanFrom] = useState(
    () => planArrivalSchema.safeParse(location.state).data?.openPlan ?? null,
  );
  const hasPlanArrival = planArrivalSchema.safeParse(location.state).success;
  useEffect(() => {
    if (hasPlanArrival) void navigate({ search: location.search }, { replace: true, state: null });
  }, [hasPlanArrival, location.search, navigate]);
  const canPlan = permissions.canPlan;
  // On an archived farm the shell's notice gives the reason (owner decision 6a), not the role.
  const isViewOnly =
    (levelIn(access, 'fieldWork') === 'view' || !rolePermissions.canPlan) && !isArchived(access);

  return (
    <>
      <PageHeader
        title={t('shell.nav.fieldWork')}
        subtitle={t('fieldWork.subtitle')}
        actions={
          <>
            {/* «İmport» (the journal as «köhnə qeyd», P:271-273, P:17125-17126) on both tabs, only where field work can
                be written: not for the view roles, not in «Bütün bağlar» (owner Q161 b, Q162 a; the prototype shows it
                to every reader, P:17125). */}
            {canPlan && farmId && (
              <Button
                variant="secondary"
                title={t('fieldWork.import.button')}
                onClick={() => setImportOpen(true)}
              >
                <FileInput aria-hidden className="size-[15px]" />
                {t('fieldWork.import.label')}
              </Button>
            )}
            {/* Every reader of the screen exports the open tab (P:274-276, P:17127-17129; AN-144, AN-164). Last in the
                header of a view role on a phone, it keeps its width (P:275, as Materiallar gate B10a G-2). */}
            <Button
              variant="secondary"
              className="max-md:grow-0! max-md:basis-auto!"
              title={t('fieldWork.exportTitle')}
              onClick={() => setExportOpen(true)}
            >
              <FileOutput aria-hidden className="size-[15px]" />
              {t('fieldWork.export')}
            </Button>
            {/* «Bütün bağlar» is view only: a plan starts from an orchard picked in the header (owner Q397 b, OQ-2 c;
                the prototype plans for the first orchard there, P:16653-16655). */}
            {canPlan && farmId && (
              <Button size="page" onClick={() => setPlanOpen(true)}>
                <Plus aria-hidden className="size-[15px]" />
                {t('fieldWork.add')}
              </Button>
            )}
          </>
        }
      />
      {isViewOnly && <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>}
      {/* Not in the prototype: why a writer finds no write here (Q407 b; as Materiallar and the land list). */}
      {farmId === null && !isViewOnly && (
        <Callout tone="info" className="mb-[14px]">
          {t('fieldWork.allFarmsNotice')}
        </Callout>
      )}
      <div className="mb-[14px] inline-flex overflow-hidden rounded-[10px] border border-border bg-surface">
        <button
          type="button"
          aria-pressed={tab === 'journal'}
          onClick={() => setTab('journal')}
          className={segmentClasses(tab === 'journal')}
        >
          {t('fieldWork.tabs.journal')}
        </button>
        <button
          type="button"
          aria-pressed={tab === 'attendance'}
          onClick={() => setTab('attendance')}
          className={segmentClasses(tab === 'attendance')}
        >
          {t('fieldWork.tabs.attendance')}
        </button>
      </div>
      {
        // key: another orchard is another journal (dialogs start fresh; the journal filters live above, FW-01a I-8).
        <OrchardFieldWork
          key={farmId ?? 'all'}
          farmId={farmId}
          farmIds={farmId ? [farmId] : farms.map((farm) => farm.id)}
          view={journalView}
          onView={setJournalView}
          permissions={permissions}
          tab={tab}
          isPlanOpen={isPlanOpen}
          onPlanClose={() => setPlanOpen(false)}
        />
      }
      {planFrom && (
        <PlanDrawer farmId={planFrom.farmId} prefill={planFrom} onClose={() => setPlanFrom(null)} />
      )}
      {isImportOpen && farmId && (
        <JournalImportDialog farmId={farmId} onClose={() => setImportOpen(false)} />
      )}
      {isExportOpen && (
        <ExportDrawer
          // «Jurnal» -> the journal file, «Davamiyyət tabeli» -> the month sheet (`exHdrGo`, P:17129).
          initialType={tab === 'attendance' ? 'tabel' : 'fw'}
          farmName={farm?.name ?? null}
          // The journal file lists every line of the scope: no date, kvartal, status, group or search (P:11005, P:14249).
          query={farmScopeQuery(farmId)}
          // The tabel file is the month the sheet shows, kept across the tabs, else this month (`davAy`, P:14259).
          typeQuery={{ tabel: { month: journalView.attendance.month ?? todayIso().slice(0, 7) } }}
          seesMoney={permissions.seesMoney}
          onClose={() => setExportOpen(false)}
        />
      )}
    </>
  );
}
