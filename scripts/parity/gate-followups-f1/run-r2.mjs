// Gate followups-f1 round 2: re-run the round 1 live scripts that read the G-7 helper (`useTerm` / `termVars`) and
// the G-6 rows, one after another (parallel browsers came out empty under load), into out-r2/ (screenshots out-r2/out/).
// Usage: node scripts/parity/gate-followups-f1/run-r2.mjs   (from the repo root, dev server on http://localhost:5173)
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, 'out-r2');
mkdirSync(join(outDir, 'out'), { recursive: true });
const S = 'Şamaxı Bağı';
const Q = 'Quba Bağı';
const ALL = 'Bütün bağlar';
const runs = [
  ['land-samaxi-1280', 'land-app.mjs', '1280', S, 'f2k1', 'f2k2', 'f2k3'],
  ['land-samaxi-390', 'land-app.mjs', '390', S, 'f2k1', 'f2k2', 'f2k3'],
  ['land-quba-1280', 'land-app.mjs', '1280', Q, 'f1k1', 'f1k2', 'f1k3'],
  ['land-quba-390', 'land-app.mjs', '390', Q, 'f1k1', 'f1k2', 'f1k3'],
  ['impact-390', 'impact-390.mjs', '390', 'f2k3'],
  ['allfarms-land-390', 'allfarms-land-390.mjs', '390', 'teskilat@shoomla.az'],
  ['fw-quba-1280', 'fw-app.mjs', '1280', 'sahib@shoomla.az', Q],
  ['fw-quba-390', 'fw-app.mjs', '390', 'sahib@shoomla.az', Q],
  ['fw-samaxi-1280', 'fw-app.mjs', '1280', 'sahib@shoomla.az', S],
  ['fw-samaxi-390', 'fw-app.mjs', '390', 'sahib@shoomla.az', S],
  ['fw-sahib-all-1280', 'fw-app.mjs', '1280', 'sahib@shoomla.az', ALL],
  ['fw-sahib-all-390', 'fw-app.mjs', '390', 'sahib@shoomla.az', ALL],
  ['fw-teskilat-all-1280', 'fw-app.mjs', '1280', 'teskilat@shoomla.az', ALL],
  ['fw-operator-quba-1280', 'fw-app.mjs', '1280', 'operator@shoomla.az', Q],
  ['roles-1280', 'roles-app.mjs', '1280'],
  ['roles-390', 'roles-app.mjs', '390'],
  ['season-samaxi-1280', 'season-app.mjs', '1280', 'sahib@shoomla.az', S],
  ['season-samaxi-390', 'season-app.mjs', '390', 'sahib@shoomla.az', S],
  ['season-boyuk-1280', 'season-app.mjs', '1280', 'sezon@shoomla.az', 'Böyük Bağ'],
  ['season-sezon-1280', 'season-app.mjs', '1280', 'sezon@shoomla.az', 'Sezon Bağı'],
  ['timeline-f1k2-1280', 'timeline-app.mjs', '1280', Q, 'f1k2'],
];
for (const [name, script, ...args] of runs) {
  const started = Date.now();
  let text;
  try {
    text = execFileSync(process.execPath, [join(here, script), ...args], { cwd: outDir, encoding: 'utf8', timeout: 180000 });
  } catch (error) {
    text = `${error.stdout ?? ''}\nFAILED: ${String(error.stderr ?? error.message).slice(0, 2000)}`;
  }
  writeFileSync(join(outDir, `${name}.txt`), text);
  console.log(`${name}: ${((Date.now() - started) / 1000).toFixed(0)} s, ${text.split('\n').length} lines`);
}
