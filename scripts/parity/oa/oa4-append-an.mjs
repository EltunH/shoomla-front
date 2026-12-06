// OA4: appends AN-388 to docs/API_NEEDS.md (the file is too large to rewrite by hand). Run once: node <this file>.
import { appendFileSync, readFileSync } from 'node:fs';

const file = new URL('../../../docs/API_NEEDS.md', import.meta.url);
if (readFileSync(file, 'utf8').includes('| AN-388 |')) {
  console.log('AN-388 already there');
  process.exit(0);
}
const row = [
  'AN-388',
  'The money switch and the Finance level are one rule (owner Q611, 2026-12-06, OA4): once the per-farm role rows carry «Pul məbləğlərini görür» as its own toggle (AN-309, BR-10 / BR-10c), a role with Finance VIEW or FULL always sees money; a role write that sets Finance above NONE while the money toggle is off, or the money toggle off while Finance is above NONE, is 422 rule `4.3-money-finance` (proposed id); Finance down to NONE keeps the money on; stored rows with Finance above NONE and money off are read and migrated as money on. Today the backend has no separate flag: `seesMoney` is the Finance read (`auth/models/rbac/money-visibility.helper.ts:15-17`), so the rule holds by construction there',
  'none today (no separate money flag on the backend; the editor shows no money switch on the organisation rows); without BR-159 the per-farm toggle of BR-10c could store Finance VIEW with money off',
  '`docs/inventory/drafts/oa4-money-finance.md` OA4-1 .. OA4-9; `scripts/parity/oa/out/oa4-app-mock-1280.txt`, `-390.txt`, `oa4-app-real-1280.txt`',
  'built on the mock (`src/mocks/handlers/roles.ts`: both 422s, Finance down keeps money; `src/mocks/roles.ts` `rowSeesMoney`) and the app (`seesMoneyWith` in `src/features/auth/permissions.ts`, read by `toggleOn`; the editor hides the switch and refuses the raise with a toast, `rolesApi.ts` `showsSwitch` / `financeNeedsMoney`)',
  'open (BR-159)',
];
appendFileSync(file, `| ${row.join(' | ')} |\n`);
console.log('AN-388 appended');
