// Group RS slice RS4a (Registry «Tənzimləmələr»: frame, number rows, level names, thresholds, alerts), app side, MSW
// mock (Sahib, Quba Bağı unless named), to compare with rs4-proto.mjs parts layout, inputs, terms, pct, seg, roles,
// allfarms. Parts: layout (title, cards, rows, controls, styles, no sideways scroll), inputs (the save rules of owner
// Q337 a / Q338 a: blur, Tab, Enter, ✓, '' / 0 / abc / 12.5, toasts), terms (chip, typed, blank; the land page and the
// new kvartal form read them), readers (start point and row spacing prefill the new kvartal form), roles (Mühasib reads,
// Menecer writes), allfarms («Bütün bağlar» view only, Q336 a).
// Usage: node scripts/parity/s3-rs/rs4a-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import { chromium, start, show, wait, toasts, clearToasts, toastAfter, navTo, registryTab, pickFarm } from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const LEASE = 'İcarə bitmə xəbərdarlığı (gün)';

async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}
const open = async (email) => {
  const p = await start(browser, '/registry/config', width, email);
  await p.getByRole('heading', { name: 'Bağ & Torpaq defaultları' }).waitFor({ timeout: 8000 }).catch(() => undefined);
  await wait(p, 300);
  return p;
};
const style = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${(e.innerText ?? '').trim().slice(0, 60).replace(/\n+/g, ' / ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.padding}|${c.borderRadius}|${c.borderTopColor}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; });
const field = (p, label) => p.getByRole('textbox', { name: label, exact: true });
const value = (p, label) => field(p, label).inputValue();
const errorOf = (p, label) => field(p, label).evaluate((input) => (input.getAttribute('aria-describedby') ? document.getElementById(input.getAttribute('aria-describedby'))?.innerText : null));
const patches = (p) => p.evaluate(() => window.__patches ?? 0);
const countPatches = (p) => p.evaluate(() => {
  window.__patches = 0;
  const orig = window.fetch;
  window.fetch = (input, init) => { if ((init?.method ?? '') === 'PATCH') window.__patches += 1; return orig(input, init); };
});

try {
  await run('layout', async () => {
    const p = await open();
    show('L title / subtitle', [await p.locator('h1').innerText(), await p.locator('h1 + p').innerText()]);
    show('L header buttons', await p.locator('main h1').locator('xpath=ancestor::div[2]').locator('button').count());
    show('L banner', await p.getByText('Bu modulda rolunuz yalnız baxışdır', { exact: false }).count());
    show('L cards', await p.locator('main section').evaluateAll((a) => a.map((s) => { const r = s.getBoundingClientRect(); const c = getComputedStyle(s); return `${s.querySelector('h2')?.innerText}|${Math.round(r.x)} ${Math.round(r.width)}x${Math.round(r.height)}|${c.borderTopColor}|${c.borderRadius}`; })));
    show('L card gap', await p.locator('main section').evaluateAll((a) => a.slice(1).map((s, i) => Math.round(s.getBoundingClientRect().top - a[i].getBoundingClientRect().bottom))));
    const head = p.locator('main section').first().locator('div').first();
    show('L head', await style(head));
    show('L head title', await style(p.locator('main section h2').first()));
    const row = p.locator('main section').first().locator(':scope > div').nth(1);
    show('L row', await style(row));
    show('L row label / desc', [await style(row.locator('p').first()), await style(row.locator('p').nth(1))]);
    show('L rows', await p.locator('main section > div:not(:first-child)').evaluateAll((a) => a.map((r) => `${r.querySelector('p').innerText}|${Math.round(r.getBoundingClientRect().height)}|ctl x ${Math.round(r.lastElementChild.getBoundingClientRect().x)}`)));
    show('L inputs', await p.locator('main input').evaluateAll((a) => a.map((i) => `${i.getAttribute('aria-label')}=«${i.value}» ph «${i.placeholder}» ${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)} ${getComputedStyle(i).fontSize} r${getComputedStyle(i).borderRadius} ${getComputedStyle(i).padding} dis=${i.disabled} tnum=${i.classList.contains('tnum')}`)));
    show('L segments', await p.locator('main [role="group"]').evaluateAll((a) => a.map((g) => `${g.getAttribute('aria-label')}: ${[...g.querySelectorAll('button')].map((b) => `${b.innerText}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)} ${getComputedStyle(b).backgroundColor} dis=${b.disabled}`).join(' · ')}`)));
    show('L hints', await p.getByText(/^default: /).allInnerTexts());
    show('L tezliklə wrappers', await p.locator('main [title="Tezliklə"]').count());
    show('L page width / scroll', await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]));
  });

  await run('inputs', async () => {
    const p = await open();
    await countPatches(p);
    await field(p, LEASE).fill('200');
    show('I dirty ✓', await style(p.getByRole('button', { name: `Yadda saxla: ${LEASE}` })));
    await field(p, LEASE).blur(); show('I 200 blur toast', await toastAfter(p)); await wait(p, 300);
    show('I 200 value / ✓ / patches', [await value(p, LEASE), await p.getByRole('button', { name: `Yadda saxla: ${LEASE}` }).count(), await patches(p)]);
    await clearToasts(p);
    await field(p, LEASE).focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await wait(p, 500);
    show('I focus + Tab ×2: toasts / patches', [await toasts(p), await patches(p)]);
    await field(p, LEASE).fill('200'); await field(p, LEASE).blur(); await wait(p, 500);
    show('I same value: toasts / patches', [await toasts(p), await patches(p)]);
    for (const typed of ['0', '-3', 'abc', '12.5', '1,5']) {
      await field(p, LEASE).fill(typed); await field(p, LEASE).blur(); await wait(p, 300);
      show(`I «${typed}»: error / invalid / patches`, [await errorOf(p, LEASE), await field(p, LEASE).getAttribute('aria-invalid'), await patches(p)]);
    }
    await field(p, LEASE).fill('150'); await field(p, LEASE).press('Enter'); show('I Enter toast', await toastAfter(p)); await wait(p, 300);
    show('I Enter value / patches', [await value(p, LEASE), await patches(p)]);
    await clearToasts(p);
    await field(p, LEASE).fill('');
    show('I empty placeholder', await field(p, LEASE).getAttribute('placeholder'));
    await p.getByRole('button', { name: `Yadda saxla: ${LEASE}` }).dblclick(); await wait(p, 900);
    show('I empty + ✓ dblclick: value / patches / toasts', [await value(p, LEASE), await patches(p), await toasts(p)]);
    await clearToasts(p);
    await field(p, LEASE).fill('190'); await p.keyboard.press('Escape'); await wait(p, 300);
    show('I Escape: value / ✓ / patches', [await value(p, LEASE), await p.getByRole('button', { name: `Yadda saxla: ${LEASE}` }).count(), await patches(p)]);
    const ROW = 'Cərgə arası məsafə (m)';
    for (const typed of ['0', '2,255', '3.8']) {
      await field(p, ROW).fill(typed); await field(p, ROW).blur(); await wait(p, 600);
      show(`I row «${typed}»: value / error / patches`, [await value(p, ROW), await errorOf(p, ROW), await patches(p)]);
    }
    for (const [label, typed] of [['Doza kənarlaşma həddi (±%)', '1001'], ['Doza kənarlaşma həddi (±%)', '15'], ['Norma kənarlaşma həddi (%)', '100'], ['Norma kənarlaşma həddi (%)', '99']]) {
      await field(p, label).fill(typed); await field(p, label).blur(); await wait(p, 600);
      show(`I ${label} «${typed}»: value / error / patches`, [await value(p, label), await errorOf(p, label), await patches(p)]);
    }
    await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 500);
    show('I Şamaxı dose / norm / lease', [await value(p, 'Doza kənarlaşma həddi (±%)'), await value(p, 'Norma kənarlaşma həddi (%)'), await value(p, LEASE)]);
  });

  await run('terms', async () => {
    const p = await open();
    const group = p.getByRole('group', { name: '2-ci səviyyənin adı' });
    await clearToasts(p);
    await group.getByRole('button', { name: 'Parsel' }).click(); show('T chip Parsel toast', await toastAfter(p)); await wait(p, 500);
    show('T labels', await p.locator('main section p').first().innerText().then(async () => p.locator('main input').evaluateAll((a) => a.map((i) => i.getAttribute('aria-label')).slice(0, 2))));
    await clearToasts(p);
    await group.getByRole('button', { name: 'Parsel' }).click(); await wait(p, 700);
    show('T same chip again: toasts', await toasts(p));
    await navTo(p, width, '/orchards'); await wait(p, 800);
    show('T land page', await p.locator('main').evaluate((m) => [m.querySelector('h1')?.innerText, m.querySelector('h1 + p')?.innerText, [...m.querySelectorAll('button')].map((b) => b.innerText).find((x) => /əlavə et/.test(x))]));
    await registryTab(p, width, 'config');
    await field(p, '2-ci səviyyənin adı').fill('  Sahə '); await field(p, '2-ci səviyyənin adı').blur(); await wait(p, 900);
    show('T typed Sahə: input / start label', [await value(p, '2-ci səviyyənin adı'), await p.locator('main input').first().getAttribute('aria-label')]);
    await field(p, '2-ci səviyyənin adı').fill(' '); await field(p, '2-ci səviyyənin adı').blur(); await wait(p, 900);
    show('T blank: input / pressed', [await value(p, '2-ci səviyyənin adı'), await group.locator('[aria-pressed="true"]').allInnerTexts()]);
    const g3 = p.getByRole('group', { name: '3-cü səviyyənin adı' });
    await g3.getByRole('button', { name: 'Blok' }).click(); await wait(p, 700);
    show('T level 3 Blok: pressed', await g3.locator('[aria-pressed="true"]').allInnerTexts());
    await field(p, '3-cü səviyyənin adı').fill(''); await p.getByRole('button', { name: 'Yadda saxla: 3-cü səviyyənin adı' }).click(); await wait(p, 900);
    show('T level 3 empty + ✓: value', await value(p, '3-cü səviyyənin adı'));
  });

  await run('readers', async () => {
    const p = await open();
    await field(p, 'Kvartal başlanğıc nöqtəsi').fill('Çay tərəfi'); await field(p, 'Kvartal başlanğıc nöqtəsi').blur(); await wait(p, 700);
    await field(p, 'Cərgə arası məsafə (m)').fill('3,5'); await field(p, 'Cərgə arası məsafə (m)').blur(); await wait(p, 900);
    await navTo(p, width, '/orchards'); await wait(p, 800);
    await p.getByRole('button', { name: /Kvartal əlavə et/ }).first().click(); await wait(p, 900);
    show('R wizard prefill', await p.locator('[role="dialog"] input').evaluateAll((a) => a.map((i) => `${i.name || i.id}=«${i.value}»`).filter((x) => /Çay|3,5|row|start/i.test(x))));
  });

  await run('roles', async () => {
    const p = await open('muhasib@shoomla.az');
    show('Ro Mühasib banner', await p.getByText('Bu modulda rolunuz yalnız baxışdır', { exact: false }).count());
    show('Ro Mühasib inputs / chips', [await p.locator('main input').count(), await p.locator('main [role="group"]').count()]);
    show('Ro Mühasib controls', await p.locator('main section > div:not(:first-child)').evaluateAll((a) => a.map((r) => `${r.querySelector('p').innerText}: ${r.lastElementChild.innerText.replace(/\n/g, ' + ')}`)));
    show('Ro Mühasib sub-nav Sistem', width >= 768 ? await p.locator('nav a[href^="/registry/"]').evaluateAll((a) => a.slice(-2).map((x) => x.innerText)) : await p.locator('#registry-section option').evaluateAll((a) => a.slice(-2).map((o) => o.innerText)));
    const m = await open('menecer@shoomla.az');
    show('Ro Menecer inputs / banner', [await m.locator('main input').count(), await m.getByText('Bu modulda rolunuz yalnız baxışdır', { exact: false }).count()]);
    await field(m, LEASE).fill('150'); await field(m, LEASE).blur(); show('Ro Menecer save toast', await toastAfter(m));
  });

  await run('allfarms', async () => {
    const p = await open('teskilat@shoomla.az');
    await pickFarm(p, 'Bütün bağlar'); await wait(p, 600);
    show('A inputs / chips', [await p.locator('main input').count(), await p.locator('main [role="group"]').count()]);
    show('A rows', await p.locator('main section > div:not(:first-child)').evaluateAll((a) => a.map((r) => `${r.querySelector('p').innerText}: ${r.lastElementChild.innerText}`)));
  });
} finally {
  await browser.close();
}
