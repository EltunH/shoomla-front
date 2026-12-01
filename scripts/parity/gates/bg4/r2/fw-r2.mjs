// Gate BG4 round 2, field work: re-check of the round 1 fixes G-15 (machine name from the machine options), G-18 (a DTO
// row with wageShare 0 reads «Aylıq maaşlı») and the readers of the changed helpers, live on the MSW mock with the
// answers cut to the openapi DTO where the fix is about the DTO. Sahib on Quba Bağı unless named.
// Usage: SECTION=g18|g15 node scripts/parity/gates/bg4/r2/fw-r2.mjs [width] > scripts/parity/gates/bg4/r2/out/fw-r2-<section>-<width>.txt
import { chromium, clearFilters, DETAIL, go, LIST, lines, openStubbed, overflow, pickFarm, show, stripFn, takeBad, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const SECTION = process.env.SECTION ?? 'all';
const browser = await chromium.launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page?.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const fresh = async (rules, email = 'sahib@shoomla.az', farm = 'Quba Bağı') => {
  if (page) await page.context().close();
  page = await openStubbed(browser, '/field-work', width, email, 900, rules);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  if (farm) await pickFarm(page, farm).catch(() => show(`${email} farm pick failed`, farm));
  await clearFilters(page);
};
/** docNo -> row text of every journal row on screen. */
const rows = () =>
  page.locator('tbody tr').evaluateAll((trs) =>
    Object.fromEntries(
      trs
        .map((r) => r.innerText.replace(/\s+/g, ' ').trim())
        .map((t) => [t.match(/Sİ-\d+/)?.[0] ?? t.slice(0, 20), t]),
    ),
  );
const openDetail = async (docNo) => {
  await page.getByRole('button', { name: `${docNo} — ətraflı bax` }).click();
  await page.getByRole('dialog').waitFor();
  await wait(page, 1800);
  const text = lines(await page.getByRole('dialog').innerText());
  await page.keyboard.press('Escape');
  await wait(page, 500);
  return text;
};
console.log(`== width ${width} ==`);

if (SECTION === 'all' || SECTION === 'g18') {
  // G-18: the same rows with the mock extras (crew lines) and cut to the DTO; every row whose BRİQADA differs.
  for (const [email, farm] of [
    ['sahib@shoomla.az', 'Quba Bağı'],
    ['sahib@shoomla.az', 'Şamaxı Bağı'],
    ['operator@shoomla.az', null],
    ['aqronom@shoomla.az', null],
    ['baxis@shoomla.az', null],
  ]) {
    await step(`G-18 ${email} ${farm}`, async () => {
      await fresh([], email, farm);
      const mock = await rows();
      await fresh([{ method: 'GET', path: LIST, fn: stripFn({}) }], email, farm);
      const dto = await rows();
      show(`G-18 ${email} ${farm} rows mock / dto`, [Object.keys(mock).length, Object.keys(dto).length]);
      for (const [doc, text] of Object.entries(dto)) {
        const m = mock[doc] ?? 'absent';
        const monthly = /Aylıq maaşlı/;
        if (monthly.test(text) !== monthly.test(m) || /— 0 ₼/.test(text))
          show(`G-18 diff ${doc}`, { mock: m, dto: text });
      }
      show(`G-18 ${email} dto «Aylıq maaşlı» rows`, Object.entries(dto).filter(([, t]) => /Aylıq maaşlı/.test(t)).map(([d, t]) => `${d}: ${t}`));
      show('overflow', await overflow(page));
      show('bad', await takeBad(page));
    });
  }
}

if (SECTION === 'all' || SECTION === 'g15') {
  const machineLines = (text) => text.filter((l) => /Texnika|TEXNİKA|bu işdə|m\/saat|motor|Motor|Belarus|MTZ|saat yazılmayıb/.test(l));
  // G-15 DTO-only: the detail and «Tamamla» of a machine line per role.
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az', 'operator@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
    await step(`G-15 ${email}`, async () => {
      await fresh(
        [
          { method: 'GET', path: LIST, fn: stripFn({}) },
          { method: 'GET', path: DETAIL, fn: stripFn({}) },
        ],
        email,
        email === 'sahib@shoomla.az' || email === 'menecer@shoomla.az' ? 'Quba Bağı' : null,
      );
      await takeBad(page);
      for (const doc of ['Sİ-011', 'Sİ-007']) {
        const has = await page.getByRole('button', { name: `${doc} — ətraflı bax` }).count();
        if (!has) {
          show(`G-15 ${email} ${doc}`, 'no row');
          continue;
        }
        show(`G-15 ${email} ${doc} detail`, machineLines(await openDetail(doc)));
      }
      const done = page.getByRole('row', { name: /Sİ-011/ }).getByRole('button', { name: 'Tamamla', exact: true });
      if (await done.count()) {
        await done.click();
        await page.getByRole('dialog').waitFor();
        await wait(page, 1800);
        show(`G-15 ${email} Sİ-011 Tamamla`, lines(await page.getByRole('dialog').innerText()).filter((l) => /Motor-saat/.test(l)));
        await page.keyboard.press('Escape');
        await wait(page, 500);
      } else show(`G-15 ${email} Sİ-011 Tamamla`, 'no button');
      show(`G-15 ${email} bad`, await takeBad(page));
      show('overflow', await overflow(page));
    });
  }
  // The contract's answers the mock does not give: the machine options read refused (openapi: «every role that reads
  // machinery, and the operator» - the Aqronom's backend row has no machinery read), and a machine no longer «live».
  await step('G-15 Aqronom with the contract 403 on the options', async () => {
    await fresh(
      [
        { method: 'GET', path: LIST, fn: stripFn({}) },
        { method: 'GET', path: DETAIL, fn: stripFn({}) },
        { method: 'GET', path: '^/v1/machines/options', status: 403, body: { error: { code: 'FORBIDDEN_SCOPE', message: 'x', requestId: 'g' } } },
      ],
      'aqronom@shoomla.az',
      null,
    );
    show('G-15 Aqronom 403 Sİ-011 detail', machineLines(await openDetail('Sİ-011')));
    show('G-15 Aqronom 403 bad', await takeBad(page));
  });
  await step('G-15 Sahib, machine not in the live options (archived / sold)', async () => {
    await fresh([
      { method: 'GET', path: LIST, fn: stripFn({}) },
      { method: 'GET', path: DETAIL, fn: stripFn({}) },
      { method: 'GET', path: '^/v1/machines/options', fn: 'json.data = []; if (json.meta) json.meta.total = 0; return json;' },
    ]);
    show('G-15 not live Sİ-011 detail', machineLines(await openDetail('Sİ-011')));
  });
  // «Bütün bağlar»: the row's farm by the BR-05 extra (kept) or none (DTO).
  for (const keepFarm of [true, false]) {
    await step(`G-15 Bütün bağlar keepFarm ${keepFarm}`, async () => {
      await fresh(
        [
          { method: 'GET', path: LIST, fn: stripFn({}, { keepFarm }) },
          { method: 'GET', path: '^/v1/work-entries/[^/?]+\\?', fn: stripFn({}, { keepFarm }) },
        ],
        'sahib@shoomla.az',
        'Bütün bağlar',
      );
      await takeBad(page);
      const btn = page.getByRole('button', { name: 'Sİ-011 — ətraflı bax' });
      show(`G-15 all keepFarm ${keepFarm} buttons`, await btn.count());
      if (await btn.count()) {
        await btn.first().click();
        await wait(page, 1800);
        const d = page.getByRole('dialog');
        show(`G-15 all keepFarm ${keepFarm} detail`, (await d.count()) ? machineLines(lines(await d.innerText())) : 'no dialog');
        await page.keyboard.press('Escape');
      }
      show(`G-15 all keepFarm ${keepFarm} bad`, await takeBad(page));
    });
  }
  // The other readers of the options cache (key fieldWorkKeys.machines): the plan drawer's machine select.
  await step('G-15 plan drawer machine select after a detail', async () => {
    await fresh([
      { method: 'GET', path: LIST, fn: stripFn({}) },
      { method: 'GET', path: DETAIL, fn: stripFn({}) },
    ]);
    await openDetail('Sİ-011');
    await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).click();
    const drawer = page.getByRole('dialog', { name: 'Yeni əməliyyat' });
    await drawer.waitFor();
    await wait(page, 1500);
    const sel = drawer.getByRole('combobox', { name: /Texnika/ }).first();
    show('G-15 drawer machine combobox', await sel.count());
    if (await sel.count()) {
      await sel.click();
      await wait(page, 400);
      show('G-15 drawer machine options', await page.getByRole('option').allInnerTexts());
      await page.keyboard.press('Escape');
    }
    show('G-15 drawer bad', await takeBad(page));
  });
}
show('console', page?.__bad ?? []);
await browser.close();
