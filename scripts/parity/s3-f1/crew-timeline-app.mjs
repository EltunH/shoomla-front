// S3 F1b own live run (docs/inventory/drafts/fieldwork-crew-text-f1b.md): the Quba f1k1 timeline rows of Sİ-009 (two
// categories) and Sİ-008 (two monthly staff) and the cancel dialog meta of the pending Sİ-015 (closed with Escape,
// nothing saved): text + box. Run before and after the change and diff the two outputs.
// Usage: node scripts/parity/s3-f1/crew-timeline-app.mjs [width] > out/crew-timeline-<tag>-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const say = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const p = await openApp(browser, '/orchards/f1k1', width, 900);
await p.waitForTimeout(1500);
await p.getByRole('button', { name: /^Tarixçə/ }).first().click();
await p.waitForTimeout(1000);
for (const doc of ['Sİ-009', 'Sİ-008']) {
  say(`timeline ${doc}`, await p.evaluate((doc) => {
    const row = [...document.querySelectorAll('[data-testid=timeline-row]')].find((x) => x.textContent.includes(doc));
    if (!row) return null;
    const r = row.getBoundingClientRect();
    return `${row.textContent.replace(/\s+/g, ' ').trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
  }, doc));
}
await p.goto('http://localhost:5173/field-work');
await p.waitForTimeout(1500);
const clear = p.getByRole('button', { name: 'Təmizlə' });
if (await clear.count()) await clear.first().click();
await p.waitForTimeout(800);
await p.getByRole('button', { name: /Sİ-015.*ləğv|ləğv.*Sİ-015/i }).first().click();
await p.getByRole('dialog').waitFor();
await p.waitForTimeout(500);
say('cancel meta', await p.evaluate(() => {
  const e = document.querySelector('[role=dialog] p');
  const r = e.getBoundingClientRect();
  return `${e.textContent.trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
}));
await p.keyboard.press('Escape');
await browser.close();
