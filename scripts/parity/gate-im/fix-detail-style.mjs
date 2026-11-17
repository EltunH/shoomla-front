// Gate IM round 1 fix G-3: the detail «İcra edənlər» of an imported journal line with a crew, its rows' text, boxes and
// styles, on the prototype and the app. Writes stay in the throw-away browser context / the MSW memory.
// Usage: [SHOOMLA_OWNER_DATA=<file>] GATE_OUT=scripts/parity/gate-im/out/fix node scripts/parity/gate-im/fix-detail-style.mjs proto|app [width]
//   (writes {GATE_OUT}/detail-style-{side}-{width}.txt)
import { chromium, finFarm, openFin } from '../fin-a/lib.mjs';
import { flush, openApp, show } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const ROWS = [
  'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd',
  '12.09.2026;Məhsul yığımı;Alma bağı · 2-ci kvartal;Gate briqada;2;50;gate harvest',
  '13.09.2026;Ot biçini;;Aqronom;;;gate single',
].join('\n');

/** The «İcra edənlər» cell of the open detail: each row's parts with text, box and style. */
const measure = (p) =>
  p.evaluate(() => {
    const label = [...document.querySelectorAll('span')].find((e) => e.offsetParent && e.innerText.trim() === 'İcra edənlər');
    if (!label) return 'no «İcra edənlər»';
    const cell = label.parentElement;
    const box = (e) => {
      const b = e.getBoundingClientRect();
      return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`;
    };
    const style = (e) => {
      const c = getComputedStyle(e);
      return `${c.fontSize} ${c.fontWeight} ${c.color}`;
    };
    return {
      cell: `${box(cell)} padding ${getComputedStyle(cell).padding} gap ${getComputedStyle(cell).rowGap}`,
      label: `${label.innerText} ${style(label)}`,
      rows: [...cell.children].slice(1).map((row) => ({
        box: box(row),
        gap: getComputedStyle(row).gap,
        parts: [...row.children].map((part) => `${part.innerText.trim()} | ${box(part)} | ${style(part)}`),
      })),
    };
  });

const browser = await chromium.launch();
try {
  if (side === 'proto') {
    const p = await openFin(browser, width, { email: 'sahib@agroshefa.az', noNav: true });
    await finFarm(p, 'Quba Bağı');
    // On a phone the menu opens first (as scripts/parity/s3-im/fwj-proto.mjs).
    if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
    await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).first().click();
    await p.waitForTimeout(900);
    await p.locator('button', { hasText: /^İmport$/ }).first().click();
    await p.waitForTimeout(500);
    await p.locator('textarea').last().fill(ROWS);
    await p.waitForTimeout(600);
    await p.locator('button', { hasText: /^Yaz — / }).first().click();
    await p.waitForTimeout(1200);
    for (const d of await p.locator('input[type=date]:visible').all()) { await d.fill(''); await p.waitForTimeout(200); }
    for (const docText of ['gate harvest', 'gate single']) {
      const search = p.locator('input[placeholder*="axtar" i]:visible').last();
      if (await search.count()) { await search.fill(docText); await p.waitForTimeout(700); }
      const hit = p.locator('main tr:visible, main .agri-card:visible', { hasText: docText }).first();
      if (!(await hit.count())) { show(`P ${docText}`, 'row not found'); continue; }
      await hit.click();
      await p.waitForTimeout(900);
      show(`P ${docText}`, await measure(p));
      await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).last().click().catch(() => p.keyboard.press('Escape'));
      await p.waitForTimeout(400);
    }
  } else {
    const p = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
    await p.locator('main h1').first().waitFor();
    await p.waitForTimeout(900);
    await p.getByRole('button', { name: 'İmport', exact: true }).click();
    await p.waitForTimeout(400);
    await p.locator('[role="dialog"] textarea').fill(ROWS);
    await p.waitForTimeout(1100);
    await p.locator('[role="dialog"]').getByRole('button', { name: /^Yaz — / }).click();
    await p.waitForTimeout(1500);
    const clear = p.locator('main button', { hasText: /Filtri təmizlə|^Təmizlə/ }).first();
    if (await clear.count()) { await clear.click(); await p.waitForTimeout(800); }
    for (const docText of ['gate harvest', 'gate single']) {
      const search = p.locator('main input[type=search]').first();
      for (let i = 0; i < 40 && !(await search.isEnabled()); i += 1) await p.waitForTimeout(250);
      await search.fill(docText);
      await p.waitForTimeout(900);
      const row = p.locator('main tr', { hasText: docText }).first();
      if (!(await row.count())) { show(`A ${docText}`, 'row not found'); continue; }
      await row.getByRole('button', { name: /ətraflı bax/ }).click();
      await p.waitForTimeout(900);
      show(`A ${docText}`, await measure(p));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    }
  }
} catch (error) {
  show('ERROR', String(error).slice(0, 300));
} finally {
  await browser.close();
  flush(`detail-style-${side}-${width}.txt`);
}
