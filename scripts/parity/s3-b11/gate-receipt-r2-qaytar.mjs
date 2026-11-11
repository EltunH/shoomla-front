// Gate S3 B11d1 (round 2) on the app: the location detail «Qaytar» (I-3) after the G-6 / G-7 fixes: the prefilled
// return keeps its type, shows the open deposit field and can be saved; the body it sends.
// Usage: node scripts/parity/s3-b11/gate-receipt-r2-qaytar.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const state = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].find((d) => /Tara qəbzi/.test(d.innerText));
    if (!c) return 'closed';
    const sel = [...c.querySelectorAll('select')];
    const save = [...c.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Qəbzi yaz');
    return {
      h: Math.round(c.getBoundingClientRect().height),
      w: Math.round(c.getBoundingClientRect().width),
      kind: sel[0]?.value,
      type: sel[1] ? `${sel[1].value} «${sel[1].options[sel[1].selectedIndex]?.text}»` : null,
      labels: [...c.querySelectorAll('label')].filter((l) => l.offsetParent).map((l) => l.innerText.trim()),
      inputs: [...c.querySelectorAll('input')].filter((e) => e.offsetParent).map((i) => `${i.type}=${i.value}`),
      balance: c.querySelector('[data-testid=tara-balance]')?.innerText ?? null,
      value: c.querySelector('[data-testid=tara-value]')?.innerText ?? null,
      error: c.querySelector('[role=alert]')?.innerText.trim() ?? null,
      save: save ? (save.disabled ? 'off' : 'on') : null,
    };
  });

try {
  const p = await openApp(browser, '/materials', width);
  const bodies = [];
  p.on('request', (r) => { if (r.method() === 'POST' && /tara\/receipts$/.test(r.url())) bodies.push(r.postData()); });
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);
  const block = p.locator('section', { has: p.getByRole('heading', { name: /Balans/ }) });
  await block.getByRole('button', { name: /^Bakı Marketləri ASC/ }).click();
  await wait(p);
  await p.getByRole('dialog').getByRole('button', { name: 'Qaytar' }).first().click();
  await wait(p, 1000);
  show('Q1 Qaytar prefill', await state(p));
  await p.getByRole('dialog', { name: 'Tara qəbzi' }).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 900);
  show('Q1 save', { state: await state(p), body: bodies.at(-1) ?? null });
} finally {
  await browser.close();
}
