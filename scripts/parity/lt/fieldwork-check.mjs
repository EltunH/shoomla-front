// LT «Sahə işləri» live check at 1280 / 390 as sahib@, operator@, aqronom@: overflow, every «i» of the journal and
// the tabel opens inside the viewport, the removed subtitles are gone.
// Usage: node scripts/parity/lt/fieldwork-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const tipBox = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { x: Math.round(r.x), right: Math.round(r.right), vw: window.innerWidth, text: d.textContent.slice(0, 40) };
  });
const gone = ['plan→fakt', 'briqadir səhər (plan)', 'sahədə işlək', 'Fakt tamamlanmış iş', 'İşdə-günlər:', 'adsızdır (sahib'];
async function tips(p, w, tag) {
  const all = p.locator('main button[aria-label="İzah"]');
  const count = await all.count();
  for (let i = 0; i < count; i++) {
    await all.nth(i).scrollIntoViewIfNeeded();
    await all.nth(i).click();
    await p.waitForTimeout(250);
    console.log(w, tag, 'tip', i, JSON.stringify(await tipBox(p)));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(150);
  }
}
const browser = await chromium.launch();
try {
  for (const email of ['sahib@shoomla.az', 'operator@shoomla.az', 'aqronom@shoomla.az']) {
    const who = email.split('@')[0];
    for (const [w, h] of [
      [1280, 1000],
      [390, 844],
    ]) {
      const p = await openApp(browser, '/field-work', w, h, email);
      await p.waitForTimeout(1500);
      const facts = () =>
        p.evaluate((texts) => ({
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          left: texts.filter((text) => document.querySelector('main').innerText.includes(text)),
        }), gone);
      console.log(w, who, 'journal', JSON.stringify(await facts()));
      await p.screenshot({ path: `${OUT}fieldwork-${who}-${w}-journal.png` });
      await tips(p, w, `${who} journal`);
      await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
      await p.locator('#attendance-month').fill('2026-10');
      await p.waitForTimeout(1200);
      console.log(w, who, 'tabel', JSON.stringify(await facts()));
      await p.screenshot({ path: `${OUT}fieldwork-${who}-${w}-tabel.png`, fullPage: true });
      await tips(p, w, `${who} tabel`);
      await p.close();
    }
  }
} finally {
  await browser.close();
}
