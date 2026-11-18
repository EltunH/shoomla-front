// Group RC, slice RC6 (Reyestr › Materiallar, `materials`) on the prototype with the owner data: rows and cells, the
// «Yeni material» form per category (Ting crop, Gübrə-dərman PHI / re-entry / wash / dose, min stock), number edges,
// the tara-like name warning, duplicates, edit + rename clash, detail («Partiyalar», state split), delete (stock block,
// free), switch, roles, «Bütün bağlar», 390, and the purchase form's material search after a switch-off.
// Map: wiki/prototype/Registry Catalog 2 Logic.md §1. Inventory: docs/inventory/drafts/registry-catalog-materials-rc6.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc6-proto.mjs [width] [part]
//   part: table | add | numbers | edit | detail | delete | cascade | roles | allfarms | phone
//   (outputs: scripts/parity/s3-rc/out/rc6-proto-<width>-<part>.txt by redirect). Writes stay in the throw-away context.
import { chromium, openAs, nav, tab, farm, show, wait, act, toastStyles, view, modal, header, M, closeModal, rowByName, st } from './rc56-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'table';
const browser = await chromium.launch();
const saveBtn = (p, label = 'Əlavə et') => M(p).locator('button', { hasText: new RegExp(`^${label}$`) }).last();
const nameIn = (p) => M(p).locator('input').first();
const sel = (p, opt) => M(p).locator('select').filter({ has: p.locator('option', { hasText: opt }) }).first();
const byPh = (p, ph) => M(p).locator(`input[placeholder^="${ph}"]`).first();
async function closeAny(p) { for (let i = 0; i < 3 && (await modal(p)); i += 1) { const c = M(p).locator('button', { hasText: /^Ləğv et$/ }).last(); if (await c.count()) await c.click(); else await M(p).last().locator('button').filter({ hasNotText: /\S/ }).first().click().catch(() => {}); await wait(p, 300); } }
const cells = (r) => r.evaluate((x) => [x.style.opacity || '1', ...[...x.querySelectorAll('td')].map((td) => { const i = td.querySelector('input'); const b = [...td.querySelectorAll('button')]; return i ? `input[${i.value}]` : (b.length ? `btn[${b.map((y) => y.innerText.trim() || y.title).join('+')}]` : td.innerText.trim()); })]);
const PH = { phi: 'məs. 14', reiH: 'məs. 7', reiM: 'məs. 3', wash: 'məs. 6', dozaN: 'məs. 30', minQ: 'bu həddən' };

