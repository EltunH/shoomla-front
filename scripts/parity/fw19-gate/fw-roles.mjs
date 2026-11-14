// Gate FW-19 group: «Sahə işləri» per role in the app (MSW mock). Landing, nav, banner, header, journal money, row
// controls by status, row click, detail (Escape / outside click / «Bağla»), the cancel dialog edge set (Operator:
// empty, « ab », «abc», Enter, Escape, outside click, double click with a request count, the row after the cancel),
// the attendance tab (today card, write buttons, month input, ₼ in the sheet, staff modal Escape / outside, month
// change), page scroll, failed requests. Writes happen only in the page's own MSW memory (a reload forgets them).
// Usage: node scripts/parity/fw19-gate/fw-roles.mjs <width> <email> [email ...]
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = process.argv.slice(3);
const browser = await chromium.launch();
const box = (r) => (r ? `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` : 'none');
const lines = (p, sel = 'main') =>
  p.evaluate((s) => (document.querySelector(s)?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean), sel);
const money = (p, sel = 'main') =>
  p.evaluate((s) => ((document.querySelector(s)?.innerText ?? '').match(/[\d.,  ]+₼/g) ?? []).slice(0, 8), sel);
const names = (loc) =>
  loc.evaluateAll((els) =>
    els.filter((b) => b.offsetParent).map((b) => (b.innerText.trim() || b.title || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40)),
  );

