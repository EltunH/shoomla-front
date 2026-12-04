// Group TX step TX0: the «Texnika» screen of the prototype, live, for the map `wiki/prototype/Machinery Logic.md`
// (markup P:2520-2672, modals P:3709-3990, logic P:11060-11440, fuel engine P:7486-7504, bindings P:16833-16855).
// Reads: the tab chips, the machine lists (Özügedən / Aqreqat), an opened card (KPIs, tabs İş tarixçəsi / Xərclər /
// Baxım / Dəyər, period chips), the fuel tab (tanks, kənar, YN journal, detail), every dialog (fields, defaults,
// validation, Escape / outside click), saves with their toasts / audit rows, orchards and each role. Writes stay in the
// throw-away browser context; the state is read back from localStorage. One browser at a time (bg5 lock).
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/tx/tx0-machinery-proto.mjs [width] [part]
//   part: read (default) | dialogs | write | fuelwrite | roles
//   env: TX_D6_ONLY=1 runs only the fuel dialogs of `dialogs`; TX_SKIP=<regex> skips the steps whose tag matches
import { LOGINS, openAs, nav, farm, show, wait, mainLines, toasts, modal } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'read';
/** Closes every open modal card through its own «İmtina» / «Bağla» button (Escape and the backdrop do not close them). */
const closeAll = (p) => p.evaluate(() => {
  for (let i = 0; i < 3; i++) {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    const b = card && [...card.querySelectorAll('button')].find((x) => /^(İmtina|Bağla)$/.test(x.innerText.trim()));
    if (!b) return; b.click();
  }
}).catch(() => {});
const step = async (tag, fn) => { if ((process.env.TX_D6_ONLY && /^D[1-5] /.test(tag)) || (process.env.TX_SKIP && new RegExp(process.env.TX_SKIP).test(tag))) return; try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); if (p0) { await closeAll(p0); await p0.waitForTimeout(400); } } };

/** The machinery view: tab chips, add button, empty boxes, machine row heads, the footer info line, widths. */
const view = (p) =>
  p.evaluate(() => {
    const v = [...document.querySelectorAll('main div.agri-view')].find((x) => /Özügedən · \d/.test(x.innerText));
    if (!v) return null;
    const cs = (e) => getComputedStyle(e);
    const bx = (e) => `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`;
    const head = v.firstElementChild;
    const tabs = [...head.firstElementChild.querySelectorAll('button')].map((b) => `${b.innerText.trim()}|${cs(b).backgroundColor}|${cs(b).color}|${bx(b)}`);
    const add = [...head.querySelectorAll(':scope > button')].map((b) => `${b.innerText.trim()}|${bx(b)}|${cs(b).backgroundColor}`);
    const heads = [...v.querySelectorAll('div')].filter((d) => d.style.minHeight === '44px' && d.style.cursor === 'pointer' && d.style.padding === '12px 16px');
    return {
      tabs, add,
      lines: v.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 60),
      rows: heads.map((h) => ({ lines: h.innerText.split('\n').map((t) => t.trim()).filter(Boolean), box: bx(h), next: (() => { const d = [...h.querySelectorAll('div.tnum')][1]; return d ? `${d.innerText}|${cs(d).color}` : null; })() })),
      widths: { view: Math.round(v.getBoundingClientRect().width), docW: document.documentElement.scrollWidth, winW: window.innerWidth },
    };
  });

/** The opened card panel: KPIs, detail tabs, buttons, body lines. */
const panel = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('main div')].find((d) => d.style.minHeight === '44px' && d.style.padding === '12px 16px' && d.nextElementSibling && d.nextElementSibling.style.padding === '0px 16px 16px');
    if (!h) return null;
    const pn = h.nextElementSibling;
    const cs = (e) => getComputedStyle(e);
    return {
      head: h.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      kpis: [...pn.querySelectorAll('div')].filter((d) => d.style.borderRadius === '12px' && d.style.padding === '12px 14px').map((k) => `${k.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' / ')}|${cs(k.children[1]).color}`),
      buttons: [...pn.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => `${b.innerText.trim()}|${cs(b).fontWeight}|${Math.round(b.getBoundingClientRect().height)}`),
      body: pn.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    };
  });

