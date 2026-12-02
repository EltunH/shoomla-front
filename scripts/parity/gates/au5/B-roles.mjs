// Gate AU5 round 1, app side, every demo role: the same queries over every hit kind on the landing farm and (where the
// role holds it) «Bütün bağlar», the asked farmId, a farm outside the scope (the asked farmId rewritten in the page), and
// the money rule live: the Sahib raises the Operator to Maliyyə «Baxır» on Quba (its «Pul məbləğlərini görür» stays off),
// then the Operator searches the sales in the same page (same mock).
// Usage: node scripts/parity/gates/au5/B-roles.mjs [width] > <scratch>/B-roles-<width>.txt (copy into out/ afterwards)
import { open, pickFarm, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP_INIT, clearLog, searchLog, setWrap } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const input = (p) => p.locator('header input[role="combobox"]');
const hits = (p) =>
  p.evaluate(() => {
    const list = document.querySelector('header [role="listbox"]');
    const panel = list?.parentElement;
    if (!panel) return null;
    const rows = [...list.querySelectorAll('[role="option"]')].map((o) =>
      [...o.querySelectorAll('span')].map((s) => s.textContent.replace(/[  ]/g, ' ')).join(' | '),
    );
    return [...rows, ...[...panel.querySelectorAll('p')].map((e) => e.textContent)];
  });
const type = async (p, text) => {
  await input(p).fill(text);
  await wait(p, 900);
  return hits(p);
};
const farms = (p) =>
  p.evaluate(() => [...document.querySelectorAll('header button')].find((b) => (b.getAttribute('aria-label') ?? '').startsWith('Bağ seçimi'))?.textContent?.trim() ?? '');
const QUERIES = ['bakı', 'Sİ-01', 'Go', 'Parsinka', '1-ci', 'GS-0', 'KS-', 'Ting', 'Fermer', 'Bağ'];

async function run(p, who) {
  show(`${who} farm`, await farms(p));
  for (const q of QUERIES) show(`${who} «${q}»`, await type(p, q));
  show(`${who} asked`, [...new Set((await searchLog(p)).map((r) => `${r.farmId} ${r.status}`))]);
  await clearLog(p);
}

for (const [who, email, all] of [
  ['sahib', 'sahib@shoomla.az', true],
  ['muhasib', 'muhasib@shoomla.az', true],
  ['menecer', 'menecer@shoomla.az', true],
  ['aqronom', 'aqronom@shoomla.az', false],
  ['operator', 'operator@shoomla.az', false],
  ['baxis', 'baxis@shoomla.az', true],
  ['teskilat', 'teskilat@shoomla.az', true],
  ['bos', 'bos@shoomla.az', true],
  ['sezon', 'sezon@shoomla.az', true],
  ['sezonbaxis', 'sezonbaxis@shoomla.az', true],
  ['yeni', 'yeni@shoomla.az', false],
]) {
  await step(who, async () => {
    const { page: p } = await open(browser, { email, width, init: WRAP_INIT });
    await run(p, who);
    if (all) {
      await step(`${who} all`, async () => {
        await input(p).fill('');
        await pickFarm(p, 'Bütün bağlar');
        await run(p, `${who} «Bütün bağlar»`);
      });
    }
    await setWrap(p, { __farm: email.startsWith('sezon') ? 'f1' : 'f4' });
    await input(p).fill('');
    await wait(p, 300);
    show(`${who} farm outside the scope «Ting»`, { rows: await type(p, 'Ting'), req: await searchLog(p) });
    await p.context().close();
  });
}

await step('money', async () => {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/users', init: WRAP_INIT });
  await wait(p, 800);
  await pickFarm(p, 'Quba Bağı');
  await p.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
  const modal = p.getByRole('dialog', { name: 'Rol icazələri — Operator' });
  await modal.getByRole('button', { name: 'Maliyyə: Baxır' }).click();
  await wait(p, 900);
  show('money switch Operator', await modal.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' }).getAttribute('aria-checked'));
  await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
  await wait(p, 300);
  await p.getByRole('button', { name: 'Çıxış' }).last().click();
  await p.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await p.getByLabel('E-poçt').fill('operator@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(p, 1800);
  for (const q of ['GS-0', 'KS-', 'bakı']) show(`money operator Maliyyə Baxır, money off «${q}»`, await type(p, q));
  await p.context().close();
});
await browser.close();
