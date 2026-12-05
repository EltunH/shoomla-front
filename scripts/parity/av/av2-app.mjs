// AV2 on the mock app (http://localhost:5173, sahib@): the states the part A scripts do not reach. D-14 Save click with an
// empty note on a closed-season date (the app's own guard toasts, no POST is sent); D-16 / D-17 the PHI entry text and
// PHI reason input of a Golden 50 kq sale (Sİ-027's PHI flag), then İxrac + Nisyə with a past due date: due-late text,
// its reason input and the destination error; D-15 a load linked from GS-002's card, then the farm → Şamaxı Bağı.
// Nothing is saved. Usage: AV_OUT=av2-after node scripts/parity/av/av2-app.mjs [width]
import { launch, openApp, show, wait, step, save, styleOf } from './a-lib.mjs';

const widths = process.argv[2] ? [Number(process.argv[2])] : [1280, 390];
const dialog = (p) => p.getByRole('dialog').last();
const styleIn = (p, fn) =>
  p.evaluate(({ src, fnSrc }) => {
    const styleOf = new Function(`return (${src})`)();
    const root = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    return new Function('root', 'styleOf', `return (${fnSrc})(root, styleOf)`)(root, styleOf);
  }, { src: styleOf.toString(), fnSrc: fn.toString() });
const state = (p) =>
  styleIn(p, (root) => {
    const lines = root.innerText.split('\n').map((l) => l.trim()).filter((l) => /LT-|GS-|BAĞLI|YEKUN|Lota bağlı|Göndərməyə bağlı|göndərmə|sezon|Qeyd|bağlamaq/i.test(l)).slice(0, 14);
    const save = [...root.querySelectorAll('button')].filter((b) => /^Məsrəfi qeyd et$/.test(b.textContent.trim())).map((b) => `disabled=${b.disabled} bg ${getComputedStyle(b).backgroundColor}`);
    const note = [...root.querySelectorAll('input')].find((i) => /hansı iş/.test(i.placeholder || ''));
    return { lines, save, ariaReq: note?.getAttribute('aria-required') ?? null };
  });
// The smallest elements outside the drawer that hold the refusal text (the toast; the drawer shows no such text now).
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .filter((e) => !e.closest('[role="dialog"]') && e.children.length === 0 && /Tarix bağlı sezona düşür/.test(e.textContent))
      .map((e) => `${e.closest('[role="status"], [role="alert"], li, section')?.tagName ?? e.tagName}: ${e.textContent.trim()}`),
  );
const browser = await launch();
try {
  for (const w of widths) {
    await step(`D-14 ${w}`, async () => {
      const p = await openApp(browser, '/finance?tab=opex', w);
      const posts = [];
      p.on('request', (r) => { if (r.method() === 'POST' && /\/v1\/finance\/events$/.test(new URL(r.url()).pathname)) posts.push(r.url()); });
      await wait(p, 1200);
      await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).first().click();
      await dialog(p).waitFor();
      await wait(p, 800);
      await dialog(p).getByRole('button', { name: /^Köhnə qeyd/ }).click();
      await dialog(p).locator('input[placeholder="0.00"]').first().fill('10');
      const d = dialog(p).locator('input[type="date"]').first();
      await d.fill('2025-06-01'); await d.blur(); await wait(p, 1500);
      show(`app ${w} closed season, note empty`, await state(p));
      await dialog(p).getByRole('button', { name: 'Məsrəfi qeyd et' }).click();
      await wait(p, 700);
      show(`app ${w} save click toasts`, await toasts(p));
      show(`app ${w} after save click`, { ...(await state(p)), posts: posts.length });
      await p.context().close();
    });
    await step(`D-16/17 ${w}`, async () => {
      const p = await openApp(browser, '/finance?tab=income', w);
      await wait(p, 1200);
      await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
      await dialog(p).waitFor();
      await wait(p, 800);
      await dialog(p).getByRole('combobox', { name: /^Məhsul & sort/ }).fill('Golden');
      await dialog(p).getByRole('option', { name: /^Golden — Alma/ }).first().click();
      await dialog(p).getByRole('textbox', { name: /^Miqdar/ }).fill('50');
      await wait(p, 1500);
      show(`app ${w} PHI`, await styleIn(p, (root, styleOf) => {
        const text = [...root.querySelectorAll('p')].find((e) => /PHI POZULMUŞ/.test(e.textContent));
        const input = [...root.querySelectorAll('input')].find((e) => /^Səbəb \(məcburi\)/.test(e.placeholder));
        return { text: text?.textContent.replace(/\s+/g, ' '), input: input && styleOf(input) };
      }));
      await dialog(p).getByRole('button', { name: /^İxrac$/ }).click();
      await dialog(p).getByRole('button', { name: /Nisyə/ }).click();
      const dates = dialog(p).locator('input[type="date"]');
      await dates.nth(0).fill('2026-11-01'); await dates.nth(0).blur(); await wait(p, 400);
      await dates.nth(1).fill('2026-11-15'); await dates.nth(1).blur(); await wait(p, 800);
      await dialog(p).locator('input[placeholder^="ölkə/şəhər"]').fill('a');
      await wait(p, 600);
      show(`app ${w} due-late + dest`, await styleIn(p, (root, styleOf) => {
        const late = [...root.querySelectorAll('span')].find((e) => /^Ödəniş tarixi keçib/.test(e.textContent.trim()));
        const reason = [...root.querySelectorAll('input')].find((e) => /ən azı 5/.test(e.placeholder));
        const dest = [...root.querySelectorAll('p')].find((e) => /MƏCBURİDİR/.test(e.textContent));
        const due = [...root.querySelectorAll('input[type="date"]')][1];
        return { late: late && styleOf(late), reason: reason && styleOf(reason), destError: dest && styleOf(dest), due: due && styleOf(due) };
      }));
      await p.context().close();
    });
    await step(`D-15 load ${w}`, async () => {
      const p = await openApp(browser, '/finance?tab=shipments', w);
      await wait(p, 1500);
      await p.getByRole('button', { name: 'GS-002 — partiya kartını aç' }).first().click();
      await wait(p, 1200);
      await dialog(p).getByRole('button', { name: '+ Xərc əlavə et' }).click();
      await wait(p, 1500);
      show(`app ${w} load linked`, await state(p));
      const farm = dialog(p).locator('select').first();
      await farm.selectOption({ label: 'Şamaxı Bağı' });
      await wait(p, 1500);
      show(`app ${w} after farm change`, await state(p));
      await p.context().close();
    });
  }
} finally {
  await browser.close();
  save('app');
}
