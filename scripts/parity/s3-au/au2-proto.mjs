// S3 group AU step 1, slice AU2 (audit AR-12 .. AR-15): the party form in the prototype. Save gate, phone filter,
// placeholders per kind, same-type duplicate, cross-type clash, rename clash, Escape / outside click, double click.
// Sahib on Quba Bağı (owner data). Writes stay in the throw-away browser context.
// Map: wiki/prototype/Registry Parties Logic.md §4 (P:16337-16339, P:16423, P:16430, P:16447-16472, P:16521-16531).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-au/au2-proto.mjs [width]
import { chromium, openAs, LOGINS, show, wait, step, dialog, goReg, closeDialog, toasts } from './au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await chromium.launch();

const saveBtn = (p) => p.locator('button:visible', { hasText: /^(Əlavə et|Yadda saxla)$/ }).last();
const saveState = (p) => saveBtn(p).evaluate((b) => { const s = getComputedStyle(b); return `${b.innerText}|${s.backgroundColor}|${s.cursor}`; });
const nameIn = (p) => p.locator('input[placeholder^="məs."]:visible').first();
const count = (p) => p.evaluate((phone) => (phone
  ? [...document.querySelectorAll('main div')].filter((d) => d.style.cursor === 'pointer' && d.style.flexDirection === 'column').length
  : document.querySelectorAll('main table tbody tr').length), phone);