/** Every label / control / note of the open modal card, the main button style. */
const fields = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!card) return null;
    const cs = (e) => getComputedStyle(e);
    const ctl = (e) => (e.tagName === 'SELECT' ? `select=${e.value} [${[...e.options].map((o) => o.text).join(' / ')}]` : `${e.tagName.toLowerCase()} ${e.type}=${e.value}|ph=${e.placeholder}`);
    const btns = [...card.querySelectorAll('button')].filter((b) => b.offsetParent);
    return {
      box: `${Math.round(card.getBoundingClientRect().width)}x${Math.round(card.getBoundingClientRect().height)}`,
      labels: [...card.querySelectorAll('label')].map((l) => l.innerText.trim().replace(/\s+/g, ' ')),
      controls: [...card.querySelectorAll('select, input')].filter((e) => e.offsetParent).map(ctl),
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      main: btns.length ? `${btns.at(-1).innerText.trim()}|${cs(btns.at(-1)).backgroundColor}|${cs(btns.at(-1)).cursor}` : null,
    };
  });

const state = (p) =>
  p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
    return {
      machines: (d.userMachines || []).length, svc: (d.userMachineService || []).length, tanks: (d.userFuelTanks || []).length, moves: (d.userFuelMoves || []).length,
      lastMachine: (d.userMachines || []).at(-1), lastSvc: (d.userMachineService || [])[0], lastMove: (d.userFuelMoves || []).at(-1), lastTank: (d.userFuelTanks || []).at(-1),
      fin0: (d.userFin || [])[0], nov: d.userMachNov,
      audit: (d.userAudit || []).slice(0, 3).map((a) => `${a.module} · ${a.action} · ${a.diff} · ${a.rol || ''}`),
    };
  });

