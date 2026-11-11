// Gate S3 B11b round 2 (G-9): where the header divider of «{type} — harada nə qədər» sits relative to the title, the sum
// line and the first row, on both sides at 1280 (first type row of Quba Bağı).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-balance-r2-dividers.mjs [proto|app]
import { chromium, openApp, openProto } from '../proto.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const measure = (root) => {
  const top = root.getBoundingClientRect().top;
  const rel = (e) => Math.round(e.getBoundingClientRect().top - top);
  const lines = [...root.querySelectorAll('*')]
    .filter((e) => e.offsetParent !== null || e === root)
    .flatMap((e) => {
      const c = getComputedStyle(e);
      const out = [];
      if (parseFloat(c.borderBottomWidth) > 0 && c.borderBottomStyle !== 'none')
        out.push(`border-bottom ${c.borderBottomColor} at +${Math.round(e.getBoundingClientRect().bottom - top)} (${e.tagName} ${Math.round(e.getBoundingClientRect().width)} wide)`);
      return out;
    });
  const leafs = [...root.querySelectorAll('div, span, p, h2, button')]
    .filter((e) => e.children.length === 0 && e.innerText?.trim())
    .slice(0, 4)
    .map((e) => `${e.innerText.trim().slice(0, 40)} +${rel(e)} h${Math.round(e.getBoundingClientRect().height)}`);
  return { height: Math.round(root.getBoundingClientRect().height), leafs, lines: lines.slice(0, 6) };
};
try {
  if (side === 'proto') {
    const p = await openProto(browser, 1280);
    await protoNav(p, 1280, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await p.waitForTimeout(700);
    await p.locator('[title="Harada nə qədər — klik"]').first().click({ position: { x: 20, y: 10 } });
    await p.waitForTimeout(600);
    const cardEl = p.locator('.agri-modal-card').last();
    show('proto «harada»', await cardEl.evaluate(measure));
  } else {
    const p = await openApp(browser, '/materials', 1280, 900, 'sahib@shoomla.az');
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await p.waitForTimeout(1200);
    await p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) }).locator('li > button').first().click();
    await p.waitForTimeout(700);
    show('app «harada»', await p.getByRole('dialog').evaluate(measure));
  }
} finally {
  await browser.close();
}
