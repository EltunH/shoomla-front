// Group AG inventory AG4 («Yeni tövsiyə» modal fields: Bağ, Kvartal, Sort list, Hədəf with «Başqa», preparation rows
// with dose prefill and safety line, Üsul, due date, priority, note; map `wiki/prototype/Agronomy Logic.md` §6), live on
// the prototype at one width. Nothing is saved here (saves are AG5); the throw-away context is closed at the end.
// Tags: D dump of the open card (every text / control / icon with its look), K kvartal + sorts, G target «Başqa»,
// P preparations (prefill, keep typed dose, unit, safety line, rows), U method, T due date, B orchard change, A «Bütün
// bağlar», O other orchards (Test, QA-Bağ), F fresh form after İmtina, TAB the Tab walk, L scroll lock / focus.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ag/ag4-agronomy-new-fields-proto.mjs [width] > scripts/parity/ag/out/ag4-agronomy-new-fields-proto-<width>.txt
import { chromium, LOGINS, openAs, nav, farm, show, wait } from '../s3-lf/lf-lib.mjs';
import { defS } from './ag-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

const CARD = '.agri-modal-card';
const sel = (p) => p.locator(`${CARD} select`);
const openAdd = async (p) => { await p.locator('main button', { hasText: 'Tövsiyə yaz' }).click(); await wait(p, 500); await defS(p); };
const closeAdd = async (p) => { await p.locator(`${CARD} button`, { hasText: 'İmtina' }).click(); await wait(p, 400); };

/** Every element of the open card with own text, every control and every icon, with its look (first `n`). */
const dump = (p, n = 90) =>
  p.evaluate((n) => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!card) return null;
    const own = (e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    const out = [];
    for (const e of card.querySelectorAll('*')) {
      const tag = e.tagName.toLowerCase();
      if (!(own(e) || ['select', 'input', 'button', 'svg'].includes(tag))) continue;
      if (e.closest('svg') && tag !== 'svg') continue;
      if (e.getBoundingClientRect().width === 0) continue;
      const s = __S(e);
      out.push(`${tag} «${s.t.slice(0, 60)}» ${s.box} fs ${s.fs} fw ${s.fw} col ${s.col} bg ${s.bg} bd ${s.bd} r ${s.rad} pad ${s.pad} mt ${s.mt} mb ${s.mb} lh ${s.lh} cur ${s.cur}${tag === 'svg' ? ` icon ${s.icon}` : ''}`);
      if (out.length >= n) break;
    }
    return out;
  }, n);

/** The open card's selects / inputs with their values (the field state). */
const values = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!card) return null;
    return [...card.querySelectorAll('select, input')].map((e) => (e.tagName === 'SELECT' ? `select=${e.value}|${e.options[e.selectedIndex]?.text ?? ''}` : `input ${e.type}=${e.value}`));
  });

/** Styles of the first element in the card whose own text matches `re`, and of its parent. */
const styleText = (p, src) =>
  p.evaluate((src) => {
    const re = new RegExp(src);
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    const el = [...card.querySelectorAll('*')].find((e) => re.test((e.innerText || '').trim()) && ![...e.children].some((c) => re.test((c.innerText || '').trim())));
    if (!el) return null;
    const c = getComputedStyle(el.parentElement);
    return { el: __S(el), parent: { ...__S(el.parentElement), cols: c.gridTemplateColumns, flex: c.flexDirection } };
  }, src);

/** The material rows: each row container's grid and its controls' boxes. */
const matRows = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    return [...card.querySelectorAll('input[placeholder="doza"]')].map((d) => {
      const row = d.parentElement;
      const c = getComputedStyle(row);
      return { grid: c.gridTemplateColumns, gap: c.gap, box: __S(row).box, kids: [...row.children].map((k) => `${k.tagName.toLowerCase()} ${__S(k).box} ${k.title || ''} ${(k.value ?? '').toString()}`) };
    });
  });

const safety = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    return [...card.querySelectorAll('div, span')].filter((s) => /^PHI/.test((s.innerText || '').trim()) && ![...s.children].some((c) => /^PHI/.test((c.innerText || '').trim()) && c.tagName !== 'svg'))
      .map((s) => ({ ...__S(s), parent: __S(s.parentElement), svg: __S(s.parentElement.querySelector('svg')) }));
  });

