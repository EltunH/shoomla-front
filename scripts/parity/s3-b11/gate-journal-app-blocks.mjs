// Gate S3 B11c (round 1), app: the B11a / B11b blocks next to the journal. The balance search / type filter and the
// journal filters stay independent; a type toggle re-reads the journal; the balance search with a Latin capital I.
// Usage: node scripts/parity/s3-b11/gate-journal-app-blocks.mjs
import { chromium, openApp } from '../proto.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const SECTION = 'section:has(h2:text-is("Qəbz jurnalı"))';
const snap = (p) => p.evaluate(() => {
  const j = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Qəbz jurnalı');
  const bal = document.querySelector('input[placeholder="yer axtar…"]');
  return {
    journal: { cnt: [...j.querySelectorAll('span')].find((x) => / qəbz$/.test(x.innerText))?.innerText, q: j.querySelector('input').value, kind: j.querySelectorAll('select')[0].value },
    balance: { q: bal?.value, rows: [...document.querySelectorAll('[title="Klik — ətraflı"]')].filter((e) => e.tagName !== 'TR').map((e) => e.innerText.split('\n')[0]), sum: [...document.querySelectorAll('span, p, div')].find((e) => /^Bizdə /.test(e.innerText) && e.children.length < 4)?.innerText },
    order: [...document.querySelectorAll('main h2, main h3')].map((h) => h.innerText),
  };
});
try {
  const p = await openApp(browser, '/materials', 1280, 900);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.locator(`${SECTION} tbody tr`).first().waitFor();
  await p.waitForTimeout(500);
  show('B0', await snap(p));
  await p.locator(SECTION).getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' }).fill('TA-01');
  await p.locator(SECTION).getByRole('combobox', { name: 'Növ — hamısı' }).selectOption('gonder');
  await p.waitForTimeout(500);
  show('B1 journal filters set', await snap(p));
  for (const v of ['bakı', 'MARKETLƏRI', 'marketləri', 'FERMER']) {
    await p.locator('input[placeholder="yer axtar…"]').fill(v);
    await p.waitForTimeout(400);
    show(`B2 balance search «${v}»`, await snap(p));
  }
  await p.locator('input[placeholder="yer axtar…"]').fill('');
  // A type toggle (B11a) with the journal open: the journal re-reads.
  const toggle = p.getByRole('button', { name: /^(Aktiv|Deaktiv)$/ }).first();
  if (await toggle.count()) {
    const before = await toggle.innerText();
    await toggle.click();
    const confirm = p.getByRole('dialog').getByRole('button', { name: /Deaktiv|Aktiv|Təsdiq|Bəli/ });
    if (await confirm.count()) await confirm.last().click();
    await p.waitForTimeout(1200);
    show(`B3 toggle ${before}`, await snap(p));
    const again = p.getByRole('button', { name: /^(Aktiv|Deaktiv)$/ }).first();
    await again.click();
    const c2 = p.getByRole('dialog').getByRole('button', { name: /Deaktiv|Aktiv|Təsdiq|Bəli/ });
    if (await c2.count()) await c2.last().click();
    await p.waitForTimeout(1000);
  }
  // Module round trip and a sign-out.
  await p.goto('http://localhost:5173/orchards');
  await p.waitForTimeout(800);
  await p.goto('http://localhost:5173/materials');
  await p.waitForTimeout(800);
  const tab = p.getByRole('button', { name: 'Tara', exact: true });
  await tab.click();
  await p.locator(`${SECTION} tbody tr`).first().waitFor().catch(() => {});
  await p.waitForTimeout(600);
  show('B4 after a reload of /materials (full navigation)', await snap(p));
} finally {
  await browser.close();
}
