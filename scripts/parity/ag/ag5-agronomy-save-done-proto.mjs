// Group AG inventory AG5 («Yeni tövsiyə» validation, save, toast, journal rows, new target; the «Tövsiyə görülüb?» modal;
// map `wiki/prototype/Agronomy Logic.md` §6 save, §7), live on the prototype at one width. Every write stays in the
// throw-away browser context; the state is read back from localStorage (`agriUserData.v1`).
// Tags: V validation, S saves, X toast, D «Görülüb» modal, R qa-aqronom save.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ag/ag5-agronomy-save-done-proto.mjs [width] > scripts/parity/ag/out/ag5-agronomy-save-done-proto-<width>.txt
import { chromium, LOGINS, openAs, nav, farm, show, wait, toasts, modal } from '../s3-lf/lf-lib.mjs';
import { defS } from './ag-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

const CARD = '.agri-modal-card';
const KV_SORTS = 'u1792579484103'; // QA-SEZON «Alma bağı · 1-ci kvartal»: Golden, Fuji, Gala
const sel = (p) => p.locator(`${CARD} select`);
const nameSel = (p, i) => p.locator(`${CARD} input[placeholder="doza"]`).nth(i).locator('xpath=preceding-sibling::select');
const dose = (p, i) => p.locator(`${CARD} input[placeholder="doza"]`).nth(i);
const openAdd = async (p) => { await p.locator('main button', { hasText: 'Tövsiyə yaz' }).click(); await wait(p, 500); await defS(p); };
const closeAdd = async (p) => { await p.locator(`${CARD} button`, { hasText: 'İmtina' }).click(); await wait(p, 400); };
const save = async (p) => { await p.locator(`${CARD} button`, { hasText: 'Tövsiyəni yaz' }).click(); await wait(p, 700); };
const notes = (p) => p.evaluate(() => [...document.querySelectorAll('.agri-modal-card *')].filter((e) => /^Doldurun|iki dəfə seçilib/.test((e.innerText || '').trim()) && !e.children.length).map((e) => e.innerText.trim()));
const saveLook = (p) => p.locator(`${CARD} button`, { hasText: 'Tövsiyəni yaz' }).evaluate((b) => `${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).cursor}`);
const state = (p, n = 4) =>
  p.evaluate((n) => {
    const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
    return { tasks: (d.userAgroTasks || []).length, first: (d.userAgroTasks || [])[0], targets: d.userAgTargets, audit: (d.userAudit || []).slice(0, n).map((a) => `${a.module} · ${a.action} · ${a.diff} · ${a.rol || ''}`) };
  }, n);
