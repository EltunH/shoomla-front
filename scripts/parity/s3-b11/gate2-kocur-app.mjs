// Gate S3 B11e2b (round 2), app: the round 1 fixes of the «Tara qəbzi» form (G-1) on the dev server (MSW seed).
// Modes:
//   `off`        Şamaxı turns its «Plastik yeşik» off, «Qaytar»: form, save at Say 10, the body, journal, both blocks.
//   `kind <k>`   the same «Qaytar», kind → k → kocur, «Hara» Quba Bağı, save: is the return (off type, link) kept?
//   `from <on>`  «Qaytar» on Şamaxı's «Plastik yeşik» (on = active, off = switched off): «Haradan» → Quba Bağı (the
//                derived type switch), «Hara» Şamaxı Bağı, save: the body has no `typeIdTo` / `ret`; off also back to Şamaxı.
//   `new`        «Yeni tara qəbzi» in Quba and in Şamaxı (yeşik off): each of the seven kinds, the type select, the
//                save rule with the places and fields filled.
//   `loc`        the location detail «Qaytar» (qayıt from a party, P:11561): form, save, body.
// Usage: node scripts/parity/s3-b11/gate2-kocur-app.mjs <mode> [arg] [width]
import { chromium, openApp } from '../proto.mjs';

const mode = process.argv[2] ?? 'off';
const arg = ['kind', 'from'].includes(mode) ? process.argv[3] : null;
const width = Number(process.argv[arg ? 4 : 3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const blockSel = (p) => p.locator('section', { has: p.getByRole('heading', { name: 'Bağlararası köçürmə' }) });
const blockRows = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('h2')].find((e) => e.innerText.trim() === 'Bağlararası köçürmə');
    const b = h?.closest('section');
    return b ? [...b.querySelectorAll(':scope > h3, :scope > ul > li, :scope > div')].map((c) => c.innerText.replace(/\n+/g, ' · ')) : null;
  });
const modal = (p) =>
  dialog(p).evaluate((card) => ({
    inputs: [...card.querySelectorAll('input')].map((i) => `${i.type} «${i.value}»`),
    selects: [...card.querySelectorAll('select')].map((s) => `${s.value}=${s.options[s.selectedIndex]?.text ?? '(none)'} [${[...s.options].map((o) => o.text.split(' · ')[0]).join(',')}]`),
    lines: card.innerText.split('\n').filter((t) => /çatmır|seçin|yazın|eyni|AŞIR|balans|anbarda|Dəyər|₼ \(/i.test(t)),
    saveDisabled: [...card.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Qəbzi yaz')?.disabled ?? null,
  }));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
const journalTop = (p) => p.locator('section', { has: p.getByRole('heading', { name: 'Qəbz jurnalı' }) }).locator('tbody tr').evaluateAll((a) => a.slice(0, 1).map((tr) => [...tr.cells].map((c) => c.innerText).join(' / ')));
const typesRows = (p) => p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) }).locator('li').evaluateAll((a) => a.map((li) => li.innerText.replace(/\n+/g, ' · ')));
async function appFarm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 900);
}
async function tab(p) {
  await p.getByText(/Anbarda|Hələ/).first().waitFor({ timeout: 15000 }).catch(() => {});
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1200);
}
async function pick(p, label, item) {
  await dialog(p).getByRole('combobox', { name: label }).click();
  await p.getByRole('option', { name: item, exact: true }).click();
  await wait(p);
}
const firstOption = async (p, label) => {
  const box = dialog(p).getByRole('combobox', { name: label });
  if (!(await box.count()) || (await box.inputValue())) return;
  await box.click();
  await p.getByRole('listbox').getByRole('option').first().click();
  await wait(p);
};
const qaytar = (p, name) => blockSel(p).locator('li', { hasText: name }).getByRole('button', { name: 'Qaytar' });
const spyPosts = (p) =>
  p.evaluate(() => {
    window.__posts = [];
    const f = window.fetch;
    window.fetch = (input, init) => {
      if (init?.method === 'POST') window.__posts.push(`${String(input instanceof Request ? input.url : input).replace(/^.*\/v1/, '')} ${init.body}`);
      return f(input, init);
    };
  });
const posts = (p) => p.evaluate(() => window.__posts.filter((x) => !x.includes('preview')));
const kindSel = (p) => dialog(p).getByRole('combobox', { name: 'Qəbz növü' });
async function offAndReturn(p, off = true) {
  await tab(p);
  await appFarm(p, 'Şamaxı Bağı');
  if (off) {
    await p.locator('li', { has: p.getByRole('button', { name: 'Plastik yeşik', exact: true }) }).getByRole('button', { name: 'Aktiv' }).click();
    await wait(p, 900);
  }
  await spyPosts(p);
  await qaytar(p, 'Plastik yeşik').click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await wait(p, 900);
  show('A1 Qaytar form', await modal(p));
}
async function saveAndReport(p) {
  await wait(p, 900);
  show('S0 before save', await modal(p));
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click({ timeout: 3000 }).catch(() => show('S0 save', 'not clickable'));
  await wait(p, 1500);
  show('S1 posts', await posts(p));
  show('S1 toasts', await toasts(p));
  show('S1 dialog open', await dialog(p).count());
  show('S1 journal', await journalTop(p));
  show('S1 block Şamaxı', await blockRows(p));
}

