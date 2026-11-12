// S3 B12a gate, prototype: does the fruit group summary follow the terminology (I-9, B-11)? Quba Bağı, read the group
// summaries, click the TERMİNOLOGİYA level-2 toggle (Kvartal -> Parsel; a write to this throw-away browser context's
// localStorage only), read them again, toggle back.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate-term-proto.mjs [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const sums = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('span.tnum')]
      .filter((e) => e.offsetParent !== null && / · .* ha · /.test(e.textContent))
      .map((e) => e.textContent.trim()),
  );
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText('Quba Bağı', { exact: true }).first().click();
  await p.waitForTimeout(900);
  show('before', await sums(p));
  const toggle = p.locator('button[title="Bölgənizdə fərqli deyilirsə — dəyişin"]').first();
  show('toggle label', await toggle.innerText());
  await toggle.click();
  await p.waitForTimeout(900);
  show('toggle label after', await toggle.innerText());
  show('after', await sums(p));
  await toggle.click();
  await p.waitForTimeout(600);
} finally {
  await browser.close();
}
