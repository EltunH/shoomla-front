// Gate A3-PR D: every planting of the current orchard's parcel list → «Sil»: blocked / seasons note / plain, card size.
// Finds the states the slice needs (seasons note, blocked, plain) on each side.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-d/sweep.mjs [proto|app] [width] [farm (proto)]
import { chromium, open, show, read, protoNav, protoFarm } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const farm = process.argv[4];
const browser = await chromium.launch();
const short = (d) =>
  d && {
    card: `${d.card.w}x${d.card.h}`,
    label: d.label?.text,
    block: d.block?.text.slice(0, 70) ?? null,
    seasons: d.seasons ? { text: d.seasons.text, ...d.seasons.box, fontSize: d.seasons.fontSize, color: d.seasons.color, lineHeight: d.seasons.lineHeight } : null,
    sil: d.buttons.at(-1)?.backgroundColor,
    skeleton: d.skeleton,
  };
try {
  const p = await open(browser, side, width);
  if (side === 'proto' && farm) await protoFarm(p, farm);
  const parcels =
    side === 'proto'
      ? p.locator('[data-screen-label="Kvartallar"] .agri-row')
      : p.locator('button').filter({ hasText: /^\d+-(ci|cü|cu|cı) kvartal/ });
  const n = await parcels.count();
  const names = (await parcels.allInnerTexts()).map((t) => t.split('\n')[0].trim());
  show('parcels', names);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 8; j++) {
      if (side === 'proto') await protoNav(p, width);
      else {
        await p.goto('http://localhost:5173/plantings');
        await p.waitForLoadState('networkidle');
        await p.waitForTimeout(600);
      }
      await parcels.nth(i).click();
      await p.waitForTimeout(700);
      const members =
        side === 'proto' ? p.locator('[data-screen-label="Kvartal detalı"] .agri-row') : p.locator('li [aria-expanded]');
      if (j >= (await members.count())) break;
      const row = (await members.nth(j).innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 60);
      if (side === 'app' || !(await members.nth(j).locator('xpath=..').getByRole('button', { name: /^Sil$/ }).count())) await members.nth(j).click();
      await p.waitForTimeout(500);
      const del =
        side === 'proto'
          ? members.nth(j).locator('xpath=..').getByRole('button', { name: /^Sil$/ })
          : members.nth(j).locator('xpath=ancestor::li[1]').getByRole('button', { name: /^Sil$/ });
      if (!(await del.count())) {
        show(`${names[i]} #${j} «${row}»`, 'no Sil');
        continue;
      }
      await del.click();
      await p.waitForTimeout(side === 'proto' ? 500 : 1000);
      show(`${names[i]} #${j} «${row}»`, short(await read(p)));
      const cancel = p.getByRole('button', { name: /^İmtina$/ });
      if (await cancel.count()) await cancel.last().click();
      await p.waitForTimeout(300);
      if (side === 'proto') await parcels.nth(i).click();
      await p.waitForTimeout(300);
    }
  }
} finally {
  await browser.close();
}
