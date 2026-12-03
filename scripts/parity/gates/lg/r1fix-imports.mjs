// Gate LG G-4 (round 1 fix): the write handlers of the built modules take `http` from `src/mocks/journal.ts`, whose
// post / put / patch / delete add the backend's journal row after a successful write. One-off rewrite of the import
// line; the line ending of each file is kept.
// Usage: node scripts/parity/gates/lg/r1fix-imports.mjs   (from the repo root; prints each file and whether it changed)
import { readFileSync, writeFileSync } from 'node:fs';

const FILES = [
  'employees', 'farmSettings', 'fieldWork', 'finance', 'finCategories', 'irrigation', 'land', 'lossReasons',
  'materials', 'materialsCatalog', 'parties', 'plantings', 'products', 'roles', 'tara', 'taskTypes', 'tenure',
  'units', 'users', 'varieties', 'workerCategories',
];

for (const name of FILES) {
  const path = `src/mocks/handlers/${name}.ts`;
  const text = readFileSync(path, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const next = text
    .replace("import { http } from 'msw';", "import { http } from '../journal';")
    .replace(
      "import { http, HttpResponse } from 'msw';",
      `import { HttpResponse } from 'msw';${eol}import { http } from '../journal';`,
    );
  if (next !== text) writeFileSync(path, next);
  console.log(`${path}: ${next === text ? 'UNCHANGED' : 'changed'}`);
}
