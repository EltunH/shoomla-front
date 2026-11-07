// Gate A3-PR V: the void dialog edge set on one side: reasons, Enter, double click (short / valid), Escape, outside
// click, İmtina reset, then the void and the page after it. App side also logs the requests.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-v/edges.mjs <app|proto> [width]
import { chromium } from '@playwright/test';
import { openSide, measure, toasts, setVal, show, TRASH } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const isOpen = async (p) => Boolean(await measure(p));
try {
  const { p, entry } = await openSide(browser, side, width);
  const reqs = [];
  p.on('request', (r) => {
    if (r.url().includes('/losses/')) reqs.push(`${r.method()} ${r.url().replace(/^.*\/v1/, '')} ${r.postData() ?? ''}`);
  });
  const input = () => p.locator('input[placeholder^="məs. say səhv"]').last();
  const submit = () => p.getByRole('button', { name: /^Ləğv et$/ }).last();
  const waitToastsGone = () => p.waitForTimeout(side === 'app' ? 4500 : 2500);

  await entry(0).click();
  await p.waitForTimeout(500);
  for (const v of ['', ' ', '0', 'abcd', '   abcd   ', 'a b', 'əəəə']) {
    await setVal(input(), v);
    await submit().click();
    await p.waitForTimeout(300);
    show(`E1 reason «${v}»`, { toasts: await toasts(p), open: await isOpen(p), value: await input().inputValue() });
    await waitToastsGone();
  }
  // Enter in the field with a short and a valid reason.
  await setVal(input(), 'abc');
  await input().press('Enter');
  await p.waitForTimeout(300);
  show('E2 Enter short', { toasts: await toasts(p), open: await isOpen(p) });
  await waitToastsGone();
  // Double click with a short reason.
  await setVal(input(), 'ab');
  await submit().dblclick();
  await p.waitForTimeout(300);
  show('E3 double click short', { toasts: await toasts(p), open: await isOpen(p) });
  await waitToastsGone();
  // Escape, then outside click.
  await setVal(input(), 'typed');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('E4 after Escape open', await isOpen(p));
  if (!(await isOpen(p))) {
    await entry(0).click();
    await p.waitForTimeout(400);
    show('E4b reopen after Escape value', await input().inputValue());
  }
  await setVal(input(), 'typed');
  await p.mouse.click(5, 450);
  await p.waitForTimeout(300);
  show('E5 after outside click open', await isOpen(p));
  if (!(await isOpen(p))) {
    await entry(0).click();
    await p.waitForTimeout(400);
    show('E5b reopen after outside value', await input().inputValue());
  }
  // İmtina resets.
  await setVal(input(), 'typed');
  await p.getByRole('button', { name: /^İmtina$/ }).last().click();
  await p.waitForTimeout(300);
  show('E6 after İmtina open', await isOpen(p));
  await entry(0).click();
  await p.waitForTimeout(400);
  show('E6b reopen value', await input().inputValue());
  // Enter with a valid reason.
  await setVal(input(), 'abcdef');
  await input().press('Enter');
  await p.waitForTimeout(500);
  show('E7 Enter valid', { toasts: await toasts(p), open: await isOpen(p), reqs: [...reqs] });
  await waitToastsGone();
  // Valid reason, double click.
  if (await isOpen(p)) {
    await setVal(input(), '  abcde  ');
    await submit().dblclick();
    await p.waitForTimeout(800);
  }
  show('E8 double click valid', { toasts: await toasts(p), open: await isOpen(p), reqs });
  show('E9 trash count after', await p.locator(`button[title="${TRASH}"]`).count());
} finally {
  await browser.close();
}
