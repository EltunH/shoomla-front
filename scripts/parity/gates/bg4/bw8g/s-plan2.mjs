// Gate BG4 r1, bw8g G2-2 / G2-3 / G2-8 re-run (the builder's G2-8 step picks base «Suvarma», which FX3b removed from
// the plan picker): «Fertiqasiya» line without a tick; two varieties (varietyIds, no rows); one variety with rows 5-12
// (varietyId + rowRanges); rows typed «0», «12-5», «abc» (no POST). Prints the POST line keys and values.
// Usage: node scripts/parity/gates/bg4/bw8g/s-plan2.mjs [width]
import { alertsIn, chromium, go, keysOf, lines, openStubbed, pickFarm, show, takeLog, toasts, wait } from './lib.mjs';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const page = await openStubbed(browser, '/field-work', width);
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');
console.log(`== width ${width} ==`);
const drawer = () => page.getByRole('dialog', { name: 'Yeni əməliyyat' });
const openDrawer = async () => {
  if ((await drawer().count()) === 0) {
    await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).click();
    await drawer().waitFor();
    await wait(page, 1500);
  }
};
const pick = async (option) => {
  const box = drawer().getByRole('combobox', { name: 'iş növü seçin', exact: true }).last();
  await box.click();
  await wait(page, 300);
  await box.locator('xpath=..').getByRole('option', { name: option, exact: true }).click();
  await wait(page, 400);
};
const save = async (tag) => {
  await takeLog(page);
  await drawer().getByRole('button', { name: 'Yadda saxla', exact: true }).click();
  await wait(page, 2000);
  let sent = (await takeLog(page)).filter((c) => c.method === 'POST' && c.path === '/v1/work-entries');
  const reason = drawer().getByRole('textbox', { name: /adam-günü davamiyyətdən çoxdur/ });
  if (await reason.isVisible().catch(() => false)) {
    await reason.fill('iki növbə işlədi');
    await drawer().getByRole('button', { name: 'Yadda saxla', exact: true }).click();
    await wait(page, 2000);
    sent = sent.concat((await takeLog(page)).filter((c) => c.method === 'POST' && c.path === '/v1/work-entries'));
  }
  show(`${tag} posts`, sent.length);
  show(`${tag} last entries`, sent.at(-1)?.body?.entries);
  show(`${tag} toasts`, await toasts(page));
  if ((await drawer().count()) > 0) show(`${tag} errors`, await alertsIn(drawer()));
};
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); } };

await step('G2-8 Fertiqasiya', async () => {
  await openDrawer();
  await pick('Fertiqasiya');
  show('G2-8 checkboxes', await drawer().getByRole('checkbox').count());
  show('G2-8 fertig texts', (lines(await drawer().innerText())).filter((l) => /fertiq/i.test(l)));
  await save('G2-8');
});
await step('G2-2 two varieties', async () => {
  await openDrawer();
  await pick('Budama');
  await drawer().getByRole('button', { name: 'Sort: Bütün sortlar' }).click();
  await drawer().getByRole('button', { name: /^Golden/ }).click();
  await drawer().getByRole('button', { name: /^Fuji/ }).click();
  await drawer().getByRole('button', { name: 'Bağla', exact: true }).last().click();
  show('G2-3 rows box after 2 varieties', await drawer().getByRole('textbox', { name: /^cərgə/ }).count());
  await save('G2-2 two');
});
await step('G2-2 one variety + rows', async () => {
  await openDrawer();
  await pick('Budama');
  await drawer().getByRole('button', { name: 'Sort: Bütün sortlar' }).click();
  await drawer().getByRole('button', { name: /^Golden/ }).click();
  await drawer().getByRole('button', { name: 'Bağla', exact: true }).last().click();
  const rows = drawer().getByRole('textbox', { name: /^cərgə/ });
  for (const v of ['0', '12-5', 'abc', '5-999']) {
    await rows.fill(v);
    await save(`G2-3 rows «${v}»`);
  }
  await rows.fill('5-12');
  await save('G2-3 rows 5-12');
});
show('console', page.__bad);
await browser.close();