const task = (p, no) => p.evaluate((no) => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userAgroTasks || []).find((t) => t.docNo === no), no);
const cardOf = (p, no) => p.evaluate((no) => {
  const s = [...document.querySelectorAll('main span.tnum')].find((x) => x.innerText.trim() === no);
  if (!s) return null;
  const c = s.parentElement.parentElement;
  return { lines: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean), border: getComputedStyle(c).borderTopColor, buttons: [...c.querySelectorAll('button')].map((b) => b.innerText.trim()) };
}, no);
const head = (p) => p.evaluate(() => [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Aqronom tövsiyələri'))?.firstElementChild.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
/** A valid base form on the orchard on screen: kvartal (`kv` value or the first), target from the list, one preparation. */
const fillBase = async (p, { kv, target = 'Unlu şeh', prep } = {}) => {
  if (kv) await sel(p).nth(1).selectOption(kv); else await sel(p).nth(1).selectOption({ index: 1 });
  await sel(p).nth(2).selectOption(target);
  if (prep) await nameSel(p, 0).selectOption(prep); else await nameSel(p, 0).selectOption({ index: 1 });
  await wait(p, 200);
};

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await nav(p, width, 'Aqronomluq');
  await farm(p, width, 'QA-SEZON');
  await defS(p);

  await step('V validation', async () => {
    await openAdd(p);
    await nameSel(p, 0).selectOption('QA-S Fungisid Kaptan');
    await p.locator(`${CARD} button`, { hasText: '+ preparat' }).click(); await wait(p, 200);
    await nameSel(p, 1).selectOption('QA-S Fungisid Kaptan'); await wait(p, 300);
    show('V duplicate with kvartal and target missing', { notes: await notes(p), save: await saveLook(p) });
    show('V duplicate line look', await p.evaluate(() => { const e = [...document.querySelectorAll('.agri-modal-card *')].find((x) => /iki dəfə seçilib/.test((x.innerText || '').trim()) && !x.children.length); return e ? { ...__S(e), parent: __S(e.parentElement) } : null; }));
    await save(p);
    show('V save click with duplicate: still open', !!(await modal(p)));
    await nameSel(p, 1).selectOption('QA-S Akarisid Vertimek'); await wait(p, 200);
    show('V distinct names', await notes(p));
    await nameSel(p, 1).selectOption(''); await wait(p, 200);
    show('V second row without a name', await notes(p));
    await sel(p).nth(1).selectOption(KV_SORTS);
    await sel(p).nth(2).selectOption('__other'); await p.locator(`${CARD} input[placeholder^="məs. Şaftalı"]`).fill('   '); await wait(p, 200);
    show('V «Başqa» spaces only', { notes: await notes(p), save: await saveLook(p) });
    await sel(p).nth(2).selectOption('Unlu şeh'); await wait(p, 200);
    show('V all set (second row empty)', { notes: await notes(p), save: await saveLook(p) });
    await closeAdd(p);
  });

  await step('S1 doses abc / -3 / 2,25, sort picked, empty text, no method, past due', async () => {
    await openAdd(p);
    await fillBase(p, { kv: KV_SORTS, prep: 'QA-S Fungisid Kaptan' });
    const btn = p.locator(`${CARD} label`, { hasText: /^Sort/ }).locator('xpath=following-sibling::button');
    await btn.click(); await wait(p, 200); await p.locator(`${CARD} div.agri-row`).nth(1).click(); await p.locator(`${CARD} button`, { hasText: /^Bağla$/ }).click();
    await dose(p, 0).fill('abc');
    const add = p.locator(`${CARD} button`, { hasText: '+ preparat' });
    await add.click(); await nameSel(p, 1).selectOption('QA-S Akarisid Vertimek'); await dose(p, 1).fill('-3');
    await add.click(); await nameSel(p, 2).selectOption('QA-S İnsektisid Koraqen'); await dose(p, 2).fill(' 2,25 ');
    await add.click();
    await p.locator(`${CARD} button`, { hasText: 'çiləmə' }).click();
    await p.locator(`${CARD} input[type="date"]`).fill('2026-11-30');
    await p.locator(`${CARD} input[placeholder^="istəyə görə"]`).fill('   ');
    await wait(p, 200);
    show('S1 notes before save', await notes(p));
    await save(p);
    show('S1 toasts', await toasts(p));
    show('S1 state', await state(p));
    const no = (await state(p)).first.docNo;
    show('S1 card', await cardOf(p, no));
    show('S1 head', await head(p));
  });

  await step('X toast look and life', async () => {
    const t = await p.evaluate(() => { const stack = [...document.querySelectorAll('div')].find((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && c.zIndex === '130'; }); const el = stack?.lastElementChild; return el ? { stack: __S(stack), toast: __S(el), kids: [...el.children].map(__S) } : null; });
    show('X toast', t);
    for (const ms of [2000, 2500]) { await wait(p, ms); show(`X toasts after +${ms} ms`, await toasts(p)); }
  });

  await step('S2 «Başqa» with a list name and a new one in other case', async () => {
    for (const typed of ['Unlu şeh', 'unlu şeh', '  QA-S Armud psillası  ']) {
      await openAdd(p);
      await fillBase(p, { kv: KV_SORTS });
      await sel(p).nth(2).selectOption('__other'); await p.locator(`${CARD} input[placeholder^="məs. Şaftalı"]`).fill(typed);
      await p.locator(`${CARD} input[placeholder^="istəyə görə"]`).fill('x'.repeat(260));
      await save(p);
      const s = await state(p, 3);
      show(`S2 «${typed}»`, { target: s.first.target, textLen: s.first.text.length, targets: s.targets, audit: s.audit });
    }
    await openAdd(p);
    show('S2 target options now', await sel(p).nth(2).evaluate((s) => [...s.options].map((o) => o.text)));
    await closeAdd(p);
  });

  await step('S3 save to another orchard than on screen', async () => {
    await farm(p, width, 'Quba Bağı'); await defS(p);
    show('S3 head before', await head(p));
    await openAdd(p);
    await sel(p).first().selectOption({ label: 'QA-SEZON' }); await wait(p, 300);
    await fillBase(p, { kv: KV_SORTS });
    await save(p);
    const s = await state(p, 1);
    show('S3 saved', { docNo: s.first.docNo, farm: s.first.farm, toasts: await toasts(p) });
    show('S3 head after (Quba on screen)', await head(p));
    show('S3 card on screen', await cardOf(p, s.first.docNo));
  });

  await step('S4 orchard change keeps a hidden preparation', async () => {
    await openAdd(p);
    await sel(p).first().selectOption({ label: 'QA-SEZON' }); await wait(p, 300);
    await nameSel(p, 0).selectOption('QA-S Fungisid Kaptan'); await wait(p, 200);
    await sel(p).first().selectOption('f1'); await wait(p, 300);
    await sel(p).nth(1).selectOption({ index: 1 }); await sel(p).nth(2).selectOption('Gənə'); await wait(p, 200);
    show('S4 form (preparation select shows none)', { prep: await nameSel(p, 0).inputValue(), notes: await notes(p), save: await saveLook(p) });
    await save(p);
    const s = await state(p, 1);
    show('S4 saved', { docNo: s.first.docNo, farm: s.first.farm, mats: s.first.mats, audit: s.audit, open: !!(await modal(p)) });
    show('S4 card', await cardOf(p, s.first.docNo));
  });

  await step('D «Tövsiyə görülüb?» modal', async () => {
    const no = (await state(p, 1)).first.docNo;
    await p.locator(`xpath=//main//span[normalize-space()="${no}"]/../..`).locator('button', { hasText: 'Görülüb' }).click(); await wait(p, 400); await defS(p);
    show('D focus on open', await p.evaluate(() => `${document.activeElement.tagName} ${(document.activeElement.innerText || document.activeElement.placeholder || '').slice(0, 30)}`));
    show('D scroll lock', await p.evaluate(() => getComputedStyle(document.body).overflow));
    show('D look', await p.evaluate(() => {
      const c = [...document.querySelectorAll('.agri-modal-card')].at(-1);
      const own = (e) => [...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim());
      return { card: { ...__S(c), shadow: getComputedStyle(c).boxShadow, kids: c.children.length }, overlay: getComputedStyle(c.parentElement).backgroundColor, parts: [...c.querySelectorAll('*')].filter((e) => own(e) || ['input', 'button'].includes(e.tagName.toLowerCase())).map((e) => { const s = __S(e); return `${s.tag} «${s.t}» ${s.box} fs ${s.fs} fw ${s.fw} col ${s.col} bg ${s.bg} bd ${s.bd} r ${s.rad} pad ${s.pad} mt ${s.mt} lh ${s.lh} cur ${s.cur}`; }), row: (() => { const b = [...c.querySelectorAll('button')][0]; const s = getComputedStyle(b.parentElement); return { ...__S(b.parentElement), jc: s.justifyContent }; })() };
    }));
    const tab = [];
    for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); tab.push(await p.evaluate(() => `${document.activeElement.closest('.agri-modal-card') ? 'in' : 'OUT'} ${document.activeElement.tagName} ${(document.activeElement.innerText || document.activeElement.placeholder || '').slice(0, 20)}`)); }
    show('D Tab', tab);
    const long = 'n'.repeat(300);
    await p.locator(`${CARD} input`).fill(long);
    await p.locator(`${CARD} button`, { hasText: /^Görülüb$/ }).dblclick(); await wait(p, 700);
    show('D dblclick: toasts', await toasts(p));
    const t = await task(p, no);
    show('D task', { status: t.status, doneBy: t.doneBy, doneWhen: t.doneWhen, noteLen: t.doneNote?.length, text: t.text });
    show('D audit', (await state(p, 3)).audit);
    show('D card', await cardOf(p, no));
    show('D head', await head(p));
  });

  await step('D2 «Görülüb» on a structured record with an empty text (S1 record)', async () => {
    await farm(p, width, 'QA-SEZON'); await defS(p);
    const rec = await p.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1')).userAgroTasks || []).find((t) => t.text === '' && t.status === 'açıq' && t.farm !== 'f1'));
    show('D2 record', rec && { docNo: rec.docNo, text: rec.text, target: rec.target });
    await p.locator(`xpath=//main//span[normalize-space()="${rec.docNo}"]/../..`).locator('button', { hasText: 'Görülüb' }).click(); await wait(p, 300);
    await p.locator(`${CARD} button`, { hasText: /^Görülüb$/ }).click(); await wait(p, 600);
    show('D2 audit', (await state(p, 1)).audit);
    show('D2 card', await cardOf(p, rec.docNo));
  });
  await p.context().close();

  await step('R qa-aqronom saves', async () => {
    const q = await openAs(browser, width, LOGINS.qaAqronom);
    if (width < 820) { await q.locator('button:visible').first().click(); await wait(q, 500); await q.locator('.agri-nav', { hasText: 'Aqronomluq' }).click(); await wait(q, 900); }
    else await nav(q, width, 'Aqronomluq');
    await defS(q);
    await openAdd(q);
    await fillBase(q, { kv: KV_SORTS });
    await save(q);
    const s = await state(q, 1);
    show('R saved', { docNo: s.first.docNo, createdBy: s.first.createdBy, audit: s.audit, toasts: await toasts(q) });
    show('R card', await cardOf(q, s.first.docNo));
    await q.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
