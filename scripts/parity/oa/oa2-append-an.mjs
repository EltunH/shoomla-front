// OA2: appends AN-386 and AN-387 to docs/API_NEEDS.md (the file is too large to rewrite by hand). Run once: node <this file>.
import { appendFileSync, readFileSync } from 'node:fs';

const file = new URL('../../../docs/API_NEEDS.md', import.meta.url);
if (readFileSync(file, 'utf8').includes('| AN-386 |')) {
  console.log('AN-386 already there');
  process.exit(0);
}
const rows = [
  [
    'AN-386',
    'The dashboard «Verəcək» counts the open party-less credit debt (owner Q674 b, OA2): `GET /v1/dashboard/summary` adds `payable.noParty` (int64 ≥ 0, the BR-98 «partyFix» records of the scope still owed) and counts it in `payable.total` and so in `expected`; today `payable = { parties, employees, wages }` from the party / employee balances and the wages (`dashboard.service.ts:91-99`), so the debt without a party is in none of them',
    'the real backend\'s card «Verəcək», its «kənar tərəflər» line and «Olacaq pul» leave the party-less debt out, while Kassa «Verəcək — kənar» counts it (FF1, Q648 b) once `/balances/summary` ships',
    '`docs/inventory/drafts/oa2-kassa-dashboard.md` OA2-1 .. OA2-4; prototype `scripts/parity/oa/out/oa2-proto.txt` (Quba Bağı 94 559 → 94 568 ₼ after a 9 ₼ party-less purchase, «Olacaq pul» −9 ₼)',
    'built on the mock (`src/mocks/handlers/finance.ts` `/dashboard/summary`: `payable.noParty` from `noPartyOwed`, inside `total`); the app shows `payable.total` as sent (`DebtsYearRow.tsx`), no app sum',
    'open (BR-157)',
  ],
  [
    'AN-387',
    'The party-less payable debt per orchard (owner Q684 b, OA2): `GET /v1/balances/summary` adds `payableNoPartyByFarm: [{ farmId, amount }]` (int64 > 0, each orchard of the scope with an open party-less credit debt, the scope\'s orchard order; their Σ = `payableNoParty`), so «Bütün bağlar» shows one «Təchizatçısız» line per orchard with its name, as the party rows (P:8317)',
    'without the key «Bütün bağlar» shows one line with the Σ and no orchard name (FF1); the summary route itself is not built yet (AN-104, FF1-5)',
    '`docs/inventory/drafts/oa2-kassa-dashboard.md` OA2-5 .. OA2-10; prototype `scripts/parity/oa/out/oa2-proto.txt` («Bütün bağlar»: «— | Təchizatçı | Şamaxı Bağı · …» 1 750 ₼ and «… Quba Bağı · …» 9 ₼)',
    'built on the mock (`/balances/summary` `payableNoPartyByFarm`) and the app (`PayablesSection.tsx`: a line per item under «Bütün bağlar», the name from the user\'s orchards)',
    'open (BR-158)',
  ],
];
for (const row of rows) appendFileSync(file, `| ${row.join(' | ')} |\n`);
console.log('AN-386, AN-387 appended');
