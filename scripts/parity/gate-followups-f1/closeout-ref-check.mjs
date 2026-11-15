// Group gate followups-f1 (G-2): every `path:line` and `P:line` the five F1 inventories cite, with that line's text,
// so each reference is read against the current file. Adapted from gate-fieldwork-b19-b20/closeout-ref-check.mjs:
// it reads every line of the files (rows and prose), and a bare `:n` after a path refers to that path.
// Usage: node scripts/parity/gate-followups-f1/closeout-ref-check.mjs [dir]   (dir default docs/inventory)
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'docs/inventory';
const NAMES = [
  'land-term-wizard-f1a1',
  'land-term-list-f1a2',
  'fieldwork-term-texts-f1a3',
  'fieldwork-crew-text-f1b',
  'scope-ziyan-stock-f1c',
];
const PROTOTYPE = readFileSync('sources/agri FMS.dc.html', 'utf8').split('\n');
const lines = new Map();
const textOf = (path, n) => {
  if (!lines.has(path)) lines.set(path, existsSync(path) ? readFileSync(path, 'utf8').split('\n') : null);
  const file = lines.get(path);
  if (!file) return 'MISSING FILE';
  const text = file[n - 1];
  return text === undefined ? 'NO LINE' : text.trim().slice(0, 130);
};
// A path with its line, a bare `:n` (continuation of the last path), or a prototype `P:n`.
const TOKEN =
  /((?:src|e2e|scripts)\/[\w./-]+\.(?:tsx?|json|css|mjs)):(\d+)|(?<=[\s,(]):(\d+)|\bP:(\d+)/g;
for (const name of NAMES) {
  const file = join(dir, `${name}.md`);
  console.log(`\n==== ${file}`);
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, index) => {
      let last = null;
      const out = [];
      for (const [, path, from, bare, proto] of line.matchAll(TOKEN)) {
        if (path) {
          last = path;
          out.push(`   ${path}:${from} -> ${textOf(path, Number(from))}`);
        } else if (bare && last) out.push(`   ${last}:${bare} -> ${textOf(last, Number(bare))}`);
        else if (proto) out.push(`   P:${proto} -> ${(PROTOTYPE[Number(proto) - 1] ?? 'NO LINE').trim().slice(0, 110)}`);
      }
      if (out.length === 0) return;
      const cells = line.split('|').map((c) => c.trim());
      console.log(`\n:${index + 1} ${/^\|/.test(line) ? `${cells[1]} [${cells[4] ?? ''}]` : line.slice(0, 70)}`);
      console.log(out.join('\n'));
    });
}
