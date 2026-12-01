// Gate BG1b checker G: teskilat@ (Owner, «Bütün bağlar» over Sezon Bağı / Böyük Bağ): which scope the registry party
// tabs and «İşçilər» open in, the requests they send, the write controls; then each orchard and «Bütün bağlar».
// Usage: timeout 600 node scripts/parity/gates/bg1b/G-teskilat.mjs [width] > out/G-teskilat-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';
import { go, listTexts, show, step, wait, wire } from './G-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await launchLocked();
try {
  const page = await openApp(browser, '/registry/customers', width, 900, 'teskilat@shoomla.az');
  const log = wire(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1000);
  console.log(`== teskilat width ${width} ==`);
  const farmButton = page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first();
  show('scope button', await farmButton.innerText().catch(() => '?'));
  show('header text', (await page.locator('header').first().innerText().catch(() => '')).split('\n').slice(0, 8));
  for (const route of ['/registry/customers', '/registry/staff']) {
    await go(page, route);
    show(`${route} rows`, await listTexts(page, phone, 3));
    show(`${route} write buttons`, await page.getByRole('button', { name: /^Yeni |^Redaktə|^İmport/ }).allInnerTexts());
    show(`${route} main text`, (await page.locator('main').innerText()).split('\n').slice(0, 12));
    show(`${route} reqs`, log.req.splice(0));
  }
  await step(page, 'scope menu', async () => {
    await farmButton.click();
    await wait(page, 500);
    show('scope options', await page.getByRole('menuitem').allInnerTexts().catch(() => []));
    show('scope options (any)', (await page.locator('[role=menu], [role=listbox], [role=dialog]').last().innerText().catch(() => '')).split('\n'));
    await page.keyboard.press('Escape');
  });
  for (const scope of ['Sezon Bağı', 'Bütün bağlar']) {
    await step(page, scope, async () => {
      await farmButton.click();
      await wait(page, 500);
      await page.getByText(scope, { exact: true }).last().click();
      await wait(page, 1500);
      await go(page, '/registry/customers');
      show(`${scope} customers`, await listTexts(page, phone, 3));
      show(`${scope} write buttons`, await page.getByRole('button', { name: /^Yeni |^Redaktə|^İmport/ }).allInnerTexts());
      show(`${scope} reqs`, log.req.splice(0));
      await go(page, '/registry/staff');
      show(`${scope} staff`, await listTexts(page, phone, 3));
      show(`${scope} staff write buttons`, await page.getByRole('button', { name: /^Yeni |^Redaktə/ }).allInnerTexts());
      show(`${scope} staff reqs`, log.req.splice(0));
    });
  }
  show('VIOLATIONS', log.viol);
  show('problems', log.bad);
} finally {
  await browser.close();
}
