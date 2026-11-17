// Gate IM round 1: the prototype's detail of an imported journal line (crew «İcra edənlər», kvartal «—») and the `fw`
// export cell of a line without a kvartal. Writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gate-im/proto-fw-detail.mjs   (writes out/proto-fw-detail.txt)
import { chromium, finFarm, openFin } from '../fin-a/lib.mjs';
import { flush, readDownload, show } from './lib.mjs';

const browser = await chromium.launch();
const p = await openFin(browser, 1280, { email: 'sahib@agroshefa.az', noNav: true });
try {
  await finFarm(p, 'Quba Bağı');
  await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).click();
  await p.waitForTimeout(900);
  await p.locator('button', { hasText: /^İmport$/ }).first().click();
  await p.waitForTimeout(500);
  await p.locator('textarea').last().fill(['Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd', '11.09.2026;Ot biçini;;;;;', '12.09.2026;Məhsul yığımı;Alma bağı · 2-ci kvartal;Gate briqada;2;50;gate harvest'].join('\n'));
  await p.waitForTimeout(600);
  await p.locator('button', { hasText: /^Yaz — / }).first().click();
  await p.waitForTimeout(1200);
  const stored = await p.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').fwList || []).filter((e) => e && e.imp).slice(-2));
  show('P1 stored', stored);
  show('P1b inputs', await p.evaluate(() => [...document.querySelectorAll('input, select')].filter((e) => e.offsetParent).map((e) => `${e.type}:${e.placeholder || ''}:${e.value}`).slice(0, 12)));
  // Clear the journal's date filters (the prototype opens on a recent range).
  for (const d of await p.locator('input[type=date]:visible').all()) { await d.fill(''); await p.waitForTimeout(200); }
  const clr = p.locator('button:visible', { hasText: /Filtri təmizlə|Təmizlə/ }).first();
  if (await clr.count()) { await clr.click().catch(() => {}); await p.waitForTimeout(500); }
  show('P1c inputs after', await p.evaluate(() => [...document.querySelectorAll('input, select')].filter((e) => e.offsetParent).map((e) => `${e.type}:${e.placeholder || ''}:${e.value}`).slice(0, 12)));
  for (const rec of stored) {
    const search = p.locator('main input[type=search]:visible, input[placeholder*="axtar" i]:visible').first();
    if (await search.count()) { await search.fill(rec.docNo); await p.waitForTimeout(700); }
    const hit = p.getByText(rec.docNo, { exact: true }).first();
    if (!(await hit.count())) { show(`P2 ${rec.docNo}`, 'row not found'); continue; }
    show(`P2 row ${rec.docNo}`, await hit.evaluate((e) => e.closest('tr')?.innerText.replace(/\s+/g, ' ').trim() ?? e.parentElement?.innerText.replace(/\s+/g, ' ').trim()));
    await hit.click();
    await p.waitForTimeout(900);
    show(`P3 detail ${rec.docNo}`, await p.evaluate(() => {
      const card = [...document.querySelectorAll('.agri-modal-card')].filter((c) => c.offsetParent).at(-1);
      return card ? card.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40) : 'no modal';
    }));
    await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).last().click().catch(() => p.keyboard.press('Escape'));
    await p.waitForTimeout(400);
  }
  // The `fw` export file through the header «İxrac».
  const dls = [];
  p.on('download', (d) => dls.push(d));
  await p.locator('button', { hasText: /^İxrac$/ }).first().click();
  await p.waitForTimeout(800);
  const go = p.locator('button', { hasText: /İxrac et|Yüklə|CSV/ }).last();
  if (await go.count()) { await go.click().catch(() => {}); await p.waitForTimeout(1200); }
  if (dls[0]) {
    const text = (await readDownload(dls[0])).toString('utf8');
    show('P4 fw export', { name: dls[0].suggestedFilename(), head: text.split(/\r?\n/)[0], rows: text.split(/\r?\n/).filter((l) => /11\.09\.2026|12\.09\.2026/.test(l)) });
  } else show('P4 fw export', 'no download');
} catch (error) {
  show('ERROR', String(error).slice(0, 300));
} finally {
  await browser.close();
  flush('proto-fw-detail.txt');
}
