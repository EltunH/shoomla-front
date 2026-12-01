// BG1b closeout G-59, app side: the day-labour category form with a women's rate of «.», «,», «..» and «12.» (the
// prototype run is g59-proto.mjs): the «Əlavə et» state, the POST body and the saved row; then the G-14 table rows
// («12.» / «0», «,5» / «,5») that read the same check, and the edit read-back of the «.» row.
// Usage: node scripts/parity/gates/closeout/bg1b/g59-app.mjs [width=1280]   (app on :5173, npx vite)
import { dlg, launchLocked, recordWrites, resetWrites, show, start, step, track, wait, width, writes } from '../../bg1b/r2/lib.mjs';

const browser = await launchLocked();
const label = (p, re) => dlg(p).getByLabel(re);
const rowText = (p, name) => p.evaluate((n) => [...document.querySelectorAll('main table tbody tr, main ul[aria-label] > li')]
  .filter((e) => e.getClientRects().length && e.innerText.includes(n)).map((e) => e.innerText.replace(/\s*\n\s*/g, ' | ').trim()), name);

try {
  const page = await start(browser, '/registry/workers', width, 'sahib@shoomla.az');
  const bad = track(page);
  await recordWrites(page);
  for (const [name, rate, rateF] of [['C59 Nöqtə', '25', '.'], ['C59 Vergül', '25', ','], ['C59 İki', '25', '..'], ['C59 On iki', '25', '12.'], ['C59 G14a', '12.', '0'], ['C59 G14b', ',5', ',5']]) {
    await step(`G-59 ${name}`, async () => {
      await resetWrites(page);
      await page.getByRole('button', { name: 'Yeni kateqoriya' }).first().click(); await wait(page, 500);
      await label(page, /^Kateqoriya adı/).fill(name);
      await label(page, /^Günəmuzd qiyməti — kişi/).fill(rate);
      await label(page, /^Günəmuzd qiyməti — qadın/).fill(rateF); await wait(page, 250);
      const save = dlg(page).getByRole('button', { name: 'Əlavə et' });
      const disabled = await save.isDisabled();
      if (!disabled) { await save.click(); await wait(page, 1200); } else await dlg(page).getByRole('button', { name: 'Ləğv et' }).click();
      show(`G-59 «${rate}» / «${rateF}» @${width}`, { disabled, writes: (await writes(page)).filter((w) => w.method === 'POST').map((w) => `${w.status} ${w.body}`) });
      show(`G-59 row ${name}`, await rowText(page, name));
    });
  }
  await step('G-59 edit read-back', async () => {
    const row = page.locator('main table tbody tr, main ul[aria-label] > li').filter({ hasText: 'C59 Nöqtə' }).first();
    await row.getByRole('button', { name: /Redaktə/ }).first().click(); await wait(page, 500);
    show('G-59 edit C59 Nöqtə rates', [await label(page, /^Günəmuzd qiyməti — kişi/).inputValue(), await label(page, /^Günəmuzd qiyməti — qadın/).inputValue()]);
    await label(page, /^Günəmuzd qiyməti — qadın/).fill('.'); await wait(page, 200); await resetWrites(page);
    const save = dlg(page).getByRole('button', { name: 'Yadda saxla' });
    show('G-59 edit women «.» save disabled', await save.isDisabled());
    await save.click(); await wait(page, 1200);
    show('G-59 edit women «.» writes', (await writes(page)).filter((w) => w.method !== 'GET').map((w) => `${w.method} ${w.status} ${w.body}`));
  });
  show('G-59 4xx', bad());
} finally {
  await browser.close();
}
