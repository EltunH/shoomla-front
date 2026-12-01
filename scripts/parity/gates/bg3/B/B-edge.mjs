// Gate BG3 round 1, checker B: the edge set of the wizard step 1 on «Subicarə» (BW5 S-3 .. S-5; the prototype side is
// B-proto.mjs on «İcarə»): «Növbəti» state and the alerts for an empty owner, fee abc / -5 / 0 / 1,5, start after end,
// then Escape and an outside click on the open wizard. App http://localhost:5173, sahib@ on Quba Bağı.
// Usage: node scripts/parity/gates/bg3/B/B-edge.mjs [width] > scripts/parity/gates/bg3/B/out/B-edge-<width>.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dlg = (p) => p.getByRole('dialog').last();
const field = (p, label) => dlg(p).getByLabel(label, { exact: false }).first();
const state = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!d) return { open: false };
    const next = [...d.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Növbəti');
    const step = [...d.querySelectorAll('h2, h3, [aria-current=step]')].map((e) => e.innerText.trim()).slice(0, 3);
    return {
      open: true,
      step,
      next: next ? { disabled: next.disabled, ariaDisabled: next.getAttribute('aria-disabled') } : null,
      alerts: [...d.querySelectorAll('[role=alert]')].filter((a) => a.offsetParent).map((a) => a.innerText.trim()),
    };
  });
const clickNext = async (p) => {
  await dlg(p).getByRole('button', { name: 'Növbəti', exact: true }).click({ force: true, timeout: 5000 });
  await wait(p, 700);
};

const browser = await launch();
try {
  const p = await openApp(browser, '/orchards', width);
  const posts = [];
  p.on('request', (r) => r.method() !== 'GET' && new URL(r.url()).pathname.startsWith('/v1/parcels') && posts.push(`${r.method()} ${new URL(r.url()).pathname}`));
  await wait(p, 1200);
  await p.getByRole('button', { name: /Kvartal əlavə et/ }).first().click();
  await wait(p, 1000);
  await dlg(p).getByLabel('Meyvə', { exact: false }).first().click();
  await wait(p, 300);
  await dlg(p).getByRole('option', { name: 'Alma' }).first().click();
  await dlg(p).locator('select:has(option[value="SUBLEASE"])').first().selectOption('SUBLEASE');
  await wait(p, 500);
  show('E0 Subicarə, nothing typed', await state(p));
  await clickNext(p);
  show('E1 «Növbəti» with owner empty', await state(p));
  await dlg(p).getByLabel(/^İcarəyə verən/).first().selectOption({ label: 'Quba Bələdiyyəsi' });
  for (const fee of ['abc', '-5', '0', '1,5']) {
    await field(p, 'Haqq').fill(fee);
    await field(p, 'Haqq').blur();
    await wait(p, 300);
    show(`E2 fee «${fee}» on blur`, await state(p));
    if (fee === 'abc' || fee === '-5') {
      await clickNext(p);
      show(`E2 fee «${fee}» after «Növbəti»`, await state(p));
    }
  }
  await field(p, 'Haqq').fill('120');
  await field(p, 'Müqavilə başlayır').fill('2030-01-01');
  await field(p, 'Müqavilə bitir').fill('2029-01-01');
  await wait(p, 400);
  show('E3 start after end, typed', await state(p));
  await clickNext(p);
  show('E3 start after end, after «Növbəti»', await state(p));
  await p.keyboard.press('Escape');
  await wait(p, 700);
  show('E4 after Escape', await state(p));
  show('E4 dialog texts', await p.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 200))));
  if ((await state(p)).open) {
    await p.mouse.click(5, 450);
    await wait(p, 700);
    show('E5 after outside click', await state(p));
  }
  show('writes', posts);
} finally {
  await browser.close();
}
