// A3-rest F1 (audit M-1, M-2, M-3, M-6) on the app: Kassa › «Alacaq — kənar» › a customer's party detail › an open
// sale row → «{GS} · açıq nisyə» (lines, styles, receipts, buttons) › «Ödəniş al» → the targeted payment head; then a
// Məsrəf row «Ödə» head and a pick toggle. Prototype side: scripts/parity/fin-a/kassa.mjs 1280 sections (K3).
// Map: wiki/prototype/Finance Kassa Logic.md §6, Finance Payment Logic.md §2.
// Usage: node scripts/parity/fin-m/nisye.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

const dialog = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const c = getComputedStyle(d);
    const title = d.querySelector('h2');
    const amount = [...d.querySelectorAll('div')].find((e) => /qalıq$|cari borc$/.test(e.innerText.trim()) && e.children.length === 0);
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)} radius ${c.borderRadius} maxH ${c.maxHeight}`,
      title: title ? `${title.innerText} ${getComputedStyle(title).fontSize}/${getComputedStyle(title).fontWeight}` : null,
      amount: amount ? `${amount.innerText} ${getComputedStyle(amount).fontSize}/${getComputedStyle(amount).fontWeight} ${getComputedStyle(amount).color}` : null,
      text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      buttons: [...d.querySelectorAll('button')].map((b) => {
        const s = getComputedStyle(b);
        return `${b.innerText.trim() || b.getAttribute('aria-label')} ${s.backgroundColor} ${s.fontSize}/${s.fontWeight} ${s.padding} r${s.borderRadius}${b.title ? ` title=${b.title}` : ''}`;
      }),
    };
  });

try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/finance?tab=cash');
  await p.waitForTimeout(1200);
  await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Aaf Meyvə MMC/ }).first().click();
  await p.waitForTimeout(800);
  show('N1 party detail', await dialog(p));
  await p.getByRole('button', { name: /GS-002/ }).first().click();
  await p.waitForTimeout(800);
  show('N2 nisyə detail', await dialog(p));
  await p.getByRole('button', { name: 'Ödəniş al', exact: true }).click();
  await p.waitForTimeout(900);
  show('N3 payment', await dialog(p));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);

  await p.goto('http://localhost:5173/finance?tab=opex');
  await p.waitForTimeout(1500);
  const pay = p.getByRole('button', { name: /^Ödə — / }).first();
  await pay.click();
  await p.waitForTimeout(900);
  show('N4 record pay', await dialog(p));
  const unpick = p.getByRole('button', { name: 'Çıxar' }).first();
  if (await unpick.count()) {
    await unpick.click();
    await p.waitForTimeout(500);
    show('N5 after unpick', (await dialog(p))?.text.slice(0, 3));
  }
} finally {
  await browser.close();
}
