// S3 FW-19 (owner answer docs/OWNER_QUESTIONS_2026-11-03.md:443): the app «Sahə işləri» for the view roles and the
// Operator (MSW mock data): nav, header buttons, read-only banner, tab segment, journal lines, row controls with their
// boxes, the entry detail of the first pending row, the cancel dialog (opened, never confirmed), the attendance tab
// (lines and buttons), the requests that fail. Read-only: never saves.
// Usage: node scripts/parity/s3-fw19/roles-app.mjs [width] [emails ...]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = process.argv.slice(3).length
  ? process.argv.slice(3)
  : ['aqronom@shoomla.az', 'baxis@shoomla.az', 'operator@shoomla.az', 'sahib@shoomla.az'];
const browser = await chromium.launch();

const box = (r) => `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
const mainLines = (p) =>
  p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const controls = (p, scope = 'main') =>
  p.evaluate(
    (sel) =>
      [...document.querySelectorAll(`${sel} button, ${sel} a`)]
        .filter((b) => b.offsetParent)
        .map((b) => {
          const r = b.getBoundingClientRect();
          const name = (b.innerText.trim() || b.title || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 50);
          const flags = [b.disabled && 'disabled', b.getAttribute('aria-disabled') === 'true' && 'aria-disabled', b.getAttribute('aria-pressed') === 'true' && 'pressed'].filter(Boolean).join(',');
          return `«${name}» ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}${flags ? ' ' + flags : ''}`;
        }),
    scope,
  );

try {
  for (const email of emails) {
    const failed = [];
    const p = await openApp(browser, '/field-work', width, 900, email);
    p.on('response', (r) => {
      if (r.url().includes('/v1/') && r.status() >= 400) failed.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
    });
    const log = [];
    const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
    try {
      await p.goto('http://localhost:5173/field-work');
      await p.waitForLoadState('networkidle');
      await p.waitForTimeout(2500);
      say('N0 url', new URL(p.url()).pathname);
      say('N1 nav', await p.evaluate(() => [...document.querySelectorAll('nav a')].filter((a) => a.offsetParent).map((a) => a.innerText.trim()).filter(Boolean)));
      const banner = p.getByText(/^Bu modulda rolunuz yalnız baxışdır/).first();
      say('J1 banner', (await banner.count()) ? box(await banner.boundingBox()) : 'none');
      say('J2 lines', (await mainLines(p)).slice(0, 45).join(' | '));
      say('J3 controls', await controls(p));
      const pendingRow = p.locator('main [role=row], main tr, main article').filter({ hasText: 'gözləyir' }).first();
      say('J4 pending row controls', (await pendingRow.count()) ? await pendingRow.evaluate((row) => [...row.querySelectorAll('button')].map((b) => (b.innerText.trim() || b.title || b.getAttribute('aria-label') || '').slice(0, 50))) : 'no pending row');
      // Entry detail of the first pending row (the eye).
      const eye = pendingRow.locator('button[title="Ətraflı bax"], button[aria-label="Ətraflı bax"]').first();
      if (await eye.count()) {
        await eye.click();
        await p.waitForTimeout(1200);
        const dlg = p.getByRole('dialog').first();
        say('D1 detail box', (await dlg.count()) ? box(await dlg.boundingBox()) : 'no dialog');
        say('D2 detail lines', (await dlg.innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40).join(' | '));
        say('D3 detail controls', await controls(p, '[role=dialog]'));
        await p.keyboard.press('Escape');
        await p.waitForTimeout(400);
        const still = await p.getByRole('dialog').count();
        if (still) {
          await p.getByRole('dialog').getByRole('button', { name: /Bağla/ }).first().click().catch(() => {});
          await p.waitForTimeout(400);
        }
      }
      // Cancel dialog of the first pending row, opened only.
      const x = pendingRow.locator('button[title^="Səhər planını"], button[aria-label^="Səhər planını"]').first();
      if (await x.count()) {
        await x.click();
        await p.waitForTimeout(800);
        const dlg = p.getByRole('dialog').first();
        say('C1 cancel box', (await dlg.count()) ? box(await dlg.boundingBox()) : 'no dialog');
        say('C2 cancel lines', (await dlg.innerText()).split('\n').map((t) => t.trim()).filter(Boolean).join(' | '));
        say('C3 cancel controls', await controls(p, '[role=dialog]'));
        await p.getByRole('dialog').getByRole('button', { name: /İmtina/ }).first().click().catch(() => {});
        await p.waitForTimeout(400);
      } else say('C0 cancel', 'no cancel button on the pending row');
      // Attendance tab.
      const tab = p.getByRole('button', { name: 'Davamiyyət tabeli' }).first();
      if ((await tab.count()) && (await tab.isEnabled())) {
        await tab.click();
        await p.waitForLoadState('networkidle');
        await p.waitForTimeout(1500);
        say('A1 lines', (await mainLines(p)).slice(0, 40).join(' | '));
        say('A2 controls', await controls(p));
        await p.getByRole('button', { name: 'Jurnal' }).first().click();
      } else say('A0 attendance tab', (await tab.count()) ? 'disabled' : 'none');
      say('S1 scroll', await p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth}`));
      say('F1 failed requests', failed);
    } catch (e) {
      say('ERR', e.message.slice(0, 300));
    } finally {
      await p.context().close();
    }
    console.log(`== ${email} ${width}`);
    for (const l of log) console.log('  ' + l);
  }
} finally {
  await browser.close();
}
