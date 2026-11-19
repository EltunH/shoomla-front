// Group LF pre-gate reader check, item 1 follow-up (sahib@, one page): after the Quba toggle to Parsel / Blok, the
// readers lfx-term.mjs did not reach: the Əkmələr season close dialog (through «Sezonlar»), the field-work journal
// import modal, Materiallar «Sahədə» place lines, the header search under «Bütün bağlar». Then the reading roles see
// the toggle as plain text (new pages, seed terms).
// Usage: node scripts/parity/s3-lf/lfx-term2.mjs [width=1280] > <outside the repo>
import { chromium, closeAll, dlg, farm, mainLines, show, spa, start, step, termAttrs, termHits, wait } from './lfx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const termButton = (p, name) => p.locator('span', { hasText: /^Terminologiya$/i }).first().locator('xpath=..').getByRole('button', { name });

try {
  const p = await start(browser, '/orchards', width);
  await step('T-0 toggle', async () => {
    await termButton(p, 'Kvartal').click(); await wait(p, 1600);
    await termButton(p, 'Seksiya').click(); await wait(p, 1600);
    show('T-0 land', (await termHits(p)).words.slice(0, 3));
  });
  await step('season close', async () => {
    await spa(p, '/plantings');
    const buttons = await p.locator('main button:visible').allInnerTexts();
    show('plantings buttons', buttons.map((b) => b.trim()).filter((b) => /Sezon|bağla/i.test(b)));
    const open = p.getByRole('button', { name: /^Sezonlar/ }).first();
    if (await open.count()) { await open.click(); await wait(p, 900); }
    await p.getByRole('button', { name: 'Sezonu bağla' }).first().click();
    await wait(p, 1500);
    show('season close text', await termHits(p, 'dialog'));
    show('season close lines', (await mainLines(p, 'dialog')).slice(0, 14));
  });
  await closeAll(p);
  await step('import', async () => {
    await spa(p, '/field-work');
    await p.getByRole('button', { name: 'İmport', exact: true }).first().click();
    await wait(p, 1200);
    show('import title', (await mainLines(p, 'dialog')).slice(0, 3));
    show('import text', await termHits(p, 'dialog'));
  });
  await closeAll(p);
  await step('materials Sahədə', async () => {
    await spa(p, '/materials');
    show('materials state buttons', (await p.locator('main button:visible').allInnerTexts()).map((b) => b.replace(/\s+/g, ' ').trim()).filter((b) => /Sahədə|Anbarda|Hamısı|Yararsız/.test(b)).slice(0, 8));
    await p.locator('main button:visible').filter({ hasText: /^Sahədə/ }).first().click();
    await wait(p, 1300);
    show('materials Sahədə', await termHits(p));
  });
  await step('all farms header search', async () => {
    await farm(p, 'Bütün bağlar');
    show('all header search', await termAttrs(p, 'header'));
    await farm(p, 'Şamaxı');
    show('Şamaxı header search', await termAttrs(p, 'header'));
  });
  show('dialog left', await dlg(p).count());
  show('alive', await p.evaluate(() => window.__alive === 1));
  await p.context().close();
  for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az']) {
    const r = await start(browser, '/orchards', width, email);
    await step(email, async () => {
      show(`${email} toggle buttons`, await r.locator('span', { hasText: /^Terminologiya$/i }).first().locator('xpath=..').getByRole('button').count());
      show(`${email} toggle text`, await r.locator('span', { hasText: /^Terminologiya$/i }).first().locator('xpath=..').innerText().then((t) => t.replace(/\n/g, ' | ')));
    });
    await r.context().close();
  }
} finally {
  await browser.close();
}
