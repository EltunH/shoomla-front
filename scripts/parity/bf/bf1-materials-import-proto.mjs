// Group BF slice BF1: the registry «Materiallar» «İmport» / «İxrac» of the prototype, live (map
// `wiki/prototype/Registry Import Logic.md` §2-§4; P:9414, P:9502-9505, P:9534-9538, P:14301-14303). Pastes the owner's
// template rows plus edge rows, reads the preview, saves, then downloads the export. Writes stay in the throw-away
// browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/bf/bf1-materials-import-proto.mjs [width]
import { readFile } from 'node:fs/promises';
import { chromium, LOGINS, openAs, show, wait, step, goReg, dialog, toasts } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

const PASTE = [
  'Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi',
  'Bordo qarışığı;litr;20;14;300;ml/100L',
  'Damcı borusu 16mm;metr;500;;;',
  'X;ədəd;;;;',
  'Bordo qarışığı;litr;5;;;',
  'Yeni Dərman BF;qutu;abc;;;',
  'Mənfi BF;ədəd;-3;;;',
  'Onluq BF;kq;2,5;7;1,5;g/100L',
  'Vahidsiz BF;;;;;',
  `${'U'.repeat(91)};ədəd;;;;`,
  'karbamid;kq;10;;;',
].join('\n');

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await goReg(p, width, 'Materiallar');
  show('H head', (await p.locator('main').innerText()).split('\n').slice(0, 6));
  show('H buttons', await p.locator('main button:visible').evaluateAll((bs) => bs.slice(0, 6).map((b) => `${b.innerText.trim()}|${b.title}`)));

  await step('I import modal', async () => {
    await p.locator('main button', { hasText: /^İmport$/ }).first().click(); await wait(p, 500);
    show('I empty', await dialog(p));
    await p.locator('textarea').first().fill(PASTE); await wait(p, 800);
    show('I preview', await dialog(p));
    const save = p.locator('button', { hasText: /^Yaz — \d+ qeyd$/ });
    show('I save label', await save.innerText());
    await save.click(); await wait(p, 900);
    show('I after save toasts', await toasts(p));
    show('I after save dialog', await dialog(p));
  });

  await step('L list after save', async () => {
    const lines = (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter((t) => /BF|Bordo|Damcı|karbamid|Karbamid/i.test(t));
    show('L rows', lines.slice(0, 20));
  });

  await step('E export', async () => {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.locator('main button', { hasText: /^İxrac$/ }).first().click()]);
    const path = await dl.path();
    const text = path ? await readFile(path, 'utf8') : '';
    show('E file', dl.suggestedFilename());
    show('E bom', text.charCodeAt(0) === 0xfeff);
    show('E lines', text.replace(/^﻿/, '').split('\r\n').slice(0, 6).concat(['…']).concat(text.split('\r\n').filter((l) => /BF|Bordo|Damcı/.test(l))));
    show('E toasts', await toasts(p));
  });

  await step('A Bütün bağlar', async () => {
    await p.locator('header button').nth(1).click(); await wait(p, 400);
    await p.locator('header div.agri-row').filter({ hasText: 'Bütün bağlar' }).first().click(); await wait(p, 900);
    await p.locator('main button', { hasText: /^İmport$/ }).first().click(); await wait(p, 500);
    await p.locator('textarea').first().fill('Ad;Vahid\nBütün Test BF;ədəd'); await wait(p, 600);
    show('A preview', await dialog(p));
    await p.locator('button', { hasText: /^Yaz — \d+ qeyd$/ }).click(); await wait(p, 700);
    show('A toasts', await toasts(p));
  });
  await p.context().close();

  await step('R Mühasib test (read-only Reyestr)', async () => {
    const q = await openAs(browser, width, LOGINS.muhasib);
    const nav = q.locator('.agri-nav', { hasText: 'Reyestr' });
    if (!(await nav.count())) { show('R', 'no Reyestr nav'); await q.context().close(); return; }
    await goReg(q, width, 'Materiallar');
    show('R buttons', await q.locator('main button:visible').evaluateAll((bs) => bs.slice(0, 6).map((b) => b.innerText.trim())));
    await q.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
