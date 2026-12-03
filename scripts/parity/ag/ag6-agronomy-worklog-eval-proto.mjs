// Group AG inventory AG6 («İş qeydinə çevir» and the evaluation buttons «Təsirli oldu» / «Təkrar lazımdır»; map
// `wiki/prototype/Agronomy Logic.md` §8, §9), live on the prototype at one width. Every write stays in the throw-away
// browser context; `inject` edits only that context's copy of the owner data.
// Tags: W «İş qeydinə çevir» (prefill, close without save, save the line, the card after), A under «Bütün bağlar»,
// E evaluation (double click, «Təkrar» prefill, İmtina then a plain save, the repeat save), J injected states, R qa-aqronom.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ag/ag6-agronomy-worklog-eval-proto.mjs [width] > scripts/parity/ag/out/ag6-agronomy-worklog-eval-proto-<width>.txt
import { chromium, LOGINS, openAs, nav, farm, show, wait, toasts, modal, drawer, mainLines } from '../s3-lf/lf-lib.mjs';
import { defS, inject } from './ag-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

const CARD = '.agri-modal-card';
const KV_SORTS = 'u1792579484103'; // QA-SEZON «Alma bağı · 1-ci kvartal»: Golden, Fuji, Gala
const sel = (p) => p.locator(`${CARD} select`);
const nameSel = (p, i) => p.locator(`${CARD} input[placeholder="doza"]`).nth(i).locator('xpath=preceding-sibling::select');
const openAdd = async (p) => { await p.locator('main button', { hasText: 'Tövsiyə yaz' }).click(); await wait(p, 500); };
const closeAdd = async (p) => { await p.locator(`${CARD} button`, { hasText: 'İmtina' }).click(); await wait(p, 400); };
const save = async (p) => { await p.locator(`${CARD} button`, { hasText: 'Tövsiyəni yaz' }).click(); await wait(p, 700); };
const goAg = (p) => nav(p, width, 'Aqronomluq');
const cardBtn = (p, no, text) => p.locator(`xpath=//main//span[normalize-space()="${no}"]/../..`).locator('button', { hasText: text });
const values = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!card) return null;
    const sorts = [...card.querySelectorAll('label')].find((x) => x.innerText.startsWith('Sort'));
    return {
      controls: [...card.querySelectorAll('select, input')].map((e) => (e.tagName === 'SELECT' ? `select=${e.value}|${e.options[e.selectedIndex]?.text ?? ''}` : `input ${e.type}=${e.value}`)),
      sorts: sorts ? sorts.nextElementSibling.innerText.trim() : null,
      chips: [...card.querySelectorAll('button')].filter((b) => ['çiləmə', 'fertiqasiya', 'kök altı'].includes(b.innerText.trim()) && getComputedStyle(b).backgroundColor === 'rgb(240, 253, 244)').map((b) => b.innerText.trim()),
      title: card.innerText.split('\n')[0].trim(),
    };
  });
const drawerFields = (p) =>
  p.evaluate(() => [...document.querySelectorAll('.agri-drawer-body select, .agri-drawer-body input, .agri-drawer-body textarea')]
    .filter((e) => e.offsetParent)
    .map((e) => (e.tagName === 'SELECT' ? `select=${e.value}|${e.options[e.selectedIndex]?.text ?? ''}` : `${e.tagName.toLowerCase()} ${e.type || ''}=${e.value}`)));
const drawerSort = (p) => p.evaluate(() => [...document.querySelectorAll('.agri-drawer-body *')].filter((e) => /^Sort:/.test((e.innerText || '').trim()) && !e.children.length).map((e) => e.innerText.trim()));
const closeDrawer = async (p) => { await p.locator('.agri-drawer-head button').last().click(); await wait(p, 500); };
const state = (p, n = 3) =>
  p.evaluate((n) => {
    const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
    return { tasks: (d.userAgroTasks || []).length, first: (d.userAgroTasks || [])[0], audit: (d.userAudit || []).slice(0, n).map((a) => `${a.module} · ${a.action} · ${a.diff} · ${a.rol || ''}`), fw0: (d.fwList || [])[0] && (({ docNo, status, agId, date, farm }) => ({ docNo, status, agId, date, farm }))(d.fwList[0]) };
  }, n);
