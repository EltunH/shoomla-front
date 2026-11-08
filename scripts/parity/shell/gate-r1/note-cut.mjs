// Gate R1: the 45-character cut of a text cell when character 45 is a space («aaa…a bcdef», 50 characters): the
// prototype trims the cut part before «…» (P:9793 `t0.slice(0,45).trim()+'…'`). Writes go to the throw-away browser
// context only (prototype localStorage copy / app in-page MSW db).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/shell/gate-r1/note-cut.mjs <proto|app> <width>
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { openProto } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const phone = width < 820;
const NOTE = `${'a'.repeat(44)} bcdef`;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  if (side === 'app') {
    const p = await openApp(browser, 1280, 'sahib@shoomla.az', '/registry/customers');
    await p.locator('main table tbody tr').first().waitFor({ timeout: 15000 });
    await p.getByRole('button', { name: 'Redaktə et: Araz Market ASC' }).click();
    await p.waitForTimeout(400);
    await p.locator('[role="dialog"] textarea').fill(NOTE);
    await p.getByRole('button', { name: 'Yadda saxla' }).click();
    await p.waitForTimeout(1000);
    const row = p.locator('main table tbody tr', { hasText: 'Araz Market ASC' });
    show('app table note cell', await row.locator('td').nth(5).innerText());
    if (phone) {
      await p.setViewportSize({ width, height: 900 });
      await p.waitForTimeout(600);
      show('app card', await p.locator('main li', { hasText: 'Araz Market ASC' }).innerText());
    }
  } else {
    const p = await openProto(browser, width);
    if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
    await p.waitForTimeout(800);
    if (phone) { await p.mouse.click(380, 600); await p.waitForTimeout(400); }
    if (phone) await p.locator('main div', { hasText: /^Fermer Kooperativi$/ }).last().locator('xpath=ancestor::div[contains(@style,"border-radius: 12px")][1]').locator('button', { hasText: 'Redaktə' }).click();
    else await p.locator('main table tbody tr', { hasText: 'Fermer Kooperativi' }).locator('button[title="Redaktə et"]').click();
    await p.waitForTimeout(500);
    await p.locator('textarea').last().fill(NOTE);
    await p.locator('button', { hasText: /^Yadda saxla$/ }).last().click();
    await p.waitForTimeout(800);
    if (phone) show('proto card', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => /border-radius: 12px/.test(d.getAttribute('style') || '') && d.style.cursor === 'pointer' && d.innerText.startsWith('Fermer Kooperativi')).map((d) => d.innerText)));
    else show('proto table note cell', await p.locator('main table tbody tr', { hasText: 'Fermer Kooperativi' }).locator('td').nth(5).innerText());
  }
} catch (e) {
  console.log('ERR', e.message.slice(0, 500));
}
await browser.close();
