// Gate BG4 round 2, irrigation (app side): G-1 (lake dimensions → «= … m³» from the backend figure), G-2 («Sil / Arxiv» and
// «Geri qaytar» by the `registry:lakes` VOID cell) and G-4 (tab, filters and segment kept across modules), with the
// readers of the changed helpers and the point 5 edge set. MSW mock; writes stay in the page's mock db.
// Usage: SECTION=g1|g2|g4 node scripts/parity/gates/bg4/r2/ir-r2-app.mjs [width] > scripts/parity/gates/bg4/r2/out/ir-r2-app-<section>-<width>.txt
import { chromium, go, lines, openStubbed, overflow, pickFarm, show, takeBad, takeLog, toasts, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const SECTION = process.env.SECTION ?? 'all';
const on = (s) => SECTION === 'all' || SECTION === s;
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
const fresh = async (email = 'sahib@shoomla.az', farm = 'Quba Bağı', rules = null, backendMe = false) => {
  if (page) await page.context().close();
  page = await openStubbed(browser, '/irrigation', width, email, 900, rules);
  if (backendMe) {
    // The mock answers `/me` in the backend's organisation-wide row shape on request (src/mocks/backendMe.ts:294-296).
    await page.evaluate(() => sessionStorage.setItem('shoomla.mock.meShape', 'backend'));
    await page.reload();
    await page.waitForLoadState('networkidle');
    await wait(page, 1500);
  }
  if (farm) await pickFarm(page, farm).catch(() => show(`${email} farm pick failed`, farm));
  if (!new URL(page.url()).pathname.startsWith('/irrigation')) await go(page, '/irrigation');
  await wait(page, 800);
};
const tab = async (name) => {
  await page.getByRole('tab', { name }).click();
  await wait(page, 900);
};
const selectedTab = () => page.locator('[role=tab][aria-selected=true]').allInnerTexts();
const dimLine = (d) => d.getByText(/^= .* m³$|en × uzunluq/).allInnerTexts();
const editLake = async (name) => {
  await page.getByRole('listitem').filter({ hasText: name }).getByRole('button', { name: 'Redaktə' }).first().click();
  const d = page.getByRole('dialog', { name: 'Gölü redaktə et' });
  await d.waitFor();
  await wait(page, 600);
  return d;
};
console.log(`== width ${width} ==`);

if (on('g1')) {
  await step('G-1 edit Göl №1 (saved by dimensions)', async () => {
    await fresh();
    await tab('Göllər');
    show('G-1 cards', (await page.getByRole('listitem').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').slice(0, 160)));
    const d = await editLake('Göl №1');
    const box = (label) => d.getByRole('textbox', { name: label, exact: true });
    show('G-1 saved values', [await box('en, m').inputValue(), await box('uzunluq, m').inputValue(), await box('dərinlik, m').inputValue()]);
    show('G-1 saved line', await dimLine(d));
    const depth = await box('dərinlik, m').inputValue();
    for (const v of ['', '0', 'abc', '-3', '0,001', '0,004', '4', '2,50', depth, ` ${depth} `]) {
      await box('dərinlik, m').fill(v);
      await wait(page, 200);
      show(`G-1 depth «${v}»`, await dimLine(d));
    }
    // Width back and forth: the same centimetres typed another way.
    const w = await box('en, m').inputValue();
    await box('en, m').fill(`${w},0`);
    await wait(page, 200);
    show(`G-1 width «${w},0»`, await dimLine(d));
    await box('en, m').fill(w);
    // Mode to the volume and back.
    await d.getByRole('button', { name: 'Həcm yazıram (m³)' }).click();
    await wait(page, 300);
    show('G-1 volume mode line', await dimLine(d));
    show('G-1 volume mode value', await d.getByRole('textbox', { name: /Həcm, m³/ }).inputValue().catch(() => 'n/a'));
    await d.getByRole('button', { name: 'Ölçülərdən hesabla' }).click();
    await wait(page, 300);
    show('G-1 back to dims line', await dimLine(d));
    show('G-1 dialog width', await d.evaluate((n) => Math.round((n.querySelector('[class*=rounded]') ?? n).getBoundingClientRect().width)));
    await d.getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 400);
  });
  await step('G-1 a lake saved by the volume, switched to dimensions', async () => {
    const names = (await page.getByRole('listitem').allInnerTexts()).map((t) => t.split('\n')[0].trim());
    show('G-1 lake names', names);
    for (const name of names.filter((n) => n && n !== 'Göl №1').slice(0, 2)) {
      const d = await editLake(name);
      show(`G-1 ${name} mode buttons`, await d.getByRole('button', { name: /Həcm yazıram|Ölçülərdən/ }).evaluateAll((b) => b.map((x) => `${x.innerText}:${x.getAttribute('aria-pressed')}`)));
      await d.getByRole('button', { name: 'Ölçülərdən hesabla' }).click();
      await wait(page, 300);
      show(`G-1 ${name} dims line empty`, await dimLine(d));
      await d.getByRole('textbox', { name: 'en, m', exact: true }).fill('10');
      await d.getByRole('textbox', { name: 'uzunluq, m', exact: true }).fill('20');
      await d.getByRole('textbox', { name: 'dərinlik, m', exact: true }).fill('3');
      await wait(page, 200);
      show(`G-1 ${name} dims 10×20×3`, await dimLine(d));
      await d.getByRole('button', { name: 'İmtina' }).click();
      await wait(page, 400);
    }
  });
  await step('G-1 new lake by dimensions, saved, reopened', async () => {
    await page.getByRole('button', { name: 'Yeni göl' }).first().click();
    const d = page.getByRole('dialog', { name: 'Yeni göl' });
    await d.waitFor();
    await d.getByRole('textbox', { name: /^Ad/ }).fill('R2-Göl');
    await d.getByRole('button', { name: 'Ölçülərdən hesabla' }).click();
    show('G-1 new dims line empty', await dimLine(d));
    await d.getByRole('textbox', { name: 'en, m', exact: true }).fill('10');
    show('G-1 new dims one field', await dimLine(d));
    await d.getByRole('textbox', { name: 'uzunluq, m', exact: true }).fill('20');
    await d.getByRole('textbox', { name: 'dərinlik, m', exact: true }).fill('2,5');
    await wait(page, 200);
    show('G-1 new dims 10×20×2,5', await dimLine(d));
    await takeLog(page);
    await d.getByRole('button', { name: 'Yadda saxla' }).dblclick();
    await wait(page, 1500);
    show('G-1 new POSTs', (await takeLog(page)).filter((c) => c.method === 'POST').map((c) => ({ path: c.path, dims: c.body?.dimensions, vol: c.body?.volumeMilli })));
    show('G-1 new toasts', await toasts(page));
    show('G-1 new card', (await page.getByRole('listitem').filter({ hasText: 'R2-Göl' }).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')));
    const e = await editLake('R2-Göl');
    show('G-1 R2-Göl reopened line', await dimLine(e));
    await e.getByRole('button', { name: 'İmtina' }).click();
    show('overflow', await overflow(page));
    show('bad', await takeBad(page));
  });
  for (const email of ['menecer@shoomla.az', 'operator@shoomla.az']) {
    await step(`G-1 ${email}`, async () => {
      await fresh(email, null);
      await tab('Göllər');
      const d = await editLake('Göl №1');
      show(`G-1 ${email} saved line`, await dimLine(d));
      await d.getByRole('textbox', { name: 'dərinlik, m', exact: true }).fill('4');
      show(`G-1 ${email} depth 4`, await dimLine(d));
      await d.getByRole('button', { name: 'İmtina' }).click();
    });
  }
}

if (on('g2')) {
  const ME = '^/v1/auth/me';
  const grant = `const d = json.data ?? json; for (const c of d.permissions ?? []) if (c.subject === 'registry:lakes' && !c.actions.includes('void')) c.actions.push('void'); return json;`;
  const revoke = `const d = json.data ?? json; for (const c of d.permissions ?? []) if (c.subject === 'registry:lakes') c.actions = c.actions.filter((a) => a !== 'void'); return json;`;
  const probe = async (tag) => {
    await tab('Göllər');
    const edit = page.getByRole('button', { name: 'Redaktə' });
    let remove = 'no edit';
    if (await edit.count()) {
      await edit.first().click();
      await wait(page, 600);
      remove = await page.getByRole('dialog').getByRole('button', { name: 'Sil / Arxiv' }).count();
      await page.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click().catch(() => {});
      await wait(page, 300);
    }
    const archive = page.getByRole('button', { name: /Arxiv göllər/ });
    let restore = 'no archive list';
    if (await archive.count()) {
      await archive.click();
      await wait(page, 400);
      restore = await page.getByRole('button', { name: 'Geri qaytar' }).count();
    }
    show(`G-2 ${tag}`, { edit: await edit.count(), remove, restore });
  };
  for (const [email, farm] of [
    ['sahib@shoomla.az', 'Quba Bağı'],
    ['menecer@shoomla.az', null],
    ['operator@shoomla.az', null],
    ['aqronom@shoomla.az', null],
    ['baxis@shoomla.az', null],
    ['teskilat@shoomla.az', 'Bütün bağlar'],
    ['yeni@shoomla.az', null],
  ]) {
    await step(`G-2 ${email}`, async () => {
      await fresh(email, farm);
      await probe(`${email} ${farm ?? ''}`);
    });
  }
  // A Menecer whose backend row has VOID on registry:lakes (grantable, grant-rules.ts:105), and an Operator likewise.
  for (const email of ['menecer@shoomla.az', 'operator@shoomla.az', 'aqronom@shoomla.az']) {
    await step(`G-2 ${email} backend /me default`, async () => {
      await fresh(email, null, null, true);
      await probe(`${email} backend /me default row`);
    });
    await step(`G-2 ${email} granted`, async () => {
      await fresh(email, null, [{ method: 'GET', path: ME, fn: grant }], true);
      await probe(`${email} with registry:lakes void`);
      show(`G-2 ${email} bad`, await takeBad(page));
    });
  }
  // The Menecer granted, on Göl №2 (no facts, no kvartal served? the mock decides): open «Sil / Arxiv» and send; the
  // mock's answer is shown (the backend decides by the cell).
  await step('G-2 Menecer granted, archive send', async () => {
    await fresh('menecer@shoomla.az', null, [{ method: 'GET', path: ME, fn: grant }], true);
    await tab('Göllər');
    await page.getByRole('button', { name: 'Redaktə' }).first().click();
    await wait(page, 600);
    const rm = page.getByRole('dialog').getByRole('button', { name: 'Sil / Arxiv' });
    if (await rm.count()) {
      await rm.click();
      await wait(page, 600);
      const small = page.getByRole('dialog').last();
      show('G-2 Menecer remove dialog', lines(await small.innerText()).slice(0, 6));
      const reason = small.getByRole('textbox');
      if (await reason.count()) await reason.first().fill('sınaq səbəbi');
      await takeLog(page);
      await small.getByRole('button', { name: /^(Arxivə göndər|Sil)$/ }).last().click();
      await wait(page, 1500);
      show('G-2 Menecer remove writes', (await takeLog(page)).filter((c) => c.method !== 'GET').map((c) => `${c.method} ${c.path}`));
      show('G-2 Menecer remove toasts', await toasts(page));
      show('G-2 Menecer remove bad', await takeBad(page));
      const arch = page.getByRole('button', { name: /Arxiv göllər/ });
      if (await arch.count()) {
        await arch.click();
        await wait(page, 400);
        show('G-2 Menecer granted «Geri qaytar»', await page.getByRole('button', { name: 'Geri qaytar' }).count());
      } else show('G-2 Menecer granted archive list', 'none');
    } else show('G-2 Menecer remove', 'no button');
  });
  // The other toggles read through the same TOGGLE_CELLS loop: the Menecer's field-work cancel and PHI controls.
  await step('G-2 Menecer field-work toggles', async () => {
    await fresh('menecer@shoomla.az', null);
    await go(page, '/field-work');
    show('G-2 Menecer cancel buttons', await page.getByRole('button', { name: /planını ləğv et$/ }).count());
    await page.getByRole('button', { name: 'Sİ-027 — ətraflı bax' }).click().catch(() => {});
    await wait(page, 1500);
    show('G-2 Menecer PHI mark', await page.getByRole('button', { name: 'Partiya həll edildi' }).count());
    await page.keyboard.press('Escape');
  });
  // The Sahib with a /me row whose lakes cell has no void: the Sahib's rights are the role's (accessOf), unchanged.
  await step('G-2 Sahib, lakes void revoked in /me', async () => {
    await fresh('sahib@shoomla.az', 'Quba Bağı', [{ method: 'GET', path: ME, fn: revoke }], true);
    await probe('Sahib with registry:lakes void revoked');
  });
}

if (on('g4')) {
  const filterState = () =>
    page.locator('main').evaluate((m) =>
      [...m.querySelectorAll('input, select')]
        .filter((n) => n.offsetParent !== null)
        .map((n) => `${n.getAttribute('aria-label') ?? n.getAttribute('placeholder') ?? n.name ?? n.type}=${n.value}`),
    );
  const pressed = () => page.locator('main [aria-pressed=true]').allInnerTexts();
  await step('G-4 tab, filters, segment across modules', async () => {
    await fresh();
    show('G-4 first tab', await selectedTab());
    // Segment on Qrafik.
    const seg = page.getByRole('group', { name: /./ }).filter({ has: page.getByRole('button', { name: /Bitmiş|Bitən|Hamısı/ }) }).first();
    const segButtons = await seg.getByRole('button').allInnerTexts();
    show('G-4 segments', segButtons);
    await seg.getByRole('button').nth(2).click();
    await wait(page, 600);
    show('G-4 pressed before', await pressed());
    // Jurnal filters.
    await tab('Jurnal');
    show('G-4 journal filters (start)', await filterState());
    const search = page.locator('main input[type=search], main input[type=text]').first();
    await search.fill('Göl');
    const date = page.locator('main input[type=date]').first();
    if (await date.count()) await date.fill('2026-09-01');
    await wait(page, 900);
    const set = await filterState();
    show('G-4 journal filters (set)', set);
    const listBefore = (await page.locator('main ul').first().innerText().catch(() => '')).split('\n').length;
    await go(page, '/field-work');
    await go(page, '/irrigation');
    show('G-4 tab after return', await selectedTab());
    show('G-4 journal filters after return', await filterState());
    show('G-4 journal list lines before / after', [listBefore, (await page.locator('main ul').first().innerText().catch(() => '')).split('\n').length]);
    await tab('Suvarma qrafiki');
    show('G-4 pressed after return', await pressed());
    // Göllər kept.
    await tab('Göllər');
    await go(page, '/orchards');
    await go(page, '/irrigation');
    show('G-4 Göllər after /orchards', await selectedTab());
    // A farm switch: the tab stays, the farm-bound filters reset.
    await tab('Jurnal');
    await pickFarm(page, 'Şamaxı Bağı');
    show('G-4 after farm switch tab', await selectedTab());
    show('G-4 after farm switch filters', await filterState());
    await pickFarm(page, 'Quba Bağı');
    show('G-4 back on Quba filters', await filterState());
    // The kvartal detail «Bu sezon su» link opens Jurnal even when Göllər was kept.
    await tab('Göllər');
    await go(page, '/orchards/f1k3');
    const link = page.getByRole('link', { name: /suvarma|saat|Jurnal/i }).filter({ has: page.locator(':scope') });
    const hrefs = await page.locator('a[href*="/irrigation"]').evaluateAll((a) => a.map((x) => `${x.innerText.trim().slice(0, 40)} -> ${x.getAttribute('href')}`));
    show('G-4 f1k3 irrigation links', hrefs);
    if (hrefs.length) {
      await page.locator('a[href*="/irrigation"]').first().click();
      await wait(page, 1500);
      show('G-4 after the link url / tab', [new URL(page.url()).pathname + new URL(page.url()).search, ...(await selectedTab())]);
      // Then a tab change on the linked URL and a module round trip.
      await tab('Göllər');
      await go(page, '/field-work');
      await go(page, '/irrigation');
      show('G-4 after link + Göllər + round trip', await selectedTab());
    }
    void link;
    // A reload starts from the defaults (the store is not persisted).
    await page.reload();
    await page.waitForLoadState('networkidle');
    await wait(page, 1500);
    show('G-4 after reload tab', await selectedTab());
    show('overflow', await overflow(page));
    show('bad', await takeBad(page));
  });
  await step('G-4 sign out, another user', async () => {
    await fresh();
    await tab('Göllər');
    await go(page, '/field-work');
    await page.getByRole('button', { name: /Çıxış|Hesab|Profil/ }).first().click().catch(() => {});
    await wait(page, 400);
    const out = page.getByRole('menuitem', { name: /Çıxış/ }).or(page.getByRole('button', { name: /^Çıxış/ }));
    show('G-4 sign-out controls', await out.count());
    if (await out.count()) {
      await out.first().click();
      await wait(page, 1200);
      await page.getByLabel('E-poçt').fill('menecer@shoomla.az');
      await page.getByLabel('Parol').fill('demo1234');
      await page.getByRole('button', { name: 'Daxil ol' }).click();
      await page.waitForLoadState('networkidle');
      await wait(page, 1200);
      await go(page, '/irrigation');
      show('G-4 next user tab', await selectedTab());
    }
  });
}
show('console', page?.__bad ?? []);
await browser.close();
