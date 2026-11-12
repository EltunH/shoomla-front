// Gate S3 B11e2b (round 1), prototype with the owner data: edge set of the «Bağlararası köçürmə» block.
// Modes: `empty` (Quba → Şamaxı yeşik 3, then Şamaxı loses it: order of the empty card and the block), `off` (the
// holder type deactivated in Test, then «Qaytar» and save), `edge` (double click «Qaytar», Escape, outside click),
// `roles` (block and «Qaytar» per owner-data login).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-kocur-proto.mjs <mode> [width]
import { readFileSync } from 'node:fs';
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const mode = process.argv[2] ?? 'edge';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();
// A constant of this script, evaluated inside the test page only (no outside input).
const findBlock = `[...document.querySelectorAll('div')].find((d) => getComputedStyle(d).borderRadius === '14px' && d.firstElementChild && /^Bağlararası köçürmə/.test(d.firstElementChild.innerText.trim()))`;
const block = (p) => p.evaluate((src) => { const b = eval(src); if (!b) return null; const r = b.getBoundingClientRect(); return { box: `${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, rows: [...b.children].map((c) => c.innerText.replace(/\n+/g, ' · ')) }; }, findBlock);
/** Tara tab blocks top to bottom (the intro's siblings). */
const order = (p) =>
  p.evaluate(() => {
    const intro = [...document.querySelectorAll('div')].find((e) => e.children.length === 0 && e.innerText.startsWith('Hərəkət yalnız qəbzlə'));
    if (!intro) return null;
    const out = [];
    for (const e of intro.parentElement.querySelectorAll(':scope > *, :scope > sc-if > *')) {
      if (!(e.offsetParent !== null) || e.tagName === 'SC-IF') continue;
      const r = e.getBoundingClientRect();
      out.push([Math.round(r.y), `${e.tagName} «${e.innerText.split('\n')[0].slice(0, 50)}»`]);
    }
    return out.sort((a, b) => a[0] - b[0]).map((x) => x.join(' '));
  });
const modal = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return null;
    const vis = (e) => e.offsetParent !== null;
    return {
      title: c.innerText.split('\n')[0],
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type} «${i.value}»`),
      selects: [...c.querySelectorAll('select')].filter(vis).map((s) => `${s.value}=${s.selectedIndex < 0 ? '(none shown)' : s.options[s.selectedIndex].text} idx ${s.selectedIndex}`),
      lines: c.innerText.split('\n').filter((t) => /anbarda|çatmır|seçin|yazın|eyni|AŞIR|Dəyər/.test(t)),
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const journalTop = (p, n = 1) => p.evaluate((n) => [...document.querySelectorAll('tr.agri-row')].slice(0, n).map((e) => [...e.children].map((t) => t.innerText).join(' | ')), n);
const types = (p) => p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].map((e) => e.innerText.replace(/\n+/g, ' · ')));
async function protoFarm(p, name) {
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).first().dispatchEvent('click');
  await p.waitForTimeout(700);
  if (width < 960) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
}
async function say(p, v) {
  const el = card(p).locator('input[placeholder="ədəd"]');
  await el.fill(v);
  await el.dispatchEvent('change');
  await wait(p, 300);
}
async function pick(p, label, item) {
  await p.evaluate((label) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const l = [...c.querySelectorAll('label')].find((x) => x.innerText.trim() === label + ' *');
    l?.parentElement.setAttribute('data-pw', 'box');
  }, label);
  const box = p.locator('[data-pw="box"]');
  await box.locator('input').first().click();
  await wait(p, 250);
  await box.locator('[data-selbox] > div div').filter({ hasText: new RegExp(`^${item}$`) }).first().click();
  await wait(p, 250);
}
async function receipt(p, kind, typeName, qty, place, note) {
  await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
  await wait(p);
  await card(p).locator('select').first().selectOption(kind);
  await wait(p);
  const tsel = card(p).locator('select').nth(1);
  await tsel.selectOption(await tsel.evaluate((s, n) => [...s.options].find((o) => o.text.split(' · ')[0] === n).value, typeName));
  await wait(p);
  await say(p, qty);
  if (kind === 'kocur') await pick(p, 'Hara', place);
  if (kind === 'itki') {
    await pick(p, 'Haradan', place);
    const n = card(p).locator('input[placeholder^="məs. Quba"]');
    await n.fill(note);
    await n.dispatchEvent('change');
    await wait(p);
  }
  show(`  ${kind} ${typeName} ${qty}`, await modal(p));
  await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 700);
}
const qaytar = (p, nth = 0) =>
  p.evaluate(({ src, nth }) => {
    document.querySelectorAll('[data-pwq]').forEach((e) => e.removeAttribute('data-pwq'));
    const b = eval(src);
    const btn = [...b.querySelectorAll('button')].filter((x) => x.innerText.trim() === 'Qaytar')[nth];
    btn?.setAttribute('data-pwq', '1');
    return !!btn;
  }, { src: findBlock, nth });

