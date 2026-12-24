import { contractGuard } from './contractGuard';
import { agroTasksHandlers } from './handlers/agroTasks';
import { alertsHandlers } from './handlers/alerts';
import { auditHandlers } from './handlers/audit';
import { authHandlers } from './handlers/auth';
import { platformHandlers } from './handlers/platform';
import { dashboardHandlers } from './handlers/dashboard';
import { exportHandlers } from './handlers/exports';
import { farmSettingsHandlers } from './handlers/farmSettings';
import { employeesHandlers } from './handlers/employees';
import { fieldWorkHandlers } from './handlers/fieldWork';
import { fuelHandlers } from './handlers/fuel';
import { finCategoriesHandlers } from './handlers/finCategories';
import { financeHandlers } from './handlers/finance';
import { irrigationHandlers } from './handlers/irrigation';
import { landHandlers } from './handlers/land';
import { lossReasonsHandlers } from './handlers/lossReasons';
import { machineryHandlers } from './handlers/machinery';
import { materialsHandlers } from './handlers/materials';
import { materialsCatalogHandlers } from './handlers/materialsCatalog';
import { partiesHandlers } from './handlers/parties';
import { plantingsHandlers } from './handlers/plantings';
import { productsHandlers } from './handlers/products';
import { rolesHandlers } from './handlers/roles';
import { searchHandlers } from './handlers/search';
import { taraHandlers } from './handlers/tara';
import { taskTypesHandlers } from './handlers/taskTypes';
import { workerCategoriesHandlers } from './handlers/workerCategories';
import { tenureHandlers } from './handlers/tenure';
import { unitsHandlers } from './handlers/units';
import { usersHandlers } from './handlers/users';
import { varietiesHandlers } from './handlers/varieties';

// Mock backend, one module per feature. Swapped for the real agri-api via VITE_API_MOCKING=false.
// The contract guard comes first: it refuses what the backend's validation pipe refuses, else falls through.
export const handlers = [
  contractGuard,
  ...authHandlers,
  ...farmSettingsHandlers,
  // Before the land handlers: `GET /v1/parcels/export` (BW8j9) is not a parcel id.
  ...exportHandlers,
  ...landHandlers,
  ...irrigationHandlers,
  ...tenureHandlers,
  ...partiesHandlers,
  ...unitsHandlers,
  ...lossReasonsHandlers,
  ...productsHandlers,
  ...varietiesHandlers,
  ...taskTypesHandlers,
  ...materialsCatalogHandlers,
  ...finCategoriesHandlers,
  ...plantingsHandlers,
  ...employeesHandlers,
  ...usersHandlers,
  ...rolesHandlers,
  ...workerCategoriesHandlers,
  ...fieldWorkHandlers,
  ...machineryHandlers,
  ...fuelHandlers,
  ...materialsHandlers,
  ...taraHandlers,
  // Before finance: its `/dashboard/summary` completes the finance one's figures.
  ...dashboardHandlers,
  ...financeHandlers,
  ...searchHandlers,
  ...alertsHandlers,
  ...auditHandlers,
  ...agroTasksHandlers,
  ...platformHandlers,
];
