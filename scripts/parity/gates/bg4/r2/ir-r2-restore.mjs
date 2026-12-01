// Gate BG4 round 2, G-2 «Geri qaytar» (P:2509 `lkIsSahib`; app: the `registry:lakes` VOID cell): the lakes answer edited so
// Göl №2 reads archived, per role, with the backend-shape `/me` (src/mocks/backendMe.ts:294-296) granted or not.
// Usage: node scripts/parity/gates/bg4/r2/ir-r2-restore.mjs [width] > scripts/parity/gates/bg4/r2/out/ir-r2-restore-<width>.txt
import { chromium, go, openStubbed, pickFarm, show, takeBad, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const ARCHIVE = `const rows = Array.isArray(json.data) ? json.data : []; for (const l of rows) if (l.name === 'Göl №2') Object.assign(l, { active: false, archivedAt: '2026-11-20T10:00:00Z', archiveReason: 'sınaq', archivedById: 'u-x' }); return json;`;
const GRANT = `const d = json.data ?? json; for (const c of d.permissions ?? []) if (c.subject === 'registry:lakes' && !c.actions.includes('void')) c.actions.push('void'); return json;`;
console.log(`== width ${width} ==`);
for (const [email, grant] of [
  ['sahib@shoomla.az', false],
  ['menecer@shoomla.az', false],
  ['menecer@shoomla.az', true],
  ['operator@shoomla.az', true],
  ['baxis@shoomla.az', false],
]) {
  const rules = [{ method: 'GET', path: '^/v1/lakes\\?', fn: ARCHIVE }];
  if (grant) rules.push({ method: 'GET', path: '^/v1/auth/me', fn: GRANT });
  const page = await openStubbed(browser, '/irrigation', width, email, 900, rules);
  try {
    await page.evaluate(() => sessionStorage.setItem('shoomla.mock.meShape', 'backend'));
    await page.reload();
    await page.waitForLoadState('networkidle');
    await wait(page, 1200);
    if (email === 'sahib@shoomla.az') await pickFarm(page, 'Quba Bağı');
    if (!new URL(page.url()).pathname.startsWith('/irrigation')) await go(page, '/irrigation');
    await page.getByRole('tab', { name: 'Göllər' }).click();
    await wait(page, 900);
    const arch = page.getByRole('button', { name: /Arxiv göllər/ });
    show(`${email} grant ${grant} archive toggle`, await arch.allInnerTexts());
    if (await arch.count()) {
      await arch.click();
      await wait(page, 400);
      show(`${email} grant ${grant} «Geri qaytar»`, await page.getByRole('button', { name: 'Geri qaytar' }).count());
      show(`${email} grant ${grant} archive rows`, await page.locator('main').evaluate((m) => m.innerText.split('\n').filter((l) => /arxiv:/.test(l))));
    }
    show(`${email} bad`, await takeBad(page));
  } catch (e) {
    show(`${email} FAILED`, String(e).split('\n')[0]);
  }
  await page.context().close();
}
await browser.close();
