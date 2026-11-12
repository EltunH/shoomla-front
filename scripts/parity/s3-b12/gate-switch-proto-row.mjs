// Gate F-B12-3: prototype, kvartal detail with a row card open (selRowL P:10601), switch orchard, back. Breadcrumb
// tail after each step. Read-only. Usage: SHOOMLA_OWNER_DATA=... node g-proto-row.mjs [width] [farm] [other]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';
const width = Number(process.argv[2] ?? 1280);
const farm = process.argv[3] ?? 'Quba Bağı';
const other = process.argv[4] ?? 'Şamaxı Bağı';
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  const pick = async (name) => {
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
    await p.waitForTimeout(900);
  };
  const crumb = async (tag) => {
    const t = (await p.locator('main').innerText()).replace(/\s+/g, ' ');
    const m = t.match(/[^›]{0,30}›[^›]{0,20}›[^›]{0,20}(›\s*Cərgə \d+)?/);
    console.log(`${tag}: ${m ? m[0] : 'no breadcrumb'} | ${t.slice(60, 130)}`);
  };
  await pick(farm);
  await p.getByText(/^1-(ci|cı|cu|cü) (kvartal|parsel)$/).first().click();
  await p.waitForTimeout(900);
  const row = p.locator('main').getByText(/^Cərgə \d+$/).first();
  console.log(`row items: ${await p.locator('main').getByText(/^Cərgə \d+$/).count()}`);
  await row.click();
  await p.waitForTimeout(900);
  await crumb('row open');
  await pick(other);
  await crumb(`switch to ${other}`);
  await pick(farm);
  await crumb(`back to ${farm}`);
} finally {
  await browser.close();
}
