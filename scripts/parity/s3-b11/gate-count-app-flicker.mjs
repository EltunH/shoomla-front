// Gate S3 B11e1 (round 1) on the app: while a typed «İndi neçə var?» waits for its preview, does the count card change
// shape (difference line text, the «Fərqin səbəbi» field, card height)? Quba Bağı, Plastik yeşik; samples every 40 ms.
// Usage: node scripts/parity/s3-b11/gate-count-app-flicker.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const dlg = (p) => p.getByRole('dialog').last();
const sample = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!d) return null;
    const diff = d.querySelector('[data-testid=tara-count-diff]')?.innerText ?? null;
    const reason = [...d.querySelectorAll('label')].some((l) => /Fərqin səbəbi/.test(l.innerText));
    return `${Math.round(d.getBoundingClientRect().height)} | ${diff} | reason=${reason}`;
  });

try {
  const p = await openApp(browser, '/materials', width);
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: 'Sayım', exact: true }).click();
  await dlg(p).getByTestId('tara-count-system').waitFor();
  const input = dlg(p).getByLabel(/İndi neçə var/);
  await input.fill('40');
  await p.waitForTimeout(900);
  await dlg(p).getByLabel(/Fərqin səbəbi/).fill('sınıb');
  show('F0 settled «40»', await sample(p));
  // edit the figure: 40 → 41 (one key), sample until the answer lands
  await input.press('End');
  await input.press('Backspace');
  await input.type('1');
  const seen = [];
  for (let i = 0; i < 25; i++) { seen.push(await sample(p)); await p.waitForTimeout(40); }
  show('F1 samples after «41»', [...new Set(seen)]);
  show('F1 reason kept', await dlg(p).getByLabel(/Fərqin səbəbi/).inputValue().catch(() => '(no field)'));
} finally {
  await browser.close();
}
