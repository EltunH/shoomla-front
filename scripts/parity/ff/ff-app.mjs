// FF1 (FINAL-2026-12 «Frontend fixes before handoff»): the fix agent's own live run of the visible changes on the app
// (http://localhost:5173, MSW mock). Nothing is written. Rows: docs/inventory/drafts/ff-frontend-fixes.md.
// Usage: node scripts/parity/ff/ff-app.mjs [width] > scripts/parity/ff/out/ff-app-<width>.txt
import { dialog, go, open, show, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { WRAP_INIT, calls } from '../gates/bg5/fix-r1/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
/** The journal over every date (its «Təmizlə» / «Clear»), client-side, so the mock keeps its state. */
const journal = async (p) => {
  await go(p, '/field-work');
  const clear = p.getByRole('button', { name: /^(Təmizlə|Clear)$/ });
  if (await clear.count()) await clear.first().click();
  await p.getByText('Sİ-001').first().waitFor();
};
/** The app language without a reload: the header language control is not needed, the store is the app's. */
const english = async (p) => {
  await p.evaluate(() =>
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })),
  );
  await p.reload();
  await p.waitForLoadState('networkidle');
  await wait(p, 800);
};
/** The journal row (table at 1280) or card (phone) of a line. */
const rowOf = (p, docNo) => p.locator('tr:visible, li:visible', { hasText: docNo }).first();
const rowText = async (p, docNo) => clean(await rowOf(p, docNo).innerText());

try {
  // FF-1a: the Operator's plan drawer shows the preview's day wage (owner Q540 a).
  await step('FF-1a operator plan footer', async () => {
    const { page: p } = await open(browser, { email: 'operator@shoomla.az', width, init: WRAP_INIT });
    await journal(p);
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    const d = dialog(p);
    await d.getByText(/Günəmuzd haqqı · \d+ nəfər/).waitFor();
    await wait(p, 1200);
    const footer = await d.getByText(/Günəmuzd haqqı · \d+ nəfər/).locator('..').innerText();
    show('FF-1a footer', clean(footer));
    show('FF-1a preview posts', (await calls(p, '/work-entries/preview')).length);
    await p.context().close();
  });

  // FF-4a / FF-d-5: the crew text in English; FF-3 nothing breaks in az.
  await step('FF-4a crew text', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
    await journal(p);
    show('FF-4a az Sİ-010', await rowText(p, 'Sİ-010'));
    // The reload starts the mock again (the language is read at start); nothing here writes.
    await english(p);
    await journal(p);
    show('FF-4a en Sİ-010', await rowText(p, 'Sİ-010'));
    await p.context().close();
  });

  // FF-d-1 / FF-d-2: the piece line of Sİ-015 (TREE, 20 qepik) reads the preview's `rateE4` / unit.
  await step('FF-d1 piece preview', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
    await journal(p);
    await rowOf(p, 'Sİ-015').getByRole('button', { name: 'Tamamla' }).click();
    const d = dialog(p);
    await d.getByLabel(/Axşam: faktiki kəmiyyət/).fill('30');
    await wait(p, 1500);
    const text = clean(await d.innerText());
    show('FF-d1 piece line', text.match(/[^.]{0,40}× [\d ,]+ ₼ = [\d ,]+ ₼[^.]{0,40}/)?.[0] ?? 'none');
    await p.context().close();
  });

  // FF-4b: the bulk price meta line and the stock search in English.
  await step('FF-4b store place', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
    await english(p);
    await go(p, "/materials");
    await p.waitForLoadState('networkidle');
    await wait(p, 800);
    const bulk = p.getByRole('button', { name: /price/i }).first();
    show('FF-4b bulk button', clean(await bulk.innerText()));
    await bulk.click();
    const d = dialog(p);
    await d.getByRole('listitem').first().waitFor();
    show('FF-4b metas', (await d.locator('li .tnum').allInnerTexts()).slice(0, 3).map(clean));
    await p.keyboard.press('Escape');
    await p.context().close();
  });

  // FF-c1: the kvartal archive reason stops at 200.
  await step('FF-c1 archive reason', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
    await go(p, "/orchards/f1k2");
    await p.waitForLoadState('networkidle');
    await p.getByRole('button', { name: /^Sil$|Kvartalı sil|Arxivə/ }).first().click();
    const d = dialog(p);
    const field = d.getByRole('textbox');
    await field.fill('a'.repeat(250));
    show('FF-c1 maxLength / value length', [await field.getAttribute('maxlength'), (await field.inputValue()).length]);
    await p.context().close();
  });
} finally {
  await browser.close();
}
