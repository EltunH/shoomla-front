// Screen inventories (process guard P1, 2026-11-03; format in docs/process/INVENTORY.md): every prototype element of
// a phase's screens is a row with a status and its evidence, so nothing is cut silently. Fails when a row has no
// valid status / reference, a built row points at a missing file or line, or an inventory is not `complete` with a
// parity gate report that says `Result: pass`.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const target = process.argv[2] ? resolve(ROOT, process.argv[2]) : join(ROOT, 'docs', 'inventory');
// One inventory file or a folder of them.
const isFile = existsSync(target) && statSync(target).isFile();
const DIR = isFile ? dirname(target) : target;
const PROTOTYPE_LINE = /\bP:\d+/;
/** What each status needs in the reference column. */
const REFERENCE = {
  built: /^(\S+\.(?:tsx?|json|css)):(\d+)/,
  'coming-soon': /\bAN-\d+\b/,
  'api-need': /\bAN-\d+\b/,
  deferred: /\bO?Q-?\d+\b/,
  'n-a': /\S{3,}/,
};

const errors = [];
const files = isFile
  ? [basename(target)]
  : existsSync(DIR)
    ? readdirSync(DIR).filter((name) => name.endsWith('.md'))
    : [];
for (const name of files) {
  const text = readFileSync(join(DIR, name), 'utf8');
  const fail = (message) => errors.push(`${name}: ${message}`);
  const status = /^Status:\s*(\S+)/m.exec(text)?.[1];
  const gate = /^Gate:\s*(\S+)/m.exec(text)?.[1];
  if (status !== 'complete') fail(`Status is «${status ?? 'missing'}», not «complete»`);
  if (!gate) fail('no «Gate:» line');
  else if (!existsSync(resolve(ROOT, gate))) fail(`gate report ${gate} does not exist`);
  else if (!/^Result:\s*pass\b/m.test(readFileSync(resolve(ROOT, gate), 'utf8'))) {
    fail(`gate report ${gate} does not say «Result: pass»`);
  }
  const rows = text
    .split('\n')
    .filter((line) => /^\|\s*I-\d+\s*\|/.test(line))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
  if (rows.length === 0) fail('no rows (| I-n | element | prototype | status | ref |)');
  for (const [id, element, prototype, rowStatus, reference = ''] of rows) {
    if (!element) fail(`${id}: no element`);
    if (!PROTOTYPE_LINE.test(prototype ?? '')) fail(`${id}: no prototype P:line`);
    const rule = REFERENCE[rowStatus];
    if (!rule) {
      fail(`${id}: status «${rowStatus}» is not one of ${Object.keys(REFERENCE).join(', ')}`);
      continue;
    }
    const match = rule.exec(reference);
    if (!match) {
      fail(`${id}: «${rowStatus}» needs a reference like ${rule}, got «${reference}»`);
      continue;
    }
    if (rowStatus === 'built') {
      const path = join(ROOT, match[1]);
      const line = Number(match[2]);
      if (!existsSync(path)) fail(`${id}: ${match[1]} does not exist`);
      else if (readFileSync(path, 'utf8').split('\n').length < line) {
        fail(`${id}: ${match[1]} has no line ${line}`);
      }
    }
  }
}

if (errors.length) {
  console.error(`inventory: ${errors.length} problem(s)\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`inventory: ok (${files.length} complete inventories)`);
