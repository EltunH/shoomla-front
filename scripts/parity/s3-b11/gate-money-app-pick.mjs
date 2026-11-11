// Gate S3 B11d2: the alış person pickers in the app. Picks an option in «Tapşırıq verən» / «Ödəyən» / «Təchizatçı»
// with a mouse click and with the keyboard, and reports whether the «Tara qəbzi» dialog survives and the value lands.
// Usage: node scripts/parity/s3-b11/gate-money-app-pick.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const vals = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].find((d) => d.innerText.includes('Qəbzi yaz'));
    if (!c) return 'NO DIALOG';
    return {
      combos: [...c.querySelectorAll('[role=combobox]')].map((i) => `${i.getAttribute('aria-label') ?? i.id}=${i.value ?? ''}`),
      error: c.querySelector('[role=alert]')?.innerText.trim() ?? null,
    };
  });
const open = async (p) => {
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
  await wait(p);
  const say = dialog(p).getByLabel('Say', { exact: false }).first();
  await say.fill('2');
  await say.blur();
  await wait(p);
};

try {
  const p = await openApp(browser, '/materials', width);
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);
  for (const [label, how] of [
    [/^Tapşırıq verən/, 'mouse'],
    [/^Tapşırıq verən/, 'keyboard'],
    [/^Ödəyən/, 'mouse'],
    [/^Təchizatçı/, 'mouse'],
    [/^Haradan|^Hara\b/, 'mouse'],
  ]) {
    await open(p);
    const input = dialog(p).getByRole('combobox', { name: label }).first();
    await input.click();
    await wait(p, 300);
    const opts = dialog(p).getByRole('listbox').getByRole('option');
    const n = await opts.count();
    const first = n ? (await opts.first().innerText()).trim() : null;
    const where = n
      ? await opts.first().evaluate((o) => ({ inDialog: !!o.closest('[role=dialog]'), portal: o.closest('[data-radix-popper-content-wrapper]') ? 'radix-popper' : o.parentElement?.tagName }))
      : null;
    if (how === 'mouse' && n) await opts.first().click();
    else if (n) { await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); }
    await wait(p, 500);
    show(`${label.source} ${how} first «${first}» ${JSON.stringify(where)}`, await vals(p));
    if ((await dialog(p).count()) && (await dialog(p).isVisible())) {
      await dialog(p).getByRole('button', { name: 'İmtina' }).click();
      await wait(p);
    }
  }
} finally {
  await browser.close();
}
