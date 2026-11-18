import type { StaffRow } from '../types';

type StaffFormDialogProps = {
  row: StaffRow | null;
  onClose: () => void;
  onDelete?: ((row: StaffRow) => void) | undefined;
};

/** The worker form, staff variant: slice RS1b (docs/inventory/drafts/registry-staff-form-rs1b.md). */
export function StaffFormDialog(_props: StaffFormDialogProps) {
  return null;
}
