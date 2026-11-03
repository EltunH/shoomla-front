// Every «tezliklə» placeholder must name why it waits (owner rule Q17, process guard P4, 2026-11-03): a `<ComingSoon`
// use needs an API need (AN-n) or an owner question (Q-n / OQ-n) in the comment lines just above it or on its line.
// Exit code 1 lists the uses without one.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SRC = join(ROOT, 'src');
/** How many lines above a use may carry its reference. */
const LOOKBACK = 4;
const REFERENCE = /\b(AN-\d+|O?Q-?\d+)\b/;
/**
 * Uses without a reference that predate this check (audit 2026-11-03, docs/AUDIT_2026-11-03.md): allowed per file up
 * to this count while the audit fixes run. Lower a count as each is fixed; never raise one.
 */
const BASELINE = {
  'src/features/field-work/components/FieldWorkView.tsx': 2,
  'src/features/finance/components/ExpenseCards.tsx': 1,
  'src/features/finance/components/FinanceView.tsx': 1,
  'src/features/finance/components/SalaryDialog.tsx': 1,
  'src/features/land/components/LandKpis.tsx': 2,
  'src/features/land/components/TermToggle.tsx': 1,
  'src/features/materials/components/StockView.tsx': 2,
  'src/features/plantings/components/LossDialog.tsx': 1,
  'src/features/plantings/components/ParcelPlantingList.tsx': 1,
  'src/features/plantings/components/ParcelPlantingPanel.tsx': 1,
  'src/features/plantings/components/PlantingDrawer.tsx': 1,
  'src/features/plantings/components/PlantingKpis.tsx': 1,
  'src/features/registry/components/PartiesView.tsx': 1,
};

function filesOf(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return filesOf(path);
    return /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [path] : [];
  });
}

const missing = [];
let uses = 0;
let baselined = 0;
for (const file of filesOf(SRC)) {
  const name = relative(ROOT, file).replaceAll('\\', '/');
  const lines = readFileSync(file, 'utf8').split('\n');
  const bare = [];
  lines.forEach((line, index) => {
    if (!line.includes('<ComingSoon')) return;
    uses += 1;
    const near = lines.slice(Math.max(0, index - LOOKBACK), index + 1).join('\n');
    if (!REFERENCE.test(near)) bare.push(`${name}:${index + 1}`);
  });
  const allowed = BASELINE[name] ?? 0;
  baselined += Math.min(allowed, bare.length);
  if (bare.length > allowed) missing.push(...bare);
}

if (missing.length) {
  console.error(
    `ComingSoon without an AN-n / Q-n reference (${missing.length} of ${uses}; add the reason in a comment above):\n  ${missing.join('\n  ')}`,
  );
  process.exit(1);
}
console.log(`coming-soon: ok (${uses} uses; ${baselined} still in the audit baseline)`);