const openNew = async (p, label) => { await p.locator('main button', { hasText: label }).click(); await wait(p, 500); };
const settle = (p) => wait(p, 1600); // the same toast text within 1.5 s is dropped (P:7539)

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  for (const [sub, btn] of [['Müştərilər', 'Yeni müştəri'], ['Təchizatçılar', 'Yeni təchizatçı'], ['Torpaq sahibləri', 'Yeni torpaq sahibi']]) {
    await step(`F ${sub}`, async () => {
      await goReg(p, width, sub);
      await openNew(p, btn);
      show(`F ${sub} open`, await dialog(p));
      await closeDialog(p);
    });
  }

  await goReg(p, width, 'Müştərilər');
  await step('G save gate', async () => {
    await openNew(p, 'Yeni müştəri');
    for (const v of ['', 'a', '  a  ', 'ab', ' ab ', 'a b']) { await nameIn(p).fill(v); await wait(p, 150); show(`G name «${v}»`, await saveState(p)); }
    await nameIn(p).fill('a'); await saveBtn(p).click(); await wait(p, 400);
    show('G click at «a»', { open: Boolean(await dialog(p)), toasts: await toasts(p) });
    await nameIn(p).fill('x'.repeat(130)); await wait(p, 150);
    show('G name 130 chars → length', (await nameIn(p).inputValue()).length);
  });
  await step('H phone', async () => {
    const tel = p.locator('input[type=tel]:visible');
    for (const v of ['+994 (50) abc-12 x34', 'abc', '050.123.45.67', '+994 50 123 45 67 89 01 23']) {
      await tel.fill(v); await wait(p, 150); show(`H phone «${v}»`, await tel.inputValue());
    }
    await tel.fill(''); await tel.pressSequentially('50a1b'); await wait(p, 150);
    show('H phone typed «50a1b» key by key', await tel.inputValue());
    await tel.fill('');
  });
  await step('E escape / outside', async () => {
    await p.keyboard.press('Escape'); await wait(p, 200); show('E after Escape open', Boolean(await dialog(p)));
    await p.mouse.click(5, 5); await wait(p, 200); show('E after outside click open', Boolean(await dialog(p)));
    await closeDialog(p);
  });
  await step('D duplicate same type', async () => {
    const before = await count(p);
    await openNew(p, 'Yeni müştəri');
    await nameIn(p).fill('bakı  marketləri asc'); await saveBtn(p).click(); await wait(p, 500);
    show('D customer «bakı  marketləri asc»', { open: Boolean(await dialog(p)), toasts: await toasts(p), rows: `${before} → ${await count(p)}` });
    if (await dialog(p)) await closeDialog(p);
    await settle(p);
    await openNew(p, 'Yeni müştəri');
    await nameIn(p).fill('Aaf Meyve MMC'); await saveBtn(p).click(); await wait(p, 500);
    show('D customer «Aaf Meyve MMC» (ə→e)', { open: Boolean(await dialog(p)), toasts: await toasts(p), rows: `${before} → ${await count(p)}` });
    if (await dialog(p)) await closeDialog(p);
    await settle(p);
  });
  await step('X cross-type clash', async () => {
    await openNew(p, 'Yeni müştəri');
    await nameIn(p).fill('agrokimya mmc'); await saveBtn(p).click(); await wait(p, 500);
    show('X customer «agrokimya mmc» (a supplier)', { open: Boolean(await dialog(p)), toasts: await toasts(p) });
    await nameIn(p).fill('dsfersefewdfw'); await saveBtn(p).click(); await wait(p, 500);
    show('X customer «dsfersefewdfw» (a landowner)', { open: Boolean(await dialog(p)), toasts: await toasts(p) });
    await closeDialog(p); await settle(p);
  });
  await step('S supplier duplicate', async () => {
    await goReg(p, width, 'Təchizatçılar');
    const before = await count(p);
    await openNew(p, 'Yeni təchizatçı');
    await nameIn(p).fill('AGROKIMYA MMC'); await saveBtn(p).click(); await wait(p, 500);
    show('S supplier «AGROKIMYA MMC»', { open: Boolean(await dialog(p)), toasts: await toasts(p), rows: `${before} → ${await count(p)}` });
    if (await dialog(p)) await closeDialog(p);
    await settle(p);
  });
  await step('O landowner duplicate and clash', async () => {
    await goReg(p, width, 'Torpaq sahibləri');
    const before = await count(p);
    await openNew(p, 'Yeni torpaq sahibi');
    await nameIn(p).fill('DSFERSEFEWDFW'); await saveBtn(p).click(); await wait(p, 500);
    show('O landowner «DSFERSEFEWDFW»', { open: Boolean(await dialog(p)), toasts: await toasts(p), rows: `${before} → ${await count(p)}` });
    if (await dialog(p)) await closeDialog(p);
    await settle(p);
    await openNew(p, 'Yeni torpaq sahibi');
    await nameIn(p).fill('Bakı Marketləri ASC'); await saveBtn(p).click(); await wait(p, 500);
    show('O landowner «Bakı Marketləri ASC» (a customer)', { open: Boolean(await dialog(p)), toasts: await toasts(p) });
    await closeDialog(p); await settle(p);
  });
  await step('N new + double click', async () => {
    await goReg(p, width, 'Müştərilər');
    const before = await count(p);
    await openNew(p, 'Yeni müştəri');
    await nameIn(p).fill('AU Yoxlama'); await saveBtn(p).dblclick(); await wait(p, 600);
    show('N double click «Əlavə et»', { open: Boolean(await dialog(p)), toasts: await toasts(p), rows: `${before} → ${await count(p)}` });
    await settle(p);
  });
  await step('R rename clash', async () => {
    if (phone) {
      const card = p.locator('main div[style*="cursor: pointer"][style*="flex-direction: column"]', { hasText: 'AU Yoxlama' }).first();
      await card.locator('button', { hasText: 'Redaktə' }).click();
    } else {
      await p.locator('main table tbody tr', { hasText: 'AU Yoxlama' }).locator('button[title="Redaktə et"]').click();
    }
    await wait(p, 400);
    await nameIn(p).fill('fermer kooperativi'); await saveBtn(p).click(); await wait(p, 500);
    show('R rename → «fermer kooperativi» (same type)', { open: Boolean(await dialog(p)), toasts: await toasts(p) });
    await settle(p);
    await nameIn(p).fill('Yara Azerbaijan'); await saveBtn(p).click(); await wait(p, 500);
    show('R rename → «Yara Azerbaijan» (a supplier)', { open: Boolean(await dialog(p)), toasts: await toasts(p) });
    await settle(p);
    await nameIn(p).fill('AU Yoxlama'); await saveBtn(p).click(); await wait(p, 500);
    show('R rename → the same name again', { open: Boolean(await dialog(p)), toasts: await toasts(p) });
  });
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
