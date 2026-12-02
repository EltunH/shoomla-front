// Group BF slice BF3 (owner Q631 a, Q639 a): the builder's own live run on the app (http://localhost:5173, MSW mock),
// against the prototype run `out/bf3-capex-noparty-proto.txt`: a credit tara purchase without a supplier, its Sərmayə
// row and detail, «Təchizatçını yaz», the row's «Ödə», Kassa «Verəcək — kənar» before / after, the roles. Each step
// in a fresh context; nothing here edits a repo file.
// Usage: node scripts/parity/bf/bf3-tara-credit-app.mjs [width] [step regex]
import { box, dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { WRAP, logOf } from '../gates/ff/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n').slice(0, 3).join(' | '));
  }
};

/** Writes «Yeni tara alışı» 3 Plastik yeşik on «Nisyə», no supplier; answers the receipt number from the toast. */
async function writeNoParty(p) {
  await go(p, '/materials');
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1500);
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  const form = p.getByRole('dialog', { name: 'Tara qəbzi' });
  await form.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
  await wait(p, 500);
  await form.getByRole('spinbutton', { name: /^Say/ }).fill('3');
  await form.getByRole('button', { name: 'Nisyə (veriləcək)' }).click();
  await form.getByRole('combobox', { name: /^Tapşırıq verən/ }).click();
  await form.getByRole('option', { name: 'Elşən Quliyev', exact: true }).click();
  await wait(p, 500);
  await form.getByRole('button', { name: 'Qəbzi yaz' }).click();
  const written = await toastAfter(p);
  show('W toast', written);
  await wait(p, 1200);
  return written.join(' ').match(/TA-\d+/)?.[0] ?? null;
}
const capexRow = (p, doc) =>
  p.getByRole('button', { name: `${doc} — ətraflı bax` }).first().locator('xpath=ancestor::tr | ancestor::li').first();
const payable = async (p) => {
  await go(p, '/finance?tab=cash');
  await wait(p, 900);
  const button = p.getByRole('button', { name: /^Verəcək — kənar/ }).first();
  const text = (await button.count()) ? clean(await button.innerText()) : 'none';
  if (await button.count()) await button.click();
  await wait(p, 700);
  const lines = await p.locator('main').innerText();
  return { button: text, boxPak: clean(lines).match(/Box Pak MMC[^₼]*₼/g) ?? [] };
};
const openDetail = async (p, doc) => {
  await go(p, '/finance?tab=capex');
  await wait(p, 900);
  await p.getByRole('button', { name: `${doc} — ətraflı bax` }).first().click();
  await wait(p, 900);
  return dialog(p);
};
const detailLines = (d) =>
  d.locator('dl > div').evaluateAll((list) => list.map((div) => div.innerText.replace(/\s+/g, ' ').trim()));

try {
  await step('S Sahib: write, row, detail, pick, save, row, Kassa', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    show('K before', await payable(p));
    const doc = await writeNoParty(p);
    show('W doc', doc);
    await go(p, '/finance?tab=capex');
    await wait(p, 900);
    show('R row', clean(await capexRow(p, doc).innerText()));
    show('R row buttons', await capexRow(p, doc).locator('button').evaluateAll((bs) => bs.map((b) => `${b.innerText.trim()}|${b.getAttribute('aria-label') ?? b.title}`)));
    const d = await openDetail(p, doc);
    show('D box', await box(d));
    show('D lines', await detailLines(d));
    show('D block', clean(await d.locator('div', { hasText: 'TƏCHİZATÇI YAZ' }).last().innerText()));
    const save = d.getByRole('button', { name: 'Təchizatçını yaz' });
    show('D save disabled before pick', await save.isDisabled());
    await d.getByRole('combobox', { name: 'Təchizatçı' }).click();
    show('D options', await d.getByRole('option').allInnerTexts());
    await d.getByRole('option', { name: 'Box Pak MMC', exact: true }).click();
    await wait(p, 300);
    await save.dblclick();
    show('D toast', await toastAfter(p));
    await wait(p, 900);
    show('D writes', await logOf(p, '^PATCH /v1/finance/events/.*/party'));
    show('D lines after', await detailLines(d));
    show('D picker after', await d.getByRole('combobox', { name: 'Təchizatçı' }).count());
    show('D overflow', await overflow(p));
    await p.keyboard.press('Escape');
    await wait(p, 700);
    show('R row after', clean(await capexRow(p, doc).innerText()));
    show('R row buttons after', await capexRow(p, doc).locator('button').evaluateAll((bs) => bs.map((b) => `${b.innerText.trim()}|${b.getAttribute('aria-label') ?? b.title}`)));
    show('K after', await payable(p));
    await p.context().close();
  });

  await step('E Escape while picking writes nothing', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    const doc = await writeNoParty(p);
    const d = await openDetail(p, doc);
    await d.getByRole('combobox', { name: 'Təchizatçı' }).click();
    await d.getByRole('option', { name: 'Box Pak MMC', exact: true }).click();
    await p.keyboard.press('Escape');
    await wait(p, 300);
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('E dialogs', await p.locator('[role="dialog"]').count());
    show('E writes', await logOf(p, '^PATCH /v1/finance/events/.*/party'));
    await p.context().close();
  });

  // The roles (Mühasib picks, Viewer not) are the unit test's: a fresh context resets the mock, and only the materials
  // writers write a tara receipt, so a reader never sees the record in its own context.
  await step('A «Bütün bağlar»: no picker', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    const doc = await writeNoParty(p);
    await pickFarm(p, 'Bütün bağlar');
    const d = await openDetail(p, doc);
    show('A lines', await detailLines(d));
    show('A picker', await d.getByRole('combobox', { name: 'Təchizatçı' }).count());
    show('A block', await d.getByText('TƏCHİZATÇI YAZ').count());
    await p.context().close();
  });
} finally {
  await browser.close();
}
