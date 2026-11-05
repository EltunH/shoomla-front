// A3-PD D3 gate round 1: a range override (sort Gala) kept when the kvartal changes to another product; what the range
// picker shows, and (app) what the save sends. Both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/switch.mjs [proto|app]
import { chromium, openHeaderCreate, openPlantings, pick, pickerOpen } from '../h.mjs';
import { clickBtn, d, fill, pickRange, show, state } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, 1280);
  const calls = [];
  p.on('request', (r) => {
    if (new URL(r.url()).pathname.endsWith('/v1/plantings') && r.method() === 'POST') calls.push(r);
  });
  await openHeaderCreate(p, side);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Golden');
  await fill(p, side, 0, '1', '3', '5');
  await clickBtn(p, side, /sort\/tarix fərqləndir/);
  await pickRange(p, side, 0, 'Gala');
  show('S1 Gala on f1k1', await state(p, side));
  const list = await pickerOpen(p, side, 'kvartal axtar…');
  show('kvartals', list.items);
  await p.keyboard.press('Escape');
  const target = list.items.map((x) => x.replace(/^\*/, '')).find((x) => /^Şaftalı bağı · 1-ci/.test(x));
  await pick(p, side, 'kvartal axtar…', target);
  await p.waitForTimeout(1000);
  show(`S2 after kvartal ${target}`, await state(p, side));
  await d(p, side).getByPlaceholder('sort axtar…').nth(1).click();
  await p.waitForTimeout(300);
  show('S3 range picker items', await d(p, side).page().evaluate(() => [...document.querySelectorAll('[role="listbox"] > [role="option"], [data-selbox] > div > div')].filter((x) => x.offsetParent).map((x) => x.innerText.trim())));
  await d(p, side).getByText('Cərgələr', { exact: false }).first().click();
  await p.waitForTimeout(300);
  if (side === 'app') {
    await p.getByRole('button', { name: /^Əkməni yarat$/ }).click();
    await p.waitForTimeout(1500);
    for (const r of calls) {
      const res = await r.response();
      show('S4 POST', `${res?.status()} ${r.postData()} -> ${(await res?.text())?.slice(0, 260)}`);
    }
  }
} finally {
  await browser.close();
}