const card = () => p0.locator('.agri-modal-card').last();
let p0;
const inp = (p, label) => p.locator('.agri-modal-card label', { hasText: label }).first().locator('xpath=following-sibling::*[1]').locator('xpath=self::input|self::select|.//input').first();
const tab = async (p, re) => { await p.locator('main button', { hasText: re }).first().click(); await wait(p, 500); };
/** The machine row heads (P:2541), marked for the locator (the runtime rewrites style attributes). */
const heads = (p) => ({
  count: () => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer' && d.offsetParent).length),
  nth: (i) => ({ click: async () => { await p.evaluate((i) => { const h = [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer' && d.offsetParent); h.forEach((d, j) => d.toggleAttribute('data-tx-head', j === i)); }, i); await p.locator('[data-tx-head]').click(); } }),
});
const openRow = async (p, i = 0) => { await heads(p).nth(i).click(); await wait(p, 500); };
const btn = (p, text) => p.locator('.agri-modal-card button', { hasText: text }).last();
const goTex = async (p) => nav(p, width, 'Texnika');

const browser = await launch();
try {
  if (part === 'read') {
    const p = await openAs(browser, width, LOGINS.sahib);
    p0 = p; p.setDefaultTimeout(8000);
    await step('V0 data', async () => {
      show('V0 data', await p.evaluate(() => {
        const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
        const by = (a, k) => a.reduce((o, x) => { o[x[k] || 'f1'] = (o[x[k] || 'f1'] || 0) + 1; return o; }, {});
        return {
          machines: (d.userMachines || []).map((m) => `${m.id}|${m.kind}|${m.ad}|${m.nov}|${m.farm}|buy ${m.buyYear} ${m.buyPrice}|life ${m.life}|base ${m.baseHours}|next ${m.nextServiceH}|norm ${m.normLh}|insp ${m.inspDate}|tank ${m.tankL}|drv ${m.driver}`),
          svc: (d.userMachineService || []).map((x) => `${x.mid}|${x.date}|${x.atH}|${x.nextH}|${x.note}`),
          tanks: (d.userFuelTanks || []).map((t) => `${t.id}|${t.ad}|${t.farm}|cap ${t.capL}|min ${t.minL}`),
          moves: (d.userFuelMoves || []).map((m) => `${m.id}|${m.kind}|${m.tankId}|${m.date}|${m.litr}|${m.prc ?? ''}|${m.target ?? ''}|${m.machineId ?? ''}|${m.party ?? ''}|si ${m.siId ?? ''}`),
          nov: d.userMachNov, tol: d.cfgFuelTol, perms: Object.fromEntries(Object.entries(d.cfgRolePerms || {}).map(([r, v]) => [r, v.texnika])),
          users: (d.userSysUsers || []).map((u) => `${u.email}|${u.role}|${u.scope}|${u.status}`), roles: (d.userRoles || []).map((r) => r.name),
          drivers: (d.userStaff || []).filter((s) => s.isDriver).map((s) => `${s.name} ${s.surname || ''}|${s.farm}|${s.payMode}`),
          fwMach: (d.fwList || []).filter((w) => w.machineId || w.aqreqatId).length, farms: by(d.userMachines || [], 'farm'),
          finMach: (d.userFin || []).filter((f) => f.machineId).map((f) => `${f.docNo}|${f.cat}|${f.amount}|${f.machineId}`),
        };
      }));
    });
    await goTex(p);
    await step('V1 Özügedən', async () => { show('V1 view', await view(p)); });
    await step('V2 open first', async () => {
      await openRow(p, 0);
      show('V2 panel is', await panel(p));
      for (const t of ['Xərclər', 'Baxım', 'Dəyər', 'İş tarixçəsi']) { await p.locator('main button', { hasText: new RegExp(`^${t}$`) }).first().click(); await wait(p, 400); show(`V2 tab ${t}`, (await panel(p))?.body); }
      for (const c of ['Son 30 gün', 'Bu il', 'Hamısı']) { await p.locator('main button', { hasText: new RegExp(`^${c}$`) }).first().click(); await wait(p, 400); show(`V2 chip ${c}`, (await panel(p))?.body.filter((t) => / iş · |iş qeydi yoxdur|^Sİ-/.test(t))); }
      const more = p.locator('main button', { hasText: /^Daha \d+ göstər/ });
      if (await more.count()) { show('V2 more label', await more.innerText()); await more.click(); await wait(p, 400); show('V2 after more', (await panel(p))?.body.length); }
      await openRow(p, 0); show('V2 after toggle closed', await panel(p));
    });
    await step('V2b each Özügedən row open (KPIs)', async () => {
      const n = await heads(p).count();
      for (let i = 0; i < n; i++) { await openRow(p, i); const pn = await panel(p); show(`V2b row ${i}`, { head: pn?.head, kpis: pn?.kpis }); }
    });
    await step('V3 Aqreqat', async () => {
      await tab(p, /^Aqreqat ·/);
      show('V3 view', await view(p));
      if (await heads(p).count()) { await openRow(p, 0); show('V3 panel', await panel(p)); for (const t of ['Xərclər', 'Baxım', 'Dəyər']) { await p.locator('main button', { hasText: new RegExp(`^${t}$`) }).first().click(); await wait(p, 400); show(`V3 tab ${t}`, (await panel(p))?.body); } }
    });
    await step('V4 Yanacaq', async () => {
      await tab(p, /^Yanacaq$/);
      show('V4 lines', await mainLines(p, 90));
      show('V4 widths', await p.evaluate(() => ({ docW: document.documentElement.scrollWidth, winW: window.innerWidth, tankCard: (() => { const t = [...document.querySelectorAll('main div')].find((d) => d.style.padding === '16px 18px'); return t ? Math.round(t.getBoundingClientRect().width) : null; })() })));
      const rows = p.locator('main div.agri-row[title="Detala bax"]');
      show('V4 journal rows', await rows.count());
      for (const i of [0, 1, 2]) {
        if (await rows.count() <= i) break;
        await rows.nth(i).click(); await wait(p, 400);
        show(`V4 detail ${i}`, await modal(p));
        if (i === 0) { await p.keyboard.press('Escape'); await wait(p, 300); show('V4 open after Escape', !!(await modal(p))); await p.mouse.click(5, 5); await wait(p, 300); show('V4 open after outside', !!(await modal(p))); }
        await p.locator('.agri-modal-card button', { hasText: 'Bağla' }).last().click(); await wait(p, 300);
      }
    });
    await step('V5 orchards', async () => {
      for (const n of ['Bütün bağlar', 'Şamaxı Bağı', 'QA-SEZON', 'Test']) {
        try { await farm(p, width, n); } catch (e) { show(`V5 ${n} pick FAILED`, String(e).split('\n')[0]); continue; }
        await wait(p, 500);
        await tab(p, /^Özügedən ·/); const v = await view(p);
        show(`V5 ${n} Özügedən`, v && { tabs: v.tabs.map((t) => t.split('|')[0]), add: v.add, rows: v.rows.map((r) => r.lines.join(' / ')), lines: v.rows.length ? undefined : v.lines });
        await tab(p, /^Aqreqat ·/); const a = await view(p);
        show(`V5 ${n} Aqreqat`, a && { add: a.add, rows: a.rows.map((r) => r.lines.join(' / ')), lines: a.rows.length ? undefined : a.lines.slice(0, 8) });
        await tab(p, /^Yanacaq$/); show(`V5 ${n} Yanacaq`, await mainLines(p, 30));
      }
    });
    await p.context().close();
  }

  if (part === 'dialogs') {
    const p = await openAs(browser, width, LOGINS.sahib);
    p0 = p; p.setDefaultTimeout(8000);
    await goTex(p);
    await step('D1 add Özügedən', async () => {
      await p.locator('main button', { hasText: 'Özügedən əlavə et' }).first().click(); await wait(p, 500);
      show('D1 fields', await fields(p));
      await p.keyboard.press('Escape'); await wait(p, 300); show('D1 open after Escape', !!(await modal(p)));
      await p.mouse.click(5, 5); await wait(p, 300); show('D1 open after outside', !!(await modal(p)));
      await inp(p, 'Ad').fill('A'); await inp(p, 'Alış qiyməti').fill('100'); await wait(p, 200); show('D1 ad 1 char', (await fields(p)).main);
      await inp(p, 'Ad').fill('  AB  '); await wait(p, 200); show('D1 ad "  AB  " price 100', (await fields(p)).main);
      await inp(p, 'Alış qiyməti').fill('0'); await wait(p, 200); show('D1 price 0', (await fields(p)).main);
      await inp(p, 'Alış qiyməti').fill('-5'); await wait(p, 200); show('D1 price -5', (await fields(p)).main);
      await inp(p, 'Alış qiyməti').fill('0.5'); await wait(p, 200); show('D1 price 0.5', (await fields(p)).main);
      await p.locator('.agri-modal-card button', { hasText: /^Aqreqat/ }).click(); await wait(p, 300);
      show('D1 after kind Aqreqat', await fields(p));
      await p.locator('.agri-modal-card input[placeholder="+ yeni növ əlavə et"]').fill('  kotan  '); await btn(p, /^Əlavə$/).click(); await wait(p, 300);
      show('D1 nov dup «kotan»', { sel: (await fields(p)).controls[1], st: (await state(p)).nov, toasts: await toasts(p) });
      await p.locator('.agri-modal-card input[placeholder="+ yeni növ əlavə et"]').fill('  Mala  '); await btn(p, /^Əlavə$/).click(); await wait(p, 300);
      show('D1 nov new «Mala»', { sel: (await fields(p)).controls[1], st: (await state(p)).nov, audit: (await state(p)).audit[0], toasts: await toasts(p) });
      await btn(p, /^Əlavə$/).click(); await wait(p, 200); show('D1 nov empty click', (await state(p)).nov);
      await p.locator('.agri-modal-card button', { hasText: /^Özügedən/ }).click(); await wait(p, 300);
      show('D1 back to Özügedən', (await fields(p)).controls.slice(0, 3));
      const drv = p.locator('.agri-modal-card input[placeholder^="sürücü axtar"]');
      await drv.click(); await wait(p, 300);
      show('D1 driver list', await p.evaluate(() => { const c = [...document.querySelectorAll('.agri-modal-card div[data-selbox]')].at(-1); return c.innerText.split('\n').map((t) => t.trim()).filter(Boolean); }));
      await p.keyboard.press('Escape'); await wait(p, 200);
      show('D1 driver list after Escape', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card div[data-selbox] div')].filter((d) => d.style.cursor === 'pointer' && d.offsetParent).length));
      await closeAll(p); await wait(p, 300); show('D1 after İmtina', !!(await modal(p)));
    });
    await step('D2 edit first', async () => {
      await openRow(p, 0);
      await p.locator('main button', { hasText: 'Redaktə' }).first().click(); await wait(p, 400);
      show('D2 fields', await fields(p));
      await btn(p, 'Yadda saxla').click(); await wait(p, 400);
      show('D2 save no change', { open: !!(await modal(p)), toasts: await toasts(p) });
    });
    await step('D3 service', async () => {
      await p.locator('main button', { hasText: 'Baxım yaz' }).first().click(); await wait(p, 400);
      show('D3 fields', await fields(p));
      await inp(p, 'Sayğac').fill('0'); await wait(p, 200); show('D3 counter 0', (await fields(p)).text.filter((t) => /Sayğac|Növbəti baxım .*böyük/.test(t)));
      await inp(p, 'Sayğac').fill('10'); await inp(p, 'Növbəti baxım').fill('5'); await wait(p, 200); show('D3 next 5', { t: (await fields(p)).text.filter((t) => /böyük olmalıdır/.test(t)), main: (await fields(p)).main });
      await inp(p, 'Növbəti baxım').fill(''); await inp(p, 'Nə edildi').fill('ab'); await wait(p, 200); show('D3 note 2 chars', (await fields(p)).main);
      await inp(p, 'Nə edildi').fill(' abc '); await wait(p, 200); show('D3 note " abc "', (await fields(p)).main);
      await inp(p, 'Tarix').fill(''); await wait(p, 200); show('D3 date empty', (await fields(p)).main);
      await p.keyboard.press('Escape'); await wait(p, 300); show('D3 open after Escape', !!(await modal(p)));
      await btn(p, 'İmtina').click(); await wait(p, 300);
    });
    await step('D4 delete ask', async () => {
      await p.locator('main button', { hasText: 'Texnikanı sil' }).first().click(); await wait(p, 400);
      show('D4 modal', await modal(p));
      await btn(p, 'İmtina').click(); await wait(p, 300); show('D4 after İmtina', { open: !!(await modal(p)), n: (await state(p)).machines });
    });
    await step('D6 fuel dialogs', async () => {
      if (process.env.TX_SKIP_D6) return;
      await tab(p, /^Yanacaq$/);
      for (const [b, tag] of [[/^Alış \(mədaxil\)$/, 'buy'], [/^Verilmə$/, 'give'], [/^Sayım$/, 'count'], [/^Çən$/, 'tank']]) {
        await p.locator('main button', { hasText: b }).first().click(); await wait(p, 400);
        show(`D6 ${tag} fields`, await fields(p));
        if (tag === 'buy') {
          await inp(p, 'Litr').fill('1000000'); await inp(p, 'Qiymət').fill('2'); await wait(p, 200);
          show('D6 buy huge cash', { text: (await fields(p)).text.filter((t) => /CƏM|kassası|BLOKLANIB|₼$/.test(t)), main: (await fields(p)).main });
          await inp(p, 'Ödəniş').selectOption('Nisyə'); await wait(p, 200); show('D6 buy Nisyə', await fields(p));
        }
        if (tag === 'give') {
          await inp(p, 'Litr').fill('999999'); await wait(p, 200); show('D6 give over', (await fields(p)).text.filter((t) => /yoxdur|qalıq/.test(t)));
          const si = p.locator('.agri-modal-card label', { hasText: 'İş qeydinə bağla' });
          if (await si.count()) { const s = inp(p, 'İş qeydinə bağla'); const o = await s.locator('option').evaluateAll((x) => x.map((y) => y.value).filter(Boolean)); if (o.length) { await s.selectOption(o[0]); await wait(p, 300); show('D6 give si picked', (await fields(p)).text.filter((t) => /Kvartal/.test(t))); } }
          for (const c of ['Digər obyekt', 'Kənar şəxs']) { await p.locator('.agri-modal-card button', { hasText: c }).click(); await wait(p, 300); show(`D6 give ${c}`, { labels: (await fields(p)).labels, controls: (await fields(p)).controls }); }
        }
        if (tag === 'count') { await inp(p, 'Faktiki qalıq').fill('0'); await wait(p, 200); show('D6 count fact 0', { t: (await fields(p)).text.filter((t) => /Fərq|L$/.test(t)), main: (await fields(p)).main }); await inp(p, 'Faktiki qalıq').fill('-1'); await wait(p, 200); show('D6 count -1', (await fields(p)).main); }
        if (tag === 'tank') { await inp(p, 'Ad').fill(' A '); await wait(p, 200); show('D6 tank name «A»', (await fields(p)).main); }
        await btn(p, 'İmtina').click(); await wait(p, 300);
      }
      const ret = p.locator('main button', { hasText: 'Qayıdış yaz' });
      if (await ret.count()) { await ret.first().click(); await wait(p, 400); show('D6 return fields', await fields(p)); await btn(p, 'İmtina').click(); await wait(p, 300); }
      const ed = p.locator('main button[title="Redaktə et"]');
      if (await ed.count()) { await ed.first().click(); await wait(p, 400); show('D6 tank edit', await fields(p)); await btn(p, 'Yadda saxla').click(); await wait(p, 300); show('D6 tank edit no change', { open: !!(await modal(p)), toasts: await toasts(p) }); }
      const del = p.locator('main button[title="Sil"]');
      if (await del.count()) { await del.first().click(); await wait(p, 400); show('D6 tank del (has moves?)', { modal: await modal(p), toasts: await toasts(p) }); if (await modal(p)) { await btn(p, 'İmtina').click(); await wait(p, 300); } }
    });
    await p.context().close();
  }

  if (part === 'write') {
    const p = await openAs(browser, width, LOGINS.sahib);
    p0 = p; p.setDefaultTimeout(8000);
    await goTex(p);
    await step('W0', async () => show('W0 state', await state(p)));
    await step('W1 add Özügedən', async () => {
      await p.locator('main button', { hasText: 'Özügedən əlavə et' }).first().click(); await wait(p, 400);
      await inp(p, 'Ad').fill('  TX0 Traktor  '); await inp(p, 'Model').fill(' 82.1 '); await inp(p, 'Alış qiyməti').fill('45000'); await inp(p, 'Cari sayğac').fill('100'); await inp(p, 'Növbəti baxım').fill('150'); await inp(p, 'Yanacaq norması').fill('8.5');
      const d = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
      await inp(p, 'Müayinə').fill(d); await wait(p, 200);
      await btn(p, 'Əlavə et').dblclick(); await wait(p, 800);
      show('W1 toasts', await toasts(p)); show('W1 state', await state(p)); show('W1 view', (await view(p)).rows.map((r) => r.lines.join(' / ')));
    });
    await step('W2 add Aqreqat', async () => {
      await tab(p, /^Aqreqat ·/);
      await p.locator('main button', { hasText: 'Aqreqat əlavə et' }).first().click(); await wait(p, 400);
      show('W2 fields', await fields(p));
      await inp(p, 'Ad').fill('TX0 Kotan'); await inp(p, 'Alış qiyməti').fill('3000'); await inp(p, 'Alış ili').fill('2020'); await inp(p, 'Faydalı ömür').fill('0');
      await btn(p, 'Əlavə et').click(); await wait(p, 700);
      show('W2 toasts', await toasts(p)); show('W2 state', (await state(p)).lastMachine); show('W2 audit', (await state(p)).audit[0]);
      show('W2 view', (await view(p)).rows.map((r) => r.lines.join(' / ')));
    });
    await step('W3 edit TX0 Traktor', async () => {
      await tab(p, /^Özügedən ·/);
      const i = (await view(p)).rows.findIndex((r) => r.lines[0].startsWith('TX0 Traktor'));
      await openRow(p, i);
      show('W3 panel', await panel(p));
      await p.locator('main button', { hasText: 'Redaktə' }).first().click(); await wait(p, 400);
      await inp(p, 'Növbəti baxım').fill('200'); await inp(p, 'Yanacaq norması').fill(''); await inp(p, 'Çiləyici').fill('2000');
      await btn(p, 'Yadda saxla').click(); await wait(p, 700);
      show('W3 toasts', await toasts(p)); show('W3 machine', (await state(p)).lastMachine); show('W3 audit', (await state(p)).audit[0]);
    });
    await step('W4 service', async () => {
      await p.locator('main button', { hasText: 'Baxım yaz' }).first().click(); await wait(p, 400);
      show('W4 defaults', (await fields(p)).controls);
      await inp(p, 'Nə edildi').fill('  yağ + filtr  '); await inp(p, 'Növbəti baxım').fill('100'); await wait(p, 200);
      show('W4 next 100 (≤ counter)', { t: (await fields(p)).text.filter((t) => /böyük/.test(t)), main: (await fields(p)).main });
      await inp(p, 'Növbəti baxım').fill('350'); await wait(p, 200);
      await btn(p, 'Baxımı yaz').click(); await wait(p, 700);
      show('W4 toasts', await toasts(p)); show('W4 state', { svc: (await state(p)).lastSvc, m: (await state(p)).lastMachine, audit: (await state(p)).audit[0] });
      await p.locator('main button', { hasText: /^Baxım$/ }).first().click(); await wait(p, 300); show('W4 Baxım tab', (await panel(p)).body);
      await p.locator('main button', { hasText: 'Baxım yaz' }).first().click(); await wait(p, 300);
      await inp(p, 'Nə edildi').fill('boş növbəti'); await inp(p, 'Növbəti baxım').fill(''); await btn(p, 'Baxımı yaz').click(); await wait(p, 600);
      show('W4b empty next keeps target', { m: (await state(p)).lastMachine?.nextServiceH, audit: (await state(p)).audit[0] });
    });
    await step('W5 delete TX0 Kotan', async () => {
      await tab(p, /^Aqreqat ·/);
      const i = (await view(p)).rows.findIndex((r) => r.lines[0].startsWith('TX0 Kotan'));
      await openRow(p, i);
      await p.locator('main button', { hasText: 'Texnikanı sil' }).first().click(); await wait(p, 300);
      show('W5 modal', await modal(p));
      await btn(p, /^Sil$/).click(); await wait(p, 600);
      show('W5 toasts', await toasts(p)); show('W5 state', { n: (await state(p)).machines, audit: (await state(p)).audit[0] }); show('W5 tabs', (await view(p)).tabs);
    });
    await p.context().close();
  }

  if (part === 'fuelwrite') {
    const p = await openAs(browser, width, LOGINS.sahib);
    p0 = p; p.setDefaultTimeout(8000);
    await goTex(p);
    await tab(p, /^Yanacaq$/);
    await step('F0', async () => show('F0 state', await state(p)));
    await step('F1 tank', async () => {
      await p.locator('main button', { hasText: /^Çən$/ }).first().click(); await wait(p, 300);
      await inp(p, 'Ad').fill('  TX0 çən  '); await inp(p, 'Tutum').fill('1000'); await inp(p, 'Minimum').fill('200');
      await btn(p, 'Yarat').dblclick(); await wait(p, 700);
      show('F1 toasts', await toasts(p)); show('F1 state', { t: (await state(p)).lastTank, n: (await state(p)).tanks, audit: (await state(p)).audit[0] });
    });
    const pickTank = async () => { const s = inp(p, 'Çən'); const v = await s.locator('option').evaluateAll((o) => o.find((x) => x.text.startsWith('TX0 çən'))?.value); await s.selectOption(v); await wait(p, 200); };
    await step('F2 buy Nisyə', async () => {
      await p.locator('main button', { hasText: /^Alış \(mədaxil\)$/ }).first().click(); await wait(p, 300);
      await pickTank(); await inp(p, 'Litr').fill('300'); await inp(p, 'Qiymət').fill('1.1'); await inp(p, 'Təchizatçı').fill(' SOCAR YB '); await inp(p, 'Ödəniş').selectOption('Nisyə');
      await wait(p, 200); show('F2 before taps', (await fields(p)).main);
      const t = p.locator('.agri-modal-card input[placeholder="işçi axtar…"]').first(); await t.click(); await wait(p, 300);
      await p.evaluate(() => { const it = [...document.querySelectorAll('.agri-modal-card div[data-selbox] div')].find((d) => d.style.cursor === 'pointer' && d.offsetParent); it?.click(); }); await wait(p, 300);
      show('F2 ready', await fields(p));
      await btn(p, 'Mədaxil et').click(); await wait(p, 700);
      show('F2 toasts', await toasts(p)); show('F2 state', { mv: (await state(p)).lastMove, fin: (await state(p)).fin0, audit: (await state(p)).audit[0] });
    });
    await step('F3 give to machine', async () => {
      await p.locator('main button', { hasText: /^Verilmə$/ }).first().click(); await wait(p, 300);
      await pickTank(); await inp(p, 'Litr').fill('50'); await wait(p, 200);
      show('F3 ready', await fields(p));
      await btn(p, 'Verilməni yaz').click(); await wait(p, 700);
      show('F3 toasts', await toasts(p)); show('F3 state', { mv: (await state(p)).lastMove, audit: (await state(p)).audit[0] });
    });
    await step('F4 give kənar', async () => {
      await p.locator('main button', { hasText: /^Verilmə$/ }).first().click(); await wait(p, 300);
      await p.locator('.agri-modal-card button', { hasText: 'Kənar şəxs' }).click(); await wait(p, 200);
      await pickTank(); await inp(p, 'Litr').fill('20'); await inp(p, 'Kənar şəxs').fill(' Qonşu TX0 ');
      await btn(p, 'Verilməni yaz').click(); await wait(p, 700);
      show('F4 toasts', await toasts(p)); show('F4 state', (await state(p)).lastMove);
      show('F4 kənar block', (await mainLines(p, 120)).filter((t, i, a) => a.indexOf('Kənarda olan yanacaq — litr-borc') >= 0 && i >= a.indexOf('Kənarda olan yanacaq — litr-borc') && i < a.indexOf('Kənarda olan yanacaq — litr-borc') + 12));
    });
    await step('F5 return', async () => {
      const r = p.locator('main div', { hasText: /^Qonşu TX0/ }).locator('xpath=..').locator('button', { hasText: 'Qayıdış yaz' });
      const b = (await r.count()) ? r.first() : p.locator('main button', { hasText: 'Qayıdış yaz' }).last();
      await b.click(); await wait(p, 300);
      show('F5 fields', await fields(p));
      await inp(p, 'Litr').fill('25'); await wait(p, 200); show('F5 over max', (await fields(p)).main);
      await pickTank(); await inp(p, 'Litr').fill('10'); await btn(p, 'Qayıdışı yaz').click(); await wait(p, 700);
      show('F5 toasts', await toasts(p)); show('F5 state', { mv: (await state(p)).lastMove, audit: (await state(p)).audit[0] });
    });
    await step('F6 count', async () => {
      await p.locator('main button', { hasText: /^Sayım$/ }).first().click(); await wait(p, 300);
      await pickTank(); show('F6 expected', (await fields(p)).text.filter((t) => / L$/.test(t)));
      await inp(p, 'Faktiki qalıq').fill('230'); await inp(p, 'Səbəb').fill(' buxarlanma '); await wait(p, 200);
      show('F6 diff', (await fields(p)).text.filter((t) => /Fərq|^[+-]?\d/.test(t)));
      await btn(p, 'Sayımı yaz').click(); await wait(p, 700);
      show('F6 toasts', await toasts(p)); show('F6 state', { mv: (await state(p)).lastMove, audit: (await state(p)).audit[0] });
    });
    await step('F7 tank card + journal + detail', async () => {
      show('F7 lines', await mainLines(p, 90));
      for (const i of [0, 1, 2, 3, 4]) { await p.locator('main div.agri-row[title="Detala bax"]').nth(i).click(); await wait(p, 300); show(`F7 detail ${i}`, (await modal(p))?.text); await btn(p, 'Bağla').click(); await wait(p, 200); }
    });
    await step('F8 tank edit + delete', async () => {
      const cards = p.locator('main div:has(> button[title="Sil"])').filter({ hasText: 'TX0 çən' });
      await cards.first().locator('button[title="Redaktə et"]').click(); await wait(p, 300);
      await inp(p, 'Ad').fill('TX0 çən 2'); await inp(p, 'Minimum').fill(''); await btn(p, 'Yadda saxla').click(); await wait(p, 600);
      show('F8 edit toasts', await toasts(p)); show('F8 edit audit', (await state(p)).audit[0]);
      await p.locator('main div:has(> button[title="Sil"])').filter({ hasText: 'TX0 çən 2' }).first().locator('button[title="Sil"]').click(); await wait(p, 400);
      show('F8 del with moves', { modal: !!(await modal(p)), toasts: await toasts(p) });
      await p.locator('main button', { hasText: /^Çən$/ }).first().click(); await wait(p, 300);
      await inp(p, 'Ad').fill('TX0 boş'); await btn(p, 'Yarat').click(); await wait(p, 600);
      await p.locator('main div:has(> button[title="Sil"])').filter({ hasText: 'TX0 boş' }).first().locator('button[title="Sil"]').click(); await wait(p, 400);
      show('F8 del empty modal', await modal(p));
      await btn(p, /^Sil$/).click(); await wait(p, 600);
      show('F8 del toasts', await toasts(p)); show('F8 del state', { n: (await state(p)).tanks, audit: (await state(p)).audit[0] });
    });
    await p.context().close();
  }

  if (part === 'roles') {
    const extra = await (async () => { const q = await openAs(browser, width, LOGINS.sahib); const u = await q.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userSysUsers || []).filter((x) => /menecer|baxış|baxis|mühasib|aqronom|operator/i.test(`${x.role} ${x.email}`)).map((x) => [`${x.role} ${x.email}`, x.email])); await q.context().close(); return u; })();
    show('R users found', extra.map((x) => x[0]));
    const list = [['Operator kamran', LOGINS.operator], ['Mühasib test', LOGINS.muhasib], ['qa-aqronom', LOGINS.qaAqronom], ['qa-baxis', LOGINS.qaBaxis], ['qa-muhasib', LOGINS.qaMuhasib], ['qa-operator', LOGINS.qaOperator], ...extra.filter((x) => !Object.values(LOGINS).includes(x[1]))].slice(0, 9);
    for (const [who, email] of list) {
      await step(`R ${who}`, async () => {
        const q = await openAs(browser, width, email);
        p0 = q; q.setDefaultTimeout(8000);
        if (width < 820) { await q.locator('button:visible').first().click(); await wait(q, 500); }
        const navTxt = (await q.locator('.agri-nav').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
        if (width < 820) { await q.keyboard.press('Escape'); await wait(q, 300); }
        show(`R ${who} nav has Texnika`, navTxt.some((t) => t.startsWith('Texnika')));
        if (!navTxt.some((t) => t.startsWith('Texnika'))) { await q.context().close(); return; }
        await nav(q, width, 'Texnika');
        const v = await view(q);
        show(`R ${who} view`, v && { tabs: v.tabs.map((t) => t.split('|')[0]), add: v.add, rows: v.rows.length });
        if (v && v.rows.length) {
          await openRow(q, 0); show(`R ${who} panel buttons`, (await panel(q))?.buttons);
          await q.locator('main button', { hasText: 'Baxım yaz' }).first().click(); await wait(q, 300);
          const open = !!(await modal(q)); show(`R ${who} service opens`, open);
          if (open) { await inp(q, 'Nə edildi').fill('rol yoxlaması'); await btn(q, 'Baxımı yaz').click(); await wait(q, 600); show(`R ${who} service save`, { toasts: await toasts(q), open: !!(await modal(q)), audit: (await state(q)).audit[0] }); if (await modal(q)) { await btn(q, 'İmtina').click(); await wait(q, 200); } }
        }
        await tab(q, /^Yanacaq$/); show(`R ${who} fuel buttons`, (await q.locator('main button:visible').allInnerTexts()).map((t) => t.trim()).filter((t) => /Alış|Verilmə|Sayım|Çən|Qayıdış/.test(t)));
        await q.context().close();
      });
    }
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
