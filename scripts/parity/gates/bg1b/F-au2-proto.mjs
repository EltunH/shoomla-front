// Gate BG1b round 1, checker F: registry-party-form-au2.md on the prototype (owner data, Sahib, Quba Bağı). Save gate,
// phone filter, placeholders per kind, text limits, same-type duplicate, ə/e and double-space names, cross-type clash,
// switched-off name, rename clash, Escape / outside click, double click. Writes stay in the throw-away context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg1b/F-au2-proto.mjs [width]
import { openAs, LOGINS, show, wait, step, dialog, goReg, closeDialog, toasts } from '../../s3-au/au-lib.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const saveBtn = (p) => p.locator('button:visible', { hasText: /^(Əlavə et|Yadda saxla)$/ }).last();
const saveState = (p) => saveBtn(p).evaluate((b) => { const s = getComputedStyle(b); return `${b.innerText}|${s.backgroundColor}|${s.cursor}`; });
const nameIn = (p) => p.locator('input[placeholder^="məs."]:visible').first();
const count = (p) => p.evaluate((ph) => (ph ? [...document.querySelectorAll('main div')].filter((d) => d.style.cursor === 'pointer' && d.style.flexDirection === 'column').length : document.querySelectorAll('main table tbody tr').length), phone);
const openNew = async (p, label) => { await p.locator('main button', { hasText: label }).click(); await wait(p, 500); };
const settle = (p) => wait(p, 1600);
const save = async (p, tag, typed) => { await nameIn(p).fill(typed); await saveBtn(p).click(); await wait(p, 500); show(tag, { open: Boolean(await dialog(p)), toasts: await toasts(p), rows: await count(p) }); };

const browser = await launchLocked();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  for (const [sub, btn] of [['Müştərilər', 'Yeni müştəri'], ['Təchizatçılar', 'Yeni təchizatçı'], ['Torpaq sahibləri', 'Yeni torpaq sahibi']]) {
    await step(`F ${sub}`, async () => { await goReg(p, width, sub); await openNew(p, btn); show(`F ${sub} open`, await dialog(p)); await closeDialog(p); });
  }
  await goReg(p, width, 'Müştərilər');
  await step('G save gate', async () => {
    await openNew(p, 'Yeni müştəri');
    for (const v of ['', 'a', '  a  ', 'ab', ' a b ', '12']) { await nameIn(p).fill(v); await wait(p, 150); show(`G name «${v}»`, await saveState(p)); }
    await nameIn(p).fill('a'); await saveBtn(p).click(); await wait(p, 400);
    show('G click at «a»', { open: Boolean(await dialog(p)), toasts: await toasts(p) });
    await nameIn(p).fill('x'.repeat(130)); await wait(p, 150);
    show('G name 130 → length', (await nameIn(p).inputValue()).length);
  });
  await step('H phone', async () => {
    const tel = p.locator('input[type=tel]:visible');
    for (const v of ['+994 (50) abc-12 x34', 'abc', '050.123.45.67', '+994 50 123 45 67 89 01 23']) { await tel.fill(v); await wait(p, 150); show(`H phone «${v}»`, await tel.inputValue()); }
    await tel.fill(''); await tel.pressSequentially('50a1b'); await wait(p, 150);
    show('H typed «50a1b»', await tel.inputValue());
    await tel.fill('');
  });
  await step('T text limits', async () => {
    show('T inputs', (await dialog(p))?.inputs);
    const addr = p.locator('input:visible').nth(3);
    await addr.fill('z'.repeat(250)); await wait(p, 150);
    show('T 4th input 250 → length', (await addr.inputValue()).length);
  });
  await step('E escape / outside', async () => {
    await p.keyboard.press('Escape'); await wait(p, 200); show('E after Escape open', Boolean(await dialog(p)));
    await p.mouse.click(5, 5); await wait(p, 200); show('E after outside click open', Boolean(await dialog(p)));
    await closeDialog(p);
  });
  await step('D duplicates', async () => {
    show('D rows before', await count(p));
    await openNew(p, 'Yeni müştəri');
    await save(p, 'D «bakı  marketləri asc» (double space)', 'bakı  marketləri asc');
    if (await dialog(p)) await closeDialog(p);
    await settle(p);
    await openNew(p, 'Yeni müştəri');
    await save(p, 'D «Aaf Meyve MMC» (ə→e)', 'Aaf Meyve MMC');
    if (await dialog(p)) await closeDialog(p);
    await settle(p);
    await openNew(p, 'Yeni müştəri');
    await save(p, 'D «BAKI MARKETLƏRI ASC» (case, I)', 'BAKI MARKETLƏRI ASC');
    if (await dialog(p)) await closeDialog(p);
    await settle(p);
  });
  await step('X cross-type clash', async () => {
    await openNew(p, 'Yeni müştəri');
    await save(p, 'X customer «agrokimya mmc»', 'agrokimya mmc');
    await settle(p);
    await save(p, 'X customer «dsfersefewdfw» (landowner)', 'dsfersefewdfw');
    await closeDialog(p); await settle(p);
  });
  await step('N new + double click', async () => {
    const before = await count(p);
    await openNew(p, 'Yeni müştəri');
    await nameIn(p).fill('AU Yoxlama'); await saveBtn(p).dblclick(); await wait(p, 600);
    show('N double click', { open: Boolean(await dialog(p)), toasts: await toasts(p), rows: `${before} → ${await count(p)}` });
    await settle(p);
  });
  await step('R rename clash', async () => {
    if (phone) await p.locator('main div[style*="cursor: pointer"][style*="flex-direction: column"]', { hasText: 'AU Yoxlama' }).first().locator('button', { hasText: 'Redaktə' }).click();
    else await p.locator('main table tbody tr', { hasText: 'AU Yoxlama' }).locator('button[title="Redaktə et"]').click();
    await wait(p, 400);
    await save(p, 'R → «fermer kooperativi»', 'fermer kooperativi'); await settle(p);
    await save(p, 'R → «Yara Azerbaijan»', 'Yara Azerbaijan'); await settle(p);
    await nameIn(p).fill('a'); await wait(p, 150); show('R «a» save', await saveState(p));
    await save(p, 'R → same name', 'AU Yoxlama');
  });
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
