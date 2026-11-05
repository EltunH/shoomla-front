import { FileInput, FileOutput, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { moduleAccess, useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { errorMessageKey } from '@/shared/api';
import {
  Button,
  Callout,
  ComingSoon,
  ErrorState,
  ListSkeleton,
  PageHeader,
  toast,
} from '@/shared/ui';
import { useEntryQuery } from '../api/useFieldWorkQueries';
import { useFieldWorkLookups, type FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { fieldWorkPermissions } from '../permissions';
import type { WorkEntry } from '../types';
import { AttendanceView } from './AttendanceView';
import { CancelDialog } from './CancelDialog';
import { CompleteDialog } from './CompleteDialog';
import { EntryDetailDialog } from './EntryDetailDialog';
import { JournalCard } from './JournalCard';
import { PlanDrawer } from './PlanDrawer';

type Permissions = ReturnType<typeof fieldWorkPermissions>;
type Tab = 'journal' | 'attendance';

/** Detail opened from the attendance sheet, which knows only the line id: the line is read first. */
function EntryDetailById({
  farmId,
  entryId,
  lookups,
  canWriteWater,
  canResolvePhi,
  onClose,
  onComplete,
}: {
  farmId: string;
  entryId: string;
  lookups: FieldWorkLookups;
  canWriteWater: boolean;
  canResolvePhi: boolean;
  onClose: () => void;
  /** «Tamamla» in the detail; the attendance sheet opens it without (undefined). */
  onComplete?: ((entry: WorkEntry) => void) | undefined;
}) {
  const { t } = useTranslation();
  const entry = useEntryQuery(farmId, entryId);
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
  const { role } = useCurrentUser();
  const lookups = useFieldWorkLookups(farmId);
  const permissions = fieldWorkPermissions(role);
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

function OrchardFieldWork({
  farmId,
  permissions,
  tab,
  isPlanOpen,
  onPlanClose,
}: {
  farmId: string;
  permissions: Permissions;
  tab: Tab;
  isPlanOpen: boolean;
  onPlanClose: () => void;
}) {
  const lookups = useFieldWorkLookups(farmId);
  const [detailOf, setDetailOf] = useState<WorkEntry | null>(null);
  const [completeOf, setCompleteOf] = useState<WorkEntry | null>(null);
  const [cancelOf, setCancelOf] = useState<WorkEntry | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  if (lookups.isPending) return <ListSkeleton rows={6} />;
  if (lookups.error) return <ErrorState error={lookups.error} onRetry={lookups.retry} />;

  return (
    <>
      {tab === 'journal' ? (
        <JournalCard
          farmId={farmId}
          lookups={lookups}
          onOpen={setDetailOf}
          onComplete={permissions.canComplete ? setCompleteOf : undefined}
          onCancel={permissions.canCancel ? setCancelOf : undefined}
        />
      ) : (
        <AttendanceView
          farmId={farmId}
          lookups={lookups}
          permissions={permissions}
          onOpenEntry={setDetailId}
        />
      )}
      {detailId && (
        <EntryDetailById
          farmId={farmId}
          entryId={detailId}
          lookups={lookups}
          canWriteWater={permissions.canWriteWater}
          canResolvePhi={permissions.canResolvePhi}
          onClose={() => setDetailId(null)}
        />
      )}
      {detailOf && (
        <EntryDetailDialog
          entry={detailOf}
          lookups={lookups}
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
          farmId={farmId}
          entry={completeOf}
          lookups={lookups}
          canSetWage={permissions.canSetWage}
          onClose={() => setCompleteOf(null)}
        />
      )}
      {cancelOf && (
        <CancelDialog
          farmId={farmId}
          entry={cancelOf}
          lookups={lookups}
          onClose={() => setCancelOf(null)}
        />
      )}
      {isPlanOpen && (
        <PlanDrawer
          farmId={farmId}
          lookups={lookups}
          seesMoney={permissions.seesMoney}
          onClose={onPlanClose}
        />
      )}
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
  const { role } = useCurrentUser();
  const { farmId } = useSelectedFarm();
  const permissions = fieldWorkPermissions(role);
  const [isPlanOpen, setPlanOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('journal');
  // The sheet and the day records have their own backend roles (PF F-o, F-w); Baxış has neither yet.
  const seesAttendance = permissions.canReadAttendance || permissions.canReadAttendanceReport;
  // Work lines belong to one orchard's parcels; "all orchards" is read-only, like land and plantings.
  const canPlan = permissions.canPlan && farmId !== null;
  const isViewOnly = moduleAccess(role, 'fieldWork') === 'view' || !permissions.canPlan;

  return (
    <>
      <PageHeader
        title={t('shell.nav.fieldWork')}
        subtitle={t('fieldWork.subtitle')}
        actions={
          <>
            {/* CSV import / export are not built in the backend (S6:186, S6:197; Q17). */}
            <ComingSoon className="*:flex-1">
              <Button variant="secondary" disabled>
                <FileInput aria-hidden className="size-[15px]" />
                {t('fieldWork.import')}
              </Button>
            </ComingSoon>
            <ComingSoon className="*:flex-1">
              <Button variant="secondary" disabled>
                <FileOutput aria-hidden className="size-[15px]" />
                {t('fieldWork.export')}
              </Button>
            </ComingSoon>
            {canPlan && (
              <Button size="page" onClick={() => setPlanOpen(true)}>
                <Plus aria-hidden className="size-[15px]" />
                {t('fieldWork.add')}
              </Button>
            )}
          </>
        }
      />
      {isViewOnly && <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>}
      <div className="mb-[14px] inline-flex overflow-hidden rounded-[10px] border border-border bg-surface">
        <button
          type="button"
          aria-pressed={tab === 'journal'}
          onClick={() => setTab('journal')}
          className={segmentClasses(tab === 'journal')}
        >
          {t('fieldWork.tabs.journal')}
        </button>
        {seesAttendance ? (
          <button
            type="button"
            aria-pressed={tab === 'attendance'}
            onClick={() => setTab('attendance')}
            className={segmentClasses(tab === 'attendance')}
          >
            {t('fieldWork.tabs.attendance')}
          </button>
        ) : (
          <ComingSoon>
            <button type="button" disabled aria-pressed={false} className={segmentClasses(false)}>
              {t('fieldWork.tabs.attendance')}
            </button>
          </ComingSoon>
        )}
      </div>
      {farmId === null ? (
        <Callout tone="info">{t('fieldWork.allFarmsNotice')}</Callout>
      ) : (
        // key: another orchard is another journal (filters and dialogs start fresh).
        <OrchardFieldWork
          key={farmId}
          farmId={farmId}
          permissions={permissions}
          tab={tab}
          isPlanOpen={isPlanOpen}
          onPlanClose={() => setPlanOpen(false)}
        />
      )}
    </>
  );
}
