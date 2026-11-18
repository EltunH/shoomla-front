import { useState } from 'react';
import { useCurrentUser } from '@/features/auth';
import { catalogPermissions } from '../permissions';
import type { StaffRow, WorkerCategoryRow } from '../types';
import { StaffFormDialog } from './StaffFormDialog';
import { WorkerCategoryFormDialog, type WorkerKind } from './WorkerCategoryFormDialog';

type NewWorkerDialogProps = {
  initialKind: WorkerKind;
  onClose: () => void;
  /** The orchard of the new row (the plan drawer names its own); none = the selected one. */
  farmId?: string | undefined;
  /** The saved category (or a duplicate's existing one) and the saved person, for the form that opened this one. */
  onCategory?: ((id: string) => void) | undefined;
  onPerson?: ((id: string) => void) | undefined;
};

/**
 * The worker form of a create (P:16352-16384, owner Q307 a): «Növ» Günəmuzd / Aylıq maaşlı / Sürücü switches between the
 * category form and the staff form, the title follows the kind. «Günəmuzd» only for a role that writes categories
 * (3.10-registry.md:52: not the Accountant), the staff kinds only for a staff writer (:50).
 */
export function NewWorkerDialog({
  initialKind,
  onClose,
  farmId,
  onCategory,
  onPerson,
}: NewWorkerDialogProps) {
  const { role } = useCurrentUser();
  const canCategory = catalogPermissions(role, 'workers').canWrite;
  const canStaff = catalogPermissions(role, 'staff').canWrite;
  const [kind, setKind] = useState<WorkerKind>(initialKind);
  if (kind === 'DAILY' && canCategory) {
    return (
      <WorkerCategoryFormDialog
        row={null}
        farmId={farmId}
        onClose={onClose}
        onCreated={onCategory}
        onStaffKind={canStaff ? setKind : undefined}
      />
    );
  }
  return (
    <StaffFormDialog
      row={null}
      farmId={farmId}
      onClose={onClose}
      onCreated={(row) => onPerson?.(row.id)}
      initialKind={kind === 'DAILY' ? 'MONTHLY' : kind}
      onDaily={canCategory ? () => setKind('DAILY') : undefined}
    />
  );
}

type TabFormProps<R> = {
  row: R | null;
  onClose: () => void;
  onDelete?: ((row: R) => void) | undefined;
};

/** «İşçilər» tab form: a create starts on «Aylıq maaşlı» (P:16758), an edit is the person's. */
export function StaffTabForm({ row, onClose, onDelete }: TabFormProps<StaffRow>) {
  return row ? (
    <StaffFormDialog row={row} onClose={onClose} onDelete={onDelete} />
  ) : (
    <NewWorkerDialog initialKind="MONTHLY" onClose={onClose} />
  );
}

/** «Günəmuzd kateqoriyaları» tab form: a create starts on «Günəmuzd» (P:16758), an edit is the category's. */
export function WorkersTabForm({ row, onClose, onDelete }: TabFormProps<WorkerCategoryRow>) {
  return row ? (
    <WorkerCategoryFormDialog row={row} onClose={onClose} onDelete={onDelete} />
  ) : (
    <NewWorkerDialog initialKind="DAILY" onClose={onClose} />
  );
}
