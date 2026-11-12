// S3 B11e2b gate G-7: at 390 in «Bütün bağlar» the block head sits 2 px higher in the app. Prints the y / height of
// every visible text line above the block (header, segment, intro) on one side, to find where the 2 px come from.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b11/r1-kocur-allfarms-y.mjs proto|app [width]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 390);
const browser = await chromium.launch();
const lines = (p) =>
  p.evaluate(() => {
    const head = [...document.querySelectorAll('div, h2')].find((e) => e.innerText?.trim().startsWith('Bağlararası köçürmə') && e.getBoundingClientRect().height < 80 && e.getBoundingClientRect().height > 20);
    const limit = head ? head.getBoundingClientRect().y : 9999;
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const n = walker.currentNode;
      const text = n.textContent.trim();
      if (!text) continue;
      const r = n.parentElement.getBoundingClientRect();
      if (r.height === 0 || r.y >= limit || r.y < 0) continue;
      const s = getComputedStyle(n.parentElement);
      if (s.visibility === 'hidden' || n.parentElement.closest('[aria-hidden="true"]')) continue;
      out.push(`${Math.round(r.y)} h${Math.round(r.height)} ${s.fontSize} «${text.slice(0, 40)}»`);
    }
    return { head: Math.round(limit), lines: out };
  });
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await p.waitForTimeout(600);
    await p.locator('button:visible').first().click();
    await p.waitForTimeout(400);
    await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı)$/ }) }).first().click();
    await p.waitForTimeout(300);
    await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: /^Bütün bağlar$/ }) }).first().dispatchEvent('click');
    await p.waitForTimeout(700);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  } else {
    p = await openApp(browser, '/materials', width);
    await p.getByText('Anbarda', { exact: true }).first().waitFor();
    await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await p.waitForTimeout(800);
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await p.waitForTimeout(900);
  }
  console.log(JSON.stringify(await lines(p), null, 1));
} finally {
  await browser.close();
}
