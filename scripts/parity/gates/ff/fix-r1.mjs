// Gate FF round 1 fixes (G-1, G-2, G-6), live on the app (http://localhost:5173, MSW mock), each in a fresh context.
// G-3 and G-4 rerun with `ff-gate.mjs <width> "Q622|Q628"`. Nothing here edits a repo file.
// Usage: node scripts/parity/gates/ff/fix-r1.mjs [width] [step regex]
import { dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const page = async (email) => (await open(browser, { email, width, init: WRAP })).page;

try {
  // G-1: the LT-001 remainder row after «Yekunlaşdır»: its time, its ×, and the × cancels it with a reason.
  await step('G-1', async () => {
    const p = await page('sahib@shoomla.az');
    await go(p, '/finance?tab=storage-lots');
    await p.getByRole('button', { name: /LT-001/ }).first().click();
    await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).first().click();
    await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).last().click();
    await wait(p, 1200);
    await p.keyboard.press('Escape');
    await go(p, '/finance?tab=write-offs');
    const object = p.getByText(/^Lot qalığı — LT-001/).first();
    await object.waitFor({ timeout: 8000 });
    const row = object.locator('xpath=../..');
    show('G-1 row', clean(await row.innerText()).slice(0, 170));
    show(
      'G-1 row buttons',
      await row.locator('button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label') ?? b.innerText.trim())),
    );
    const x = row.getByRole('button', { name: /^Lot qalığı — LT-001 .* — sil$/ });
    const xBox = await x.boundingBox();
    show('G-1 × box', xBox && { w: Math.round(xBox.width), h: Math.round(xBox.height) });
    show('G-1 × title', await x.getAttribute('title'));
    await x.click();
    const d = dialog(p);
    show('G-1 dialog', clean(await d.innerText()).slice(0, 220));
    // Round 1 leftover: the cancel reason stops at 200 (mock 3 .. 200).
    await d.getByRole('textbox').fill('səhv bağlanıb '.repeat(20));
    show('G-1 reason maxlength / length', [
      await d.getByRole('textbox').getAttribute('maxlength'),
      (await d.getByRole('textbox').inputValue()).length,
    ]);
    await d.getByRole('textbox').fill('səhv bağlanıb');
    await clearLog(p);
    await d.getByRole('button', { name: 'Sil' }).last().click();
    show('G-1 toast', await toastAfter(p));
    await wait(p, 800);
    show('G-1 cancel calls', await logOf(p, 'POST /v1/finance/damage-entries/'));
    show('G-1 row left', await p.getByText(/^Lot qalığı — LT-001/).count());
    show('G-1 overflow', await overflow(p));
    await p.context().close();
  });

  // G-2: the loss void reason stops at 200 and the void goes through.
  await step('G-2', async () => {
    const p = await page('sahib@shoomla.az');
    await go(p, '/orchards/f1k1?row=61');
    const card = p.getByTestId('row-card');
    await card.waitFor();
    await card.getByRole('button', { name: /Yanlış yazılmış itki qeydini sil/ }).first().click();
    const d = dialog(p);
    const field = d.getByRole('textbox');
    await field.fill('say səhv yazılıb '.repeat(15));
    show('G-2 maxlength / length', [await field.getAttribute('maxlength'), (await field.inputValue()).length]);
    await d.getByRole('button', { name: 'Ləğv et' }).click();
    show('G-2 toast', await toastAfter(p));
    await wait(p, 500);
    show('G-2 DELETE', (await logOf(p, 'DELETE /v1/plantings/')).map((c) => c.slice(0, 90)));
    show('G-2 dialog still open', (await dialog(p).count()) > 0);
    show('G-2 overflow', await overflow(p));
    await p.context().close();
  });

  // G-6: «Bütün bağlar», Golden plantings read as «Conference» (key CONFERENCE); the search «Konfrans» finds them.
  await step('G-6', async () => {
    const p = await page('sahib@shoomla.az');
    await setStubs(p, [
      {
        method: 'GET',
        re: '/v1/plantings\\?',
        patch: `(json.data ?? []).forEach((r) => { if (r.varietyId === 'var-f1-golden') { r.varietyName = 'Conference'; r.varietySystemKey = 'CONFERENCE'; } }); return json;`,
      },
    ]);
    await go(p, '/plantings');
    await pickFarm(p, 'Bütün bağlar');
    await p.getByRole('heading', { name: 'Quba Bağı · Alma' }).waitFor({ timeout: 8000 });
    await p.getByRole('textbox', { name: /axtar/i }).first().fill('Konfrans');
    await wait(p, 800);
    show('G-6 headings', await p.getByRole('heading', { level: 3 }).allInnerTexts());
    show('G-6 Konfrans hits', await p.getByText(/Konfrans/).count());
    show('G-6 Conference hits', await p.getByText(/Conference/).count());
    show('G-6 overflow', await overflow(p));
    await setStubs(p, []);
    await p.context().close();
  });
} finally {
  await browser.close();
}
