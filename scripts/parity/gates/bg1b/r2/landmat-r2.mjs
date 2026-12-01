// Gate BG1b round 2: G-31 readers outside Maliyyə. Menecer on Quba before / after the Sahib switches off «Bağlar &
// Torpaq / Əkmələr & Mövsümlər / Materiallar & Anbar: Silə bilər»: every delete / void / archive control on the land
// list, kvartal f1k4 page (incl. the loss list's void), Əkmələr list + panel, every Materiallar tab, Maliyyə Məsrəf
// (purchase void), with the write controls kept.
// Usage: node …/r2/both.mjs …/r2/landmat-r2.mjs [width]
import { deletes, financeTab, go, launchLocked, pickFarm, setRole, show, signOutIn, start, step, track, wait, width } from './lib.mjs';

const browser = await launchLocked();
const writesOf = (page) => page.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.getClientRects().length && !b.disabled).map((b) => (b.getAttribute('aria-label') || b.innerText).trim()).filter((n) => /Redaktə|^\+|^Yeni|əlavə et|Alış|Sayım|Transfer/.test(n)).length);
async function tabs(page) {
  return page.locator('main nav[aria-label] button[aria-pressed], main [role=tablist] [role=tab]').evaluateAll((b) => b.filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).filter(Boolean));
}
async function view(page, tag, bad) {
  await step(`${tag} land list`, async () => { await go(page, '/orchards'); show(`${tag} land list @${width}`, { del: await deletes(page), writes: await writesOf(page) }); });
  await step(`${tag} kvartal`, async () => { await go(page, '/orchards/f1k4'); show(`${tag} kvartal f1k4`, { del: await deletes(page), writes: await writesOf(page) }); });
  await step(`${tag} plantings`, async () => {
    await go(page, '/plantings?parcel=f1k4');
    const list = await deletes(page);
    const variety = page.locator('main').getByRole('button', { name: /Cresthaven/ }).first();
    if (await variety.count()) { await variety.click(); await wait(page, 700); }
    show(`${tag} plantings list / panel`, { list, panel: await deletes(page), writes: await writesOf(page) });
  });
  await step(`${tag} materials`, async () => {
    await go(page, '/materials');
    const names = await tabs(page);
    const out = {};
    for (const name of names) {
      await page.locator('main').getByRole('button', { name, exact: true }).first().click().catch(() => page.locator('main').getByRole('tab', { name, exact: true }).first().click());
      await wait(page, 900);
      out[name] = (await deletes(page)).length;
    }
    show(`${tag} materials tabs deletes`, out);
  });
  await step(`${tag} finance Məsrəf`, async () => {
    await go(page, '/finance'); await financeTab(page, width, 'Məsrəf'); await wait(page, 800);
    show(`${tag} Məsrəf deletes`, await deletes(page));
  });
  show(`${tag} 4xx`, bad());
}

try {
  const page = await start(browser, '/orchards', width, 'menecer@shoomla.az');
  const bad = track(page);
  await view(page, 'G-31 menecer before', bad);
  await step('switch off', async () => {
    await signOutIn(page, 'sahib@shoomla.az'); await pickFarm(page, 'Quba Bağı');
    await setRole(page, 'Menecer', ['Bağlar & Torpaq: Silə bilər', 'Əkmələr & Mövsümlər: Silə bilər', 'Materiallar & Anbar: Silə bilər']);
  });
  await step('menecer after', async () => {
    await signOutIn(page, 'menecer@shoomla.az'); bad();
    await view(page, 'G-31 menecer after', bad);
  });
  show('no side scroll', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
} finally {
  await browser.close();
}