try {
  await step('D look on QA-SEZON', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await nav(p, width, 'Aqronomluq');
    await farm(p, width, 'QA-SEZON');
    await openAdd(p);
    show('L focus on open', await p.evaluate(() => `${document.activeElement.tagName} ${(document.activeElement.innerText || document.activeElement.value || '').slice(0, 30)}`));
    show('L scroll lock', await p.evaluate(() => ({ body: getComputedStyle(document.body).overflow, html: getComputedStyle(document.documentElement).overflow })));
    show('D overlay', await p.evaluate(() => { const c = document.querySelector('.agri-modal-card'); const o = c.parentElement; const s = getComputedStyle(o); return { bg: s.backgroundColor, pad: s.padding, z: s.zIndex, pos: s.position }; }));
    show('D card', await p.evaluate(() => { const c = [...document.querySelectorAll('.agri-modal-card')].at(-1); const s = getComputedStyle(c); return { ...__S(c), maxH: s.maxHeight, ovY: s.overflowY, shadow: s.boxShadow, w: s.width, kids: c.children.length }; }));
    show('D head', await styleText(p, '^Yeni tövsiyə$'));
    show('D dump', await dump(p));
    show('D row 1 (Bağ, Kvartal)', await p.evaluate(() => { const s = document.querySelector('.agri-modal-card select'); const g = s.closest('div').parentElement; const c = getComputedStyle(g); return { cols: c.gridTemplateColumns, gap: c.gap, disp: c.display, box: __S(g).box }; }));
    show('D values on open', await values(p));

    await step('K kvartal with sorts', async () => {
      await sel(p).nth(1).selectOption('u1792579484103'); await wait(p, 300);
      show('K values', await values(p));
      show('K sort label', await styleText(p, '^Sort'));
      const btn = p.locator(`${CARD} label`, { hasText: /^Sort/ }).locator('xpath=following-sibling::button');
      show('K sort button', await btn.evaluate((b) => __S(b)));
      await btn.click(); await wait(p, 300);
      show('K sort list', await p.evaluate(() => { const r = document.querySelector('.agri-modal-card div.agri-row'); const list = r.parentElement; return { list: { ...__S(list), shadow: getComputedStyle(list).boxShadow, maxH: getComputedStyle(list).maxHeight, ovY: getComputedStyle(list).overflowY }, rows: [...list.querySelectorAll('div.agri-row')].map(__S), close: [...list.querySelectorAll('button')].map(__S) }; }));
      show('K «Bağla»', await p.locator(`${CARD} button`, { hasText: /^Bağla$/ }).evaluate((b) => ({ ...__S(b), parent: __S(b.parentElement), outer: { ...__S(b.parentElement.parentElement), shadow: getComputedStyle(b.parentElement.parentElement).boxShadow } })));
      await p.locator(`${CARD} div.agri-row`).nth(1).click(); await wait(p, 200);
      await p.mouse.move(5, 5); await wait(p, 200);
      show('K picked row', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card div.agri-row')].map((r) => `${r.innerText.trim().replace(/\n/g, ' ')}|${getComputedStyle(r).backgroundColor}|${getComputedStyle(r).color}|${getComputedStyle(r).fontWeight}`)));
      await p.locator(`${CARD} div.agri-row`).nth(1).click(); await wait(p, 200);
      show('K same row again (toggle off)', await btn.innerText());
      await p.locator(`${CARD} div.agri-row`).nth(1).click(); await p.locator(`${CARD} div.agri-row`).nth(2).click(); await p.locator(`${CARD} div.agri-row`).nth(3).click(); await wait(p, 200);
      show('K every sort picked', { btn: await btn.innerText(), rows: await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card div.agri-row')].map((r) => r.innerText.trim().replace(/\n/g, ' '))) });
      await p.keyboard.press('Escape'); await wait(p, 200);
      show('K list after Escape (rows)', await p.locator(`${CARD} div.agri-row`).count());
      await p.locator(`${CARD} label`).first().click(); await wait(p, 200);
      show('K list after a click elsewhere in the card (rows)', await p.locator(`${CARD} div.agri-row`).count());
      if (await p.locator(`${CARD} div.agri-row`).count()) { await p.locator(`${CARD} button`, { hasText: /^Bağla$/ }).click(); await wait(p, 200); }
      await sel(p).nth(1).selectOption('u1792579639442'); await wait(p, 300);
      show('K kvartal change after picks: sort button', await p.evaluate(() => { const l = [...document.querySelectorAll('.agri-modal-card label')].find((x) => x.innerText.startsWith('Sort')); return l ? l.nextElementSibling.innerText.trim() : 'no Sort field'; }));
      await sel(p).nth(1).selectOption(''); await wait(p, 300);
      show('K kvartal back to «— kvartal seçin»', { sort: await p.locator(`${CARD} label`, { hasText: /^Sort/ }).count(), notes: await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card *')].filter((e) => /^Doldurun/.test((e.innerText || '').trim()) && !e.children.length).map((e) => e.innerText.trim())) });
    });

    await step('G target «Başqa»', async () => {
      await sel(p).nth(2).selectOption('__other'); await wait(p, 300);
      show('G input', await p.evaluate(() => __S(document.querySelector('.agri-modal-card input[placeholder^="məs. Şaftalı"]'))));
      await p.locator(`${CARD} input[placeholder^="məs. Şaftalı"]`).fill('   '); await wait(p, 200);
      show('G spaces only: notes', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card *')].filter((e) => /^Doldurun/.test((e.innerText || '').trim()) && !e.children.length).map((e) => e.innerText.trim())));
      await p.locator(`${CARD} input[placeholder^="məs. Şaftalı"]`).fill('Yeni ziyanverici'); await wait(p, 200);
      await sel(p).nth(2).selectOption('Unlu şeh'); await wait(p, 200);
      show('G back to a list target: other input shown', await p.locator(`${CARD} input[placeholder^="məs. Şaftalı"]`).count());
      await sel(p).nth(2).selectOption('__other'); await wait(p, 200);
      show('G «Başqa» again: typed text kept', await p.locator(`${CARD} input[placeholder^="məs. Şaftalı"]`).inputValue());
      await sel(p).nth(2).selectOption(''); await wait(p, 200);
    });

    await step('P preparations', async () => {
      show('P hint', await styleText(p, '^— çən qarışığı'));
      show('P label', await styleText(p, '^Preparat və doza'));
      const pSel = () => p.locator(`${CARD} input[placeholder="doza"]`).first().locator('xpath=preceding-sibling::select');
      await pSel().selectOption('QA-S Fungisid Kaptan'); await wait(p, 300);
      show('P Kaptan rows', await matRows(p));
      show('P Kaptan safety', await safety(p));
      const dose = p.locator(`${CARD} input[placeholder="doza"]`).first();
      show('P dose input', await dose.evaluate((d) => ({ ...__S(d), inputmode: d.getAttribute('inputmode'), type: d.type })));
      await dose.fill('7'); await pSel().selectOption('QA-S Akarisid Vertimek'); await wait(p, 300);
      show('P typed dose 7 then Vertimek (dose kept? unit?)', await values(p));
      await dose.fill(''); await pSel().selectOption('QA-S Gübrə Kalium nitrat'); await wait(p, 300);
      show('P Kalium nitrat (no catalogue dose)', { v: await values(p), safe: (await safety(p)).map((s) => s.t) });
      await pSel().selectOption(''); await wait(p, 300);
      show('P back to «— preparat seçin»', { v: await values(p), safe: (await safety(p)).length });
      for (const d of ['abc', '-3', '1.5', '1,5', '0', '  ']) { await dose.fill(d); await wait(p, 100); show(`P dose typed «${d}» stays`, await dose.inputValue()); }
      await dose.fill('');
      const add = p.locator(`${CARD} button`, { hasText: '+ preparat' });
      show('P one row: × count', await p.locator(`${CARD} button[title="Sil"]`).count());
      show('P «+ preparat»', await add.evaluate((b) => __S(b)));
      await pSel().selectOption('QA-S Fungisid Kaptan'); await wait(p, 200);
      await add.click(); await wait(p, 300);
      show('P two rows', await matRows(p));
      show('P × look', await p.locator(`${CARD} button[title="Sil"]`).first().evaluate((b) => __S(b)));
      show('P second row values (new row unit default)', await values(p));
      await add.click(); await wait(p, 200);
      show('P three rows', (await matRows(p)).length);
      await p.locator(`${CARD} button[title="Sil"]`).first().click(); await wait(p, 300);
      show('P first row × (others kept)', { rows: await matRows(p), v: await values(p) });
      await p.locator(`${CARD} button[title="Sil"]`).first().click(); await wait(p, 300);
      show('P back to one row', { rows: (await matRows(p)).length, del: await p.locator(`${CARD} button[title="Sil"]`).count() });
    });

    await step('U method chips', async () => {
      show('U label', await styleText(p, '^Üsul$'));
      for (const c of ['çiləmə', 'fertiqasiya', 'kök altı']) show(`U chip ${c}`, await p.locator(`${CARD} button`, { hasText: c }).evaluate((b) => __S(b)));
      await p.locator(`${CARD} button`, { hasText: 'çiləmə' }).click(); await wait(p, 200);
      show('U çiləmə clicked when picked → all off', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card button')].filter((b) => ['çiləmə', 'fertiqasiya', 'kök altı'].includes(b.innerText.trim())).map((b) => `${b.innerText.trim()}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).borderTopColor}`)));
      show('U chip row', await p.locator(`${CARD} button`, { hasText: 'çiləmə' }).evaluate((b) => { const c = getComputedStyle(b.parentElement); return { gap: c.gap, wrap: c.flexWrap, box: __S(b.parentElement).box }; }));
    });

    await step('T due date', async () => {
      const due = p.locator(`${CARD} input[type="date"]`);
      show('T input', await due.evaluate((d) => __S(d)));
      show('T label', await styleText(p, '^Son icra tarixi$'));
      const day = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
      for (const [tag, v] of [['today', day(0)], ['yesterday', day(-1)], ['tomorrow', day(1)]]) {
        await due.fill(v); await wait(p, 200);
        show(`T ${tag} ${v}`, await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card *')].filter((e) => /keçmişdədir/.test((e.innerText || '').trim()) && !e.children.length).map((e) => ({ ...__S(e) }))));
      }
      show('T priority', await styleText(p, '^Prioritet$'));
      show('T priority select', await sel(p).last().evaluate((s) => ({ ...__S(s), opts: [...s.options].map((o) => `${o.value}|${o.text}`) })));
      show('T note label', await styleText(p, '^Qeyd$'));
      show('T note input', await p.locator(`${CARD} input[placeholder^="istəyə görə"]`).evaluate((d) => __S(d)));
      show('T row (due, priority)', await due.evaluate((d) => { const g = d.closest('div').parentElement; const c = getComputedStyle(g); return { cols: c.gridTemplateColumns, gap: c.gap, box: __S(g).box }; }));
    });

    await step('V buttons', async () => {
      show('V İmtina', await p.locator(`${CARD} button`, { hasText: 'İmtina' }).evaluate((b) => __S(b)));
      show('V Tövsiyəni yaz (not ok)', await p.locator(`${CARD} button`, { hasText: 'Tövsiyəni yaz' }).evaluate((b) => ({ ...__S(b), disabled: b.disabled })));
      show('V validation line', await p.evaluate(() => { const e = [...document.querySelectorAll('.agri-modal-card *')].find((x) => /^Doldurun/.test((x.innerText || '').trim()) && !x.children.length); return e ? __S(e) : null; }));
      show('V button row', await p.locator(`${CARD} button`, { hasText: 'İmtina' }).evaluate((b) => { const c = getComputedStyle(b.parentElement); return { ...__S(b.parentElement), jc: c.justifyContent, pos: c.position }; }));
    });

    await step('TAB walk from the Bağ select', async () => {
      await sel(p).first().focus();
      const out = [];
      for (let i = 0; i < 18; i++) { await p.keyboard.press('Tab'); out.push(await p.evaluate(() => { const a = document.activeElement; return `${a.closest('.agri-modal-card') ? 'in' : 'OUT'} ${a.tagName.toLowerCase()} ${(a.innerText || a.placeholder || a.title || a.type || '').trim().slice(0, 30)}`; })); }
      show('TAB', out);
    });

    await step('B orchard change with kvartal, sort and preparation set', async () => {
      await sel(p).nth(1).selectOption('u1792579484103'); await wait(p, 200);
      const btn = p.locator(`${CARD} label`, { hasText: /^Sort/ }).locator('xpath=following-sibling::button');
      await btn.click(); await wait(p, 200); await p.locator(`${CARD} div.agri-row`).nth(1).click(); await p.locator(`${CARD} button`, { hasText: /^Bağla$/ }).click(); await wait(p, 200);
      await p.locator(`${CARD} input[placeholder="doza"]`).first().locator('xpath=preceding-sibling::select').selectOption('QA-S Fungisid Kaptan'); await wait(p, 200);
      await sel(p).nth(2).selectOption('Unlu şeh');
      show('B before', await values(p));
      await sel(p).first().selectOption('f1'); await wait(p, 400);
      show('B after Bağ → Quba Bağı', { v: await values(p), sort: await p.locator(`${CARD} label`, { hasText: /^Sort/ }).count(), notes: await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card *')].filter((e) => /^Doldurun|^Kataloqda/.test((e.innerText || '').trim()) && !e.children.length).map((e) => e.innerText.trim())), safe: (await safety(p)).map((s) => s.t), save: await p.locator(`${CARD} button`, { hasText: 'Tövsiyəni yaz' }).evaluate((b) => getComputedStyle(b).backgroundColor) });
      await sel(p).first().selectOption({ label: 'Test' }); await wait(p, 400);
      show('O Bağ → Test', await values(p));
      show('O Test kvartal options', await sel(p).nth(1).evaluate((s) => [...s.options].map((o) => o.text)));
      await sel(p).first().selectOption({ label: 'QA-Bağ' }); await wait(p, 400);
      show('O Bağ → QA-Bağ', { kv: await sel(p).nth(1).evaluate((s) => [...s.options].map((o) => o.text)), notes: await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card *')].filter((e) => /^Kataloqda/.test((e.innerText || '').trim()) && !e.children.length).length) });
      await sel(p).first().selectOption('f1'); await wait(p, 400);
      show('O Quba kvartal options', await sel(p).nth(1).evaluate((s) => [...s.options].map((o) => o.text)));
      show('O Quba kvartals with sorts', await (async () => {
        const kv = await sel(p).nth(1).evaluate((s) => [...s.options].map((o) => o.value).filter(Boolean));
        const out = [];
        for (const v of kv) { await sel(p).nth(1).selectOption(v); await wait(p, 150); out.push(`${v}:${await p.locator(`${CARD} label`, { hasText: /^Sort/ }).count()}`); }
        return out;
      })());
    });

    await step('F fresh form after İmtina', async () => {
      await closeAdd(p);
      show('L scroll after close', await p.evaluate(() => getComputedStyle(document.body).overflow));
      await openAdd(p);
      show('F values after reopen', await values(p));
      await closeAdd(p);
    });
    await p.context().close();
  });

  await step('A «Bütün bağlar»', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await nav(p, width, 'Aqronomluq');
    await farm(p, width, 'Bütün bağlar');
    await openAdd(p);
    show('A values', await values(p));
    await closeAdd(p);
    await farm(p, width, 'QA-SEZON');
    await openAdd(p);
    show('A QA-SEZON values', (await values(p)).slice(0, 2));
    await closeAdd(p);
    await p.context().close();
  });

  await step('R qa-aqronom form', async () => {
    const p = await openAs(browser, width, LOGINS.qaAqronom);
    if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); await p.locator('.agri-nav', { hasText: 'Aqronomluq' }).click(); await wait(p, 900); }
    else await nav(p, width, 'Aqronomluq');
    await openAdd(p);
    show('R qa-aqronom Bağ options', await sel(p).first().evaluate((s) => [...s.options].map((o) => `${o.value}|${o.text}`)));
    show('R qa-aqronom preparation options', await p.locator(`${CARD} input[placeholder="doza"]`).first().locator('xpath=preceding-sibling::select').evaluate((s) => [...s.options].map((o) => o.text)));
    await p.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
