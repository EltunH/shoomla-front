// Gate A3-SZ S1 round 2 (scope): the shared Modal chrome of a non-card dialog after the `card` variant was added, and
// the field-work screen's own detail: the work entry detail on Sahə işləri (journal row) and the same detail opened from
// «İlk qeydi aç» on Əkmələr must have the same chrome (overlay, padding, header / footer rules).
// Usage: node scripts/parity/a3-sz/gate-s1/r2-others.mjs [width]
import { chromium, openApp, openClose, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const chrome = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const c = (e, k) => k.map((x) => getComputedStyle(e)[x]).join(' ');
    const header = d.children[0];
    const footer = d.children[2];
    return {
      title: d.querySelector('h2')?.innerText.trim().slice(0, 40),
      overlay: c(d.parentElement, ['backgroundColor', 'paddingTop']),
      card: c(d, ['paddingTop', 'paddingLeft', 'maxHeight', 'borderRadius', 'width']),
      header: c(header, ['borderBottomWidth', 'borderBottomColor', 'paddingBottom']),
      titleFont: c(d.querySelector('h2'), ['fontSize', 'fontWeight']),
      closeX: Boolean(d.querySelector('button[aria-label]')),
      footer: footer ? c(footer, ['borderTopWidth', 'paddingTop', 'justifyContent']) : null,
      buttons: [...d.querySelectorAll('button')].map((b) => b.innerText.trim() || b.getAttribute('aria-label')),
    };
  });
const browser = await chromium.launch();
try {
  const a = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  await a.waitForTimeout(800);
  await a.locator('tr', { hasText: 'Sİ-012' }).first().click();
  await a.waitForTimeout(700);
  show('field-work journal Sİ-012 detail', await chrome(a));
  show('field-work url', a.url());
  await a.keyboard.press('Escape');
  await a.waitForTimeout(400);
  show('field-work after Escape: dialog', await chrome(a));
  show('field-work page has journal', await a.evaluate(() => /Sahə işləri/.test(document.body.innerText)));
  const b = await openApp(browser, width);
  await openClose(b);
  await b.getByRole('button', { name: 'İlk qeydi aç' }).click();
  await b.waitForTimeout(700);
  show('Əkmələr «İlk qeydi aç» detail', await chrome(b));
} finally {
  await browser.close();
}
