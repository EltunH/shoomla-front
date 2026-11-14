// S3 B14c own live run (docs/inventory/drafts/land-rows-ring-b14c.md): the sort finder ring on the kvartal rows list
// (MSW mock data): pick «Fuji» on f1k1, the ringed / dimmed rows with their styles, the selected row under the ring,
// «Filtr» closes the panel (ring stays), unpick, «Gala» (no hit here). Read-only.
// Usage: node scripts/parity/s3-b16/b14c-app.mjs [width]
import { writeFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const log = [];
const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

const rows = (p) =>
  p.evaluate(() => {
    const all = [...document.querySelectorAll('[data-testid="row-line"]')];
    const pick = (el) => {
      const s = getComputedStyle(el);
      return `row ${el.dataset.row} shadow ${s.boxShadow} opacity ${s.opacity} bg ${s.backgroundColor}`;
    };
    const ringed = all.filter((el) => getComputedStyle(el).boxShadow !== 'none').map((el) => +el.dataset.row);
    const dimmed = all.filter((el) => getComputedStyle(el).opacity === '0.4').map((el) => +el.dataset.row);
    return {
      count: all.length,
      ringed: ringed.length ? `${ringed[0]}..${ringed.at(-1)} (${ringed.length})` : 'none',
      dimmed: dimmed.length,
      samples: [all[0], all[61], all[69]].filter(Boolean).map(pick),
      panel: !!document.querySelector('section[aria-label="Sort tapıcı"]'),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });

try {
  const p = await openApp(browser, '/orchards/f1k1?row=70', width, 900);
  await p.getByTestId('row-line').first().waitFor();
  await p.waitForTimeout(600);
  say('no pick', await rows(p));
  await p.getByRole('button', { name: /^Filtr/ }).click();
  const finder = p.getByRole('region', { name: 'Sort tapıcı' });
  await finder.getByRole('button', { name: 'Fuji', exact: true }).click();
  await p.waitForTimeout(900);
  say('Fuji', await rows(p));
  say('hit text', await finder.locator('a').allInnerTexts());
  await p.getByRole('button', { name: /^Filtr/ }).click();
  await p.waitForTimeout(600);
  say('Filtr closed', await rows(p));
  await p.getByRole('button', { name: /^Filtr/ }).click();
  await finder.getByRole('button', { name: 'Fuji', exact: true }).click();
  await p.waitForTimeout(600);
  say('unpicked', await rows(p));
  await finder.getByRole('button', { name: 'Gala', exact: true }).click();
  await p.waitForTimeout(900);
  say('Gala', await rows(p));
  await finder.getByRole('button', { name: /Təmizlə/ }).click();
  await p.waitForTimeout(600);
  say('cleared', await rows(p));
} catch (error) {
  say('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  const out = new URL(`./out/b14c-app-${width}.txt`, import.meta.url);
  writeFileSync(out, `${log.join('\n')}\n`);
  console.log(log.join('\n'));
}
