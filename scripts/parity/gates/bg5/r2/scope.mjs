// Gate BG5 round 2: G-25 (tara mock scope by the user's own farms) and the BG6 fix f88e123e (finance mock scope) as
// read by the materials and tara screens: teskilat@ (Sezon Bağı, Böyük Bağ, «Bütün bağlar»), bos@ (Test Bağı,
// «Bütün bağlar»), sahib@ (Quba, «Bütün bağlar»; receipt form farm lists; Maliyyə rows of material purchases).
// Usage: node scripts/parity/gates/bg5/r2/scope.mjs [width] > <file outside the repo>
import { go, open, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const t0 = Date.now();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const browser = await launch();
let page;
const section = (title) => page.locator('section', { has: page.getByRole('heading', { name: title }) });
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const heads = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('section h2')].map((h) => h.closest('section').querySelector('div').innerText.replace(/\s+/g, ' ').trim().slice(0, 70)),
  );
const journalState = async () => {
  const j = section('Qəbz jurnalı');
  if (!(await j.count())) return 'no journal';
  const text = clean(await j.innerText());
  return { counter: text.match(/\d+ \/ \d+ qəbz/)?.[0] ?? null, error: /Məlumat yüklənmədi/.test(text), docs: [...new Set(text.match(/TA-\d+/g) ?? [])].slice(0, 12) };
};
const tara = async (s, farm) => {
  if (farm) await pickFarm(page, farm);
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 2200);
  return {
    journal: await journalState(),
    balance: section('Balans — kimdə nə var').count().then(async (n) => (n ? clean(await section('Balans — kimdə nə var').innerText()).slice(0, 160) : null)),
  };
};

try {
  console.log(`== width ${width} ==`);
  for (const [email, farms] of [
    ['teskilat', ['Sezon Bağı', 'Böyük Bağ', 'Bütün bağlar']],
    ['bos', ['Test Bağı', 'Bütün bağlar']],
    ['sahib', ['Quba Bağı', 'Bütün bağlar']],
  ]) {
    await step(email, async () => {
      const s = await open(browser, { email: `${email}@shoomla.az`, path: '/materials', width });
      page = s.page;
      for (const farm of farms) {
        await pickFarm(page, farm);
        await page.getByRole('button', { name: 'Anbar', exact: true }).click().catch(() => {});
        await wait(page, 1500);
        show(`${email} ${farm} Anbar heads`, await heads());
        const t = await tara(s);
        show(`${email} ${farm} Tara`, { journal: t.journal, balance: await t.balance });
      }
      if (email === 'teskilat') {
        // A type with an opening stock on «Sezon Bağı», then its journal row and «Bütün bağlar» (the mock still names
        // farms from the demo list in `farmName`, `handlers/tara.ts:20`).
        await pickFarm(page, 'Sezon Bağı');
        await page.getByRole('button', { name: 'Tara', exact: true }).click();
        await wait(page, 1500);
        await page.locator('main').getByRole('button', { name: 'Tara növü', exact: true }).click();
        const d = page.getByRole('dialog', { name: /^Yeni tara növü/ });
        await d.waitFor();
        await d.getByRole('textbox', { name: /^Ad/ }).fill('R2 sezon yeşiyi');
        await d.getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' }).fill('2');
        await d.getByRole('spinbutton', { name: 'İlkin qalıq (say)' }).fill('3');
        await wait(page, 1200);
        await d.getByRole('button', { name: 'Yadda saxla' }).click();
        await wait(page, 1800);
        show('teskilat Sezon journal first row', clean((await section('Qəbz jurnalı').getByRole('row').nth(1).allInnerTexts()).join(' ')));
        show('teskilat Sezon types', clean(await section(/^Tara növləri/).innerText()).slice(0, 200));
        show('teskilat Sezon balance', clean(await section('Balans — kimdə nə var').innerText()).slice(0, 200));
        await pickFarm(page, 'Bütün bağlar');
        await wait(page, 1800);
        show('teskilat all types', clean(await section(/^Tara növləri/).innerText()).slice(0, 200));
        show('teskilat all journal first row', clean((await section('Qəbz jurnalı').getByRole('row').nth(1).allInnerTexts()).join(' ')));
        show('teskilat all balance', clean(await section('Balans — kimdə nə var').innerText()).slice(0, 200));
      }
      show(`${email} materials/tara reads >= 400`, s.log.bad);
      show(`${email} tara-moves reads`, [...new Set(s.log.reqs.filter((r) => r.includes('/v1/tara-moves?')).map((r) => r.replace(/&page=\d+&limit=\d+/, '')))]);
      if (email === 'sahib') {
        // Receipt form farm lists (user.farms since G-25): «Köçürmə» «Hara».
        await pickFarm(page, 'Quba Bağı');
        await page.getByRole('button', { name: 'Tara', exact: true }).click();
        await wait(page, 1500);
        await page.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
        const form = page.getByRole('dialog', { name: 'Tara qəbzi' });
        await form.getByRole('combobox', { name: 'Qəbz növü' }).waitFor();
        await form.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('kocur');
        await wait(page, 1200);
        const to = form.getByRole('combobox', { name: /^Hara\b/ });
        await to.click();
        await wait(page, 500);
        show('sahib köçürmə «Hara» options', (await page.getByRole('option').allInnerTexts()).map(clean));
        await page.keyboard.press('Escape');
        await form.getByRole('button', { name: 'İmtina' }).click();
        await wait(page, 500);
      }
      // Maliyyə readers of material purchases and tara deposits (BG6 f88e123e changed the finance mock scope).
      for (const tab of ['capex', 'opex', 'cash']) {
        const r0 = s.log.reqs.length;
        await go(page, `/finance?tab=${tab}`);
        await wait(page, 1500);
        const text = clean(await page.locator('main').innerText());
        show(`${email} /finance ${tab}`, {
          ma: [...new Set(text.match(/MA-\d+/g) ?? [])],
          ta: [...new Set(text.match(/TA-\d+/g) ?? [])],
          error: /Məlumat yüklənmədi/.test(text),
          reads: s.log.reqs.slice(r0).filter((r) => r.startsWith('GET /v1/')).length,
        });
      }
      show(`${email} all reads >= 400`, s.log.bad);
      await s.context.close();
    });
  }
} finally {
  await browser.close();
  console.log(`(run ${Math.round((Date.now() - t0) / 1000)} s)`);
}
