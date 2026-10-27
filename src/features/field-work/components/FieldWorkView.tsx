import { FileInput, FileOutput, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { moduleAccess, useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { Button, Callout, ComingSoon, ErrorState, ListSkeleton, PageHeader } from '@/shared/ui';
import { useFieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { fieldWorkPermissions } from '../permissions';
import type { WorkEntry } from '../types';
import { CancelDialog } from './CancelDialog';
import { CompleteDialog } from './CompleteDialog';
import { EntryDetailDialog } from './EntryDetailDialog';
import { JournalCard } from './JournalCard';
import { PlanDrawer } from './PlanDrawer';

type Permissions = ReturnType<typeof fieldWorkPermissions>;

function OrchardFieldWork({
  farmId,
  permissions,
  isPlanOpen,
  onPlanClose,
}: {
  farmId: string;
  permissions: Permissions;
  isPlanOpen: boolean;
  onPlanClose: () => void;
}) {
  const lookups = useFieldWorkLookups(farmId);
  const [detailOf, setDetailOf] = useState<WorkEntry | null>(null);
  const [completeOf, setCompleteOf] = useState<WorkEntry | null>(null);
  const [cancelOf, setCancelOf] = useState<WorkEntry | null>(null);

  if (lookups.isPending) return <ListSkeleton rows={6} />;
  if (lookups.error) return <ErrorState error={lookups.error} onRetry={lookups.retry} />;

  return (
    <>
      <JournalCard
        farmId={farmId}
        lookups={lookups}
        onOpen={setDetailOf}
        onComplete={permissions.canComplete ? setCompleteOf : undefined}
        onCancel={permissions.canCancel ? setCancelOf : undefined}
      />
      {detailOf && (
        <EntryDetailDialog
          entry={detailOf}
          lookups={lookups}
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
              <Button variant="secondary" size="page" disabled>
                <FileInput aria-hidden className="size-[15px]" />
                {t('fieldWork.import')}
              </Button>
            </ComingSoon>
            <ComingSoon className="*:flex-1">
              <Button variant="secondary" size="page" disabled>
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
        <button type="button" aria-pressed className={segmentClasses(true)}>
          {t('fieldWork.tabs.journal')}
        </button>
        {/* Attendance tab is iteration 2 (FIELD_WORK_SPEC 2.3). */}
        <ComingSoon>
          <button type="button" disabled aria-pressed={false} className={segmentClasses(false)}>
            {t('fieldWork.tabs.attendance')}
          </button>
        </ComingSoon>
      </div>
      {farmId === null ? (
        <Callout tone="info">{t('fieldWork.allFarmsNotice')}</Callout>
      ) : (
        // key: another orchard is another journal (filters and dialogs start fresh).
        <OrchardFieldWork
          key={farmId}
          farmId={farmId}
          permissions={permissions}
          isPlanOpen={isPlanOpen}
          onPlanClose={() => setPlanOpen(false)}
        />
      )}
    </>
  );
}