try {
  const p = await openAs(browser, width);
  await tab(p, width, 'materials');

  if (part === 'table') {
    show('T view', await view(p));
    show('T primary', await header(p).innerText().catch(() => null));
    show('T banner (none expected)', await p.locator('main span', { hasText: /Material|material/ }).evaluateAll((a) => a.filter((s) => s.closest('div[style*="background:#f8fafc"], div[style*="background: rgb(248, 250, 252)"]')).map((s) => s.innerText).slice(0, 3)));
    const r = rowByName(p, 'Anker');
    show('T Anker td', await st(r.locator('td').nth(0), ['color', 'fontWeight', 'fontSize', 'cursor']));
    show('T Anker level td', await st(r.locator('td').nth(2), ['color', 'fontSize', 'cursor']));
    show('T Əlcək action buttons', await rowByName(p, 'Əlcək').locator('td').last().locator('button').evaluateAll((a) => a.map((b) => b.title)));
    const sw = r.locator('button[title^="Aktiv"], button[title^="Deaktiv"]');
    show('T Anker off', { ...(await act(p, () => sw.click())), op: await r.evaluate((e) => e.style.opacity), title: await sw.getAttribute('title') });
    show('T Anker on', { ...(await act(p, () => sw.click())), op: await r.evaluate((e) => e.style.opacity) });
    await p.locator('main table th', { hasText: /^Vahid/ }).click(); await wait(p, 300);
    show('T sort Vahid asc', (await view(p)).rows.map((x) => x.cells[0] + '·' + x.cells[1]));
    for (const s of ['metr', 'istifadəçi', 'Cərgə', 'zzz']) { await p.locator('main input[placeholder="bu siyahıda axtar…"]').fill(s); await wait(p, 250); const v = await view(p); show(`T search «${s}»`, { n: v.rowCount, rows: v.rows.map((x) => x.cells[0]) }); }
  }

  if (part === 'add') {
    await header(p).click(); await wait(p, 400);
    show('A open', await modal(p));
    show('A labels', await M(p).last().locator('label').evaluateAll((a) => a.map((l) => l.innerText.replace(/\n/g, ' '))));
    for (const v of ['', 'A', 'Dm', '  D  ']) { await nameIn(p).fill(v); await wait(p, 150); show(`A name «${v}»`, (await modal(p)).buttons); }
    const cat = sel(p, 'İnventar');
    await cat.selectOption({ label: 'Ting' }); await wait(p, 250);
    show('A Ting', await modal(p));
    await cat.selectOption({ label: 'Gübrə-dərman' }); await wait(p, 250);
    show('A Gübrə-dərman', await modal(p));
    show('A Gübrə-dərman labels', await M(p).last().locator('label').evaluateAll((a) => a.map((l) => l.innerText.replace(/\n/g, ' '))));
    show('A PHI input attrs', await byPh(p, PH.phi).evaluate((i) => [i.type, i.inputMode, i.maxLength]));
    // unit «+ Yeni vahid»
    await sel(p, 'ədəd').selectOption({ label: '+ Yeni vahid əlavə et' }); await wait(p, 250);
    show('A unit new inputs', (await modal(p)).fields);
    await sel(p, 'ədəd').selectOption({ label: 'litr' }).catch(async () => { await M(p).locator('select').nth(0).selectOption({ label: 'litr' }); });
    await closeModal(p);
    // tara-like name
    await header(p).click(); await wait(p, 400);
    for (const v of ['Plastik yeşik qutusu', 'Yeşiklər', 'Plastik qab', 'Taxta palet', 'Paletka', 'Bim']) {
      await nameIn(p).fill(v); await wait(p, 200);
      const m = await modal(p);
      show(`A tara-like «${v}»`, { warn: m.text.find((t) => /tara növü kimi/.test(t)) ?? null, btn: m.buttons[0] });
    }
    await nameIn(p).fill('Plastik yeşik qutusu'); await wait(p, 200);
    const why = M(p).locator('input[placeholder^="səbəb"]');
    show('A tara box style', await st(why.locator('xpath=..'), ['backgroundColor', 'borderTopColor', 'borderRadius', 'padding']));
    show('A tara text style', await st(why.locator('xpath=..').locator('div').first(), ['fontSize', 'color', 'lineHeight']));
    show('A tara input style', await st(why, ['minHeight', 'borderTopColor', 'borderRadius', 'padding', 'fontSize']));
    for (const v of ['ab', '  ab ', 'abc']) { await why.fill(v); await wait(p, 150); show(`A tara reason «${v}»`, (await modal(p)).buttons[0]); }
    await sel(p, 'İnventar').selectOption({ label: 'Gübrə-dərman' }); await wait(p, 200);
    show('A tara-like on Gübrə-dərman', (await modal(p)).text.some((t) => /tara növü kimi/.test(t)));
    await sel(p, 'Gübrə-dərman').selectOption({ label: 'İnventar' }); await wait(p, 200);
    show('A tara reason kept after category round trip', await M(p).locator('input[placeholder^="səbəb"]').inputValue().catch(() => null));
    show('A tara save', { ...(await act(p, () => saveBtn(p).click(), 400)), open: Boolean(await modal(p)), row: await cells(rowByName(p, 'Plastik yeşik qutusu')).catch(() => null) });
    await closeAny(p);
    // duplicates
    for (const v of ['anker', 'Anker', 'ANKER', 'Parsinka stolba', 'Test-derman', 'əlcək']) {
      await header(p).click(); await wait(p, 300);
      await nameIn(p).fill(v);
      show(`A dup «${v}»`, { ...(await act(p, () => saveBtn(p).click(), 400)), open: Boolean(await modal(p)), rows: (await view(p)).rowCount });
      await closeAny(p);
    }
    // duplicate with a new unit: is the unit written?
    await header(p).click(); await wait(p, 300);
    await nameIn(p).fill('anker');
    await M(p).locator('select').first().selectOption({ label: '+ Yeni vahid əlavə et' }); await wait(p, 200);
    await byPh(p, 'yeni vahid adı').fill('kisə'); await byPh(p, 'qısaltma').fill('ks');
    show('A dup «anker» + new unit', { ...(await act(p, () => saveBtn(p).click(), 400)), open: Boolean(await modal(p)) });
    await closeAny(p);
    // valid creates, one per category
    const mk = async (name, catLabel, fill = {}, unit) => {
      await header(p).click(); await wait(p, 300);
      await nameIn(p).fill(name);
      if (unit) await M(p).locator('select').first().selectOption({ label: unit });
      await sel(p, 'İnventar').selectOption({ label: catLabel }); await wait(p, 200);
      for (const [k, v] of Object.entries(fill)) { if (k === 'crop') await M(p).locator('select').nth(2).selectOption({ label: v }); else if (k === 'dozaU') await sel(p, 'ml/100L').selectOption({ label: v }); else await byPh(p, PH[k]).fill(v); }
      await wait(p, 150);
      const r = await act(p, () => saveBtn(p).dblclick(), 500);
      show(`A create «${name}» ${catLabel} ${JSON.stringify(fill)}`, { ...r, open: Boolean(await modal(p)), row: await cells(rowByName(p, name)).catch(() => null) });
      await closeAny(p);
    };
    await mk('Damcı borusu 20', 'İnventar', { minQ: '100' }, 'metr');
    await mk('Ting Armud', 'Ting', { crop: 'Armud' });
    await mk('Topaz test', 'Gübrə-dərman', { phi: '0', reiH: '7', reiM: '3', wash: '6', dozaN: '30', dozaU: 'l/ha', minQ: '2,5' }, 'litr');
    await mk('Karbamid test', 'Gübrə-dərman', { phi: '1,5', dozaN: '0' }, 'kq');
    await mk('Mis kuporosu', 'Gübrə-dərman', {}, 'kq');
    show('A rows after', (await view(p)).rows.map((x) => x.cells.slice(0, 3).join(' · ')));
    for (const n of ['Topaz test', 'Karbamid test', 'Mis kuporosu', 'Ting Armud', 'Damcı borusu 20']) {
      await rowByName(p, n).locator('td').first().click(); await wait(p, 400);
      show(`A detail ${n}`, (await modal(p))?.text);
      await closeAny(p);
    }
    // Escape / outside click on the add modal
    await header(p).click(); await wait(p, 300);
    await p.keyboard.press('Escape'); await wait(p, 200); const e1 = Boolean(await modal(p));
    await p.mouse.click(5, 450); await wait(p, 200);
    show('A add modal open after Escape / outside', [e1, Boolean(await modal(p))]);
    await closeAny(p);
  }

  if (part === 'numbers') {
    await header(p).click(); await wait(p, 400);
    await nameIn(p).fill('Rəqəm testi');
    await sel(p, 'İnventar').selectOption({ label: 'Gübrə-dərman' }); await wait(p, 250);
    const phi = byPh(p, PH.phi);
    for (const v of ['-', '-3', '3-', '1,5', '1.5', 'abc', '14 gün', '.', ',', '1,234,5', '1.2.3', '0']) {
      const r = await act(p, () => phi.fill(v), 300);
      show(`P PHI «${v}»`, { value: await phi.inputValue(), ...r, save: (await modal(p)).buttons[0] });
    }
    for (const v of ['.', ',', '1.2.3', '0']) {
      await phi.fill(v); await wait(p, 150);
      const r = await act(p, () => saveBtn(p).click(), 400);
      show(`P save with PHI «${v}»`, { ...r, open: Boolean(await modal(p)), styles: await toastStyles(p) });
      if (!(await modal(p))) { await header(p).click(); await wait(p, 300); await nameIn(p).fill('Rəqəm testi ' + v); await sel(p, 'İnventar').selectOption({ label: 'Gübrə-dərman' }); await wait(p, 200); }
    }
    await byPh(p, PH.phi).fill('');
    for (const k of ['reiH', 'reiM', 'wash', 'dozaN', 'minQ']) {
      const inp = byPh(p, PH[k]);
      for (const v of ['-2', 'abc', '1,5', '.']) {
        await inp.fill(v); await wait(p, 120);
        const val = await inp.inputValue();
        let saveRes = null;
        if (v === '.') { saveRes = await act(p, () => saveBtn(p).click(), 400); }
        show(`P ${k} «${v}»`, { value: val, save: (await modal(p))?.buttons?.[0] ?? null, saveRes });
      }
      await inp.fill('');
    }
    // two bad fields: which one is named
    await byPh(p, PH.wash).fill('.'); await byPh(p, PH.minQ).fill(',');
    show('P two bad (wash «.», minQ «,»)', await act(p, () => saveBtn(p).click(), 400));
  }

  if (part === 'edit') {
    for (const n of ['Test derman', 'Əlcək', 'salam']) {
      await rowByName(p, n).locator('button[title="Redaktə et"]').click(); await wait(p, 400);
      show(`E edit ${n}`, await modal(p));
      await closeAny(p);
    }
    // rename clashes
    for (const v of ['Anker', 'anker', 'Əlcək', 'elcek', 'salam ']) {
      await rowByName(p, 'Test derman').locator('button[title="Redaktə et"]').click(); await wait(p, 300);
      await nameIn(p).fill(v);
      show(`E rename Test derman → «${v}»`, { ...(await act(p, () => saveBtn(p, 'Yadda saxla').click(), 400)), open: Boolean(await modal(p)), styles: await toastStyles(p) });
      await closeAny(p);
    }
    // rename + category change: Test derman → Gübrə-dərman PHI 21 (was phi 14, no cat)
    await rowByName(p, 'Test derman').locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    await nameIn(p).fill('Test dərman 2');
    await byPh(p, PH.phi).fill('21');
    show('E rename + PHI 21', { ...(await act(p, () => saveBtn(p, 'Yadda saxla').click(), 400)), row: await cells(rowByName(p, 'Test dərman 2')).catch(() => null) });
    await rowByName(p, 'Test dərman 2').locator('td').first().click(); await wait(p, 400);
    show('E detail after rename', (await modal(p))?.text);
    await closeAny(p);
    // edit to İnventar drops the prep fields?
    await rowByName(p, 'Test dərman 2').locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    await sel(p, 'Gübrə-dərman').selectOption({ label: 'İnventar' }); await wait(p, 200);
    show('E to İnventar', { ...(await act(p, () => saveBtn(p, 'Yadda saxla').click(), 400)) });
    await rowByName(p, 'Test dərman 2').locator('td').first().click(); await wait(p, 400);
    show('E detail after İnventar', (await modal(p))?.text);
    await closeAny(p);
    // edit modal Sil → dialog
    await rowByName(p, 'Əlcək').locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    const sil = M(p).locator('button', { hasText: /^Sil$/ });
    show('E Əlcək edit has Sil', await sil.count());
    if (await sil.count()) { await sil.click(); await wait(p, 300); show('E Əlcək delete dialog', await modal(p)); await closeAny(p); }
    // tara-like on edit (create only)
    await rowByName(p, 'salam').locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    await nameIn(p).fill('Plastik yeşik qutusu'); await wait(p, 200);
    show('E tara-like on edit', (await modal(p)).text.some((t) => /tara növü kimi/.test(t)));
    await closeAny(p);
  }

  if (part === 'detail') {
    for (const n of ['Anker', 'Parsinka (stolba)', 'Əlcək', 'Test derman', 'salam', 'Test damcisi', 'Tros']) {
      const r = rowByName(p, n);
      if (!(await r.count())) { show(`D ${n}`, 'row not found'); continue; }
      await r.locator('td').nth(1).click(); await wait(p, 400);
      show(`D ${n}`, await modal(p));
      await p.keyboard.press('Escape'); await wait(p, 150); const e = Boolean(await modal(p)); await p.mouse.click(5, 450); await wait(p, 150);
      show(`D ${n} open after Escape / outside`, [e, Boolean(await modal(p))]);
      await closeAny(p);
    }
    await farm(p, 'QA-SEZON'); await tab(p, width, 'materials');
    show('D QA-SEZON rows', (await view(p)).rows.map((x) => x.cells.slice(0, 3).join(' · ')));
    for (const n of ['QA-S Fungisid Kaptan', 'QA-S İnsektisid Koraqen', 'QA-S Ting Alma M9', 'QA-S Gübrə NPK 15-15-15']) {
      await rowByName(p, n).locator('td').first().click(); await wait(p, 400);
      show(`D ${n}`, (await modal(p))?.text);
      await closeAny(p);
      await rowByName(p, n).locator('button[title="Redaktə et"]').click(); await wait(p, 400);
      show(`D edit ${n}`, (await modal(p))?.fields);
      await closeAny(p);
    }
  }

  if (part === 'delete') {
    for (const n of ['Əlcək', 'Test derman', 'salam', 'Test damcisi']) {
      const r = rowByName(p, n);
      show(`X ${n} action buttons`, await r.locator('td').last().locator('button').evaluateAll((a) => a.map((b) => b.title)));
      await r.locator('button[title="Redaktə et"]').click(); await wait(p, 300);
      await M(p).locator('button', { hasText: /^Sil$/ }).click(); await wait(p, 300);
      show(`X ${n} dialog`, await modal(p));
      const del = M(p).locator('button', { hasText: /^Sil$/ }).last();
      show(`X ${n} Sil style`, await st(del, ['backgroundColor', 'cursor']));
      show(`X ${n} click Sil`, { ...(await act(p, () => del.click(), 400)), open: Boolean(await modal(p)), row: await rowByName(p, n).count() });
      await closeAny(p);
    }
    // a new material without stock → free delete
    await header(p).click(); await wait(p, 300);
    await nameIn(p).fill('Silinəcək material');
    await act(p, () => saveBtn(p).click(), 400);
    await rowByName(p, 'Silinəcək material').locator('button[title="Redaktə et"]').click(); await wait(p, 300);
    await M(p).locator('button', { hasText: /^Sil$/ }).click(); await wait(p, 300);
    show('X new material dialog', await modal(p));
    show('X new material delete', { ...(await act(p, () => M(p).locator('button', { hasText: /^Sil$/ }).last().click(), 400)), row: await rowByName(p, 'Silinəcək material').count() });
  }

  if (part === 'cascade') {
    // switch Anker off, then read the purchase form's material search
    await rowByName(p, 'Anker').locator('button[title^="Aktiv"]').click(); await wait(p, 400);
    await rowByName(p, 'Əlcək').locator('button[title^="Aktiv"]').click(); await wait(p, 400);
    await nav(p, width, 'Materiallar & Anbar');
    await p.locator('main button.agri-btn', { hasText: /Alış/ }).first().click(); await wait(p, 600);
    const q = p.locator('input[placeholder^="material axtar"]').first();
    await q.click(); await wait(p, 300);
    show('C purchase material options (Anker, Əlcək off)', await p.evaluate(() => { const i = document.querySelector('input[placeholder^="material axtar"]'); const box = i?.parentElement?.parentElement; return box ? box.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null; }));
    await q.fill('ank'); await wait(p, 300);
    show('C search «ank»', await p.evaluate(() => { const i = document.querySelector('input[placeholder^="material axtar"]'); const box = i?.parentElement?.parentElement; return box ? box.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null; }));
  }

  if (part === 'roles') {
    for (const email of ['test@agroshefa.az', 'qa-baxis@qa.az']) {
      const q = await openAs(browser, width, email);
      await tab(q, width, 'materials');
      show(`R ${email} view`, await view(q));
      show(`R ${email} primary count`, await q.locator('main button.agri-btn').count());
      await rowByName(q, 'Anker').locator('td').first().click().catch(() => {}); await wait(q, 400);
      show(`R ${email} detail first`, await modal(q));
    }
  }

  if (part === 'allfarms') {
    await farm(p, 'Bütün bağlar'); await tab(p, width, 'materials');
    show('F view', await view(p));
    show('F + click', { ...(await act(p, () => header(p).click(), 400)), modal: Boolean(await modal(p)) });
    const r = rowByName(p, 'salam');
    show('F salam action', await r.locator('td').last().locator('button').evaluateAll((a) => a.map((b) => b.title)));
    await r.locator('td').first().click(); await wait(p, 400);
    show('F detail salam', await modal(p));
    await closeAny(p);
    await rowByName(p, 'Anker').locator('td').first().click(); await wait(p, 400);
    show('F detail Anker', (await modal(p))?.text);
    await closeAny(p);
    const pen = r.locator('button[title="Redaktə et"]');
    if (await pen.count()) {
      await pen.click(); await wait(p, 300);
      await M(p).locator('button', { hasText: /^Sil$/ }).click(); await wait(p, 300);
      show('F salam delete dialog', await modal(p));
      await closeAny(p);
    }
  }

  if (part === 'phone') {
    const v = await view(p);
    show('P view', v);
    const card = p.locator('main div[style*="cursor: pointer"][style*="border-radius: 12px"]').first();
    show('P card style', await st(card, ['padding', 'borderRadius', 'borderTopColor']).catch(() => null));
    await card.click().catch(() => {}); await wait(p, 400);
    show('P card click → detail', await modal(p));
    await closeAny(p);
    await header(p).click(); await wait(p, 400);
    await M(p).locator('select').nth(1).selectOption({ label: 'Gübrə-dərman' }).catch(() => {}); await wait(p, 250);
    show('P add modal Gübrə-dərman', await modal(p));
    await closeAny(p);
  }
} finally {
  await browser.close();
}
