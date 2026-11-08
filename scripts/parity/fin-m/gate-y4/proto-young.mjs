// Gate Y-4: the prototype's young kvartals (attention «Cavan kvartallar», P:12168, P:12190-12192) against the kvartal
// table rows, to show a young kvartal never reaches the table (so never carries the chip / note).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-y4/proto-young.mjs [width]
import { chromium, openProto, protoNav } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  p.on('dialog', (d) => d.dismiss());
  await protoNav(p, width, 'Maliyyə');
  await p.getByText('Maya', { exact: true }).last().click();
  await p.waitForTimeout(1000);
  await p.locator('button', { hasText: /Maya hesabında diqqət tələb edən/ }).click();
  await p.waitForTimeout(300);
  const young = p.locator('button', { hasText: /Cavan kvartallar:/ });
  await young.click();
  await p.waitForTimeout(300);
  show('young detail', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^Cavan kvartallar — SƏRMAYƏ/.test(e.innerText.trim()) && !e.querySelector('div')).map((e) => e.innerText.trim())));
  show('table rows', await p.evaluate(() => [...document.querySelectorAll('.agri-row')].filter((e) => e.offsetParent && getComputedStyle(e).display === 'grid' && /kvartal/.test(e.innerText) && /[▼▲]/.test(e.innerText)).map((e) => e.children[0].innerText.trim())));
} finally {
  await browser.close();
}
