// Gate S3 B11e1 (round 2) on the app, G-3 and the controls that read the held difference: while a changed figure / place
// / type waits for its preview, what do the difference line, the «Fərqin səbəbi» field, «Yadda saxla» and the system
// figure show (sampled every 30 ms, consecutive repeats dropped)? Clicks «Yadda saxla» while an answer is pending (must
// send nothing). Clears the figure, retypes it, saves with no difference. Quba Bağı, Plastik yeşik first.
// Usage: node scripts/parity/s3-b11/gate2-count-diff.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dlg = (p) => p.getByRole('dialog').last();
const sample = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!d) return 'closed';
    const diff = d.querySelector('[data-testid=tara-count-diff]')?.innerText ?? '-';
    const sys = d.querySelector('[data-testid=tara-count-system]')?.innerText ?? '-';
    const reason = [...d.querySelectorAll('label')].some((l) => /Fərqin səbəbi/.test(l.innerText));
    const save = [...d.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Yadda saxla');
    const sels = [...d.querySelectorAll('select')].map((s) => s.selectedOptions[0]?.text ?? '');
    return `${Math.round(d.getBoundingClientRect().height)} | ${sels.join(' / ')} | sys ${sys} | ${diff} | reason=${reason} | save=${save?.disabled ? 'off' : 'on'}`;
  });
const run = async (p, n = 40) => {
  const seen = [];
  let last = null;
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const s = await sample(p);
    if (last !== s) seen.push(`+${Date.now() - t0}ms ${s}`);
    last = s;
    await p.waitForTimeout(30);
  }
  return seen;
};

try {
  const p = await openApp(browser, '/materials', width);
  const posts = [];
  p.on('request', (r) => {
    if (r.method() === 'POST' && /\/tara\/counts$/.test(r.url())) posts.push(r.url().replace(/^.*\/v1/, ''));
  });
  await wait(p, 800);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);
  await p.getByRole('button', { name: 'Sayım', exact: true }).click();
  await dlg(p).getByTestId('tara-count-system').waitFor();
  const input = dlg(p).getByLabel(/İndi neçə var/);
  const sys = (await dlg(p).getByTestId('tara-count-system').innerText()).split(' ')[0];
  show('D0 options Yer / Tara növü', await dlg(p).locator('select').evaluateAll((ss) => ss.map((s) => [...s.options].map((o) => `${o.value}=${o.text}`))));
  await input.fill('40');
  await wait(p, 900);
  await dlg(p).getByLabel(/Fərqin səbəbi/).fill('sınıb');
  show('D1 settled 40', await sample(p));
  // D2: 40 → 45 (difference -3 → +2), clicking «Yadda saxla» during the wait.
  await input.fill('45');
  const d2 = [await sample(p)];
  for (let i = 0; i < 6; i++) {
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click({ force: true, timeout: 200 }).catch(() => undefined);
    const s = await sample(p);
    if (d2.at(-1) !== s) d2.push(s);
  }
  d2.push(...(await run(p, 25)));
  show('D2 40 → 45 with save clicks', [...new Set(d2)]);
  show('D2 POSTs', posts.splice(0));
  // D3: 45 → sys (difference +2 → 0) and Enter in the field during the wait.
  await input.fill(sys);
  await input.press('Enter');
  show('D3 45 → sys + Enter', await run(p));
  show('D3 POSTs', posts.splice(0));
  // D4: back to 40, then «Yer» to the second farm, then a party.
  await input.fill('40');
  await wait(p, 900);
  show('D4 settled 40', await sample(p));
  const yer = dlg(p).locator('select').first();
  const opts = await yer.evaluate((s) => [...s.options].map((o) => o.value));
  const farm2 = opts.find((v) => v.startsWith('f:') && v !== opts[0]);
  const party = opts.find((v) => v.startsWith('p:'));
  if (farm2) {
    await yer.selectOption(farm2);
    show(`D5 Yer → ${farm2}`, await run(p, 50));
  }
  await yer.selectOption(opts[0]);
  await wait(p, 1200);
  show('D6 Yer back to the home farm', await sample(p));
  if (party) {
    await yer.selectOption(party);
    show(`D7 Yer → ${party}`, await run(p, 50));
  }
  await yer.selectOption(opts[0]);
  await wait(p, 1200);
  // D8: «Tara növü» to the second type with the figure 40 typed.
  const tip = dlg(p).locator('select').nth(1);
  const types = await tip.evaluate((s) => [...s.options].map((o) => o.value));
  if (types[1]) {
    await tip.selectOption(types[1]);
    show(`D8 Tara növü → ${types[1]}`, await run(p, 50));
    await tip.selectOption(types[0]);
    await wait(p, 1200);
  }
  show('D9 settled before clear', await sample(p));
  // D10: clear the figure, then type 40 again.
  await input.fill('');
  show('D10 cleared', await run(p, 20));
  await input.fill('40');
  show('D11 retyped 40', await run(p, 30));
  show('D11 reason kept', await dlg(p).getByLabel(/Fərqin səbəbi/).inputValue().catch(() => '(no field)'));
  // D12: no-difference save sends nothing and closes with the error toast.
  await input.fill(sys);
  await wait(p, 1000);
  await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(p, 500);
  show('D12 no-diff save', {
    card: await sample(p),
    posts: posts.splice(0),
    toasts: await p.evaluate(() =>
      [...document.querySelectorAll('[role=status], [role=alert]')]
        .filter((e) => !e.closest('[role=dialog]'))
        .map((e) => `${e.getAttribute('role')} ${e.innerText.replace(/\n+/g, ' ').trim()} | ${getComputedStyle(e).borderInlineStartColor}`)
        .filter((t) => t.length > 12),
    ),
  });
} finally {
  await browser.close();
}
