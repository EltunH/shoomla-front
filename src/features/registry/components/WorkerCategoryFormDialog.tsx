import type { WorkerCategoryRow } from '../types';

type WorkerCategoryFormDialogProps = {
  row: WorkerCategoryRow | null;
  onClose: () => void;
  onDelete?: ((row: WorkerCategoryRow) => void) | undefined;
};

/** The day-labour category form is slice RS2b; until then the tab opens nothing. */
export function WorkerCategoryFormDialog(_props: WorkerCategoryFormDialogProps) {
  return null;
}
