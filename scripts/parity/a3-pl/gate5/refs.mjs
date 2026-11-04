import { readFileSync } from 'node:fs';
for (const inv of ['docs/inventory/plantings-parcel-panel.md', 'docs/inventory/plantings-loss-dialog.md']) {
  for (const line of readFileSync(inv, 'utf8').split('\n')) {
    if (!/^\| I-/.test(line)) continue;
    const cells = line.split('|').map((c) => c.trim());
    const refs = [...line.matchAll(/(SeasonsPanel|PlantingsView)\.tsx:(\d+)(?:-(\d+))?((?:,\s*:\d+(?:-\d+)?)*)/g)];
    if (!refs.length) continue;
    console.log(`\n${cells[1]} [${cells[4]}] ${cells[2].slice(0, 110)}`);
    for (const m of refs) {
      const src = readFileSync(`src/features/plantings/components/${m[1]}.tsx`, 'utf8').split('\n');
      const nums = [m[2], ...[...(m[4] ?? '').matchAll(/:(\d+)/g)].map((x) => x[1])];
      for (const n of nums) console.log(`   ${m[1]}:${n}  ${src[Number(n) - 1]?.trim().slice(0, 120)}`);
    }
  }
}
