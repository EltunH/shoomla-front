// Group AG step AG0: the «Aqronomluq» screen of the prototype, live, for the map `wiki/prototype/Agronomy Logic.md`
// (markup P:2232-2311, modals P:3559-3612, logic P:11817-11936, bindings P:16867-16872). Reads: the head («Açıq: N»,
// «N gecikmiş», «+ Tövsiyə yaz»), every card (status, priority, late line, fact, evaluation, buttons), the search, the
// observation feed, the footer, the «Yeni tövsiyə» modal (fields, defaults, options, validation, sort list, safety
// line, Escape / outside click), saves, «Görülüb», «İş qeydinə çevir», «Təsirli oldu» / «Təkrar lazımdır», orchards and
// each role. Writes stay in the throw-away browser context; the state is read back from localStorage.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ag/ag0-agronomy-proto.mjs [width] [part]
//   part: all (default) | read (head, cards, search, feed, orchards, modal fields) | write (saves and closes) | roles
import { chromium, LOGINS, openAs, nav, farm, show, wait, mainLines, toasts, modal, drawer } from '../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

/** The agronomy view: head, search, cards, feed, footer, widths. */
const read = (p) =>
  p.evaluate(() => {
    const view = [...document.querySelectorAll('main div.agri-view')].find((v) => v.innerText.includes('Aqronom tövsiyələri'));
    if (!view) return null;
    const cs = (el) => getComputedStyle(el);
    const head = view.firstElementChild;
    const add = [...head.querySelectorAll('button')].find((b) => b.innerText.includes('Tövsiyə yaz'));
    const late = [...head.querySelectorAll('div')].find((d) => /gecikmiş$/.test(d.innerText.trim()));
    const input = view.querySelector('input');
    const cards = [...view.querySelectorAll('span.tnum')].filter((s) => /^AQ-/.test(s.innerText.trim())).map((s) => s.parentElement.parentElement);
    const feed = [...view.querySelectorAll('div')].find((d) => (d.firstElementChild?.textContent || '').trim().startsWith('Müşahidə lenti'));
    return {
      head: head.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      add: add ? `${Math.round(add.getBoundingClientRect().width)}x${Math.round(add.getBoundingClientRect().height)}|${cs(add).backgroundColor}` : null,
      late: late ? `${late.innerText.trim()}|${cs(late).backgroundColor}|${cs(late).color}` : null,
      search: input ? `${input.value}|ph=${input.placeholder}|w=${Math.round(input.parentElement.getBoundingClientRect().width)}` : null,
      empty: view.innerText.includes('Hələ tövsiyə yoxdur'),
      none: view.innerText.includes('Uyğun tövsiyə tapılmadı.'),
      cards: cards.map((c) => ({
        lines: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
        border: cs(c).borderTopColor,
        opacity: cs(c).opacity,
        chips: [...c.firstElementChild.querySelectorAll('span')].slice(1, 3).map((s) => `${s.innerText.trim()}|${cs(s).backgroundColor}|${cs(s).color}`),
        buttons: [...c.querySelectorAll('button')].map((b) => b.innerText.trim()),
      })),
      feed: feed ? feed.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null,
      footer: view.lastElementChild.innerText.trim(),
      widths: { view: Math.round(view.getBoundingClientRect().width), card: cards[0] ? Math.round(cards[0].getBoundingClientRect().width) : null, docW: document.documentElement.scrollWidth, winW: window.innerWidth },
    };
  });

/** The saved state: recommendations, added targets, the newest journal rows. */
const state = (p) =>
  p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
    return {
      tasks: (d.userAgroTasks || []).length,
      first: (d.userAgroTasks || [])[0],
      targets: d.userAgTargets,
      audit: (d.userAudit || []).slice(0, 3).map((a) => `${a.module} · ${a.action} · ${a.diff} · ${a.rol || ''}`),
    };
  });

const task = (p, id) => p.evaluate((id) => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userAgroTasks || []).find((t) => t.docNo === id || t.id === id), id);

