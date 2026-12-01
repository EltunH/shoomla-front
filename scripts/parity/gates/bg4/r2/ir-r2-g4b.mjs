// Gate BG4 round 2, G-4 readers: the kvartal detail «Bu sezon su» link `/irrigation?tab=journal` (FX2-22) while the kept
// tab is Göllər, browser Back to that URL after a tab change, and a sign-out followed by another user (the kept view is
// cleared with the session, owner Q66 b).
// Usage: node scripts/parity/gates/bg4/r2/ir-r2-g4b.mjs [width] > scripts/parity/gates/bg4/r2/out/ir-r2-g4b-<width>.txt
import { chromium, go, openStubbed, pickFarm, show, takeBad, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const page = await openStubbed(browser, '/irrigation', width);
const selected = () => page.locator('[role=tab][aria-selected=true]').allInnerTexts();
const tab = async (name) => {
  await page.getByRole('tab', { name }).click();
  await wait(page, 800);
};
const where = () => new URL(page.url()).pathname + new URL(page.url()).search;
console.log(`== width ${width} ==`);
try {
  await pickFarm(page, 'Quba Bağı');
  await go(page, '/irrigation');
  await tab('Göllər');
  await page.getByRole('searchbox').or(page.locator('main input[type=text]')).first().fill('Göl').catch(() => {});
  await go(page, '/orchards/f1k3');
  const link = page.locator('a[href="/irrigation?tab=journal"]');
  show('link count', await link.count());
  await link.first().click();
  await wait(page, 1500);
  show('after the link', [where(), ...(await selected())]);
  await tab('Göllər');
  show('after Göllər on the linked URL', [where(), ...(await selected())]);
  await go(page, '/field-work');
  await page.goBack();
  await wait(page, 1500);
  show('after Back to the linked URL', [where(), ...(await selected())]);
  // Sign out and in as the Menecer.
  await tab('Göllər');
  await go(page, '/field-work');
  const out = page.getByRole('button', { name: 'Çıxış' });
  show('sign-out buttons', await out.count());
  if (!(await out.first().isVisible())) {
    await page.getByRole('button', { name: /menyu|Menyu|naviqasiya/i }).first().click().catch(() => {});
    await wait(page, 500);
  }
  await out.first().click();
  await wait(page, 1500);
  show('after sign-out', where());
  await page.getByLabel('E-poçt').fill('menecer@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  await go(page, '/irrigation');
  show('next user tab', [where(), ...(await selected())]);
  show('next user search', await page.locator('main input').first().inputValue().catch(() => 'n/a'));
  show('bad', await takeBad(page));
} catch (e) {
  show('FAILED', String(e).split('\n')[0]);
}
await browser.close();
