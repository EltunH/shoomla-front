// Gate AU5 round 2 (G-1 with Q447 / Q432 a / R-63): rights differ per farm, the search now answers every farm at once.
// The Sahib, on Şamaxı only, turns the Mühasib's «Pul məbləğlərini görür» off and sets its Reyestr to «Görmür»; the
// Mühasib (holds Quba and Şamaxı) then searches from Quba: finance hits of Quba with amounts, of Şamaxı with «—»; party
// hits of Quba only. Same mock (one page, sign-out / sign-in).
// Usage: node scripts/parity/gates/au5/r2/perfarm.mjs [width] > <scratch>/perfarm-<width>.txt
import { open, pickFarm, show, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';
import { WRAP_INIT, searchLog } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const input = (p) => p.locator('header input[role="combobox"]');
async function ask(p, q) {
  await input(p).fill('');
  await wait(p, 80);
  await input(p).fill(q);
  for (let i = 0; i < 20; i += 1) {
    await wait(p, 150);
    const e = (await searchLog(p)).filter((x) => x.q === q && x.done).at(-1);
    if (e) {
      await wait(p, 200);
      const rows = await p.evaluate(() =>
        [...document.querySelectorAll('header [role="option"]')].map((o) => o.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ')),
      );
      return { hits: e.hits, rows };
    }
  }
  return { hits: null, rows: [] };
}
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/users', init: WRAP_INIT });
  await wait(p, 800);
  await pickFarm(p, 'Şamaxı Bağı');
  await p.getByRole('button', { name: 'Rolun icazələrini redaktə et: Mühasib' }).click();
  const modal = p.getByRole('dialog', { name: 'Rol icazələri — Mühasib' });
  await modal.waitFor();
  const money = modal.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' });
  show('Şamaxı Mühasib money before', await money.getAttribute('aria-checked'));
  if ((await money.getAttribute('aria-checked')) === 'true') await money.click();
  await wait(p, 900);
  show('Şamaxı Mühasib money after', await money.getAttribute('aria-checked'));
  const none = modal.getByRole('button', { name: /^Reyestr.*: Görmür$/ });
  show('Reyestr «Görmür» buttons', await none.count());
  if (await none.count()) {
    await none.first().click();
    await wait(p, 900);
    show('Reyestr «Görmür» pressed', await none.first().getAttribute('aria-pressed'));
  } else {
    show('modal buttons', await modal.getByRole('button').allInnerTexts());
  }
  await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
  await wait(p, 300);
  await p.getByRole('button', { name: 'Çıxış' }).last().click();
  await p.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await p.getByLabel('E-poçt').fill('muhasib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(p, 1800);
  await pickFarm(p, 'Quba Bağı');
  for (const q of ['GS-0', 'bakı', 'Aaf', 'KS-']) {
    const { hits, rows } = await ask(p, q);
    show(`muhasib «${q}» hits`, (hits ?? []).map((h) => `${h.kind}@${h.farmId}${h.kind === 'FINANCE' ? ` amount=${h.amount}` : ''}`));
    show(`muhasib «${q}» rows`, rows);
  }
  show('console errors / 4xx', [log.errors, log.bad]);
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