try {
  if (mode === 'roles') {
    const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
    const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
    for (const email of ['sahib@agroshefa.az', 'kamran@agroshefa.az', 'test@agroshefa.az', 'aqronom@agroshefa.az', 'qa-baxis@qa.az', 'qa-operator@qa.az', 'qa-muhasib@qa.az']) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
      const p = await context.newPage();
      await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
      await p.locator('input').first().fill(email);
      await p.locator('input[type=password]').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForTimeout(1500);
      const nav = await p.locator('.agri-nav', { hasText: 'Materiallar & Anbar' }).count();
      if (!nav) { show(email, 'no Materiallar nav'); await context.close(); continue; }
      await protoNav(p, width, 'Materiallar & Anbar');
      await p.getByRole('button', { name: /^Tara$/ }).first().click();
      await p.waitForTimeout(700);
      const farm = await p.evaluate(() => [...document.querySelectorAll('button span')].find((s) => s.offsetParent && /Bağı|QA-|Test|Bütün bağlar/.test(s.innerText))?.innerText);
      const farms = await p.evaluate(() => document.body.innerText.includes('Bütün bağlar'));
      show(`${email} ${farm}`, { block: await block(p), qaytar: await p.locator('button', { hasText: /^Qaytar$/ }).count(), header: await p.getByRole('button', { name: /Yeni tara qəbzi/ }).count(), allFarmsText: farms });
      // a view role with a pair (kamran@ = Operator, materiallar 1 in cfgRolePerms): «Qaytar», then save
      if (email.startsWith('kamran') && (await qaytar(p, 0))) {
        await p.locator('[data-pwq="1"]').click();
        await wait(p, 500);
        show(`${email} Qaytar form`, await modal(p));
        await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
        await wait(p, 600);
        show(`${email} save toasts`, await toasts(p));
        show(`${email} modal after save`, await modal(p));
        show(`${email} journal`, await journalTop(p, 1));
      }
      await context.close();
    }
  } else {
    const p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await wait(p, 700);

    if (mode === 'empty') {
      await protoFarm(p, 'Şamaxı Bağı');
      show('E0 order Şamaxı', await order(p));
      await protoFarm(p, 'Quba Bağı');
      await receipt(p, 'kocur', 'Plastik yeşik', '3', 'Şamaxı Bağı');
      await protoFarm(p, 'Şamaxı Bağı');
      show('E1 order Şamaxı (holds 3)', await order(p));
      await wait(p, 1500);
      await receipt(p, 'itki', 'Plastik yeşik', '3', 'Şamaxı Bağı', 'gate test');
      show('E2 toasts', await toasts(p));
      show('E2 order Şamaxı (lost all)', await order(p));
      show('E2 block', await block(p));
    }

    if (mode === 'off') {
      // Test holds Quba's yeşik 10 on its own «Plastik yeşik»: deactivate it in Test, then «Qaytar» and save
      await protoFarm(p, 'Test');
      show('O0 types Test', await types(p));
      show('O0 toggle', await p.evaluate(() => {
        const row = [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].find((r) => r.innerText.startsWith('Plastik yeşik'));
        const b = [...row.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Aktiv');
        b?.click();
        return !!b;
      }));
      await wait(p, 600);
      show('O1 toasts', await toasts(p));
      show('O1 types Test', await types(p));
      show('O1 block', await block(p));
      if (await qaytar(p, 0)) {
        await p.locator('[data-pwq="1"]').click();
        await wait(p, 500);
        show('O2 form', await modal(p));
        const before = (await types(p));
        await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
        await wait(p, 700);
        show('O3 toasts', await toasts(p));
        show('O3 journal', await journalTop(p, 1));
        show('O3 block Test', await block(p));
        show('O3 types Test before / after', { before, after: await types(p) });
        await protoFarm(p, 'Quba Bağı');
        show('O4 block Quba', await block(p));
      }
    }

    if (mode === 'flip') {
      // B-13: «Qaytar» with Say above the net (60 of 55) in Quba
      await qaytar(p, 0);
      await p.locator('[data-pwq="1"]').click();
      await wait(p, 500);
      await say(p, '60');
      await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
      await wait(p, 700);
      show('X1 toasts', await toasts(p));
      show('X1 journal', await journalTop(p, 1));
      show('X1 block Quba', await block(p));
      await protoFarm(p, 'Test');
      show('X2 block Test', await block(p));
    }

    if (mode === 'edge') {
      await qaytar(p, 0);
      await p.locator('[data-pwq="1"]').dblclick();
      await wait(p, 500);
      show('D1 modal cards after a double click', await p.locator('div.agri-modal-card').count());
      await p.keyboard.press('Escape');
      await wait(p);
      show('D2 after Escape', await p.locator('div.agri-modal-card').count());
      await p.mouse.click(5, 5);
      await wait(p);
      show('D3 after an outside click', await p.locator('div.agri-modal-card').count());
      for (const v of ['', '0', '-3', '0.0004', '2.5']) {
        await say(p, v);
        const m = await modal(p);
        const s = await card(p).getByRole('button', { name: 'Qəbzi yaz' }).evaluate((b) => `${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).cursor}`);
        show(`D4 Say «${v}»`, { ...m, save: s, err: await card(p).evaluate((c) => c.innerText.split('\n').filter((t) => /Say yazın|seçin|çatmır/.test(t))) });
      }
      await card(p).locator('select').first().selectOption('gonder');
      await wait(p);
      await card(p).locator('select').first().selectOption('kocur');
      await wait(p);
      show('D5 after kind gonder → kocur', await modal(p));
      await card(p).getByRole('button', { name: 'İmtina' }).click();
      await wait(p);
      show('D6 focus after İmtina', await p.evaluate(() => `${document.activeElement?.tagName} «${(document.activeElement?.innerText ?? '').slice(0, 30)}»`));
    }
  }
} finally {
  await browser.close();
}
