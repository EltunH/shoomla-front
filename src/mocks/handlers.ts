import { contractGuard } from './contractGuard';
import { authHandlers } from './handlers/auth';
import { cashPermissionsHandlers } from './handlers/cashPermissions';
import { exportHandlers } from './handlers/exports';
import { farmSettingsHandlers } from './handlers/farmSettings';
import { employeesHandlers } from './handlers/employees';
import { fieldWorkHandlers } from './handlers/fieldWork';
import { finCategoriesHandlers } from './handlers/finCategories';
import { financeHandlers } from './handlers/finance';
import { landHandlers } from './handlers/land';
import { lossReasonsHandlers } from './handlers/lossReasons';
import { materialsHandlers } from './handlers/materials';
import { materialsCatalogHandlers } from './handlers/materialsCatalog';
import { partiesHandlers } from './handlers/parties';
import { plantingsHandlers } from './handlers/plantings';
import { productsHandlers } from './handlers/products';
import { rolesHandlers } from './handlers/roles';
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
  ...landHandlers,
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
  ...cashPermissionsHandlers,
  ...usersHandlers,
  ...rolesHandlers,
  ...workerCategoriesHandlers,
  ...fieldWorkHandlers,
  ...materialsHandlers,
  ...taraHandlers,
  ...financeHandlers,
  ...exportHandlers,
];
