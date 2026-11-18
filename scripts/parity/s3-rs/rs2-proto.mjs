// Group RS slice RS2 («Günəmuzd kateqoriyaları», registryTab 'workers'), prototype side, owner data (Sahib, Quba Bağı
// unless named). Parts: list (banner, columns, rows per orchard, styles, action cells), detail (base / user rows,
// related records and balance of every row, Escape / outside), add (form, Növ, rate, schedule modes, N / start / days
// checks, duplicates, Escape / outside, double click, valid save + audit), edit (user edit, rename clash, schedule
// change, base edit with blank and new rates), delete (free / warn / blocked, double click), switch (off / on, double
// click, crew picker of the plan drawer), allfarms («Bütün bağlar»), roles (Mühasib, QA-S Baxış), phone (390 cards).
// Every write happens in a throw-away browser context seeded from the owner data: the owner file is never touched.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rs/rs2-proto.mjs [width=1280] [part=all]
import {
  chromium, openAs, nav, regTab, farm, view, topModal, modalTexts, fillOv, selectOv, clickBtn, toasts, stored,
  lastAudit, styleOf, show, wait, ovLoc,
} from './rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();

async function openWorkers(email = 'sahib@agroshefa.az') {
  const p = await openAs(browser, width, email);
  await regTab(p, width, 'workers');
  return p;
}
const primary = (p) => p.locator('main button', { hasText: /^\s*Yeni kateqoriya\s*$/ }).first();
const row = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td', { hasText: new RegExp(`^${name}$`) }) }).first();
const rowState = (p, name) => p.evaluate((name) => {
  const tr = [...document.querySelectorAll('main table tbody tr')].find((r) => r.querySelector('td')?.innerText.trim() === name);
  if (!tr) return null;
  return { op: getComputedStyle(tr).opacity, cells: [...tr.children].map((td) => td.innerText.trim() || [...td.querySelectorAll('button')].map((b) => `[${b.title || 'btn'} ${getComputedStyle(b).backgroundColor}]`).join(' ')) };
}, name);
/** The action cell buttons of a row: title, size, border, icon. */
const actionCell = (p, name) => p.evaluate((name) => {
  const tr = [...document.querySelectorAll('main table tbody tr')].find((r) => r.querySelector('td')?.innerText.trim() === name);
  const td = tr?.lastElementChild;
  return td ? [...td.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.title}|${Math.round(r.width)}x${Math.round(r.height)}|${c.borderTopColor}|${c.borderRadius}|${b.querySelector('svg,i')?.getAttribute('data-lucide') ?? b.querySelector('svg')?.className?.baseVal ?? ''}`; }) : null;
}, name);
const swOf = (p, name) => row(p, name).locator('button').filter({ has: p.locator('span') }).first();
async function openDetail(p, name) {
  await p.locator('main table tbody td', { hasText: new RegExp(`^${name}$`) }).first().click();
  await wait(p, 400);
}
async function closeX(p) {
  await (await ovLoc(p, 'button')).first().click();
  await wait(p, 300);
}
async function saveAndRead(p, label = 'Əlavə et') {
  await clickBtn(p, label);
  await wait(p, 600);
  return { open: Boolean(await topModal(p)), toasts: await toasts(p), audit: (await lastAudit(p))[0] };
}

try {
  if (on('list')) {
    const p = await openWorkers();
    show('L subtitle', await p.locator('main').getByText(/^Reyestr · \d+ qeyd$/).first().innerText().catch(() => null));
    show('L header buttons', await p.locator('main button').evaluateAll((a) => a.filter((b) => b.getBoundingClientRect().y < 220 && b.getBoundingClientRect().width > 0).map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText.trim()}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${c.backgroundColor}|${c.color}|${c.fontSize}/${c.fontWeight}|${c.borderRadius}|${c.padding}`; })));
    show('L banner', await p.evaluate(() => { const d = [...document.querySelectorAll('main div')].find((e) => /^Günəmuzd briqada mənbələri/.test(e.innerText.trim()) && getComputedStyle(e).backgroundColor === 'rgb(248, 250, 252)' && e.children.length >= 2); if (!d) return null; const c = getComputedStyle(d); const r = d.getBoundingClientRect(); const sp = d.querySelector('span'); const sc = getComputedStyle(sp); return { text: d.innerText.trim(), box: `${Math.round(r.width)}x${Math.round(r.height)}`, bg: c.backgroundColor, border: c.borderTopColor, radius: c.borderRadius, padding: c.padding, mb: c.marginBottom, gap: c.gap, font: `${sc.fontSize}|${sc.color}|${sc.lineHeight}`, bold: [...sp.querySelectorAll('b')].map((b) => `${b.innerText}|${getComputedStyle(b).fontWeight}|${getComputedStyle(b).color}`) }; }));
    show('L view Quba', await view(p, 30));
    for (const n of ['Həmyəlidən gələnlər', 'Alətli işçi', 'Dəvəçidən gələnlər', 'Sefeviler']) show(`L action cell ${n}`, await actionCell(p, n));
    show('L switch style', await styleOf(swOf(p, 'Sefeviler'), ['backgroundColor', 'borderRadius', 'cursor']).catch(() => null));
    show('L switch title', await swOf(p, 'Sefeviler').getAttribute('title').catch(() => null));
    for (const f of ['Şamaxı Bağı', 'QA-SEZON', 'QA-Bağ']) {
      await farm(p, f);
      const v = await view(p, 30);
      show(`L view ${f}`, { head: v.head, th: v.th, rowCount: v.rowCount, rows: v.rows });
    }
    await p.context().close();
  }

  if (on('detail')) {
    const p = await openWorkers();
    const names = (await view(p, 40)).rows.map((r) => r.cells[0]);
    for (const n of names) {
      await openDetail(p, n);
      const m = await topModal(p);
      show(`D ${n}`, { box: m?.box, z: m?.z, text: m?.text, buttons: m?.buttons });
      if (n === 'Göylərdən') {
        show('D texts styles', await modalTexts(p));
        await p.keyboard.press('Escape'); await wait(p, 250);
        show('D after Escape open', Boolean(await topModal(p)));
        await p.mouse.click(5, 400); await wait(p, 250);
        show('D after outside click open', Boolean(await topModal(p)));
      }
      await closeX(p);
    }
    // Other cells: does the Kişi cell open the detail too?
    await row(p, 'Sefeviler').locator('td').nth(2).click(); await wait(p, 300);
    show('D Kişi cell click opens', Boolean(await topModal(p)));
    if (await topModal(p)) await closeX(p);
    // Detail «Redaktə et» of a user row: edit without «Sil»?
    await openDetail(p, 'Sefeviler');
    await clickBtn(p, 'Redaktə et'); await wait(p, 400);
    show('D → edit from detail', (await topModal(p))?.buttons);
    await clickBtn(p, 'Ləğv et'); await wait(p, 300);
    // QA-SEZON rows: QA-S Mənfi and the others.
    await farm(p, 'QA-SEZON');
    for (const n of (await view(p, 40)).rows.map((r) => r.cells[0])) {
      await openDetail(p, n);
      show(`D QA-SEZON ${n}`, (await topModal(p))?.text);
      await closeX(p);
    }
    await p.context().close();
  }

  if (on('add')) {
    const p = await openWorkers();
    await primary(p).click(); await wait(p, 500);
    show('A form', await topModal(p));
    show('A texts', await modalTexts(p));
    show('A focus after open', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.innerText?.trim().slice(0, 30)}`));
    await p.keyboard.press('Tab'); await wait(p, 150);
    show('A Tab target', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('placeholder') ?? document.activeElement?.innerText?.trim().slice(0, 30)}`));
    const save = async () => (await topModal(p))?.buttons.find((b) => /^Əlavə et/.test(b));
    for (const [nm, rt] of [['', ''], ['K', '25'], ['  K  ', '25'], ['Ka', ''], ['Ka', '0'], ['Ka', 'abc'], ['Ka', '-5'], ['Ka', '1,5'], ['Ka', '12.5'], ['Ka', '25']]) {
      await fillOv(p, 0, nm); await fillOv(p, 1, rt);
      const f = (await topModal(p))?.fields;
      show(`A gate name «${nm}» rate «${rt}»`, { rateField: f?.[2], save: await save() });
    }
    await fillOv(p, 2, 'abc');
    show('A rateF «abc»', (await topModal(p))?.fields?.[3]);
    await fillOv(p, 2, '');
    for (const m of ['Hər N gündən bir', 'Həftə günləri', 'Ümumi qrafik (Tənzimləmələr)']) {
      await selectOv(p, 1, m);
      show(`A schedule «${m}»`, { fields: (await topModal(p))?.fields, text: (await topModal(p))?.text, save: await save() });
      if (m === 'Həftə günləri') show('A day chips', await (await ovLoc(p, 'button')).evaluateAll((a) => a.filter((b) => /^(Bazar|Çərşənbə|Cümə|Şənbə)/.test(b.innerText.trim())).map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim()}|${c.backgroundColor}|${c.color}|${c.borderTopColor}|${c.borderRadius}|${c.padding}|${c.fontSize}/${c.fontWeight}`; })));
    }
    // N checks: the gate colour, then the save-time toast.
    await fillOv(p, 0, 'QA-RS2 Hər N');
    await fillOv(p, 1, '25');
    await selectOv(p, 1, 'Hər N gündən bir');
    for (const n of ['', '0', 'abc', '61']) {
      await fillOv(p, 3, n);
      const s0 = await save();
      await clickBtn(p, 'Əlavə et'); await wait(p, 500);
      show(`A N «${n}»`, { field: (await topModal(p))?.fields?.[4], save: s0, open: Boolean(await topModal(p)), toasts: await toasts(p) });
      await wait(p, 3200);
    }
    await fillOv(p, 3, '10');
    for (const st of ['32.13.2026', '2026-12-01', '1.12.2026']) {
      await fillOv(p, 4, st);
      await clickBtn(p, 'Əlavə et'); await wait(p, 500);
      show(`A start «${st}»`, { open: Boolean(await topModal(p)), toasts: await toasts(p), audit: (await lastAudit(p))[0] });
      await wait(p, 3200);
      if (!(await topModal(p))) break;
    }
    show('A after N save: row', await rowState(p, 'QA-RS2 Hər N'));
    // A decimal N: «1,5».
    await primary(p).click(); await wait(p, 400);
    await fillOv(p, 0, 'QA-RS2 Onluq'); await fillOv(p, 1, '25');
    await selectOv(p, 1, 'Hər N gündən bir');
    await fillOv(p, 3, '1,5');
    show('A N «1,5» save', { ...(await saveAndRead(p)), row: await rowState(p, 'QA-RS2 Onluq') });
    await wait(p, 3200);
    // A start date not in DD.MM.YYYY with two-digit day and month.
    await primary(p).click(); await wait(p, 400);
    await fillOv(p, 0, 'QA-RS2 Tarix'); await fillOv(p, 1, '25');
    await selectOv(p, 1, 'Hər N gündən bir');
    await fillOv(p, 3, '10');
    for (const st of ['1.12.2026', '2026-12-01']) {
      await fillOv(p, 4, st);
      show(`A start «${st}»`, await saveAndRead(p));
      await wait(p, 3200);
    }
    await clickBtn(p, 'Ləğv et'); await wait(p, 300);
    show('A stored cfgPayCat', await stored(p, 'cfgPayCat'));
    // Weekdays with none picked.
    await primary(p).click(); await wait(p, 400);
    await fillOv(p, 0, 'QA-RS2 Həftə'); await fillOv(p, 1, '20');
    await selectOv(p, 1, 'Həftə günləri');
    show('A days none save colour', await save());
    show('A days none save', await saveAndRead(p));
    await wait(p, 3200);
    for (const d of ['Bazar ertəsi', 'Cümə', 'Bazar']) { await (await ovLoc(p, 'button')).filter({ hasText: new RegExp(`^${d}$`) }).click(); await wait(p, 150); }
    show('A days B.e + Cümə + Bazar save', await saveAndRead(p));
    show('A days row', await rowState(p, 'QA-RS2 Həftə'));
    await wait(p, 3200);
    // Duplicates.
    for (const nm of ['Göylərdən', 'göylərdən', 'GOYLERDEN', 'Dəvəçidən-gələnlər', 'Elnur Məmmədov', 'QA-RS2 Həftə']) {
      await primary(p).click(); await wait(p, 400);
      await fillOv(p, 0, nm); await fillOv(p, 1, '25');
      const n0 = ((await stored(p, 'userRegWorkers')) || []).length;
      const r = await saveAndRead(p);
      show(`A dup «${nm}»`, { ...r, written: ((await stored(p, 'userRegWorkers')) || []).length - n0 });
      if (r.open) await clickBtn(p, 'Ləğv et');
      await wait(p, 3200);
    }
    // Escape / outside click on the add modal.
    await primary(p).click(); await wait(p, 400);
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('A Escape open', Boolean(await topModal(p)));
    await p.mouse.click(5, 450); await wait(p, 200);
    show('A outside open', Boolean(await topModal(p)));
    // Double click on «Əlavə et».
    await fillOv(p, 0, 'QA-RS2 Cüt'); await fillOv(p, 1, '22'); await fillOv(p, 2, '18');
    const n0 = ((await stored(p, 'userRegWorkers')) || []).length;
    await (await ovLoc(p, 'button')).filter({ hasText: /^Əlavə et$/ }).dblclick(); await wait(p, 700);
    show('A double click', { written: ((await stored(p, 'userRegWorkers')) || []).length - n0, open: Boolean(await topModal(p)), toasts: await toasts(p), audit: (await lastAudit(p))[0], row: await rowState(p, 'QA-RS2 Cüt') });
    if (await topModal(p)) { show('A double click: modal on top after', await topModal(p)); await closeX(p); }
    // Növ → the named-staff form.
    await primary(p).click(); await wait(p, 400);
    for (const t of ['Aylıq maaşlı', 'Sürücü', 'Günəmuzd']) {
      await selectOv(p, 0, t);
      const m = await topModal(p);
      show(`A Növ «${t}»`, { title: m?.text.slice(0, 2), fields: m?.fields });
    }
    await clickBtn(p, 'Ləğv et');
    await p.context().close();
  }

  if (on('edit')) {
    const p = await openWorkers();
    await row(p, 'Dəvəçidən gələnlər').locator('button[title="Redaktə et"]').first().click(); await wait(p, 400);
    show('E user form', await topModal(p));
    show('E same value save', await saveAndRead(p, 'Yadda saxla'));
    await wait(p, 3200);
    for (const nm of ['Sefeviler', 'sefeviler', 'Göylərdən', 'Elnur Məmmədov']) {
      await row(p, 'Dəvəçidən gələnlər').locator('button[title="Redaktə et"]').first().click(); await wait(p, 400);
      await fillOv(p, 0, nm);
      const r = await saveAndRead(p, 'Yadda saxla');
      show(`E rename «${nm}»`, { ...r, rows: (await view(p, 40)).rows.map((x) => x.cells[0]) });
      if (r.open) await clickBtn(p, 'Ləğv et');
      await wait(p, 3200);
      if (!(await row(p, 'Dəvəçidən gələnlər').count())) break;
    }
    // Schedule change on Sefeviler (has «hər 5 gündən bir · 02.10.2026-dən»).
    await row(p, 'Sefeviler').locator('button[title="Redaktə et"]').first().click(); await wait(p, 400);
    show('E Sefeviler prefill', (await topModal(p))?.fields);
    await selectOv(p, 0, 'Həftə günləri');
    await (await ovLoc(p, 'button')).filter({ hasText: /^Cümə$/ }).click(); await wait(p, 150);
    show('E Sefeviler → weekdays', { ...(await saveAndRead(p, 'Yadda saxla')), row: await rowState(p, 'Sefeviler') });
    await wait(p, 3200);
    // Base edit Göylərdən.
    await row(p, 'Göylərdən').locator('button[title="Redaktə et"]').first().click(); await wait(p, 400);
    show('E base form', await topModal(p));
    show('E base texts', await modalTexts(p));
    await fillOv(p, 0, ''); await fillOv(p, 1, '');
    show('E base blank save colour', (await topModal(p))?.buttons);
    show('E base blank save', { ...(await saveAndRead(p, 'Yadda saxla')), row: await rowState(p, 'Göylərdən') });
    if (await topModal(p)) await clickBtn(p, 'Ləğv et');
    await wait(p, 3200);
    await row(p, 'Göylərdən').locator('button[title="Redaktə et"]').first().click(); await wait(p, 400);
    await fillOv(p, 0, '32'); await fillOv(p, 1, '28');
    show('E base 32 / 28', { ...(await saveAndRead(p, 'Yadda saxla')), row: await rowState(p, 'Göylərdən'), edits: await stored(p, 'userRegWorkerEdits') });
    await wait(p, 3200);
    await openDetail(p, 'Göylərdən');
    show('E base detail after override', (await topModal(p))?.text);
    await closeX(p);
    await farm(p, 'Şamaxı Bağı');
    show('E Şamaxı rows after base override', (await view(p, 20)).rows);
    await p.context().close();
  }

  if (on('delete')) {
    const p = await openWorkers();
    // A fresh category: free delete.
    await primary(p).click(); await wait(p, 400);
    await fillOv(p, 0, 'QA-RS2 Sil'); await fillOv(p, 1, '20');
    await saveAndRead(p);
    await wait(p, 3200);
    show('X action cell new row', await actionCell(p, 'QA-RS2 Sil'));
    const trash = row(p, 'QA-RS2 Sil').locator('button[title="Sil"]');
    if (await trash.count()) await trash.click(); else { await row(p, 'QA-RS2 Sil').locator('button[title="Redaktə et"]').click(); await wait(p, 300); show('X edit modal buttons', (await topModal(p))?.buttons); await clickBtn(p, 'Sil'); }
    await wait(p, 400);
    show('X free ask', await topModal(p));
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('X ask after Escape', Boolean(await topModal(p)));
    const n0 = ((await stored(p, 'userRegWorkers')) || []).length;
    await (await ovLoc(p, 'button')).filter({ hasText: /^Sil$/ }).last().dblclick(); await wait(p, 600);
    show('X free confirm (double click)', { removed: n0 - ((await stored(p, 'userRegWorkers')) || []).length, toasts: await toasts(p), audit: (await lastAudit(p))[0], open: Boolean(await topModal(p)) });
    if (await topModal(p)) { show('X after the double click, on top', (await topModal(p))?.text.slice(0, 4)); await closeX(p); }
    await wait(p, 3200);
    // Every user row: its ask text (warn / blocked), never confirmed.
    for (const n of ['Dəvəçidən gələnlər', 'T44 Dəstə', 'Budama ustası', 'Yığım fəhləsi', 'Sefeviler']) {
      if (!(await row(p, n).count())) { show(`X ${n}`, 'no row'); continue; }
      const tr = row(p, n).locator('button[title="Sil"]');
      if (await tr.count()) await tr.click(); else { await row(p, n).locator('button[title="Redaktə et"]').click(); await wait(p, 300); await clickBtn(p, 'Sil'); }
      await wait(p, 400);
      show(`X ask ${n}`, await topModal(p));
      await clickBtn(p, 'Ləğv et'); await wait(p, 300);
    }
    await farm(p, 'QA-SEZON');
    for (const n of (await view(p, 40)).rows.map((r) => r.cells[0])) {
      const tr = row(p, n).locator('button[title="Sil"]');
      const ed = row(p, n).locator('button[title="Redaktə et"]');
      if (await tr.count()) await tr.click(); else if (await ed.count()) { await ed.click(); await wait(p, 300); if (!(await clickBtn(p, 'Sil'))) { show(`X QA-SEZON ${n}`, 'no Sil in edit'); await clickBtn(p, 'Ləğv et'); continue; } } else { show(`X QA-SEZON ${n}`, 'no action'); continue; }
      await wait(p, 400);
      const m = await topModal(p);
      show(`X ask QA-SEZON ${n}`, { text: m?.text, del: m?.buttons.find((b) => /^Sil\|/.test(b)) });
      if (m?.text.some((t) => /Açıq balans/.test(t))) {
        await (await ovLoc(p, 'button')).filter({ hasText: /^Sil$/ }).last().click(); await wait(p, 400);
        show(`X blocked click ${n}`, { open: Boolean(await topModal(p)), toasts: await toasts(p) });
      }
      await clickBtn(p, 'Ləğv et'); await wait(p, 300);
    }
    await p.context().close();
  }

  if (on('switch')) {
    const p = await openWorkers();
    const sw = swOf(p, 'Sefeviler');
    await sw.click(); await wait(p, 500);
    show('S off', { row: await rowState(p, 'Sefeviler'), title: await sw.getAttribute('title'), style: await styleOf(sw, ['backgroundColor']), toasts: await toasts(p), audit: (await lastAudit(p))[0], keys: Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /^workers/.test(k)) });
    await wait(p, 3200);
    await sw.click(); await wait(p, 500);
    show('S on', { row: await rowState(p, 'Sefeviler'), title: await sw.getAttribute('title'), toasts: await toasts(p), audit: (await lastAudit(p))[0] });
    await wait(p, 3200);
    await sw.dblclick(); await wait(p, 600);
    show('S double click', { row: await rowState(p, 'Sefeviler'), toasts: await toasts(p), audit: await lastAudit(p, 2) });
    await wait(p, 3200);
    // Base row switch.
    const bs = swOf(p, 'Göylərdən');
    await bs.click(); await wait(p, 500);
    show('S base off', { row: await rowState(p, 'Göylərdən'), toasts: await toasts(p), keys: Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /^workers/.test(k)) });
    // Crew picker of the field-work plan drawer: is «Göylərdən» (off) offered?
    if (await nav(p, width, 'Sahə işləri')) {
      await p.locator('main button', { hasText: /Yeni iş qeydi/ }).first().click().catch(() => {});
      await wait(p, 900);
      const inputs = await p.evaluate(() => [...document.querySelectorAll('input')].filter((i) => i.getBoundingClientRect().width > 0).map((i) => i.placeholder));
      show('S plan drawer inputs', inputs);
      const who = p.locator('input[placeholder="işçi/kateqoriya axtar…"]').first();
      if (await who.count()) {
        await who.click(); await wait(p, 600);
        const before = await p.evaluate(() => document.body.innerText);
        show('S crew picker list (Göylərdən off)', await p.evaluate(() => {
          const inp = [...document.querySelectorAll('input')].find((i) => i.placeholder === 'işçi/kateqoriya axtar…');
          let box = inp?.parentElement;
          for (let k = 0; k < 4 && box && box.innerText.split('\n').length < 4; k++) box = box.parentElement;
          return box ? box.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40) : null;
        }));
        show('S crew picker body has Göylərdən', /Göylərdən/.test(before));
      }
    }
    await p.context().close();
  }

  if (on('allfarms')) {
    const p = await openWorkers();
    await farm(p, 'Bütün bağlar');
    const v = await view(p, 40);
    show('B view', v);
    show('B action cells', { base: await actionCell(p, 'Göylərdən'), user: await actionCell(p, 'Sefeviler') });
    await primary(p).click().catch(() => {}); await wait(p, 500);
    show('B primary click', { modal: await topModal(p), toasts: await toasts(p) });
    if (await topModal(p)) await clickBtn(p, 'Ləğv et');
    await wait(p, 3200);
    const sw = swOf(p, 'Sefeviler');
    if (await sw.count()) {
      await sw.click(); await wait(p, 500);
      show('B switch Sefeviler off', { row: await rowState(p, 'Sefeviler'), toasts: await toasts(p), audit: (await lastAudit(p))[0], keys: Object.keys((await stored(p, 'userRegOff')) || {}).filter((k) => /^workers/.test(k)) });
      await wait(p, 3200);
    }
    const ed = row(p, 'Sefeviler').locator('button[title="Redaktə et"]');
    if (await ed.count()) {
      await ed.click(); await wait(p, 400);
      show('B edit form', await topModal(p));
      await fillOv(p, 1, '27');
      show('B edit save', { ...(await saveAndRead(p, 'Yadda saxla')), row: await rowState(p, 'Sefeviler') });
      if (await topModal(p)) await clickBtn(p, 'Ləğv et');
    }
    await openDetail(p, 'Dəvəçidən gələnlər');
    show('B detail Dəvəçidən', (await topModal(p))?.text);
    await closeX(p);
    await farm(p, 'Quba Bağı');
    show('B back on Quba: Sefeviler', await rowState(p, 'Sefeviler'));
    await p.context().close();
  }

  if (on('roles')) {
    for (const email of ['test@agroshefa.az', 'qa-baxis@qa.az']) {
      const p = await openAs(browser, width, email);
      await regTab(p, width, 'workers');
      const v = await view(p, 20);
      show(`R ${email}`, { head: v.head, banners: v.banners, th: v.th, rowCount: v.rowCount, rows: v.rows.slice(0, 6), cards: v.cards.slice(0, 4), primary: await primary(p).count() });
      const n = v.rows[0]?.cells[0] ?? v.cards[0]?.text.split(' | ')[0];
      if (n) { await p.locator('main').getByText(n, { exact: true }).first().click(); await wait(p, 400); show(`R ${email} detail ${n}`, await topModal(p)); }
      await p.context().close();
    }
  }

  if (on('phone')) {
    const p = await openWorkers();
    show('P select options', await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).first().evaluate((s) => [s.value, [...s.options].map((o) => o.text)]));
    show('P view', await view(p, 20));
    show('P primary', await styleOf(primary(p), ['backgroundColor', 'padding']).catch(() => null));
    await p.locator('main div', { hasText: /^Dəvəçidən gələnlər/ }).last().click(); await wait(p, 400);
    show('P card click → detail', await topModal(p));
    if (await topModal(p)) await closeX(p);
    await primary(p).click(); await wait(p, 400);
    show('P add form', await topModal(p));
    await selectOv(p, 1, 'Həftə günləri');
    show('P add weekdays', (await topModal(p))?.box);
    await clickBtn(p, 'Ləğv et'); await wait(p, 300);
    await p.locator('main button', { hasText: /^Redaktə$/ }).first().click(); await wait(p, 400);
    show('P card Redaktə → form', await topModal(p));
    await p.context().close();
  }
} finally {
  await browser.close();
}
