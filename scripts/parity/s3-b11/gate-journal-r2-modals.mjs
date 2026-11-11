// Gate S3 B11c round 2 (Modal `sections` is shared): modals that do not pass `sections` keep the plain card box (the
// prototype `.agri-modal-card`: 0 34px + 26px white borders from 960px, P:37-38, P:56; the app's px-34 / py-26). Measures
// the card padding, width, the header bottom padding and the first child offset of: Tara «{type} — harada nə qədər»
// (Materiallar), «Dövr kilidi» (Maliyyə), and the Əkmələr list's first dialog the page opens from a «Sil» / delete button.
// Usage: node scripts/parity/s3-b11/gate-journal-r2-modals.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const box = (d) => {
  const r = d.getBoundingClientRect();
  const c = getComputedStyle(d);
  const head = d.children[0];
  const hr = head.getBoundingClientRect();
  return { w: Math.round(r.width), h: Math.round(r.height), pad: c.padding, border: c.borderTopWidth, head: `${Math.round(hr.x - r.x)},${Math.round(hr.y - r.y)} pad ${getComputedStyle(head).padding}`, body: d.children[1] && getComputedStyle(d.children[1]).padding };
};
try {
  const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.waitForTimeout(1200);
  await p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) }).locator('li > button').first().click();
  await p.waitForTimeout(600);
  show(`M ${width} Materiallar «harada»`, await p.getByRole('dialog').evaluate(box));
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
  await p.goto(p.url().replace(/\/materials.*$/, '/finance'));
  await p.waitForTimeout(1500);
  const lock = p.getByRole('button', { name: /kilid/i }).first();
  if (await lock.count()) {
    await lock.click();
    await p.waitForTimeout(800);
    show(`M ${width} Maliyyə «Dövr kilidi»`, (await p.getByRole('dialog').count()) ? await p.getByRole('dialog').evaluate(box) : 'no dialog');
    await p.keyboard.press('Escape');
  } else show(`M ${width} Maliyyə`, 'no lock button');
  await p.goto(p.url().replace(/\/finance.*$/, '/plantings'));
  await p.waitForTimeout(1500);
  const del = p.getByRole('button', { name: /^Sil$|Sil$/ }).first();
  if (await del.count()) {
    await del.click();
    await p.waitForTimeout(800);
    show(`M ${width} Əkmələr «Sil»`, (await p.getByRole('dialog').count()) ? await p.getByRole('dialog').evaluate(box) : 'no dialog');
  } else show(`M ${width} Əkmələr`, await p.locator('main button').evaluateAll((bs) => bs.filter((b) => b.offsetParent).map((b) => b.innerText.trim() || b.getAttribute('aria-label')).slice(0, 25)));
} finally {
  await browser.close();
}
