// S3 B7 gate round 2, prototype side.
// Part sezon: Quba Bağı Alma gets a closed 2025 season before its open one (owner data has none); the whole Əkmələr ›
// Sezonlar block (head, sort rows with the status column, «Kvartallar» summary and rows, the sort modal of every sort)
// without and with «Mayaya bax» on that 2025 season (P:14422-14475, P:14482-14483).
// Part arch: QA-SEZON Maya kvartal rows; its «1-ci kvartal» (Albalı) is archived on 21.10.2026 in the owner data
// (`userKvArchive`), so it shows whether an archived kvartal stays on the Maya (P:7884, P:12106, P:12165).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b7/gate-r2-proto.mjs [width] [sezon|arch]
import { chromium, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'sezon';
const browser = await chromium.launch();

const block = (p, label) =>
  p.evaluate((label) => {
    const box = document.querySelector('[data-screen-label="Sezonlar"]');
    if (!box) return null;
    const b = [...box.children].find((x) => x.innerText.includes(label));
    return b ? b.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null;
  }, label);
async function toPlantings(p) {
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Əkmələr' }).first().click();
  await p.waitForTimeout(900);
  const idare = p.getByRole('button', { name: 'İdarə et ›' });
  if (await idare.count()) { await idare.first().click(); await p.waitForTimeout(600); }
}
async function openKv(p) {
  const kv = p.locator('button').filter({ hasText: /^Kvartallar \(\d+\)/ });
  for (let i = 0; i < (await kv.count()); i++) { await kv.nth(i).click(); await p.waitForTimeout(250); }
}
async function modals(p, label) {
  const out = [];
  const rows = p.locator('[data-screen-label="Sezonlar"] .agri-row');
  for (let i = 0; i < (await rows.count()); i++) {
    const inBlock = await rows.nth(i).evaluate((r, label) => r.parentElement.innerText.includes(label), label);
    if (!inBlock) continue;
    await rows.nth(i).click();
    await p.waitForTimeout(350);
    out.push(await p.evaluate(() => {
      const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /Yığım pəncərəsi/.test(e.innerText)).at(-1);
      return ov ? ov.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 4).join(' / ') : null;
    }));
    await p.getByRole('button', { name: 'Bağla' }).last().click().catch(() => p.keyboard.press('Escape'));
    await p.waitForTimeout(250);
  }
  return out;
}

try {
  if (part === 'sezon') {
    const p = await openFin(browser, width, {
      tab: 'Maya',
      farm: 'Quba Bağı',
      mutate: (u) => {
        u.userSeasons['f1|Alma'].unshift({ id: 'sz-r2-2025', start: '2025-01-01', end: '2025-12-31', status: 'closed', closedBy: 'R2', closedAt: '01.01.2026 10:00', closeReason: 'r2', sortDone: {} });
      },
    });
    await toPlantings(p);
    await openKv(p);
    show('Q1 Quba Alma block, no view', await block(p, 'Quba Bağı · Alma'));
    show('Q1 modals, no view', await modals(p, 'Quba Bağı · Alma'));
    const arch = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ });
    for (let a = 0; a < (await arch.count()); a++) { await arch.nth(a).click(); await p.waitForTimeout(300); }
    const views = p.getByRole('button', { name: 'Mayaya bax' });
    for (let i = 0; i < (await views.count()); i++) {
      const row = await views.nth(i).evaluate((b) => b.parentElement.innerText.replace(/\s+/g, ' '));
      if (/31\.12\.2025/.test(row)) { await views.nth(i).click(); break; }
    }
    await p.waitForTimeout(1000);
    await toPlantings(p);
    await openKv(p);
    show('Q2 Quba Alma block, 2025 view on', await block(p, 'Quba Bağı · Alma'));
    show('Q2 modals, 2025 view on', await modals(p, 'Quba Bağı · Alma'));
    await p.context().close();
  }
  if (part === 'arch') {
    const p = await openFin(browser, width, { tab: 'Maya', farm: 'QA-SEZON' });
    show('R1 QA-SEZON Maya kvartal rows', await p.evaluate(() =>
      [...document.querySelectorAll('.agri-view *')].filter((e) => e.offsetParent && /kvartal/.test(e.innerText) && /₼/.test(e.innerText) && e.innerText.length < 160 && e.children.length > 2 && getComputedStyle(e).display === 'grid').map((e) => e.innerText.replace(/\s+/g, ' '))));
    await p.context().close();
  }
} finally {
  await browser.close();
}