const task = (p, no) => p.evaluate((no) => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userAgroTasks || []).find((t) => t.docNo === no), no);
const cardOf = (p, no) => p.evaluate((no) => {
  const s = [...document.querySelectorAll('main span.tnum')].find((x) => x.innerText.trim() === no);
  if (!s) return null;
  const c = s.parentElement.parentElement;
  return { lines: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean), border: getComputedStyle(c).borderTopColor, opacity: getComputedStyle(c).opacity, buttons: [...c.querySelectorAll('button')].map((b) => b.innerText.trim()) };
}, no);
const head = (p) => p.evaluate(() => [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Aqronom tövsiyələri'))?.firstElementChild.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const headerFarm = (p) => p.evaluate(() => [...document.querySelectorAll('header button, button')].map((b) => b.innerText.trim()).find((t) => /Quba Bağı|Bütün bağlar|QA-SEZON|Şamaxı/.test(t)) ?? null);

try {
  await step('W «İş qeydinə çevir»', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await goAg(p);
    await farm(p, width, 'QA-SEZON');
    // A fertigation recommendation with two sorts and a text, written in this context only.
    await openAdd(p);
    await sel(p).nth(1).selectOption(KV_SORTS);
    const btn = p.locator(`${CARD} label`, { hasText: /^Sort/ }).locator('xpath=following-sibling::button');
    await btn.click(); await p.locator(`${CARD} div.agri-row`).nth(1).click(); await p.locator(`${CARD} div.agri-row`).nth(2).click(); await p.locator(`${CARD} button`, { hasText: /^Bağla$/ }).click();
    await sel(p).nth(2).selectOption('Gənə');
    await nameSel(p, 0).selectOption('QA-S Gübrə NPK 15-15-15');
    await p.locator(`${CARD} button`, { hasText: '+ preparat' }).click(); await nameSel(p, 1).selectOption('QA-S Gübrə Kalium nitrat');
    await p.locator(`${CARD} button`, { hasText: 'fertiqasiya' }).click();
    await p.locator(`${CARD} input[placeholder^="istəyə görə"]`).fill('səhər suvarma ilə');
    await save(p);
    const no = (await state(p)).first.docNo;
    show('W1 written', { no, rec: (await state(p)).first });
    await cardBtn(p, no, 'İş qeydinə çevir').click(); await wait(p, 900);
    show('W1 main head', await mainLines(p, 2));
    show('W1 header orchard', await headerFarm(p));
    show('W1 drawer head', (await drawer(p))?.head);
    show('W1 drawer fields', await drawerFields(p));
    show('W1 drawer sort', await drawerSort(p));
    show('W1 drawer lines with «Sort»', ((await drawer(p))?.text ?? []).filter((t) => /Sort/.test(t)));
    await closeDrawer(p);
    show('W1 after drawer × (view)', await mainLines(p, 1));
    await goAg(p);
    show('W1 card after closing without save', await cardOf(p, no));

    await cardBtn(p, 'AQ-008', 'İş qeydinə çevir').click(); await wait(p, 900);
    show('W2 drawer fields AQ-008', await drawerFields(p));
    const fwBefore = (await state(p)).fw0;
    await p.locator('button:visible', { hasText: /^Yadda saxla$/ }).last().click(); await wait(p, 1200);
    show('W2 toasts after «Yadda saxla»', await toasts(p));
    show('W2 drawer open after save', !!(await drawer(p)));
    show('W2 new work line', { before: fwBefore, after: (await state(p)).fw0 });
    if (await drawer(p)) await closeDrawer(p);
    await goAg(p);
    show('W2 head', await head(p));
    show('W2 AQ-008 card', await cardOf(p, 'AQ-008'));
    show('W2 AQ-008 record (unchanged?)', await task(p, 'AQ-008'));
    await p.context().close();
  });

  await step('A «Bütün bağlar»', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await goAg(p);
    await farm(p, width, 'Bütün bağlar');
    show('A header before', await headerFarm(p));
    await cardBtn(p, 'AQ-008', 'İş qeydinə çevir').click(); await wait(p, 900);
    show('A drawer fields', (await drawerFields(p)).slice(0, 2));
    show('A header after', await headerFarm(p));
    await closeDrawer(p);
    await p.context().close();
  });

  await step('E evaluation', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await goAg(p);
    await farm(p, width, 'QA-SEZON');
    await cardBtn(p, 'AQ-009', 'Təkrar lazımdır').click(); await wait(p, 500);
    show('E1 «Təkrar» form', await values(p));
    show('E1 scroll lock', await p.evaluate(() => getComputedStyle(document.body).overflow));
    await closeAdd(p);
    await openAdd(p);
    show('E1 plain form after «Təkrar» İmtina', await values(p));
    await sel(p).nth(1).selectOption(KV_SORTS); await sel(p).nth(2).selectOption('Gənə'); await nameSel(p, 0).selectOption({ index: 1 });
    await save(p);
    show('E1 AQ-009 eval after a plain save', (await task(p, 'AQ-009')).eval ?? null);
    show('E1 audit', (await state(p, 2)).audit);

    await cardBtn(p, 'AQ-009', 'Təkrar lazımdır').click(); await wait(p, 500);
    await sel(p).nth(2).selectOption('__other'); await p.locator(`${CARD} input[placeholder^="məs. Şaftalı"]`).fill('Yeni təkrar hədəfi');
    await sel(p).last().selectOption('adi');
    await save(p);
    show('E2 toasts', await toasts(p));
    show('E2 AQ-009 eval', (await task(p, 'AQ-009')).eval);
    show('E2 audit', (await state(p, 4)).audit);
    show('E2 AQ-009 card', await cardOf(p, 'AQ-009'));
    show('E2 new card', await cardOf(p, (await state(p)).first.docNo));
    await p.context().close();
  });

  await step('E3 «Təsirli oldu» double click', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await goAg(p);
    await farm(p, width, 'QA-SEZON');
    await defS(p);
    show('E3 buttons look', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => /Təsirli oldu|Təkrar lazımdır/.test(b.innerText)).map((b) => __S(b))));
    await cardBtn(p, 'AQ-009', 'Təsirli oldu').dblclick(); await wait(p, 700);
    show('E3 toasts', await toasts(p));
    show('E3 eval', (await task(p, 'AQ-009')).eval);
    show('E3 audit', (await state(p, 3)).audit);
    show('E3 card', await cardOf(p, 'AQ-009'));
    await p.context().close();
  });

  await step('J injected: «Təkrar» of a target not in the list with a null dose; of a text-only record', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await defS(p);
    show('J inject', await inject(p, `
      d.userAgroTasks = d.userAgroTasks.map((x) => {
        if (x.docNo === 'AQ-007') { const { eval: _e, ...rest } = x; return { ...rest, target: 'Xüsusi zərər', mats: x.mats.map((m) => ({ ...m, dose: null })), method: null }; }
        if (x.id === 'ag1783426046860') { const { eval: _e, ...rest } = x; return rest; }
        return x;
      });
      return d.userAgroTasks.filter((x) => !x.docNo || x.farm === 'f1').map((x) => (x.docNo || x.id) + ':' + (x.eval ? 'eval' : '-') + ':' + x.kvId);
    `));
    await goAg(p);
    await farm(p, width, 'QA-SEZON');
    await cardBtn(p, 'AQ-007', 'Təkrar lazımdır').click(); await wait(p, 500);
    show('J1 AQ-007 «Təkrar» form', await values(p));
    await closeAdd(p);
    await farm(p, width, 'Quba Bağı');
    show('J2 Quba cards with evaluation buttons', await p.evaluate(() => [...document.querySelectorAll('main span.tnum')].filter((s) => /^AQ-/.test(s.innerText.trim())).map((s) => `${s.innerText.trim()}: ${[...s.parentElement.parentElement.querySelectorAll('button')].map((b) => b.innerText.trim()).join(', ')}`)));
    const withRepeat = await p.evaluate(() => [...document.querySelectorAll('main span.tnum')].filter((s) => /^AQ-/.test(s.innerText.trim())).map((s) => s.parentElement.parentElement).filter((c) => [...c.querySelectorAll('button')].some((b) => b.innerText.includes('Təkrar'))).map((c) => c.querySelector('span.tnum').innerText.trim()));
    for (const textOnly of withRepeat) {
      await cardBtn(p, textOnly, 'Təkrar lazımdır').click(); await wait(p, 500);
      show(`J2 ${textOnly} «Təkrar» form`, await values(p));
      await closeAdd(p);
    }
    await p.context().close();
  });

  await step('R qa-aqronom evaluates', async () => {
    const q = await openAs(browser, width, LOGINS.qaAqronom);
    if (width < 820) { await q.locator('button:visible').first().click(); await wait(q, 500); await q.locator('.agri-nav', { hasText: 'Aqronomluq' }).click(); await wait(q, 900); }
    else await goAg(q);
    await cardBtn(q, 'AQ-009', 'Təsirli oldu').click(); await wait(q, 600);
    show('R toasts', await toasts(q));
    show('R eval', (await task(q, 'AQ-009')).eval);
    show('R audit', (await state(q, 1)).audit);
    await q.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
