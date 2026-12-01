// BG4 gate, irrigation: the dialog heads (title size / weight, an icon or not) of the log, cancel, end, delete, lake and
// remove dialogs, to set against the prototype's P:2419 / 2424 / 2431 / 2446 (15px / 700, no icon) and P:3618 / 3645
// (16px / 700; the lake dialog with the `waves` tile). MSW mock.
// Usage: node scripts/parity/gates/bg4/ir/gate-app-titles.mjs [width] > .../out/gate-app-titles-<width>.txt
import { chromium, openApp, APP_URL } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const head = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((d) => {
  const h = d.querySelector('h2, [id$=title], [data-slot=title]') ?? d.querySelector('*');
  const s = getComputedStyle(h);
  return { title: h.innerText.trim().slice(0, 40), fs: s.fontSize, fw: s.fontWeight, svgInHead: !!h.parentElement?.querySelector('svg') };
}));
try {
  const p = await openApp(browser, '/', width, 900, 'sahib@shoomla.az');
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name: /^Quba Bağı/ }).click(); await wait(p);
  await p.goto(`${APP_URL}/irrigation`); await p.getByRole('tab', { name: 'Jurnal' }).waitFor();
  await p.locator('main li').getByRole('button', { name: 'Sonlandır' }).first().click(); await wait(p);
  show('end', await head(p)); await p.keyboard.press('Tab'); await p.getByRole('button', { name: 'Bağla' }).click(); await wait(p);
  await p.getByRole('tab', { name: 'Jurnal' }).click(); await wait(p, 900);
  await p.getByRole('button', { name: 'Suvarma yaz' }).click(); await wait(p);
  show('log', await head(p)); await p.getByRole('button', { name: 'Bağla' }).click(); await wait(p);
  await p.locator('main li').getByRole('button', { name: 'Ləğv' }).first().click(); await wait(p);
  show('cancel', await head(p)); await p.getByRole('button', { name: 'Bağla' }).click(); await wait(p);
  await p.getByRole('tab', { name: 'Göllər' }).click(); await wait(p, 900);
  await p.getByRole('button', { name: 'Redaktə' }).first().click(); await wait(p);
  show('lake', await head(p));
  await p.getByRole('button', { name: 'Sil / Arxiv' }).click(); await wait(p);
  show('lake + remove', await head(p));
} finally {
  await browser.close();
}
