// Gate FW-04, app side (MSW mock): the detail «İŞƏ GÖRƏ ÖDƏNİŞ» block of Sİ-015 pending, then completed through
// «Tamamla» in crew mode (rows typed in the complete dialog, optional hand tree count) or «Hər işçiyə ayrıca».
// Usage: node scripts/parity/a3-fw/gate-piece/app.mjs [width] [pending|crew|crewManual|each|eachDup] [email] [viewerEmail]
//   viewerEmail: after completing as `email`, log out and open the same detail as another role (same tab, mock db kept).
import { chromium } from '@playwright/test';
import { readBlock, readCard, brief, show } from './measure.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'pending';
const email = process.argv[4] ?? 'sahib@shoomla.az';
const viewer = process.argv[5];
const APP = 'http://localhost:5173';

async function login(p, who) {
  await p.goto(`${APP}/field-work`);
  await p.getByLabel('E-poçt').fill(who);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(800);
  if (!p.url().includes('/field-work')) await p.goto(`${APP}/field-work`);
  await p.waitForTimeout(800);
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(600);
}
async function detail(p, tag) {
  console.log(`-- open detail ${tag}`);
  await p.getByText('Sİ-015', { exact: true }).first().click();
  await p.waitForTimeout(700);
  const b = await readBlock(p);
  const c = await readCard(p);
  show(`${tag} brief`, brief(b));
  show(`${tag} card`, c && { w: c.w, h: c.h, pad: c.pad, border: c.border, headBottom: c.headBottom, overflowX: c.scrollW > c.clientW });
  if (b) show(`${tag} block`, { head: b.head, box: b.box, grid: b.grid, cell0: b.cells[0], cells: b.cells.map((x) => x.box.h), bar: b.bar, split: b.split, fin: b.fin, next: b.next });
  if (b && c) show(`${tag} gap header→block head`, b.head.y - c.headBottom);
  show(`${tag} text`, c?.text);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
}

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await ctx.newPage();
  p.on('console', async (m) => { if (m.type() !== 'error') return; const a = await Promise.all(m.args().slice(1, 3).map((x) => x.jsonValue().catch(() => '?'))); console.log(`console error: ${m.text().slice(0, 80)} args ${JSON.stringify(a).slice(0, 160)}`); });
  await login(p, email);
  await detail(p, `${mode} before`);
  if (mode !== 'pending') {
    await p.locator('tr', { hasText: 'Sİ-015' }).first().getByRole('button', { name: 'Tamamla' }).click();
    await p.waitForTimeout(900);
    const d = p.getByRole('dialog').last();
    await d.getByPlaceholder('məs. 250').fill('3');
    await d.locator('#work-complete-piece-rows').fill('1-3');
    await p.waitForTimeout(500);
    if (mode === 'crewManual') await d.locator('#work-complete-trees').fill('100');
    if (mode.startsWith('each')) {
      await d.getByRole('button', { name: 'Hər işçiyə ayrıca', exact: true }).click();
      await p.waitForTimeout(300);
      const names = d.getByPlaceholder('işçinin adı');
      while ((await names.count()) < 2) {
        await d.getByRole('button', { name: '+ işçi əlavə et' }).click();
        await p.waitForTimeout(200);
      }
      await names.nth(0).fill('Rauf Hüseynov');
      await names.nth(1).fill(mode === 'eachDup' ? 'Rauf Hüseynov' : 'Elşən Quliyev');
      await d.getByLabel('Miqdar').nth(0).fill('1200');
      await d.getByLabel('Miqdar').nth(1).fill('7.5');
    }
    await p.waitForTimeout(500);
    // Below-norm reason and the two persons the wage needs (Tapşırıq verən, Ödəyən).
    const why = d.getByPlaceholder(/^Səbəb \* — məs\. yağış/);
    if (await why.count()) await why.fill('Gate yoxlaması');
    const persons = d.getByPlaceholder('işçi axtar…');
    for (let i = 0; i < (await persons.count()); i++) {
      await persons.nth(i).click();
      await p.waitForTimeout(300);
      await p.getByRole('option').first().click();
      await p.waitForTimeout(300);
    }
    show('complete dialog piece lines', (await d.innerText()).split('\n').filter((x) => /ağac|₼|Cəmi|cərgə/.test(x)).slice(0, 14));
    await d.getByRole('button', { name: 'İşi tamamla' }).click();
    await p.waitForTimeout(1500);
    if (await p.getByRole('dialog').count()) {
      show('still open', (await p.getByRole('dialog').last().innerText()).split('\n').filter((x) => /məcburi|seçin|olmalı|xəta|yazın/i.test(x)).slice(0, 10));
      await p.keyboard.press('Escape');
    }
    await detail(p, `${mode} after`);
    if (viewer) {
      // Log out through the session cookie and log in as the viewer in the same tab: the mock db lives in the page.
      await p.evaluate(() => sessionStorage.clear());
      await p.goto(`${APP}/field-work`);
      await p.waitForTimeout(500);
      show('viewer note', 'reload resets the mock db; viewer sees the seed state');
      await login(p, viewer);
      await detail(p, `${mode} viewer ${viewer}`);
    }
  }
} finally {
  await browser.close();
}
