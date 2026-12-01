// Gate BG3 round 1, checker B: the prototype's kvartal wizard step 1 on «İcarə» (the behaviour «Subicarə» copies, BW5)
// with the owner's data: the edge set on the lease panel (fee -5 / 0, start after end), «Növbəti» with them, Escape and
// an outside click on the open wizard. Read-only (no save). Also the tenure cell of a leased kvartal's detail when one
// exists in the owner data. Compare with B-own.mjs.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg3/B/B-proto.mjs [width] > out/B-proto-<width>.txt
import { openProto, protoNav } from '../../../a3-pl/gate/h.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const tenureSelect = (p) => p.locator('select').filter({ has: p.locator('option', { hasText: /^Mülkiyyət$/ }) }).first();
const inputAfter = (p, label) =>
  p.locator(`xpath=//label[normalize-space(text())="${label}"]/following-sibling::input[1]`).first();
const state = (p) =>
  p.evaluate(() => {
    const sel = [...document.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.text.trim() === 'Mülkiyyət'));
    const red = [...document.querySelectorAll('span, div')]
      .filter((e) => e.offsetParent && e.children.length === 0 && /rgb\(220, 38, 38\)/.test(getComputedStyle(e).color))
      .map((e) => e.innerText.trim())
      .filter((t) => t && t !== '*');
    return { wizardOpen: Boolean(sel && sel.offsetParent), tenure: sel?.options[sel.selectedIndex]?.text ?? null, red };
  });
const openWizard = (p) =>
  p.evaluate(() => [...document.querySelectorAll('main button')].find((b) => /Yeni kvartal|Kvartal əlavə/.test(b.innerText))?.click());

const browser = await launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  await wait(p, 800);
  await openWizard(p);
  await wait(p, 900);
  await tenureSelect(p).selectOption({ label: 'İcarə' });
  await wait(p, 500);
  show('P1 İcarə', await state(p));
  for (const fee of ['-5', '0']) {
    await inputAfter(p, 'Haqq (₼/ha/il)').fill(fee);
    await inputAfter(p, 'Haqq (₼/ha/il)').blur();
    await wait(p, 300);
    show(`P2 fee ${fee} value`, await inputAfter(p, 'Haqq (₼/ha/il)').inputValue());
    show(`P2 fee ${fee}`, await state(p));
  }
  await inputAfter(p, 'Müqavilə başlayır').fill('2030-01-01');
  await inputAfter(p, 'Müqavilə bitir').fill('2029-01-01');
  await wait(p, 400);
  show('P3 start after end', await state(p));
  const next = p.locator('button', { hasText: /^Növbəti/ }).first();
  show('P3 «Növbəti» disabled', await next.isDisabled().catch(() => 'n/a'));
  await p.keyboard.press('Escape');
  await wait(p, 700);
  show('P4 after Escape', await state(p));
  if ((await state(p)).wizardOpen) {
    await p.mouse.click(5, Math.round(900 / 2));
    await wait(p, 700);
    show('P5 after outside click', await state(p));
  }
} finally {
  await browser.close();
}
