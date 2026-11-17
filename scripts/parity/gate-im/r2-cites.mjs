// Gate IM round 2 (G-5): spot-check the `built` path:line citations of the five IM inventories. For each inventory it
// takes N built rows spread evenly over the file and prints the row's element text next to the cited code lines, for
// a reader to judge. Usage: node scripts/parity/gate-im/r2-cites.mjs [N=12]   (prints to stdout)
import { existsSync, readFileSync } from 'node:fs';

const N = Number(process.argv[2] ?? 12);
const FILES = [
  'registry-import-modal-im1a',
  'registry-import-save-im1b',
  'registry-export-im2',
  'materials-import-anb-im3',
  'fieldwork-import-fwj-im4',
];
for (const name of FILES) {
  const rows = readFileSync(`docs/inventory/drafts/${name}.md`, 'utf8')
    .split('\n')
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .filter((cells) => cells[4] === 'built');
  console.log(`\n######## ${name}: ${rows.length} built rows`);
  const step = rows.length / Math.min(N, rows.length);
  for (let i = 0; i < Math.min(N, rows.length); i += 1) {
    const cells = rows[Math.floor(i * step)];
    const ref = /^(\S+\.(?:tsx?|json|css)):(\d+)(?:-(\d+))?/.exec(cells[5]);
    console.log(`\n== ${cells[1]} | ${cells[2].slice(0, 160)}\n   ref: ${cells[5].slice(0, 220)}`);
    if (!ref || !existsSync(ref[1])) {
      console.log('   !! no file');
      continue;
    }
    const lines = readFileSync(ref[1], 'utf8').split('\n');
    const from = Number(ref[2]);
    const to = Math.min(Number(ref[3] ?? ref[2]), from + 5);
    for (let n = from; n <= to; n += 1) console.log(`   ${n}: ${(lines[n - 1] ?? '<EOF>').slice(0, 170)}`);
  }
}
