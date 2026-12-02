// Gate BF round 1, checker A: BF1 prototype side (Reyestr › Materiallar «İmport» / «İxrac»), owner data. Header, the
// modal empty and with the owner template + edge rows, Escape / outside click, save, export file, Mühasib header.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bf/A-bf1-proto.mjs [width=1280]
import { readFile } from 'node:fs/promises';
import { LOGINS, openAs, show, wait, step, goReg, dialog, toasts } from '../../s3-au/au-lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const PASTE = [
  'Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi',
  'Bordo qarışığı;litr;20;14;300;ml/100L',
  'Damcı borusu 16mm;metr;500;;;',
  'ab;ədəd;;;;',
  'Doza XYZ;litr;;;5;xyz',
  'Min sıfır;kq;0;;;',
  'Parsinka (stolba);ədəd;;;;',
  `${'U'.repeat(90)};ədəd;;;;`,
].join('\n');
const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await goReg(p, width, 'Materiallar');
  show('H buttons', await p.locator('main button:visible').evaluateAll((bs) => bs.slice(0, 6).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()}|${Math.round(r.width)}x${Math.round(r.height)}`; })));
  await step('I modal', async () => {
    await p.locator('main button', { hasText: /^İmport$/ }).first().click(); await wait(p, 500);
    show('I empty', await dialog(p));
    await p.keyboard.press('Escape'); await wait(p, 400);
    show('I after Escape open', Boolean(await dialog(p)));
    await p.mouse.click(5, 5); await wait(p, 400);
    show('I after outside click open', Boolean(await dialog(p)));
    if (!(await dialog(p))) { await p.locator('main button', { hasText: /^İmport$/ }).first().click(); await wait(p, 500); }
    await p.locator('textarea').first().fill(PASTE); await wait(p, 900);
    show('I preview', await dialog(p));
    const save = p.locator('button', { hasText: /^Yaz — \d+ qeyd$/ });
    await save.dblclick(); await wait(p, 900);
    show('I toasts after dblclick', await toasts(p));
    const rows = (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter((t) => /^Doza XYZ|^Min sıfır|^Parsinka|^ab$|^Damcı/.test(t));
    show('I list rows', rows);
  });
  await step('E export', async () => {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.locator('main button', { hasText: /^İxrac$/ }).first().click()]);
    const text = await readFile(await dl.path(), 'utf8');
    show('E file', dl.suggestedFilename());
    show('E lines', text.split('\r\n').filter((l, i) => i < 4 || /XYZ|sıfır|Parsinka|Damcı|UUUU/.test(l)).map((l) => l.slice(0, 140)));
    show('E toasts', await toasts(p));
  });
  await p.context().close();
  await step('R Mühasib', async () => {
    const q = await openAs(browser, width, LOGINS.muhasib);
    if (!(await q.locator('.agri-nav', { hasText: 'Reyestr' }).count())) { show('R', 'no Reyestr nav'); return; }
    await goReg(q, width, 'Materiallar');
    show('R buttons', await q.locator('main button:visible').evaluateAll((bs) => bs.slice(0, 6).map((b) => b.innerText.trim())));
    await q.context().close();
  });
} finally {
  await browser.close();
}
