// Gate F1 round 2 (app): list every payment entry button («Ödə», «Ödəniş al», «Ödə — qalıq …») on a finance tab with
// the text of the row / card it sits in, so the entry scripts can pick one.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-f1/r2/app-list.mjs <tab> [width] [email]
import { chromium, openApp } from '../../../a3-sz/gate-s1/lib.mjs';
import { show } from '../lib.mjs';

const tab = process.argv[2] ?? 'cash';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, email, `/finance?tab=${tab}`);
  await p.waitForTimeout(1500);
  show(
    `buttons ${tab} ${width} ${email}`,
    await p.evaluate(() =>
      [...document.querySelectorAll('main button')]
        .filter((b) => b.getClientRects().length && /^(Ödə|Ödəniş al)/.test(b.innerText.trim()))
        .map((b) => {
          let row = b.parentElement;
          while (row && row.innerText.trim() === b.innerText.trim()) row = row.parentElement;
          for (let i = 0; i < 2 && row && row.innerText.length < 40; i++) row = row.parentElement;
          return `${b.innerText.trim()} | aria=${b.getAttribute('aria-label')} | ${row?.innerText.replace(/\s+/g, ' ').slice(0, 140)}`;
        }),
    ),
  );
} finally {
  await browser.close();
}
