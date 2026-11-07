// Gate A3-SZ S3 (round 1): keyboard entry in the window date inputs (no picker), on the prototype or the app.
// Types month «10» into «Yığım pəncərəsi — başlanğıc» of Fuji digit by digit, then reads the field, focus, row and toasts.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s3/typing.mjs [proto|app] [width]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const rowsOf = (p) =>
  p.locator(side === 'app' ? '[data-season-sort-row]' : '.agri-row').filter({ hasText: /davam edir|bitdi|pəncərə/ });
const fujiRow = async (p) => (await rowsOf(p).allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' | ')).find((t) => t.startsWith('Fuji'));
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('div, li, span')]
      .filter((e) => e.getClientRects().length && /^(Yığım pəncərəsi yeniləndi|Yadda saxlanıldı)$/.test(e.innerText.trim()) && e.children.length < 3)
      .map((e) => e.innerText.trim()),
  );
try {
  const p = await open(browser, side, width);
  const calls = [];
  p.on('request', (r) => { if (r.method() === 'PUT') calls.push(new URL(r.url()).pathname + ' ' + r.postData()); });
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  await rowsOf(p).filter({ hasText: 'Fuji' }).first().click();
  await p.waitForTimeout(500);
  const from = p.locator('input[type="date"]').first();
  const box = await from.boundingBox();
  // Click the month segment (first segment in en-US mm/dd/yyyy).
  await p.mouse.click(box.x + 16, box.y + box.height / 2);
  await p.waitForTimeout(200);
  await p.keyboard.type('1');
  await p.waitForTimeout(900);
  const mid = { value: await from.inputValue().catch(() => null), focus: await p.evaluate(() => document.activeElement?.tagName + ':' + (document.activeElement?.value ?? '')) };
  await p.keyboard.type('0');
  await p.waitForTimeout(1200);
  show('T1 after «1»', mid);
  show('T2 after «10»', {
    value: await p.locator('input[type="date"]').first().inputValue().catch(() => null),
    focus: await p.evaluate(() => document.activeElement?.tagName + ':' + (document.activeElement?.value ?? '')),
    row: await fujiRow(p),
    toasts: await toasts(p),
    puts: calls,
  });
} finally {
  await browser.close();
}
