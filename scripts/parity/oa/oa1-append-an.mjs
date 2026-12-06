// OA1: appends AN-385 to docs/API_NEEDS.md (the file is too large to rewrite by hand). Run once: node <this file>.
import { appendFileSync, readFileSync } from 'node:fs';

const file = new URL('../../../docs/API_NEEDS.md', import.meta.url);
if (readFileSync(file, 'utf8').includes('| AN-385 |')) {
  console.log('AN-385 already there');
  process.exit(0);
}
const row = [
  'AN-385',
  'The audit operation filter by the action word (owner Q677 b, OA1): `GET /v1/audit` (and the audit export) takes `operation` repeated, each value the whole code or its last part (`created` matches `parcel_created`); today one exact code (`audit-list-query.dto.ts:59-63`, `audit.repo.ts:61-62`)',
  'the real backend gets the first word of the choice alone: «giriş etdi» / «çıxış etdi» (whole codes) work, «yaradıldı» and the other words list no row',
  '`docs/inventory/drafts/oa1-audit.md` OA1-8; `scripts/parity/oa/out/oa1-app-real-1280.txt` (O: `operation=created` → 0 rows)',
  'built on the mock (`src/mocks/handlers/audit.ts` `readerJournal`: every `operation` value, whole code or last part), the app sends the words through `filterQuery` (`src/features/audit/api/auditApi.ts`)',
  'open (BR-156)',
];
appendFileSync(file, `| ${row.join(' | ')} |\n`);
console.log('AN-385 appended');
