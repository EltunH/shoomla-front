export { alertKeys, useAlertBellCount, useBelowNormWindow } from './api/alertsApi';

/**
 * The screen is its own chunk: the shell's bell imports this index on every page, the screen's code loads only on
 * `/alerts` (the route's lazy loader, `src/app/router.tsx`).
 */
export const loadAlertsView = async () => (await import('./components/AlertsView')).AlertsView;
