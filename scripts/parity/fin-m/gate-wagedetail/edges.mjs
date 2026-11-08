// Gate finance-wage-record-detail, edge set on the app: a paid wage record (MS-027) detail; double click on the eye
// (how many dialogs), Escape, a click on the overlay, Tab focus order, the disabled date input's hover title.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-wagedetail/edges.mjs [width]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { readDetail } from './read.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/finance?tab=opex');
  await p.waitForTimeout(1500);
  const eye = (doc) => p.getByRole('button', { name: `${doc} — ətraflı bax` }).first();
  await eye('MS-027').click();
  await p.waitForTimeout(900);
  const d = await readDetail(p);
  show('MS-027 paid wage', { lines: d.lines, edit: d.edit?.input, labour: d.labour?.lines.map((x) => x.t) });
  // Tab order from the dialog open.
  const order = [];
  for (let i = 0; i < 5; i++) {
    await p.keyboard.press('Tab');
    order.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName.toLowerCase()} ${a.getAttribute('aria-label') ?? a.innerText?.trim().slice(0, 20) ?? ''}`; }));
  }
  show('tab order', order);
  // The disabled date input and its «Tezliklə» wrapper.
  const dateBox = await p.evaluate(() => {
    const i = document.querySelector('[role="dialog"] input[type="date"]');
    const w = i?.closest('[title]');
    return i ? { disabled: i.disabled, cursor: getComputedStyle(i).cursor, wrapperTitle: w?.getAttribute('title') ?? null, near: i.parentElement?.innerText.trim().slice(0, 40) } : null;
  });
  show('date input', dateBox);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  show('after Escape dialogs', await p.getByRole('dialog').count());
  if (await p.getByRole('dialog').count()) await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).last().click();
  await eye('MS-021').dblclick();
  await p.waitForTimeout(900);
  show('after double click dialogs', await p.getByRole('dialog').count());
  await p.mouse.click(5, 5);
  await p.waitForTimeout(400);
  show('after outside click dialogs', await p.getByRole('dialog').count());
} finally {
  await browser.close();
}
