// S3 B19a / B19b inventory drafts: how the app shows the entry detail «KİM» block, the below-norm / dose blocks and the
// journal chips today (MSW mock data). Opens the first completed lines of the journal (default range cleared) and reads
// the «KİM» cells and every warning block; counts the chips «norma altı» / «doza kənarı». Read-only: never saves.
// Usage: node scripts/parity/s3-b19/detail-app.mjs [width] [email]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/field-work', width, 900, email);
await p.goto('http://localhost:5173/field-work');
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1500);
const clear = p.getByRole('button', { name: 'Təmizlə' });
if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(1200); }
show('header buttons', await p.evaluate(() => [...document.querySelectorAll('main header button, main button')].filter((b) => b.offsetParent).slice(0, 6).map((b) => `${b.innerText.trim()}${b.disabled ? ' (disabled)' : ''}`)));
show('chips', await p.evaluate(() => [...document.querySelectorAll('main [title]')].filter((e) => /norma altı|doza kənarı/.test(e.innerText)).map((e) => `${e.innerText.trim()} :: ${e.title}`)));
const rows = p.locator('main tr, main article').filter({ hasText: /tamamlandı|yarımçıq|ləğv/ });
show('completed / partial / cancelled rows', await rows.count());
const n = Math.min(4, await rows.count());
for (let i = 0; i < n; i += 1) {
  const r = rows.nth(i);
  await r.locator('button[title="Ətraflı bax"], button[aria-label="Ətraflı bax"]').first().click();
  await p.waitForTimeout(900);
  const dlg = p.getByRole('dialog').first();
  show(`D${i}`, await dlg.evaluate((d) => {
    const head = [...d.querySelectorAll('p')].find((x) => /^KİM/.test(x.innerText.trim()));
    const grid = head?.nextElementSibling;
    return {
      title: d.querySelector('h2')?.innerText.replace(/\n+/g, ' | '),
      kimHead: head?.innerText.trim(),
      kim: grid ? [...grid.children].map((c) => c.innerText.replace(/\n+/g, ' | ')) : null,
      warn: [...d.querySelectorAll('div, p')].filter((x) => /NƏTİCƏ NORMADAN|Doza kənarı|Səbəb:/.test(x.innerText) && x.children.length < 4).map((x) => x.innerText.replace(/\n+/g, ' | ')).slice(0, 3),
    };
  }));
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await p.waitForTimeout(400);
}
await browser.close();
