// Gate IM round 1: does the prototype's «Dövr kilidi» open-items line count an unpriced opening batch from the `anb`
// import (P:16125)? Lock dialog read before and after an import of «Anker;3,5» (no price) on Quba Bağı.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gate-im/proto-lock-count.mjs   (writes out/proto-lock-count.txt)
import { chromium, finFarm, modal, openFin } from '../fin-a/lib.mjs';
import { flush, show } from './lib.mjs';

const browser = await chromium.launch();
const p = await openFin(browser, 1280, { email: 'sahib@agroshefa.az', noNav: true });
const lockLine = async (date) => {
  await p.locator('.agri-nav', { hasText: 'Maliyyə' }).click();
  await p.waitForTimeout(900);
  await p.locator('div[title^="Dövr kilidi"]').click();
  await p.waitForTimeout(500);
  await p.locator('input[type="date"]').last().fill(date);
  await p.waitForTimeout(400);
  const m = await modal(p);
  await p.locator('button', { hasText: /^Bağla$|^İmtina$/ }).last().click().catch(() => p.keyboard.press('Escape'));
  await p.waitForTimeout(300);
  return m.text.filter((t) => /açıq işlər/.test(t));
};
try {
  await finFarm(p, 'Quba Bağı');
  show('P0 open items before (2026-10-31)', await lockLine('2026-10-31'));
  await p.locator('.agri-nav', { hasText: 'Materiallar' }).click();
  await p.waitForTimeout(900);
  await p.locator('button', { hasText: /^İmport$/ }).first().click();
  await p.waitForTimeout(500);
  await p.locator('textarea').last().fill('Material;Miqdar;Qiymət (₼/vahid);Qeyd\nAnker;3,5;;gate');
  await p.waitForTimeout(500);
  await p.locator('button', { hasText: /^Yaz — / }).first().click();
  await p.waitForTimeout(1000);
  show('P1 stored', await p.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userMaterials || []).filter((m) => m && m.imp).slice(-1)));
  show('P2 open items after (2026-10-31)', await lockLine('2026-10-31'));
} catch (error) {
  show('ERROR', String(error).slice(0, 300));
} finally {
  await browser.close();
  flush('proto-lock-count.txt');
}
