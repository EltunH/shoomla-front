// Gate FW-08 round 2 C: «Ləğv et» and «Saxla» boxes (G-12 / I-18) at rest and under the mouse, filter included.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs
//   scripts/parity/a3-fw/gate-att/r2/c-cancel.mjs [proto|app] [width]
import { chromium, openDialog, openTab, show } from '../lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const read = (p, name) =>
  p.evaluate((name) => {
    const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && x.innerText.trim() === name).at(-1);
    const s = getComputedStyle(b);
    const r = b.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)} bg ${s.backgroundColor} ${s.color} border ${s.borderTopWidth} ${s.borderTopColor} ${s.fontSize}/${s.fontWeight} pad ${s.paddingTop} ${s.paddingLeft} r ${s.borderRadius} filter ${s.filter}`;
  }, name);

try {
  const p = await openTab(browser, side, width);
  await openDialog(p);
  for (const name of ['Ləğv et', 'Saxla']) {
    show(`C ${name} rest`, await read(p, name));
    await p.getByRole('button', { name: new RegExp(`^${name}$`) }).last().hover();
    await p.waitForTimeout(300);
    show(`C ${name} hover`, await read(p, name));
  }
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await p.getByRole('button', { name: /^Saxla$/ }).last().hover();
  await p.waitForTimeout(300);
  show('C Saxla green hover', await read(p, 'Saxla'));
} catch (e) {
  console.error(e);
} finally {
  await browser.close();
}