/** Every select / input of the open modal card, in order. */
const fields = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!card) return null;
    const cs = (el) => getComputedStyle(el);
    const save = [...card.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Tövsiyəni yaz');
    return {
      box: `${Math.round(card.getBoundingClientRect().width)}x${Math.round(card.getBoundingClientRect().height)}`,
      controls: [...card.querySelectorAll('select, input')].map((e) => e.tagName === 'SELECT'
        ? `select=${e.value} [${[...e.options].map((o) => o.text).join(' / ')}]`
        : `input ${e.type}=${e.value}|ph=${e.placeholder}`),
      chips: [...card.querySelectorAll('button')].filter((b) => ['çiləmə', 'fertiqasiya', 'kök altı'].includes(b.innerText.trim())).map((b) => `${b.innerText.trim()}|${cs(b).backgroundColor}|${cs(b).color}`),
      save: save ? `${cs(save).backgroundColor}|${cs(save).cursor}` : null,
      notes: card.innerText.split('\n').map((t) => t.trim()).filter((t) => /^Doldurun|iki dəfə seçilib|keçmişdədir|^Kataloqda/.test(t)),
      safe: [...card.querySelectorAll('span')].filter((s) => /PHI|sahəyə/.test(s.innerText)).map((s) => s.innerText.trim()),
    };
  });

const card = (p, no) => p.locator(`xpath=//main//span[normalize-space()="${no}"]/../..`);
const mSel = (p) => p.locator('.agri-modal-card select');
const openAdd = async (p) => { await p.locator('main button', { hasText: 'Tövsiyə yaz' }).click(); await wait(p, 500); };
const closeAdd = async (p) => { await p.locator('.agri-modal-card button', { hasText: 'İmtina' }).click(); await wait(p, 400); };
const save = async (p) => { await p.locator('.agri-modal-card button', { hasText: 'Tövsiyəni yaz' }).click(); await wait(p, 700); };
const goAg = async (p) => { await nav(p, width, 'Aqronomluq'); };
/** The field-work drawer's selects / inputs / textareas with their values (the «İş qeydinə çevir» prefill). */
const drawerFields = (p) =>
  p.evaluate(() => [...document.querySelectorAll('.agri-drawer-body select, .agri-drawer-body input, .agri-drawer-body textarea')]
    .filter((e) => e.offsetParent)
    .map((e) => (e.tagName === 'SELECT' ? `select=${e.value}|${e.options[e.selectedIndex]?.text ?? ''}` : `${e.tagName.toLowerCase()} ${e.type || ''}=${e.value}|ph=${e.placeholder || ''}`)));
/** The drawer's own close control (× in its head, else a «Ləğv et» / «İmtina» button). */
const closeDrawer = async (p) => {
  const x = p.locator('.agri-drawer-head button').last();
  if (await x.count()) await x.click(); else await p.locator('button:visible', { hasText: /^(Ləğv et|İmtina)$/ }).last().click();
  await wait(p, 500);
};

