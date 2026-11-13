// S3 B7 gate round 1, prototype side: what the archived-season Maya view does outside the chip (Əkmələr › Sezonlar
// block figures, attention list, Xərc-izahat summary), a Baxış login, double clicks and the 390 layout.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b7/gate-proto.mjs [width] [panel|baxis|dbl|all]
import { chromium, openFin, finTab, finFarm, show, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();

const headLines = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('.agri-view > div')].find((e) => e.offsetParent && /Maya dəyəri — canlı/.test(e.innerText));
    return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 12) : null;
  });
const explainHead = (p) =>
  p.evaluate(() => {
    const all = [...document.querySelectorAll('div, span')].filter((e) => e.offsetParent && /qeyd · \d+ bölgü sətri|bölgü sətri · cəmi/.test(e.innerText) && e.innerText.length < 200);
    return all.at(-1)?.innerText.replace(/\s+/g, ' ') ?? null;
  });
const attention = async (p) => {
  const head = p.locator('button').filter({ hasText: /Maya hesabında diqqət tələb edən/ }).first();
  if (!(await head.count())) return null;
  const txt = (await head.innerText()).replace(/\s+/g, ' ');
  if (/Göstər/.test(txt)) { await head.click(); await p.waitForTimeout(400); }
  return p.evaluate(() => {
    const h = [...document.querySelectorAll('button')].find((b) => /Maya hesabında diqqət tələb edən/.test(b.innerText));
    return h?.parentElement?.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
  });
};
const seasonBlocks = (p) =>
  p.evaluate(() => {
    const box = document.querySelector('[data-screen-label="Sezonlar"]');
    if (!box) return null;
    return [...box.children].slice(1).map((b) => b.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 18).join(' | '));
  });
async function toPlantings(p) {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Əkmələr' }).first().click();
  await p.waitForTimeout(900);
  const idare = p.getByRole('button', { name: 'İdarə et ›' });
  if (await idare.count()) { await idare.first().click(); await p.waitForTimeout(600); }
}
async function openArchive(p, label) {
  const arch = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ });
  for (let a = 0; a < (await arch.count()); a++) { await arch.nth(a).click(); await p.waitForTimeout(300); }
  return p.getByRole('button', { name: 'Mayaya bax' });
}

try {
  if (on('panel')) {
    const p = await openFin(browser, width, { tab: 'Maya', farm: 'QA-SEZON' });
    show('P0 head', await headLines(p));
    show('P0 attention', await attention(p));
    show('P0 explain', await explainHead(p));
    await toPlantings(p);
    show('P1 blocks before', await seasonBlocks(p));
    const views = await openArchive(p);
    show('P1 Mayaya bax count', await views.count());
    await views.first().click();
    await p.waitForTimeout(1000);
    show('P2 head', await headLines(p));
    show('P2 attention', await attention(p));
    show('P2 explain', await explainHead(p));
    await toPlantings(p);
    show('P3 blocks while viewing', await seasonBlocks(p));
    // The close dialog while the view is on (P:14477 `_gate` reads viewIsOpen).
    const close = p.getByRole('button', { name: 'Sezonu bağla' });
    const n = await close.count();
    for (let i = 0; i < n; i++) {
      const block = await close.nth(i).evaluate((b) => b.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 60));
      if (!/Gilas/.test(block)) continue;
      await close.nth(i).click();
      await p.waitForTimeout(500);
      show('P4 close dialog while viewing', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /sezonu bağla/.test(e.innerText)).at(-1)?.innerText.split('\n').filter(Boolean).slice(0, 14)));
      await p.getByRole('button', { name: 'Ləğv' }).first().click();
      break;
    }
    await p.context().close();
  }

  if (on('closeview')) {
    // QA-SEZON Alma split into a closed season (to 30.06) and an open one (as proto.mjs «two»); the close dialog of the
    // open Alma season without and with the Alma archive view on (P:14434-14436, P:14477).
    const p = await openFin(browser, width, {
      tab: 'Maya',
      farm: 'QA-SEZON',
      mutate: (u) => {
        const alma = u.userSeasons['uf1792578915586|Alma'];
        const open = alma[0];
        alma.splice(0, 1,
          { id: 'sz-b7-closed', start: '2026-01-01', end: '2026-06-30', status: 'closed', closedBy: 'B7', closedAt: '01.07.2026 10:00', closeReason: 'b7', sortDone: {} },
          { ...open, start: '2026-07-01' });
      },
    });
    const dialog = async (tag) => {
      const close = p.getByRole('button', { name: 'Sezonu bağla' });
      for (let i = 0; i < (await close.count()); i++) {
        const block = await close.nth(i).evaluate((b) => b.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 120));
        if (!/QA-SEZON · Alma/.test(block)) continue;
        show(`${tag} block`, block);
        await close.nth(i).click();
        await p.waitForTimeout(500);
        show(`${tag} close dialog`, await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /sezonu bağla/.test(e.innerText)).at(-1)?.innerText.split('\n').filter(Boolean).slice(0, 14)));
        await p.getByRole('button', { name: 'Ləğv' }).first().click();
        await p.waitForTimeout(300);
        return;
      }
    };
    await toPlantings(p);
    await dialog('V0 no view');
    const views = await openArchive(p);
    for (let i = 0; i < (await views.count()); i++) {
      const row = await views.nth(i).evaluate((b) => b.parentElement.innerText.replace(/\s+/g, ' '));
      if (/30\.06\.2026/.test(row)) { await views.nth(i).click(); break; }
    }
    await p.waitForTimeout(1000);
    show('V1 head', await headLines(p));
    await toPlantings(p);
    await dialog('V2 Alma view on');
    await p.context().close();
  }

  if (on('baxis')) {
    const p = await openFin(browser, width, { email: LOGINS.baxis, tab: 'Maya' });
    show('B0 head', await headLines(p));
    await toPlantings(p);
    const views = await openArchive(p);
    show('B1 Mayaya bax count', await views.count());
    if (await views.count()) {
      await views.first().click();
      await p.waitForTimeout(1000);
      show('B2 head', await headLines(p));
      const back = p.getByRole('button', { name: 'Cari sezona qayıt' });
      if (await back.count()) { await back.first().click(); await p.waitForTimeout(600); show('B3 after back', await headLines(p)); }
    }
    await p.context().close();
  }

  if (on('dbl')) {
    const p = await openFin(browser, width, { tab: 'Maya', farm: 'QA-SEZON' });
    await toPlantings(p);
    const views = await openArchive(p);
    await views.first().dblclick();
    await p.waitForTimeout(1000);
    show('D1 after dblclick Mayaya bax', await headLines(p));
    await p.getByRole('button', { name: 'Cari sezona qayıt' }).first().dblclick().catch((e) => show('D2 err', String(e).slice(0, 80)));
    await p.waitForTimeout(700);
    show('D2 after dblclick back', await headLines(p));
    await p.context().close();
  }
} finally {
  await browser.close();
}