try {
  if (mode === 'off') {
    const p = await openApp(browser, '/materials', width);
    await offAndReturn(p);
    await saveAndReport(p);
    show('S2 types Şamaxı', await typesRows(p));
    await appFarm(p, 'Quba Bağı');
    show('S3 block Quba', await blockRows(p));
    show('S3 types Quba', await typesRows(p));
  }

  if (mode === 'kind') {
    const p = await openApp(browser, '/materials', width);
    await offAndReturn(p);
    await kindSel(p).selectOption(arg);
    await wait(p, 900);
    show(`K1 kind ${arg}`, await modal(p));
    await kindSel(p).selectOption('kocur');
    await wait(p, 900);
    show('K2 kind back to kocur', await modal(p));
    await pick(p, /^Hara\b/, 'Quba Bağı');
    await saveAndReport(p);
  }

  if (mode === 'from') {
    const p = await openApp(browser, '/materials', width);
    await offAndReturn(p, arg === 'off');
    await pick(p, /^Haradan/, 'Quba Bağı');
    await wait(p, 900);
    show('F1 Haradan Quba Bağı', await modal(p));
    if (arg === 'off') {
      await pick(p, /^Haradan/, 'Şamaxı Bağı');
      await wait(p, 900);
      show('F2 Haradan back to Şamaxı Bağı', await modal(p));
      await pick(p, /^Hara\b/, 'Quba Bağı');
    } else {
      await pick(p, /^Hara\b/, 'Şamaxı Bağı');
    }
    await saveAndReport(p);
  }

  if (mode === 'new') {
    for (const [farm, off] of [['Quba Bağı', false], ['Şamaxı Bağı', true]]) {
      const p = await openApp(browser, '/materials', width);
      await tab(p);
      await appFarm(p, farm);
      if (off) {
        await p.locator('li', { has: p.getByRole('button', { name: 'Plastik yeşik', exact: true }) }).getByRole('button', { name: 'Aktiv' }).click();
        await wait(p, 900);
      }
      for (const kind of ['gonder', 'qayit', 'satis', 'alis', 'qaldi', 'itki', 'kocur']) {
        await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
        await dialog(p).getByTestId('tara-balance').waitFor();
        await kindSel(p).selectOption(kind);
        await wait(p, 900);
        const opened = await modal(p);
        await dialog(p).getByRole('spinbutton', { name: /^Say/ }).fill('1');
        await wait(p, 900);
        await firstOption(p, /^Haradan/);
        await firstOption(p, /^Hara\b/);
        if (kind === 'itki') await dialog(p).getByRole('textbox', { name: /^İtki/ }).fill('gate test');
        if (kind === 'alis') await dialog(p).getByRole('checkbox').first().uncheck().catch(() => {});
        await wait(p, 900);
        show(`N ${farm} ${kind}`, { opened: opened.selects[1], filled: await modal(p) });
        await dialog(p).getByRole('button', { name: 'İmtina' }).click();
        await wait(p);
      }
      await p.context().close();
    }
  }

  if (mode === 'loc') {
    const p = await openApp(browser, '/materials', width);
    await tab(p);
    await spyPosts(p);
    const balance = p.locator('section', { has: p.getByRole('heading', { name: /^Balans/ }) });
    const places = await balance.getByRole('button').evaluateAll((a) => a.map((b) => b.innerText.split('\n')[0]));
    show('L0 places', places);
    for (const name of places) {
      await balance.getByRole('button', { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).first().click();
      await wait(p, 900);
      const ret = p.getByRole('dialog').first().getByRole('button', { name: 'Qaytar', exact: true });
      if (await ret.count()) {
        show('L1 place with Qaytar', name);
        await ret.first().click();
        await dialog(p).getByTestId('tara-balance').waitFor();
        await wait(p, 900);
        show('L2 form', await modal(p));
        await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
        await wait(p, 1500);
        show('L3 posts', await posts(p));
        show('L3 toasts', await toasts(p));
        show('L3 journal', await journalTop(p));
        break;
      }
      await p.getByRole('dialog').first().getByRole('button', { name: 'Bağla' }).last().click();
      await wait(p);
    }
  }
} finally {
  await browser.close();
}
