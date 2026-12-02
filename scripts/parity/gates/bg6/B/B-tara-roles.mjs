// Gate BG6 round 1, checker B: FC2 tara block per role and orchard in the app (B-20, B-21, B-13 of
// docs/inventory/drafts/finance-income-tara-fc2.md): «Yeni gəlir» present?, the tara block on (types, amber «Tara növü
// yoxdur»), for Mühasib, Menecer, Aqronom, Operator, Baxış, yeni@ (Test Bağı), teskilat@ and sahib@ on «Bütün bağlar».
// Usage: node scripts/parity/gates/bg6/B/B-tara-roles.mjs [width] > <scratch>/B-tara-roles-<width>.txt
import { launch } from '../lock.mjs';
import { block, flush, open, openDrawer, pickFarm, show, step, tara, wait } from './B-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const users = ['muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'yeni', 'teskilat', 'sahib-all'];
try {
  for (const who of users) {
    await step(who, async () => {
      const email = `${who.replace('-all', '')}@shoomla.az`;
      const { page: p, context, log } = await open(browser, { email, path: '/finance', width });
      await wait(p, 1000);
      if (who === 'sahib-all') await pickFarm(p, 'Bütün bağlar');
      const btn = p.getByRole('button', { name: 'Yeni gəlir' });
      show(`${who} url / «Yeni gəlir»`, { url: p.url(), count: await btn.count(), main: (await p.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 160) });
      if (await btn.count()) {
        await openDrawer(p);
        const farm = await p.getByRole('dialog', { name: 'Yeni gəlir' }).getByRole('combobox', { name: /^Bağ/ }).evaluate((s) => s.options[s.selectedIndex]?.text).catch(() => null);
        if (await tara(p).count()) {
          await tara(p).click();
          await wait(p, 1500);
        }
        const b = await block(p);
        show(`${who} tara`, { farm, switch: b.switch, amber: b.amber?.map((a) => a.split(' | ').join(' ~ ')), rows: b.rows?.map((r) => [r.type, r.options, r.balance]) });
      }
      flush(who, log);
      await context.close();
    });
  }
} finally {
  await browser.close();
}
