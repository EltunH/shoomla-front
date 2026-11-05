// A3-PD D1 gate round 1, app only: row «+ Əkmə» on Şamaxı (f2k4 has no planting) with a double click, the land entry
// «Əkmə qeyd et» (/orchards/f1k4) after a kept draft, and the write buttons in «Bütün bağlar».
// Usage: node scripts/parity/a3-pd/gate/app-entries.mjs [width]
import { chromium, drawerState, openPlantings, show } from '../h.mjs';
import { openApp } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const brief = (s) => ({
  farm: s.fields['Bağ']?.value,
  kv: s.fields.Kvartal?.value,
  pr: s.fields['Məhsul']?.value,
  so: s.fields.Sort?.value,
  date: s.fields['Əkim tarixi']?.value,
  age: s.fields['Ağac yaşı (alınarkən)']?.value,
});
const farmSwitch = async (p, name) => {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(900);
};
try {
  let p = await openPlantings(browser, 'app', width);
  await farmSwitch(p, 'Şamaxı Bağı');
  const rowAdd = p.getByRole('button', { name: /^\+ Əkmə$/ });
  show('A1 row «+ Əkmə» buttons on Şamaxı', await rowAdd.count());
  if (await rowAdd.count()) {
    await rowAdd.first().dblclick();
    await p.waitForTimeout(800);
    show('A2 dialogs after double click', await p.getByRole('dialog').count());
    show('A3 state', brief(await drawerState(p, 'app')));
    show('A4 url', await p.evaluate(() => location.pathname + location.search));
    await p.getByRole('dialog').getByPlaceholder('məs. 1 (0 = qələmə/toxmacar)').fill('6');
    await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
    await p.waitForTimeout(400);
  }
  await farmSwitch(p, 'Bütün bağlar');
  show('B1 «Bütün bağlar» write buttons', await p.getByRole('button', { name: /^(\+ Əkmə|Yeni əkmə)$/ }).count());
  await p.context().close();

  p = await openApp(browser, '/orchards/f1k4', width, 900);
  await p.waitForTimeout(900);
  const land = p.getByRole('button', { name: 'Əkmə qeyd et' });
  show('C1 land «Əkmə qeyd et»', await land.count());
  if (await land.count()) {
    await land.first().click();
    await p.waitForTimeout(800);
    show('C2 land entry state', brief(await drawerState(p, 'app')));
  }
} finally {
  await browser.close();
}
