// Gate A3-SZ S3 (round 1), app: per role, who sees the panel, which sort rows open the modal, what the modal offers,
// and where «Maya izahatına bax ›» lands. Usage: node scripts/parity/a3-sz/gate-s3/roles.mjs [width]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const n of ['sahib', 'menecer', 'muhasib', 'aqronom', 'operator', 'baxis', 'yeni']) {
    const p = await open(browser, 'app', width, { email: `${n}@shoomla.az` });
    const manage = p.getByRole('button', { name: /İdarə et/ });
    const hasManage = await manage.count();
    const out = { url: new URL(p.url()).pathname, manage: hasManage };
    if (hasManage) {
      await manage.first().click();
      await p.waitForTimeout(700);
      const rows = p.locator('[data-season-sort-row]');
      out.rows = await rows.evaluateAll((els) =>
        els.map((e) => `${e.innerText.split('\n')[0]}${e.disabled ? ' [disabled]' : ''} ${getComputedStyle(e).cursor}`),
      );
      const first = rows.filter({ hasText: 'Fuji' }).first();
      if (await first.count()) {
        await first.click();
        await p.waitForTimeout(500);
        const d = p.getByRole('dialog');
        out.dialog = await d.count();
        if (out.dialog) {
          out.inputs = await d.locator('input').evaluateAll((els) => els.map((e) => `${e.value}${e.disabled ? ' disabled' : ''}`));
          out.buttons = await d.locator('button').allInnerTexts();
          await d.getByRole('button', { name: /Maya izahatına bax/ }).click();
          await p.waitForTimeout(1200);
          out.maya = {
            url: p.url().replace('http://localhost:5173', ''),
            text: (await p.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160),
          };
        }
      }
    }
    show(n, out);
    await p.context().close();
  }
} finally {
  await browser.close();
}
