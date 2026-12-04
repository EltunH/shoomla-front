// SS1 closeout (gate G-6: one visible arrow mark), copy of ss1-searchselect-app.mjs with markShadow. Slice SS1 (TX gate G-3): the builder's live run of the shared SearchSelect keyboard on the app, in three places: the
// machine add form «Sürücü», the fuel purchase «Təchizatçı», the materials purchase «Təchizatçı»
// (docs/inventory/drafts/ss1-searchselect-tab.md; prototype run ss1-searchselect-proto.mjs). Read-only: Tab / Shift+Tab /
// arrows / Escape and typing only; no Enter on an add row, no save. ONE login (sahib@), in-app navigation only (a reload
// ends a real-backend session, BR-02). Usage:
// node scripts/parity/ss/ss1-searchselect-app.mjs [appUrl] [width] > scripts/parity/ss/out/ss1-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const bad = [];
page.on('response', (r) => {
  if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/v1/')) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
});
page.on('console', (m) => {
  if (m.type() === 'error' || /contract|zod/i.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 200));
});
const dialog = page.getByRole('dialog').last();

/** The focused element, the picker's list, its value and the marked row. */
const st = (name) =>
  page.evaluate((name) => {
    const a = document.activeElement;
    const box = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const input = [...(box?.querySelectorAll('[role=combobox]') ?? [])].find((e) => new RegExp(name).test(e.getAttribute('aria-label') ?? e.labels?.[0]?.textContent ?? ''));
    const listbox = input && document.getElementById(input.getAttribute('aria-controls'));
    const addRow = listbox?.parentElement?.querySelector('button');
    const marked = input?.getAttribute('aria-activedescendant');
    const label = a?.getAttribute('aria-label') ?? a?.labels?.[0]?.textContent ?? a?.textContent ?? '';
    return {
      focus: `${a?.tagName}|${label.trim().slice(0, 30)}|${a?.closest('[role=dialog]') ? 'in' : 'OUT'}`,
      value: input?.value,
      expanded: input?.getAttribute('aria-expanded'),
      options: listbox ? listbox.querySelectorAll('[role=option]').length : 0,
      addRow: addRow ? `tabindex=${addRow.getAttribute('tabindex')} «${addRow.textContent.trim().slice(0, 40)}» bg=${getComputedStyle(addRow).backgroundColor}` : null,
      marked: marked ? (document.getElementById(marked)?.textContent ?? '').trim().slice(0, 40) : null,
      dialogOpen: !!box,
      markShadow: marked ? getComputedStyle(document.getElementById(marked)).boxShadow : null,
    };
  }, name);

async function probe(tag, name, nextTabs = 1) {
  const input = dialog.getByRole('combobox', { name: new RegExp(name) });
  await input.click();
  await wait(page);
  show(`${tag} K1 click (list on focus)`, await st(name));
  const walk = [];
  for (let i = 0; i < nextTabs; i += 1) {
    await page.keyboard.press('Tab');
    await wait(page, 150);
    walk.push((await st(name)).focus);
  }
  show(`${tag} K8 Tab no text`, { walk, ...(await st(name)) });
  await input.click();
  await wait(page, 150);
  await page.keyboard.press('Shift+Tab');
  await wait(page, 150);
  show(`${tag} K11 Shift+Tab`, await st(name));
  await input.click();
  await wait(page, 150);
  for (let i = 0; i < 30; i += 1) await page.keyboard.press('ArrowDown');
  await wait(page, 150);
  show(`${tag} K5 ArrowDown to the end (add row marked)`, await st(name));
  await page.keyboard.press('ArrowUp');
  await wait(page, 150);
  show(`${tag} K3 ArrowUp`, await st(name));
  await page.keyboard.press('Escape');
  await wait(page, 150);
  show(`${tag} K7 Escape`, await st(name));
  await page.keyboard.press('Tab');
  await wait(page, 150);
  show(`${tag} K10 Tab after Escape`, await st(name));
  await input.click();
  await input.fill('zzq');
  await wait(page, 250);
  show(`${tag} K2 typed zzq`, await st(name));
  await page.keyboard.press('Tab');
  await wait(page, 150);
  show(`${tag} K9 Tab with text`, await st(name));
  await input.click();
  await wait(page, 150);
  await page.mouse.click(3, 3);
  await wait(page, 200);
  show(`${tag} K13 outside click`, await st(name));
}

async function go(link) {
  if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
  await page.getByRole('link', { name: link }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
}
const closeDialog = async () => {
  await dialog.getByRole('button', { name: 'İmtina', exact: true }).first().click().catch(() => {});
  await wait(page, 400);
};

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
await step('A machine add Sürücü', async () => {
  await go(/^Texnika/);
  await page.getByRole('button', { name: 'Özügedən əlavə et' }).first().click();
  await dialog.waitFor({ timeout: 8000 });
  await wait(page, 600);
  await probe('A', '^Sürücü', 2);
  await closeDialog();
});
await step('B fuel purchase Təchizatçı', async () => {
  await page.getByRole('tab', { name: 'Yanacaq' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 600);
  await page.getByRole('button', { name: 'Alış (mədaxil)' }).first().click();
  await dialog.waitFor({ timeout: 8000 });
  await wait(page, 600);
  await probe('B', '^Təchizatçı', 1);
  await closeDialog();
});
await step('C materials purchase Təchizatçı', async () => {
  await go(/^Materiallar & Anbar/);
  await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
  await dialog.waitFor({ timeout: 8000 });
  await wait(page, 600);
  await probe('C', '^Təchizatçı', 1);
  await closeDialog();
});
if (bad.length) show('errors', bad);
await browser.close();
