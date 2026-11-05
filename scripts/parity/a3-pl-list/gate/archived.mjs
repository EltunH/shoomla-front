// A3-PLL gate round 2 (G-4 / OQ-27 b / OQ-28 a): archive f2k4 (Şamaxı, empty) and f1k3 (Quba, planted) through the
// land screen, then read the Əkmələr list, KPIs, «+ Əkmə», the archived parcels' panels and the loss dialog's move
// targets. MSW state lives in the tab, so everything runs in one page with client-side navigation.
// Usage: node scripts/parity/a3-pl-list/gate/archived.mjs [width]
import { chromium, openApp } from '../../a3-pl/gate/h.mjs';

const W = Number(process.argv[2] ?? 1280);
const flat = (s) => s.replace(/\n+/g, ' | ');
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/', W);
  const go = async (path) => {
    await page.evaluate((to) => {
      history.pushState({}, '', to);
      dispatchEvent(new PopStateEvent('popstate'));
    }, path);
    await page.waitForTimeout(1500);
  };
  const farm = async (name) => {
    await page.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
    await page.waitForTimeout(300);
    await page.getByText(name, { exact: true }).last().click();
    await page.waitForTimeout(1500);
  };
  for (const [farmName, id] of [['Şamaxı Bağı', 'f2k4'], ['Quba Bağı', 'f1k3']]) {
    await farm(farmName);
    await go(`/orchards/${id}`);
    const archive = page.locator('main').getByRole('button', { name: 'Sil', exact: true }).first();
    console.log('archive', id, 'button', await archive.count());
    await archive.click();
    await page.waitForTimeout(500);
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Arxivə göndər' }).click();
    await page.waitForTimeout(1000);
    console.log('after archive', id, flat(await page.locator('main').innerText()).slice(0, 160));
  }
  await go('/plantings');
  const list = () => page.locator('main [class*="flex-[1_1_440px]"]').first();
  for (const name of ['Quba Bağı', 'Şamaxı Bağı', 'Bütün bağlar']) {
    await farm(name);
    const kpi = flat(await page.locator('main .grid.grid-cols-3').innerText());
    console.log(`\n== ${name}\nKPI ${kpi}`);
    console.log('LIST', flat(await list().innerText()));
    console.log('«+ Əkmə» in list', await list().getByRole('button', { name: '+ Əkmə', exact: true }).count());
  }
  // Şamaxı: open the archived empty parcel (ALMA 2-ci parsel) and list the panel's buttons.
  await farm('Şamaxı Bağı');
  await list().locator('li').filter({ hasText: 'əkmə yoxdur' }).first().getByRole('button').first().click();
  await page.waitForTimeout(800);
  const buttons = async () =>
    (await page.locator('main button:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
  console.log('\nŞamaxı archived empty f2k4 panel url', page.url().replace(/^.*\/plantings/, ''), 'buttons', JSON.stringify(await buttons()));
  const addHere = page.getByRole('button', { name: '+ Əkmə bu kvartala' });
  console.log('panel «+ Əkmə bu kvartala»', await addHere.count());
  if (await addHere.count()) {
    await addHere.click();
    await page.waitForTimeout(800);
    const drawer = page.getByRole('dialog');
    const selects = await drawer.locator('select').evaluateAll((els) =>
      els.map((s) => ({ value: s.value, text: s.options[s.selectedIndex]?.text, options: [...s.options].map((o) => o.text) })),
    );
    console.log('drawer opened from archived parcel; selects', JSON.stringify(selects).slice(0, 600));
    console.log('drawer text', flat(await drawer.innerText()).slice(0, 900));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }
  // Quba: archived planted parcel f1k3 panel buttons.
  await farm('Quba Bağı');
  const row = (label) => list().locator('section[aria-label="Alma"] li').filter({ hasText: label }).first();
  await row('3-cü kvartal').getByRole('button').first().click();
  await page.waitForTimeout(800);
  console.log('\nQuba archived planted f1k3 panel url', page.url().replace(/^.*\/plantings/, ''), 'buttons', JSON.stringify(await buttons()));
  await page.locator('main button').filter({ hasText: /^Golden/ }).first().click();
  await page.waitForTimeout(500);
  console.log('f1k3 Golden card open, buttons', JSON.stringify(await buttons()));
  // Edit the archived parcel's planting without changes and save: what does the (mock) backend answer?
  await page.getByRole('button', { name: 'Redaktə', exact: true }).first().click();
  await page.waitForTimeout(800);
  const editDrawer = page.getByRole('dialog');
  const editButtons = (await editDrawer.locator('button:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
  console.log('edit drawer buttons', JSON.stringify(editButtons));
  const save = editDrawer.getByRole('button', { name: /saxla|Yadda|Saxla/ }).last();
  if (await save.count()) {
    const answer = page.waitForResponse((r) => /\/plantings\//.test(r.url()) && r.request().method() !== 'GET', { timeout: 5000 }).catch(() => null);
    await save.click();
    const res = await answer;
    await page.waitForTimeout(800);
    console.log('edit save response', res ? `${res.request().method()} ${res.status()} ${(await res.text()).slice(0, 160)}` : 'none');
    console.log('edit drawer after save', flat(await page.locator('body').innerText()).match(/[^|]*(arxiv|xəta|Xəta|archived)[^|]*/gi));
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  // Loss dialog move targets from f1k1 (P:13615 drops archived parcels).
  await row('1-ci kvartal').getByRole('button').first().click();
  await page.waitForTimeout(800);
  console.log('f1k1 panel url', page.url().replace(/^.*\/plantings/, ''));
  // Variety cards start closed: open the first one (Golden) to reach its actions.
  await page.locator('main button').filter({ hasText: /^Golden/ }).first().click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'İtki / köçür' }).first().click();
  await page.waitForTimeout(600);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Başqa yerə köçürmə' }).click();
  await page.waitForTimeout(400);
  const options = await dialog.locator('select').evaluateAll((els) => els.map((s) => [...s.options].map((o) => o.text)));
  console.log('move target options', JSON.stringify(options));
} catch (e) {
  console.log('ERROR', e.message.split('\n')[0]);
} finally {
  await browser.close();
}
