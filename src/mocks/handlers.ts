import { authHandlers } from './handlers/auth';
import { farmSettingsHandlers } from './handlers/farmSettings';
import { partiesHandlers } from './handlers/parties';

// Mock backend, one module per feature. Swapped for the real agri-api via VITE_API_MOCKING=false.
export const handlers = [...authHandlers, ...farmSettingsHandlers, ...partiesHandlers];
