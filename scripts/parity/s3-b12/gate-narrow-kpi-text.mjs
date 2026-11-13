// Gate F-B12-4 round 1: the land KPI row with the SAME texts on both sides. Prints each card's label / value texts with
// the char codes of their spaces, then (app, or proto with --swap) replaces the value texts with the given ones and
// measures the grid again, so a height difference from the data can be told from one from the label. Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate-narrow-kpi-text.mjs proto|app width [--values=v1;v2;v3;v4;tenure] [--labels=l1;l2;l3;l4;l5]
//   proto: owner data farm QA-SEZON; app: sezon@shoomla.az «Sezon Bağı». Empty part = keep. Use «_» for a normal space
//   and «~» for a no-break space inside a value.
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1024);
const arg = (name) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? a.slice(name.length + 3).split(';').map((t) => t.replace(/_/g, ' ').replace(/~/g, ' ')) : null;
};
const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText('QA-SEZON', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, 'sezon@shoomla.az');
    await p.waitForTimeout(1200);
  }
  const out = await p.evaluate(
    ({ values, labels }) => {
      const r1 = (v) => Math.round(v * 10) / 10;
      const label = [...document.querySelectorAll('main *')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Ümumi sahə');
      let grid = label;
      while (grid && getComputedStyle(grid).display !== 'grid') grid = grid.parentElement;
      const leavesOf = (c) => [...c.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim());
      const codes = (t) => [...t].filter((ch) => /\s/.test(ch)).map((ch) => ch.charCodeAt(0).toString(16)).join(',');
      const dump = (tag) =>
        [`${tag}: grid h ${r1(grid.getBoundingClientRect().height)}`].concat(
          [...grid.children].map((c) => {
            const l = leavesOf(c);
            return `  card h ${r1(c.getBoundingClientRect().height)} | ${l.map((e) => `«${e.textContent.trim()}» [${codes(e.textContent)}] h${r1(e.getBoundingClientRect().height)} ${getComputedStyle(e).fontSize}`).join(' / ')}`;
          }),
        );
      const lines = dump('as rendered');
      if (values || labels) {
        [...grid.children].forEach((c, i) => {
          const l = leavesOf(c);
          if (labels && labels[i]) l[0].textContent = labels[i];
          if (values && values[i]) l[l.length - 1].textContent = values[i];
        });
        lines.push(...dump('after swap'));
      }
      return lines;
    },
    { values: arg('values'), labels: arg('labels') },
  );
  console.log(`${side} ${width}:\n${out.join('\n')}`);
} finally {
  await browser.close();
}
