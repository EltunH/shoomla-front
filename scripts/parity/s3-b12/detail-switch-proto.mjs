// F-B12-3: prototype, kvartal detail open, then an orchard switch: another orchard, back, «Bütün bağlar». After each
// step: is the detail panel there, its title line, and the first text of the list. Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/detail-switch-proto.mjs [width] [farm] [other farm]
//   defaults: 1280, «QA-SEZON», the first other farm of the header list
import { chromium, openProto, protoNav, PPANEL } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const farm = process.argv[3] ?? 'QA-SEZON';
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
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  const farms = (await p.locator('header .agri-row').allInnerTexts()).map((t) => t.trim().split('\n')[0]);
  console.log('farms:', farms.join(' | '));
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(300);
  const other = process.argv[4] ?? farms.find((f) => f && f !== farm && !/Bütün/.test(f));
  const state = async (step) => {
    const panel = await p.locator(PPANEL).count();
    const text = (await p.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 160);
    console.log(`${step}: detail panel ${panel ? 'yes' : 'no'} | url ${new URL(p.url()).hash || '-'} | ${text}`);
  };
  await pick(farm);
  await p.getByText(/^1-(ci|cı|cu|cü) (kvartal|parsel)$/).first().click();
  await p.waitForTimeout(900);
  await state(`open 1st kvartal of ${farm}`);
  await pick(other);
  await state(`switch to ${other}`);
  await pick(farm);
  await state(`back to ${farm}`);
  await pick('Bütün bağlar');
  await state('Bütün bağlar');
} finally {
  await browser.close();
}