try {
  for (const email of emails) {
    const log = [];
    const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const p = await context.newPage();
    const failed = [];
    const posts = [];
    p.on('response', (r) => {
      if (r.url().includes('/v1/') && r.status() >= 400) failed.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
    });
    p.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/v1/work-entries/')) posts.push(new URL(r.url()).pathname);
    });
    try {
      await p.goto(APP_URL + '/');
      await p.getByLabel('E-poçt').fill(email);
      await p.getByLabel('Parol').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForLoadState('networkidle');
      await p.waitForTimeout(3000);
      say('L1 landing', new URL(p.url()).pathname);
      say('L2 nav', await p.evaluate(() => [...document.querySelectorAll('nav a')].filter((a) => a.offsetParent).map((a) => a.innerText.trim()).filter(Boolean)));
      const toasts = [];
      p.on('console', () => {});
      await p.goto(APP_URL + '/field-work');
      await p.waitForLoadState('networkidle');
      await p.waitForTimeout(2500);
      say('L3 /field-work url', new URL(p.url()).pathname);
      say('L4 toasts', await p.evaluate(() => [...document.querySelectorAll('[role=status],[role=alert]')].map((t) => t.innerText.trim()).filter(Boolean)));
      if (!new URL(p.url()).pathname.startsWith('/field-work')) {
        console.log(`== ${email} ${width}`);
        for (const l of log) console.log('  ' + l);
        await context.close();
        continue;
      }
      const banner = p.getByText(/^Bu modulda rolunuz yalnız baxışdır/).first();
      say('J1 banner', (await banner.count()) ? box(await banner.boundingBox()) : 'none');
      say('J2 head buttons', await p.locator('main button').filter({ hasText: /^(İmport|İxrac|Yeni iş qeydi)$/ }).evaluateAll((els) => els.filter((b) => b.offsetParent).map((b) => `${b.innerText.trim()}${b.disabled || b.getAttribute('aria-disabled') === 'true' ? ' (disabled)' : ''}`)));
      say('J3 journal ₼', await money(p));
      // Rows by status: the table rows (desktop) or cards (phone).
      const rows = p.locator('main tbody tr, main article, main li');
      const statusSets = await rows.evaluateAll((els) =>
        els
          .filter((e) => e.offsetParent && e.querySelector('button'))
          .slice(0, 40)
          .map((e) => {
            const txt = e.innerText;
            const st = /ləğv/i.test(txt) && !/Səhər planını/.test(txt) ? 'ləğv' : /gözləyir/i.test(txt) ? 'gözləyir' : /tamamlandı/i.test(txt) ? 'tamamlandı' : /yarımçıq/i.test(txt) ? 'yarımçıq' : '?';
            const btns = [...e.querySelectorAll('button')].map((b) => (b.innerText.trim() || b.title || b.getAttribute('aria-label') || '').slice(0, 14));
            return `${st}: ${btns.join(',')}`;
          }),
      );
      say('J4 controls by status', [...new Set(statusSets)]);
      const pendingRow = rows.filter({ hasText: 'gözləyir' }).first();
      // Row click (not on a button) opens the detail.
      if (await pendingRow.count()) {
        const target = pendingRow.locator('td, div').first();
        await target.click({ position: { x: 5, y: 5 } });
        await p.waitForTimeout(900);
        let dlg = p.getByRole('dialog');
        say('D1 row click detail', (await dlg.count()) ? box(await dlg.first().boundingBox()) : 'no dialog');
        if (await dlg.count()) {
          say('D2 detail ₼', await money(p, '[role=dialog]'));
          say('D3 detail buttons', await names(p.getByRole('dialog').getByRole('button')));
          await p.keyboard.press('Escape');
          await p.waitForTimeout(400);
          say('D4 after Escape', (await p.getByRole('dialog').count()) ? 'open' : 'closed');
          if (!(await p.getByRole('dialog').count())) {
            await target.click({ position: { x: 5, y: 5 } });
            await p.waitForTimeout(900);
          }
          if (await p.getByRole('dialog').count()) {
            await p.mouse.click(8, 8);
            await p.waitForTimeout(400);
            say('D5 after outside click', (await p.getByRole('dialog').count()) ? 'open' : 'closed');
          }
          if (await p.getByRole('dialog').count()) {
            await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).first().click();
            await p.waitForTimeout(400);
            say('D6 after «Bağla»', (await p.getByRole('dialog').count()) ? 'open' : 'closed');
          }
        }
      }
      // Completed row detail (water / PHI writes absent for a view role).
      const doneRow = rows.filter({ hasText: /tamamlandı/i }).first();
      if (await doneRow.count()) {
        await doneRow.getByRole('button', { name: 'Ətraflı bax' }).first().click().catch(() => {});
        await p.waitForTimeout(900);
        if (await p.getByRole('dialog').count()) {
          say('D7 completed detail buttons', await names(p.getByRole('dialog').getByRole('button')));
          say('D8 completed detail ₼', await money(p, '[role=dialog]'));
          await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).first().click();
          await p.waitForTimeout(400);
        }
      }
      // Cancel dialog edge set (only where the ✕ is offered).
      const x = rows.filter({ hasText: 'gözləyir' }).locator('button[title^="Səhər planını"], button[aria-label^="Səhər planını"]').first();
      if (await x.count()) {
        const rowText = (((await x.getAttribute('aria-label')) ?? '').match(/[A-ZƏİ]+-\d+/) ?? [''])[0];
        await x.click();
        await p.waitForTimeout(600);
        const dlg = p.getByRole('dialog');
        const submit = dlg.getByRole('button', { name: 'Ləğv et' });
        const reason = dlg.getByRole('textbox');
        say('C1 dialog', box(await dlg.boundingBox()));
        say('C2 empty: submit disabled', await submit.isDisabled());
        await reason.fill(' ab ');
        say('C3 « ab »: submit disabled', await submit.isDisabled());
        await reason.press('Enter');
        await p.waitForTimeout(300);
        say('C4 « ab » + Enter: posts / dialog', `${posts.length} / ${(await dlg.count()) ? 'open' : 'closed'}`);
        await submit.hover({ force: true });
        say('C5 disabled hover cursor', await submit.evaluate((b) => getComputedStyle(b).cursor));
        await p.keyboard.press('Escape');
        await p.waitForTimeout(400);
        say('C6 Escape', (await dlg.count()) ? 'open' : 'closed');
        await x.click();
        await p.waitForTimeout(500);
        say('C7 reopened reason', JSON.stringify(await p.getByRole('dialog').getByRole('textbox').inputValue()));
        await p.mouse.click(8, 8);
        await p.waitForTimeout(400);
        say('C8 outside click', (await p.getByRole('dialog').count()) ? 'open' : 'closed');
        await x.click();
        await p.waitForTimeout(500);
        await p.getByRole('dialog').getByRole('textbox').fill('  abc ');
        const sub2 = p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' });
        say('C9 «abc»: submit disabled', await sub2.isDisabled());
        const before = posts.length;
        await sub2.dblclick();
        await p.waitForTimeout(1500);
        say('C10 dblclick: cancel posts', `${posts.length - before} (${posts.slice(before).join(', ')})`);
        say('C11 after: dialog / toasts', `${(await p.getByRole('dialog').count()) ? 'open' : 'closed'} / ${JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('[role=status],[role=alert]')].map((t) => t.getAttribute('role') + ':' + t.innerText.trim()).filter((s) => s.length > 7)))}`);
        say('C12a cancelled doc', rowText); const after = rows.filter({ hasText: rowText }).first();
        if (await after.count()) {
          say('C12 row after', `${(await after.innerText()).replace(/\s+/g, ' ').slice(0, 160)} | opacity ${await after.evaluate((e) => getComputedStyle(e).opacity)} | buttons ${JSON.stringify(await names(after.getByRole('button')))}`);
        }
      } else say('C0 cancel', 'no ✕ on the pending row');
      // Attendance tab.
      const tab = p.getByRole('button', { name: 'Davamiyyət tabeli' }).first();
      say('A0 tab', `${await tab.isEnabled()} ${box(await tab.boundingBox())}`);
      await tab.click();
      await p.waitForLoadState('networkidle');
      await p.waitForTimeout(1800);
      say('A1 tab pressed', await tab.getAttribute('aria-pressed'));
      say('A2 lines', (await lines(p)).slice(6, 30).join(' | '));
      say('A3 buttons', await names(p.locator('main button')));
      say('A4 sheet ₼', await money(p));
      const month = p.locator('#attendance-month');
      say('A5 month input', (await month.count()) ? `${await month.inputValue()} ${box(await month.boundingBox())}` : 'none');
      const staff = p.locator('main button[title]').filter({ hasText: /iş günü|gün/ }).first();
      if (await staff.count()) {
        say('A6 staff row', box(await staff.boundingBox()));
        await staff.click();
        await p.waitForTimeout(700);
        say('A7 staff modal', (await p.getByRole('dialog').count()) ? `${box(await p.getByRole('dialog').boundingBox())} ₼ ${JSON.stringify(await money(p, '[role=dialog]'))}` : 'none');
        await p.keyboard.press('Escape');
        await p.waitForTimeout(400);
        say('A8 staff modal Escape', (await p.getByRole('dialog').count()) ? 'open' : 'closed');
        if (await p.getByRole('dialog').count()) {
          await p.mouse.click(8, 8);
          await p.waitForTimeout(400);
          say('A9 staff modal outside', (await p.getByRole('dialog').count()) ? 'open' : 'closed');
          if (await p.getByRole('dialog').count()) await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
        }
      } else say('A6 staff row', 'none');
      if (await month.count()) {
        await month.fill('2026-10');
        await p.waitForLoadState('networkidle');
        await p.waitForTimeout(1200);
        say('A10 month 2026-10', `${await month.inputValue()} | ${(await lines(p)).slice(14, 30).join(' | ')} | ₼ ${JSON.stringify(await money(p))}`);
      }
      say('S1 scroll', await p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth}`));
      say('F1 failed requests', failed);
    } catch (e) {
      say('ERR', e.message.slice(0, 400));
    } finally {
      await context.close();
    }
    console.log(`== ${email} ${width}`);
    for (const l of log) console.log('  ' + l);
  }
} finally {
  await browser.close();
}
