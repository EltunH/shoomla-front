// Gate BG1b round 1, checker F: oa2-picker-quick-add.md O-1 .. O-16 and OA2b P-1 .. P-6 on the app (Q462 b, Q436 a).
// Gəlir «Müştəri» (quick party add), Məsrəf «Kateqoriya» (quick category), Alış «Təchizatçı» (quick supplier): list
// rows, amber note, add row, toasts, picked value, POST bodies, Escape, double click, clear, /v1 >= 400, console.
// Usage: node scripts/parity/gates/bg1b/F-oa2-app.mjs [width] > scripts/parity/gates/bg1b/out/F-oa2-app-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const errors = [];
const posts = [];
const bad = [];
let browser;

async function drawer(path, action, dialogName, label) {
  const page = await openApp(browser, path, width);
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
  page.on('request', (r) => { const u = new URL(r.url()).pathname; if (r.method() === 'POST' && /^\/v1\/(parties|fin-categories)$/.test(u)) posts.push(`${u} ${r.postData()?.slice(0, 120)}`); });
  page.on('response', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/') && r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`); });
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: action, exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: dialogName });
  await dialog.waitFor();
  return { page, picker: dialog.getByRole('combobox', { name: label }) };
}
const listState = (page) => page.evaluate(() => {
  const box = document.querySelector('[role=listbox]')?.parentElement;
  if (!box) return null;
  const note = box.querySelector('p[role=status]');
  const r = box.getBoundingClientRect();
  return {
    rows: [...box.querySelectorAll('[role=option]')].map((o) => o.innerText.trim()),
    note: note?.innerText.trim() ?? null,
    noteColor: note ? getComputedStyle(note).color : null,
    add: box.querySelector('button')?.innerText.trim() ?? null,
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    overflowX: box.scrollWidth > box.clientWidth,
  };
});
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim().replace(/\s+/g, ' ')));
async function typeIn(page, picker, text) { await picker.click(); await picker.fill(text); await page.waitForTimeout(300); return listState(page); }

browser = await launchLocked();
try {
  await step('A Gəlir', async () => {
    const { page, picker } = await drawer('/finance?tab=income', 'Yeni gəlir', 'Yeni gəlir', /^Müştəri/);
    show('O-9 empty', await typeIn(page, picker, ''));
    show('O-9 «A»', await typeIn(page, picker, 'A'));
    show('O-1 «Aaf Meyvə MMC»', await typeIn(page, picker, 'Aaf Meyvə MMC'));
    show('O-2 «aaf meyvə mmc»', await typeIn(page, picker, 'aaf meyvə mmc'));
    show('O-3 «BAKI MARKETLƏRI ASC»', await typeIn(page, picker, 'BAKI MARKETLƏRI ASC'));
    show('O-7 «Aaf Meyvə MMC   »', await typeIn(page, picker, 'Aaf Meyvə MMC   '));
    show('O-10 «meyve»', await typeIn(page, picker, 'meyve'));
    show('X «aaf  meyvə mmc» (double space)', await typeIn(page, picker, 'aaf  meyvə mmc'));
    show('O-4 «Aaf Meyve MMC»', await typeIn(page, picker, 'Aaf Meyve MMC'));
    await picker.press('Escape');
    await page.waitForTimeout(300);
    show('O-14 after Escape', { list: await listState(page), value: await picker.inputValue(), dialogs: await page.locator('[role=dialog]').count(), posts: posts.length });
    show('O-16 type then clear', [await typeIn(page, picker, 'Aaf Meyve MMC'), await typeIn(page, picker, '')]);
    await picker.press('Escape');
    const before = posts.length;
    await typeIn(page, picker, 'Aaf Meyve MMC  ');
    await page.getByRole('button', { name: /«Aaf Meyve MMC» — yeni müştəri kimi əlavə et/ }).dblclick();
    await page.waitForTimeout(1000);
    show('O-5/8/15 after double click', { picker: await picker.inputValue(), toasts: await toasts(page), newPosts: posts.slice(before) });
    show('O-11 «agrokimya mmc»', await typeIn(page, picker, 'agrokimya mmc'));
    await page.getByRole('button', { name: /«agrokimya mmc» — yeni müştəri kimi əlavə et/ }).click();
    await page.waitForTimeout(900);
    show('O-11 after click', { picker: await picker.inputValue(), toasts: await toasts(page) });
    show('Q505 «fermer kooperativi» (switched off)', await typeIn(page, picker, 'fermer kooperativi'));
    const add = page.getByRole('button', { name: /«fermer kooperativi» — yeni müştəri kimi əlavə et/ });
    if (await add.count()) { await add.click(); await page.waitForTimeout(900); show('Q505 after click', { picker: await picker.inputValue(), toasts: await toasts(page) }); }
    show('A overflow', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
    await page.context().close();
  });
  await step('B Məsrəf kateqoriya', async () => {
    const { page, picker } = await drawer('/finance?tab=opex', 'Yeni məsrəf', 'Yeni məsrəf', /^Kateqoriya/);
    show('B «TƏMIR»', await typeIn(page, picker, 'TƏMIR'));
    show('O-6 «Temir»', await typeIn(page, picker, 'Temir'));
    await page.getByRole('button', { name: /«Temir» — yeni kateqoriya kimi əlavə et/ }).click();
    await page.waitForTimeout(900);
    show('O-6 after click', { picker: await picker.inputValue(), toasts: await toasts(page) });
    await page.context().close();
  });
  await step('P Alış', async () => {
    const { page, picker } = await drawer('/materials', 'Alış', 'Yeni anbar elementi', /^Təchizatçı/);
    for (const [tag, name] of [['P-6 «box pak mmc»', 'box pak mmc'], ['P-1 «Aaf Meyvə MMC»', 'Aaf Meyvə MMC'], ['P-5 «F Yeni Satıcı»', 'F Yeni Satıcı']]) {
      show(`${tag} list`, await typeIn(page, picker, name));
      const add = page.getByRole('button', { name: `+ «${name}» — yeni təchizatçı kimi əlavə et` });
      if (!(await add.count())) { await picker.press('Escape'); continue; }
      const before = posts.length;
      await add.dblclick();
      await page.waitForTimeout(150);
      show(`${tag} busy`, await picker.evaluate((i) => `${i.disabled}|${i.getAttribute('aria-busy')}`));
      await page.waitForTimeout(900);
      show(`${tag} after`, { picker: await picker.inputValue(), toasts: await toasts(page), newPosts: posts.slice(before).length });
    }
    await page.context().close();
  });
  show('POST bodies', posts);
  show('/v1 answers >= 400', bad);
  show('console errors', errors);
} finally {
  await browser.close();
}
