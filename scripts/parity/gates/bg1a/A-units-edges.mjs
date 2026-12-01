// Gate BG1a round 1, checker A: «Vahidlər» edge set: double click on «Yeni vahid», on a row pencil, on a row name;
// row hover background; the disabled save's cursor / colour; outside click on «Yeni vahid» and on the switch confirm.
// Usage: node scripts/parity/gates/bg1a/A-units-edges.mjs
import { chromium, openApp } from '../../proto.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const count = (p) => p.locator('[role=dialog]:visible, [role=alertdialog]:visible').count();
const closeAll = async (p) => { while (await count(p)) { await p.keyboard.press('Escape'); await wait(p, 300); } };
try {
  const p = await openApp(browser, '/registry/units', 1280);
  await wait(p, 1200);
  await p.getByRole('button', { name: 'Yeni vahid' }).dblclick(); await wait(p, 600);
  show('dblclick «Yeni vahid» dialogs', await count(p));
  const save = p.locator('[role=dialog]').last().getByRole('button', { name: 'Əlavə et' });
  show('disabled save', await save.evaluate((b) => ({ disabled: b.disabled, cursor: getComputedStyle(b).cursor, bg: getComputedStyle(b).backgroundColor })));
  await save.hover(); await wait(p, 200);
  await p.mouse.click(5, 450); await wait(p, 400);
  show('outside click «Yeni vahid» dialogs', await count(p));
  await closeAll(p);
  const tr = p.locator('main tr', { has: p.getByRole('button', { name: 'test', exact: true }) });
  await tr.getByRole('button', { name: 'Redaktə et' }).dblclick(); await wait(p, 600);
  show('dblclick pencil dialogs', await count(p));
  await closeAll(p);
  await tr.getByRole('button', { name: 'test', exact: true }).dblclick(); await wait(p, 900);
  show('dblclick name dialogs', await count(p));
  await closeAll(p);
  await tr.locator('td').nth(1).hover(); await wait(p, 300);
  show('row hover', await tr.evaluate((r) => ({ bg: getComputedStyle(r).backgroundColor, cellBg: getComputedStyle(r.querySelector('td')).backgroundColor, cursor: getComputedStyle(r.querySelectorAll('td')[1]).cursor })));
  await tr.locator('td').nth(1).click(); await wait(p, 800);
  show('click 2nd cell opens detail', await count(p));
  await closeAll(p);
  await tr.getByRole('switch').click(); await wait(p, 400);
  await p.mouse.click(5, 450); await wait(p, 400);
  show('outside click switch confirm', { dialogs: await count(p), checked: await tr.getByRole('switch').getAttribute('aria-checked') });
  await closeAll(p);
  // Base row: pencil / switch absent, cells open the detail.
  const base = p.locator('main tr', { has: p.getByRole('button', { name: 'Kiloqram', exact: true }) });
  show('base row controls', { switches: await base.getByRole('switch').count(), buttons: await base.getByRole('button').count() });
} finally {
  await browser.close();
}