try {
  if (part === 'all' || part === 'read') {
    const p = await openAs(browser, width, LOGINS.sahib);
    await goAg(p);
    await step('V view Quba (default orchard)', async () => { show('V main lines', await mainLines(p, 6)); show('V read', await read(p)); });
    await step('Q search', async () => {
      const box = p.getByPlaceholder('Tövsiyə axtar: AQ-№, hədəf, preparat, kvartal, status…');
      for (const q of ['AQ-006', 'aq-006', 'monilioz', 'Test derman', 'fertiqasiya', 'vacib', 'açıq', 'icra olunub', 'görülüb', '3-cü kvartal', 'Quba', 'Elçin', '07.07.2026', '11.10.2026', 'Hell oldu', '  wdadw  ', 'zzz']) {
        await box.fill(q); await wait(p, 400);
        const r = await read(p);
        show(`Q «${q}»`, { n: r.cards.length, none: r.none, head: r.head, ids: r.cards.map((c) => c.lines[0]) });
      }
      await p.locator('main button', { hasText: '×' }).first().click(); await wait(p, 400);
      show('Q after ×', (await read(p)).search);
    });
    await step('F orchards', async () => {
      for (const n of ['QA-SEZON', 'Bütün bağlar', 'Test', 'Şamaxı Bağı']) {
        try { await farm(p, width, n); } catch (e) { show(`F ${n} pick FAILED`, String(e).split('\n')[0]); continue; }
        await wait(p, 500);
        show(`F ${n}`, await read(p));
      }
    });
    await step('M modal (last orchard picked above)', async () => {
      show('M orchard on screen', (await read(p))?.head);
      await openAdd(p);
      show('M open', await modal(p));
      show('M fields', await fields(p));
      await p.keyboard.press('Escape'); await wait(p, 300);
      show('M open after Escape', !!(await modal(p)));
      await p.mouse.click(5, 5); await wait(p, 300);
      show('M open after outside click', !!(await modal(p)));
      await closeAdd(p);
      show('M open after İmtina', !!(await modal(p)));
    });
    await step('M modal (QA-SEZON) kvartal, sorts, preps', async () => {
      await farm(p, width, 'QA-SEZON'); await wait(p, 400);
      await openAdd(p);
      show('M QA-SEZON fields', await fields(p));
      const kvOpts = await mSel(p).nth(1).locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean));
      for (const v of kvOpts) {
        await mSel(p).nth(1).selectOption(v); await wait(p, 300);
        show(`M kv ${v}`, await p.evaluate(() => { const l = [...document.querySelectorAll('.agri-modal-card label')].find((x) => x.innerText.startsWith('Sort')); return l ? `${l.innerText.trim()} => ${l.nextElementSibling.innerText.trim()}` : 'no Sort field'; }));
      }
      for (const v of kvOpts) {
        await mSel(p).nth(1).selectOption(v); await wait(p, 300);
        const has = await p.locator('.agri-modal-card label', { hasText: /^Sort/ }).count();
        if (!has) continue;
        const btn = p.locator('.agri-modal-card label', { hasText: /^Sort/ }).locator('xpath=following-sibling::button');
        await btn.click(); await wait(p, 300);
        show(`M sort list ${v}`, await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card div.agri-row')].map((r) => `${r.innerText.trim().replace(/\n/g, ' ')}|${getComputedStyle(r).backgroundColor}`)));
        const rows = p.locator('.agri-modal-card div.agri-row');
        if (await rows.count() > 1) { await rows.nth(1).click(); await wait(p, 300); }
        show(`M sort after one pick ${v}`, { btn: (await btn.innerText()).trim(), rows: await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card div.agri-row')].map((r) => r.innerText.trim().replace(/\n/g, ' '))) });
        if (await rows.count() > 2) { await rows.nth(2).click(); await wait(p, 300); show(`M sort two picks ${v}`, (await btn.innerText()).trim()); }
        await rows.nth(0).click(); await wait(p, 300);
        show(`M sort «Bütün sortlar» ${v}`, (await btn.innerText()).trim());
        await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).click(); await wait(p, 300);
        show(`M sort list closed ${v}`, await p.locator('.agri-modal-card div.agri-row').count());
        break;
      }
      const prepOpts = await mSel(p).nth(3).locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean));
      show('M prep options', prepOpts);
      for (const v of prepOpts.slice(0, 8)) {
        await mSel(p).nth(3).selectOption(v); await wait(p, 300);
        const f = await fields(p);
        show(`M prep ${v}`, { row: f.controls.slice(3, 6), safe: f.safe });
        await p.locator('.agri-modal-card input[placeholder="doza"]').first().fill(''); await wait(p, 200);
      }
      await p.locator('.agri-modal-card button', { hasText: '+ preparat' }).click(); await wait(p, 300);
      await mSel(p).nth(5).selectOption(prepOpts[0]); await wait(p, 400); await mSel(p).nth(3).selectOption(prepOpts[0]); await wait(p, 400);
      show('M two rows', (await fields(p)).controls.slice(3, 9));
      show('M duplicate prep', (await fields(p)).notes);
      await p.locator('.agri-modal-card button[title="Sil"]').last().click(); await wait(p, 300);
      show('M after row ×', { selects: await mSel(p).count(), del: await p.locator('.agri-modal-card button[title="Sil"]').count() });
      await mSel(p).nth(2).selectOption('__other'); await wait(p, 300);
      show('M target «Başqa»', (await fields(p)).controls);
      for (const c of ['fertiqasiya', 'fertiqasiya', 'kök altı']) { await p.locator('.agri-modal-card button', { hasText: c }).click(); await wait(p, 200); show(`M method click ${c}`, (await fields(p)).chips); }
      const due = p.locator('.agri-modal-card input[type="date"]');
      await due.fill('2020-01-01'); await wait(p, 300); show('M due past', (await fields(p)).notes);
      await due.fill(''); await wait(p, 300); show('M due empty', (await fields(p)).notes);
      await closeAdd(p);
    });
    await p.context().close();
  }

  if (part === 'all' || part === 'write') {
    const p = await openAs(browser, width, LOGINS.sahib);
    await goAg(p);
    await step('W0 before', async () => { show('W0 state', await state(p)); });
    await step('W1 empty save does nothing', async () => {
      await openAdd(p);
      show('W1 fields', (await fields(p)).notes);
      await save(p);
      show('W1 still open', !!(await modal(p)));
      await mSel(p).nth(1).selectOption({ index: 1 }); await wait(p, 200); show('W1 after kv', (await fields(p)).notes);
      await mSel(p).nth(2).selectOption('Unlu şeh'); await wait(p, 200); show('W1 after target', (await fields(p)).notes);
      await mSel(p).nth(3).selectOption({ index: 1 }); await wait(p, 300); show('W1 after prep', await fields(p));
      await p.locator('.agri-modal-card input[placeholder="doza"]').first().fill('1,5');
      await p.locator('.agri-modal-card input[placeholder^="istəyə görə"]').fill('  küləksiz səhər  ');
      await wait(p, 200);
      await p.locator('.agri-modal-card button', { hasText: 'Tövsiyəni yaz' }).dblclick(); await wait(p, 800);
      show('W1 toasts', await toasts(p));
      show('W1 state (dblclick)', await state(p));
      show('W1 top card', (await read(p)).cards.slice(0, 2));
    });
    await step('W2 new target, no method, no due, dose 0', async () => {
      await openAdd(p);
      await mSel(p).nth(1).selectOption({ index: 1 });
      await mSel(p).nth(2).selectOption('__other'); await wait(p, 200);
      await p.locator('.agri-modal-card input[placeholder^="məs. Şaftalı"]').fill('  Yeni zərərverici  ');
      await mSel(p).nth(3).selectOption({ index: 1 });
      await p.locator('.agri-modal-card input[placeholder="doza"]').first().fill('0');
      await p.locator('.agri-modal-card button', { hasText: 'çiləmə' }).click();
      await p.locator('.agri-modal-card input[type="date"]').fill('');
      await mSel(p).last().selectOption('təcili'); await wait(p, 200);
      await save(p);
      show('W2 toasts', await toasts(p));
      show('W2 state', await state(p));
      show('W2 top card', (await read(p)).cards[0]);
      await openAdd(p);
      show('W2 target options now', (await fields(p)).controls[2]);
      await closeAdd(p);
    });
    await step('W3 Görülüb', async () => {
      await card(p, 'AQ-003').locator('button', { hasText: 'Görülüb' }).click(); await wait(p, 400);
      show('W3 modal', await modal(p));
      await p.keyboard.press('Escape'); await wait(p, 300); show('W3 open after Escape', !!(await modal(p)));
      await p.mouse.click(5, 5); await wait(p, 300); show('W3 open after outside click', !!(await modal(p)));
      await p.locator('.agri-modal-card button', { hasText: 'İmtina' }).click(); await wait(p, 300); show('W3 after İmtina', { open: !!(await modal(p)), task: await task(p, 'ag1783426067622') });
      await card(p, 'AQ-003').locator('button', { hasText: 'Görülüb' }).click(); await wait(p, 300);
      await p.locator('.agri-modal-card input').fill('   '); await p.locator('.agri-modal-card button', { hasText: /^Görülüb$/ }).click(); await wait(p, 600);
      show('W3 toasts', await toasts(p));
      show('W3 task', await task(p, 'ag1783426067622'));
      show('W3 state', await state(p));
      show('W3 card', (await read(p)).cards.find((c) => c.lines[0] === 'AQ-003'));
      await card(p, 'AQ-004').locator('button', { hasText: 'Görülüb' }).click(); await wait(p, 300);
      await p.locator('.agri-modal-card input').fill('  Sİ-090 ilə  '); await p.locator('.agri-modal-card button', { hasText: /^Görülüb$/ }).click(); await wait(p, 600);
      show('W3 with note', { task: await task(p, 'ag1783433364403'), audit: (await state(p)).audit[0], card: (await read(p)).cards.find((c) => c.lines[0] === 'AQ-004') });
    });
    await step('W4 Təsirli oldu (AQ-006)', async () => {
      await card(p, 'AQ-006').locator('button', { hasText: 'Təsirli oldu' }).click(); await wait(p, 600);
      show('W4 toasts', await toasts(p));
      show('W4 task eval', (await task(p, 'AQ-006')).eval);
      show('W4 audit', (await state(p)).audit[0]);
      show('W4 card', (await read(p)).cards.find((c) => c.lines[0] === 'AQ-006'));
    });
    await step('W5 İş qeydinə çevir (AQ-005, text only)', async () => {
      await card(p, 'AQ-005').locator('button', { hasText: 'İş qeydinə çevir' }).click(); await wait(p, 900);
      show('W5 main head', await mainLines(p, 2));
      show('W5 drawer', await drawer(p));
      show('W5 drawer fields', await drawerFields(p));
      await p.keyboard.press('Escape'); await wait(p, 400);
      show('W5 drawer after Escape', !!(await drawer(p)));
      await closeDrawer(p);
      show('W5 drawer after its close button', !!(await drawer(p)));
    });
    await step('W6 QA-SEZON İş qeydinə çevir (AQ-008, structured, one sort)', async () => {
      await goAg(p);
      await farm(p, width, 'QA-SEZON'); await wait(p, 500);
      show('W6 view', await read(p));
      await card(p, 'AQ-008').locator('button', { hasText: 'İş qeydinə çevir' }).click(); await wait(p, 900);
      show('W6 drawer', await drawer(p));
      show('W6 drawer fields', await drawerFields(p));
      await closeDrawer(p);
    });
    await step('W7 Təkrar lazımdır (AQ-009)', async () => {
      await goAg(p);
      await card(p, 'AQ-009').locator('button', { hasText: 'Təkrar lazımdır' }).click(); await wait(p, 500);
      show('W7 prefilled modal', await fields(p));
      await closeAdd(p);
      show('W7 after İmtina eval', (await task(p, 'AQ-009')).eval ?? null);
      await card(p, 'AQ-009').locator('button', { hasText: 'Təkrar lazımdır' }).click(); await wait(p, 500);
      await save(p);
      show('W7 toasts', await toasts(p));
      show('W7 AQ-009 eval', (await task(p, 'AQ-009')).eval);
      show('W7 state', await state(p));
      const r = await read(p);
      show('W7 cards', r.cards.slice(0, 3));
      show('W7 head', r.head);
    });
    await p.context().close();
  }

  if (part === 'all' || part === 'roles') {
    for (const [who, email] of [['Operator kamran', LOGINS.operator], ['Mühasib test', LOGINS.muhasib], ['qa-aqronom', LOGINS.qaAqronom], ['qa-baxis', LOGINS.qaBaxis], ['qa-muhasib', LOGINS.qaMuhasib], ['qa-operator', LOGINS.qaOperator]]) {
      await step(`R ${who}`, async () => {
        const q = await openAs(browser, width, email);
        show(`R ${who} landing`, await mainLines(q, 2));
        show(`R ${who} toasts`, await toasts(q));
        if (width < 820) { await q.locator('button:visible').first().click(); await wait(q, 500); }
        const navTxt = (await q.locator('.agri-nav').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
        show(`R ${who} nav`, navTxt);
        if (width < 820) { await q.keyboard.press('Escape'); await wait(q, 300); }
        if (navTxt.some((t) => t.startsWith('Aqronomluq'))) {
          await goAg(q);
          const r = await read(q);
          show(`R ${who} view`, r && { head: r.head, add: r.add, cards: r.cards.map((c) => `${c.lines[0]} | ${c.buttons.join(', ')}`), feed: r.feed });
          show(`R ${who} banner`, await mainLines(q, 3));
          if (r && r.add) {
            await openAdd(q);
            show(`R ${who} modal farm select`, (await fields(q))?.controls.slice(0, 2));
            await closeAdd(q);
          }
        }
        await q.context().close();
      });
    }
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
