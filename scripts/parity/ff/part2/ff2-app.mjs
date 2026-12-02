// FF2 (FINAL-2026-12 «Frontend fixes before handoff», part 2): the fix agent's own live run of the visible changes on
// the app (http://localhost:5173, MSW mock). Rows: docs/inventory/drafts/ff-frontend-fixes.md «Part 2».
// Usage: node scripts/parity/ff/part2/ff2-app.mjs [width] > scripts/parity/ff/part2/out/ff2-app-<width>.txt
import { dialog, go, open, overflow, show, wait } from '../../gates/bg5/lib.mjs';
import { launch } from '../../gates/bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const tara = async (p) => {
  await go(p, '/materials');
  await p.getByRole('button', { name: 'Tara', exact: true }).first().click();
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).first().waitFor();
};

try {
  // FF-e4: the receipt note and the count reason stop at 200.
  await step('FF-e4', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
    await tara(p);
    await p.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
    const d = dialog(p);
    const note = d.getByRole('textbox', { name: /^Qeyd/ });
    await note.fill('a'.repeat(250));
    show('FF-e4 receipt note length', (await note.inputValue()).length);
    show('FF-e4 overflow', await overflow(p));
    await p.context().close();
  });

  // FF-e7: a clean import file is listed by the catalogue spelling.
  await step('FF-e7', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
    await go(p, '/materials');
    await p.getByRole('button', { name: 'İmport' }).first().click();
    const d = dialog(p);
    await d
      .getByRole('textbox')
      .first()
      .fill('Material;Miqdar;Qiymət (₼/vahid);Qeyd\nparsinka (STOLBA);10;7\nTOPAZ 100 ec;1,5;2,25');
    await d.getByText(/2 yeni · 0 dəyişiksiz/).waitFor({ timeout: 8000 });
    const rows = await d.getByRole('list', { name: 'Önizləmə' }).getByRole('listitem').allInnerTexts();
    show('FF-e7 rows', rows.map(clean));
    show('FF-e7 overflow', await overflow(p));
    await p.context().close();
  });

  // Q622: the user form «İşçi» select.
  await step('Q622', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
    await go(p, '/registry/users');
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).first().click();
    const d = dialog(p);
    const person = d.getByLabel(/^İşçi/);
    await wait(p, 800);
    show('Q622 label', clean(await d.getByText(/^İşçi/).first().innerText()));
    show('Q622 options', (await person.locator('option').allInnerTexts()).map(clean));
    show('Q622 overflow', await overflow(p));
    await p.context().close();
  });

  // FF-g5: a closed lot's remainder in the Ziyan journal, no ×.
  await step('FF-g5', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
    await go(p, '/finance?tab=storage-lots');
    await p.getByRole('button', { name: /LT-001/ }).first().click();
    await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).first().click();
    await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).last().click();
    await wait(p, 1200);
    await p.keyboard.press('Escape');
    await go(p, '/finance?tab=write-offs');
    const row = p.locator('div', { hasText: /^.*Lot qalığı — LT-001/ }).last();
    await row.waitFor({ timeout: 8000 });
    const line = p.getByText(/^Lot qalığı — LT-001/).first();
    show('FF-g5 object', clean(await line.innerText()));
    show(
      'FF-g5 × buttons for it',
      await p.getByRole('button', { name: /Lot qalığı — LT-001/ }).evaluateAll((els) =>
        els.map((el) => el.getAttribute('aria-label')),
      ),
    );
    show('FF-g5 overflow', await overflow(p));
    await p.context().close();
  });
} finally {
  await browser.close();
}
