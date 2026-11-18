// Group RC pre-gate reader check, item RC4. Part `color` (1280: the palette is a desktop table control in the app and
// the prototype): Reyestr › Sortlar picks «Golden» #7c3aed in Quba Bağı, then counts the elements painted with it on
// Kvartallar (list band), Əkmələr (panel, row map), the 1-ci / 2-ci kvartal page (row list, row card), and the same
// under Şamaxı (its own «Golden», one colour per name, Q228 a) and «Bütün bağlar». Part `rename`: a planting is
// written with a new user sort through the drawer «Digər sort…» (3-cü kvartal rows 43-44), the sort is renamed in
// Reyestr › Sortlar, then every page that shows the planting is read for the old and the new name (by id, Q230 a).
// Usage: node scripts/parity/s3-rc/rcx-varieties.mjs [width=1280] [part=color|rename] > <outside the repo>
import { btnInModal, chromium, clearToasts, dlg, navTo, openEdit, pickFarm, registryTab, rowByName, show, start, toastAfter, wait } from './rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'color';
const browser = await chromium.launch();

/** Visible elements of `main` painted (background, border or fill) with rgb(124, 58, 237), with their row text. */
const purple = (p) => p.evaluate(() => {
  const hit = (v) => /124, 58, 237/.test(v);
  return [...document.querySelectorAll('main *')].filter((e) => {
    if (!e.getClientRects().length) return false;
    const c = getComputedStyle(e);
    return hit(c.backgroundColor) || hit(c.borderTopColor) || hit(c.fill) || hit(c.backgroundImage);
  }).map((e) => {
    const box = e.closest('li, tr, button, a, [data-testid]') ?? e.parentElement;
    return `${e.tagName.toLowerCase()}|${(box?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 50)}`;
  });
});
const summary = (list) => ({ n: list.length, where: [...new Set(list)].slice(0, 12) });

async function readAll(p, tag) {
  await navTo(p, width, '/orchards'); await wait(p, 700);
  show(`${tag} Kvartallar list`, summary(await purple(p)));
  await navTo(p, width, '/plantings'); await wait(p, 700);
  const kv = p.getByRole('button', { name: /^1-ci kvartal|^2-ci kvartal/ }).first();
  if (await kv.count()) { await kv.click(); await wait(p, 900); }
  show(`${tag} Əkmələr`, summary(await purple(p)));
  const rowMap = p.getByRole('tab', { name: /Cərgə xəritəsi|Xəritə/ }).first();
  if (await rowMap.count()) { await rowMap.click(); await wait(p, 800); show(`${tag} Əkmələr row map`, summary(await purple(p))); }
}

try {
  if (part === 'color') {
    const p = await start(browser, '/registry/varieties', width);
    await readAll(p, 'C0 before');
    await registryTab(p, width, 'varieties');
    await rowByName(p, 'Golden Delicious').getByRole('button', { name: '#7c3aed', exact: true }).click();
    show('C1 pick toast', await toastAfter(p)); await clearToasts(p);
    await readAll(p, 'C2 Quba after the pick');
    await navTo(p, width, '/orchards');
    await p.locator('main a[href="/orchards/f1k2"]:visible').first().click(); await wait(p, 1000);
    show('C3 2-ci kvartal page', summary(await purple(p)));
    const goldenRow = p.locator('[data-testid="row-line"]').filter({ hasText: /Golden/ }).first();
    if (await goldenRow.count()) { await goldenRow.click(); await wait(p, 700); show('C3 2-ci kvartal page, a Golden row picked', summary(await purple(p))); }
    await pickFarm(p, 'Şamaxı Bağı');
    await readAll(p, 'C4 Şamaxı');
    await pickFarm(p, 'Bütün bağlar');
    await readAll(p, 'C5 Bütün bağlar');
    await registryTab(p, width, 'varieties');
    show('C6 Bütün bağlar registry Golden row', await p.locator('main table tbody tr').filter({ hasText: /^Golden/ }).allInnerTexts());
    show('C6 Bütün bağlar registry purple', summary(await purple(p)));
  }

  if (part === 'rename') {
    const p = await start(browser, '/plantings', width);
    await p.getByRole('button', { name: 'Yeni əkmə' }).first().click(); await wait(p, 800);
    const pickIn = async (label, option) => { await dlg(p).getByLabel(label).first().click(); await wait(p, 300); await p.getByRole('option', { name: option, exact: true }).click(); await wait(p, 400); };
    await pickIn(/^Kvartal/, 'Alma bağı · 3-cü kvartal');
    await pickIn(/^Məhsul/, 'Alma');
    await pickIn(/^Sort\s*\*?$/, 'Digər sort…');
    await dlg(p).getByPlaceholder('Sortun adını yazın — məs. Qırmızı Gala').fill('Qızıl Əhmədi');
    await dlg(p).getByLabel('başlanğıc', { exact: true }).fill('43');
    await dlg(p).getByLabel('son', { exact: true }).fill('44');
    await dlg(p).getByLabel('ağac/cərgə', { exact: true }).fill('5'); await wait(p, 900);
    await dlg(p).getByRole('button', { name: 'Əkməni yarat' }).click();
    show('N0 planting with «Qızıl Əhmədi»', await toastAfter(p)); await clearToasts(p);
    await registryTab(p, width, 'varieties');
    await openEdit(p, width, 'Qızıl Əhmədi');
    await dlg(p).getByLabel(/^Sort adı/).fill('Qızıl Əhmədi 2');
    await btnInModal(p, 'Yadda saxla').click();
    show('N1 rename toast', await toastAfter(p)); await clearToasts(p);
    const names = () => p.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => /Qızıl Əhmədi/.test(t)));
    await navTo(p, width, '/plantings'); await wait(p, 700);
    const kv3 = p.getByRole('button', { name: /^3-cü kvartal/ }).first();
    if (await kv3.count()) { await kv3.click(); await wait(p, 900); }
    show('N2 Əkmələr', await names());
    const hist = p.getByRole('tab', { name: 'Tarixçə' }).first();
    if (await hist.count()) { await hist.click(); await wait(p, 700); show('N2 Əkmələr Tarixçə', await names()); }
    await navTo(p, width, '/orchards'); await wait(p, 700);
    show('N3 Kvartallar list', await names());
    await p.locator('main a[href="/orchards/f1k3"]:visible').first().click(); await wait(p, 1000);
    show('N4 3-cü kvartal page', await names());
    const row = p.locator('[data-testid="row-line"]').filter({ hasText: /Qızıl/ }).first();
    if (await row.count()) { await row.click(); await wait(p, 700); show('N4 row card', await names()); }
    await navTo(p, width, '/field-work'); await wait(p, 800);
    await p.getByRole('button', { name: /^Yeni/ }).first().click(); await wait(p, 900);
    show('N5 field-work plan drawer text', await p.evaluate(() => ([...document.querySelectorAll('[role="dialog"]')].at(-1)?.innerText ?? '').split('\n').filter((t) => /Qızıl/.test(t))));
    show('alive', await p.evaluate(() => window.__alive === 1));
  }
} finally {
  await browser.close();
}
