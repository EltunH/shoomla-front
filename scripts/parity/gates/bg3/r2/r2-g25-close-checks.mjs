// Gate BG3 round 2, G-25 (fix d6a5503b, rows F4-14 / F4-14b of docs/inventory/drafts/bw8f-plantings.md): «Sezonu bağla»
// with the close-checks read answering 200 (mock), 404 and 422 (no route: muted «—», no role=alert) and 500 (the alert
// stays); in every case the reason box, the save gate (2 letters off, 3 on), Escape, and one POST on a double click.
// Each case in its own page (the mock lives in the page). Sahib, Quba Bağı, the Alma season.
// Usage: node scripts/parity/gates/bg3/r2/r2-g25-close-checks.mjs <width> > scripts/parity/gates/bg3/r2/out/r2-g25-<width>.txt
import { answerWith, go, launch, lines, open, overflow, rect, show, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  for (const code of [200, 404, 422, 500]) {
    const tag = `[${code}]`;
    const { page, log } = await open(browser, '/plantings', width);
    try {
      const posts = [];
      page.on('request', (r) => {
        if (r.method() === 'POST' && /\/v1\/seasons\/[^/]+\/close$/.test(new URL(r.url()).pathname)) posts.push(r.postData());
      });
      if (code !== 200) await answerWith(page, 'get', '*/v1/seasons/:id/close-checks', code);
      await go(page, '/plantings');
      await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
      const seasons = page.getByRole('region', { name: 'Sezonlar' });
      await seasons.waitFor();
      await wait(page, 1200);
      await seasons.getByRole('button', { name: 'Sezonu bağla', exact: true }).first().click();
      const dialog = page.getByRole('dialog').last();
      await dialog.waitFor();
      await wait(page, 1500);
      show(`${tag} dialog lines`, lines(await dialog.innerText()).slice(0, 12));
      show(`${tag} role=alert`, await dialog.locator('[role=alert]').evaluateAll((els) => els.map((e) => ({ text: e.innerText.trim(), color: getComputedStyle(e).color }))));
      show(`${tag} dash «—»`, await dialog.locator('p', { hasText: /^—$/ }).evaluateAll((els) => els.map((e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        return { rect: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, color: s.color, size: s.fontSize, weight: s.fontWeight };
      })));
      show(`${tag} check items`, await dialog.getByRole('listitem').count());
      show(`${tag} dialog rect`, await dialog.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
      }));
      const save = dialog.getByRole('button', { name: 'Sezonu bağla', exact: true });
      const reason = dialog.getByRole('textbox').last();
      show(`${tag} reason box present`, (await dialog.getByRole('textbox').count()) > 0);
      show(`${tag} save disabled, empty`, await save.isDisabled());
      await reason.fill('ab');
      await wait(page, 250);
      show(`${tag} save disabled, «ab»`, await save.isDisabled());
      await reason.fill('abc');
      await wait(page, 250);
      show(`${tag} save disabled, «abc»`, await save.isDisabled());
      show(`${tag} overflow`, await overflow(page));
      if (code === 404) {
        await page.keyboard.press('Escape');
        await wait(page, 500);
        show(`${tag} after Escape: dialogs open / POSTs`, [await page.getByRole('dialog').count(), posts.length]);
        await seasons.getByRole('button', { name: 'Sezonu bağla', exact: true }).first().click();
        await dialog.waitFor();
        await wait(page, 1200);
        await dialog.getByRole('textbox').last().fill('abc');
        await wait(page, 250);
        await dialog.getByRole('button', { name: 'Sezonu bağla', exact: true }).dblclick();
        await wait(page, 2000);
        show(`${tag} double click: POST bodies`, posts);
        show(`${tag} dialog left`, await page.getByRole('dialog').count());
      }
      show(`${tag} /v1 >= 400`, log.bad);
      show(`${tag} console (status ${code} expected)`, log.errors.filter((e) => !e.includes(String(code))));
    } catch (e) {
      show(`${tag} FAILED`, String(e).split('\n')[0]);
    }
    await page.context().close();
  }
} finally {
  await browser.close();
}
