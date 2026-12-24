// The screen and the machine add form load as their own chunks (gate TX G-7): finance and materials import this index,
// so a static export here would put them into those readers' shared chunk.
export const loadMachineryView = async () =>
  (await import('./components/MachineryView')).MachineryView;
/** The machine add form, loaded on first open (the finance expense drawer's «+ Yeni texnika əlavə et…»). */
export const loadMachineFormDialog = async () =>
  (await import('./components/MachineFormDialog')).MachineFormDialog;
export { machineryPermissions, voidsMachinery } from './permissions';
export { useMachineRegister, useMachineTypeLabel } from './api/useMachineryQueries';
export type { MachineClass, MachineRegisterRow } from './schemas';
