// Gate A3-PR R round 2 (app): the replant table again on the changed mock (Fuji loss 150, 140 free), then the readers
// of a replant: the new planting's rows, the delete of that planting (loss reopens), the land screen.
// Usage: node scripts/parity/a3-pr/gate-r/r2-app.mjs [width]
import { chromium } from '@playwright/test';
import { measure, openSide, setVal, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const brief = async (p) => {
  const d = await measure(p);
  return d
    ? { hint: d.hint?.split(' | ')[0], errs: d.errs.map((e) => e.split(' | ')[0]), save: d.buttons.at(-1)?.replace(/ \d+,\d+ .* bg /, ' bg ').replace(/ fg .* cursor/, ' cursor'), inputs: d.inputs.map((i) => i.split(' ')[0]) }
    : null;
};
const panelText = (p) =>
  p.evaluate(() => {
    const region = [...document.querySelectorAll('section[aria-label]')].at(-1);
    return region ? region.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null;
  });
try {
  const { p, entry } = await openSide(browser, 'app', width, 'open');
  const posts = [];
  p.on('request', (r) => r.method() === 'POST' && /\/losses\/|\/plantings\//.test(r.url()) && posts.push(r.url().replace(/^.*\/v1/, '')));
  // A: open, default, hint, every count / date edge.
  await entry().click();
  await p.waitForTimeout(900);
  const d0 = await measure(p);
  show('A0 open', { card: d0.card.split(' pad')[0], hint: d0.hint, inputs: d0.inputs.map((i) => i.split(' ')[0]), save: (await brief(p)).save });
  const qty = p.locator('input[type="number"]').last();
  const date = p.locator('input[type="date"]').last();
  for (const v of ['', '0', '-1', '1.5', '1e1', '.5', '0.5', '141', '140', '1']) {
    await setVal(qty, v).catch((e) => show(`A qty fill «${v}» failed`, e.message.split('\n')[0]));
    show(`A qty «${v}»`, await brief(p));
  }
  await setVal(qty, '140');
  for (const v of ['2099-01-01', '', '2026-11-07', '2026-11-01']) {
    await setVal(date, v);
    show(`A date «${v}»`, await brief(p));
  }
  // B: double click on the green save (140, 1 Noyabr 2026).
  await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().dblclick();
  await p.waitForTimeout(1500);
  show('B dblclick save: POSTs', posts);
  show('B toasts', await toasts(p));
  show('B open', Boolean(await measure(p)));
  show('B history', await panelText(p));
  // C: the new planting's rows (Sortlar tab).
  await p.getByRole('button', { name: /^Sortlar$/ }).first().click();
  await p.waitForTimeout(1200);
  show('C panel after save', await panelText(p));
  // D: delete the new planting; the loss must reopen with «Yenidən əkin» and the same check.
  const card = p.locator('[aria-expanded]').filter({ hasText: /1 Noyabr 2026/ }).first();
  show('D card', (await card.innerText()).replace(/\s*\n\s*/g, ' | '));
  await card.click();
  await p.waitForTimeout(500);
  await p.getByRole('button', { name: /^Sil$/ }).first().click();
  await p.waitForTimeout(1200);
  const dlg = p.locator('[role="dialog"]');
  show('D dialog', (await dlg.innerText()).replace(/\s*\n\s*/g, ' | '));
  const confirm = dlg.getByRole('button', { name: /^Sil$/ });
  show('D confirm enabled', await confirm.isEnabled());
  if (await confirm.isEnabled()) {
    await confirm.click();
    await p.waitForTimeout(1500);
  }
  show('D toasts', await toasts(p));
  show('D panel after delete', await panelText(p));
  await p.getByRole('button', { name: /^Tarixçə$/ }).first().click();
  await p.waitForTimeout(1200);
  show('D history after delete', await panelText(p));
  const again = p.getByRole('button', { name: /^Yenidən əkin$/ });
  show('D replant buttons after delete', await again.count());
  if (await again.count()) {
    await again.first().click();
    await p.waitForTimeout(900);
    show('D reopen', await brief(p));
    await p.locator('button', { hasText: /^İmtina$/ }).last().click();
    await p.waitForTimeout(400);
  }
  // E: the land screen (client-side, the mock state stays) after a replant of 25.
  await again.first().click();
  await p.waitForTimeout(900);
  await setVal(p.locator('input[type="number"]').last(), '25');
  await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().click();
  await p.waitForTimeout(1200);
  show('E toasts', await toasts(p));
  await p.getByRole('button', { name: /^Sortlar$/ }).first().click();
  await p.waitForTimeout(1000);
  show('E panel after 25', await panelText(p));
  const link = p.getByRole('link', { name: /Bağlar/ }).first();
  if (await link.count()) {
    await link.click();
    await p.waitForTimeout(1500);
    show('E land url', p.url());
    show('E land 1-ci kvartal rows', await p.getByText(/^1-ci kvartal$/).evaluateAll((els) => els.map((e) => e.closest('tr, li, [role="row"], a, button')?.innerText.replace(/\s+/g, ' ').slice(0, 200))));
  } else show('E land link', 'not found');
} finally {
  await browser.close();
}
