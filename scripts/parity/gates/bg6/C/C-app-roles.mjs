// Gate BG6 checker C: money export rule (commit 2239f166, «Pul məbləğlərini görür») and roles (FC3 E-3, E-11, B-9 ..
// B-12; BW8j9 J9-1, J9-13). One page keeps the mock: the Sahib raises Operator to Maliyyə «Baxır» on Quba (money off,
// its default) and turns «Pul məbləğlərini görür» off for Mühasib on Quba; then operator@, muhasib@, baxis@, aqronom@
// read the drawer, download the Ziyan file and ask the money files through the app's own client (expect 403).
// yeni@ (Test Bağı) on a fresh page: zero-row hints and head-only files.
// Usage: node scripts/parity/gates/bg6/C/C-app-roles.mjs [width] > <scratch>/C-app-roles-<width>.txt
import { go, open, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { setRole, signOutIn } from '../../bg1b/r2/lib.mjs';
import { brief, directFile, download, drawer, hint, openExport, options, step, typeSel, width } from './c-lib.mjs';
import { pickFarm } from '../lib.mjs';

const browser = await launch();
const MONEY = ['fin', 'maya', 'mayaiz', 'audit'];
const exportButton = (p) => p.getByRole('button', { name: 'İxrac', exact: true });
async function asRole(p, tag, { farm = 'f1' } = {}) {
  await go(p, '/finance?tab=opex');
  show(`${tag} İxrac buttons on /finance`, await exportButton(p).count());
  show(`${tag} main head`, ((await p.locator('main').innerText().catch(() => '')) || '').replace(/\n+/g, ' | ').slice(0, 160));
  if (await exportButton(p).count()) {
    await openExport(p);
    show(`${tag} options`, await options(p));
    show(`${tag} initial`, { value: await typeSel(p).inputValue(), hint: await hint(p) });
    if ((await options(p)).includes('ziyan')) {
      await typeSel(p).selectOption('ziyan');
      await wait(p, 900);
      const f = await download(p, `roles${width}-${tag}`);
      show(`${tag} ziyan file`, { name: f.name, head: f.head, rows: f.rows, first: f.first, toasts: f.toasts });
    }
    if (await drawer(p).isVisible()) await drawer(p).getByRole('button', { name: 'Ləğv et', exact: true }).click();
  }
  for (const type of MONEY) show(`${tag} direct ${type} farmId=${farm}`, await directFile(p, type, { farmId: farm }));
  show(`${tag} direct fin farmId=all`, await directFile(p, 'fin', { farmId: 'all' }));
  show(`${tag} direct ziyan farmId=all`, await directFile(p, 'ziyan', { farmId: 'all' }));
}

try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  await step('raise', async () => {
    await pickFarm(p, 'Quba Bağı');
    await setRole(p, 'Operator', ['Maliyyə: Baxır']);
    await setRole(p, 'Mühasib', ['Maliyyə: Pul məbləğlərini görür']);
  });
  await step('operator', async () => {
    await signOutIn(p, 'operator@shoomla.az');
    await asRole(p, 'operator-baxir-nomoney');
  });
  await step('muhasib', async () => {
    await signOutIn(p, 'muhasib@shoomla.az');
    show('muhasib farms in switcher', await p.getByRole('button', { name: /Bağı|bağlar/ }).first().innerText().catch(() => null));
    await asRole(p, 'muhasib-nomoney-quba');
    await pickFarm(p, 'Bütün bağlar').catch((e) => show('muhasib all farms pick', String(e).split('\n')[0]));
    await go(p, '/finance?tab=opex');
    if (await exportButton(p).count()) {
      await openExport(p);
      show('muhasib-all options', await options(p));
      await drawer(p).getByRole('button', { name: 'Ləğv et', exact: true }).click();
    }
  });
  await step('baxis', async () => {
    await signOutIn(p, 'baxis@shoomla.az');
    await go(p, '/finance');
    await openExport(p);
    show('baxis options', await options(p));
    await typeSel(p).selectOption('fin');
    await wait(p, 900);
    const f = await download(p, `roles${width}-baxis`);
    show('E-11 baxis fin file', { ...brief(f), first: f.first?.slice(0, 1) });
  });
  await step('aqronom', async () => {
    await signOutIn(p, 'aqronom@shoomla.az');
    await go(p, '/finance');
    show('aqronom İxrac on /finance', await exportButton(p).count());
    show('aqronom /finance main', ((await p.locator('main').innerText().catch(() => '')) || '').replace(/\n+/g, ' | ').slice(0, 160));
    await go(p, '/field-work');
    if (await exportButton(p).count()) {
      await openExport(p);
      show('aqronom field-work options', await options(p));
    }
    for (const type of MONEY) show(`aqronom direct ${type}`, await directFile(p, type, { farmId: 'f1' }));
  });
  await p.context().close();

  await step('yeni', async () => {
    const { page: y } = await open(browser, { email: 'yeni@shoomla.az', path: '/finance', width });
    await openExport(y);
    for (const v of ['fin', 'maya', 'mayaiz']) {
      if (!(await drawer(y).isVisible())) await openExport(y);
      await typeSel(y).selectOption(v);
      await wait(y, 900);
      const h = await hint(y);
      const f = await download(y, `roles${width}-yeni`);
      show(`B-12 yeni ${v}`, { hint: h, name: f.name, rows: f.rows, head: f.head, toasts: f.toasts });
    }
  });
} finally {
  await browser.close();
}
