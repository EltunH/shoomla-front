// Gate BG1a round 2: re-check of the units fixes G-1 (system label clash), G-2 (Ziyan picker key), G-3 (unit writes
// only for a caller who covers every orchard) and the controls that read the same data (inline «+ Yeni vahid» of the
// material, task type and tara type forms; the Ziyan journal). App only (the prototype half is R2-proto.mjs).
// Usage: node scripts/parity/gates/bg1a/r2/R2-units.mjs [width=1280] [part=all]
// Parts: create, rename, off, ziyan, roles
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (n) => part === 'all' || part === n;
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const writes = [];
const errors = [];

const watch = (p, who) => {
  p.on('request', (r) => {
    if (r.url().includes('/v1/') && r.method() !== 'GET') writes.push(`${who} ${r.method()} ${new URL(r.url()).pathname} ${r.postData() ?? ''}`.slice(0, 220));
  });
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${who} ${m.text().slice(0, 160)}`); });
};
const go = async (p, to) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, to);
  await wait(p, 1300);
};
const dlg = (p) => p.locator('[role="dialog"], [role="alertdialog"]').last();
const modal = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!card) return null;
  const b = card.getBoundingClientRect();
  return {
    box: `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14).join(' | '),
    notes: card.innerText.split('\n').map((t) => t.trim()).filter((t) => /artıq var|Oxşar ad|xəta|tapılmadı/.test(t)),
    unitValue: [...card.querySelectorAll('select')].map((s) => s.selectedOptions[0]?.text).filter(Boolean),
    buttons: [...card.querySelectorAll('button')].filter((x) => x.innerText.trim()).map((x) => `${x.innerText.trim()}|${x.disabled ? 'disabled' : 'on'}`),
  };
});
const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => t && t.length > 1));
const clearToasts = (p) => p.evaluate(() => document.querySelectorAll('[data-toaster] li, [data-sonner-toast]').forEach((t) => t.remove())).then(() => wait(p, 150));
const closeAll = async (p) => {
  for (let i = 0; i < 4 && (await modal(p)); i += 1) { await p.keyboard.press('Escape'); await wait(p, 300); }
};
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const unitRows = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const rows = [...main.querySelectorAll('tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim());
  const cards = [...main.querySelectorAll('ul[aria-label] > li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim());
  return { subtitle: main.querySelector('h1')?.nextElementSibling?.innerText ?? null, rows: rows.length ? rows : cards };
});
async function openUnits(email = 'sahib@shoomla.az') {
  const p = await openApp(browser, '/registry/units', width, 900, email);
  watch(p, email);
  await wait(p, 1200);
  return p;
}
async function createUnit(p, name, short, { dbl = false } = {}) {
  await closeAll(p);
  await p.getByRole('button', { name: 'Yeni vahid' }).click();
  await wait(p, 400);
  const d = dlg(p);
  await d.getByLabel(/Vahid adı/).fill(name);
  await d.getByLabel(/Qısaltma/).fill(short);
  await wait(p, 700);
  const before = writes.length;
  await clearToasts(p);
  const add = d.getByRole('button', { name: 'Əlavə et' });
  const disabled = await add.isDisabled();
  if (!disabled) { if (dbl) await add.dblclick(); else await add.click(); }
  await wait(p, 900);
  return { disabled, modal: await modal(p), toasts: await toasts(p), writes: writes.slice(before) };
}
/** The «+ Yeni vahid» of a registry form whose unit select holds that option. */
async function inlineUnit(p, opener, nameLabel, filler, typed, short) {
  await closeAll(p);
  await opener();
  await wait(p, 900);
  const d = dlg(p);
  await filler(d);
  const select = d.locator('select').filter({ has: p.locator('option', { hasText: /\+ Yeni vahid/ }) }).first();
  const value = await select.evaluate((s) => [...s.options].find((o) => o.text.startsWith('+ Yeni vahid'))?.value);
  await select.selectOption(value);
  await wait(p, 400);
  await d.getByRole('textbox', { name: nameLabel }).fill(typed);
  const shortBox = d.getByRole('textbox', { name: 'Qısaltma' });
  if (await shortBox.count()) await shortBox.fill(short);
  const before = writes.length;
  await clearToasts(p);
  await d.getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ }).last().click();
  await wait(p, 1200);
  return { modal: await modal(p), toasts: await toasts(p), writes: writes.slice(before) };
}

try {
  if (on('create')) {
    const p = await openUnits();
    show('C rows before', (await unitRows(p)).subtitle);
    for (const [name, short] of [
      ['Kiloqram', 'kq2'], ['kq', 'kq'], ['KİLOQRAM', 'x'], ['kiloqram ', 'x'], ['Kilogram', 'x'], ['dəst', 'x'],
      ['Hektar', 'h2'], ['ha', 'h3'], ['Litr', 'l2'], ['L', 'l3'], ['', ''], ['K', 'k'], ['Kilo', 'kq'],
    ]) {
      show(`C «${name}» / «${short}»`, await createUnit(p, name, short));
    }
    show('C double click «Ədəd» / «x»', await createUnit(p, 'Ədəd', 'x', { dbl: true }));
    show('C «Ədəd.» / «əd.» (look-alike, saves)', await createUnit(p, 'Ədəd.', 'əd.'));
    await closeAll(p);
    // Escape on a refused form.
    await p.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(p, 300);
    await dlg(p).getByLabel(/Vahid adı/).fill('Kiloqram'); await dlg(p).getByLabel(/Qısaltma/).fill('k');
    await dlg(p).getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 400);
    // Typing again clears the field error?
    await dlg(p).getByLabel(/Vahid adı/).fill('Kiloqramx'); await wait(p, 400);
    show('C error after retype', (await modal(p))?.text);
    await p.keyboard.press('Escape'); await wait(p, 400);
    show('C after Escape modal', await modal(p));
    show('C rows after', await unitRows(p));
    show('C overflow', await overflow(p));
    await p.context().close();
  }

  if (on('rename')) {
    const p = await openUnits();
    for (const to of ['Litr', 'kq', 'Kiloqram.']) {
      await closeAll(p);
      await p.getByRole('button', { name: 'Redaktə et: test' }).first().click(); await wait(p, 500);
      const d = dlg(p);
      await d.getByLabel(/Vahid adı/).fill(to); await wait(p, 800);
      const noteBefore = (await modal(p))?.text;
      const before = writes.length;
      await clearToasts(p);
      await d.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
      show(`R «test» -> «${to}»`, { noteBefore, after: await modal(p), toasts: await toasts(p), writes: writes.slice(before) });
    }
    await p.context().close();
  }

  if (on('off')) {
    // A switched-off system unit: the units form, then the inline «+ Yeni vahid» of the material, task and tara forms.
    // System units carry no switch (probe: rows 1-9 have no [role=switch]), so the «off system unit» state is n-a; the
    // inline adds are checked with active system units and the switched-off user unit «Bağlama».
    const p = await openUnits();
    show('O switches on system rows', await p.locator('main tbody tr').evaluateAll((rows) => rows.slice(0, 9).map((r) => r.querySelectorAll('[role=switch]').length)));
    await go(p, '/registry/materials');
    show('O material «+ Yeni vahid» «Ton»', await inlineUnit(
      p,
      () => p.getByRole('button', { name: 'Yeni material' }).first().click(),
      'Yeni vahid adı',
      (d) => d.locator('input[placeholder="məs. Damcı borusu"]').fill('Gate R2 mat ton'),
      'Ton', 't4',
    ));
    show('O material «+ Yeni vahid» «Kiloqram»', await inlineUnit(
      p,
      () => p.getByRole('button', { name: 'Yeni material' }).first().click(),
      'Yeni vahid adı',
      (d) => d.locator('input[placeholder="məs. Damcı borusu"]').fill('Gate R2 mat kq'),
      'Kiloqram', 'k5',
    ));
    await closeAll(p);
    await go(p, '/registry/tasks');
    show('O task «+ Yeni vahid» «kq»', await inlineUnit(
      p,
      () => p.getByRole('button', { name: 'Yeni əməliyyat' }).or(p.getByRole('button', { name: 'Yeni iş növü' })).first().click(),
      'Yeni vahid adı',
      (d) => d.getByRole('textbox').first().fill('Gate R2 task kq'),
      'kq', 'k6',
    ));
    show('O task «+ Yeni vahid» «Ton»', await inlineUnit(
      p,
      () => p.getByRole('button', { name: 'Yeni əməliyyat' }).or(p.getByRole('button', { name: 'Yeni iş növü' })).first().click(),
      'Yeni vahid adı',
      (d) => d.getByRole('textbox').first().fill('Gate R2 task ton'),
      'Ton', 't7',
    ));
    await closeAll(p);
    // Tara type form (Anbar › Tara › Tara növləri).
    await go(p, '/materials');
    await p.locator('main').getByRole('button', { name: 'Tara', exact: true }).first().click(); await wait(p, 900);
    show('O tara page buttons', await p.locator('main button').evaluateAll((bs) => bs.map((b) => b.innerText.trim()).filter((t) => /Tara|növ|Yeni/.test(t)).slice(0, 12)));
    const newType = p.locator('main').getByRole('button', { name: 'Tara növü', exact: true }).first();
    if (await newType.count()) {
      for (const typed of ['Kiloqram', 'kq', 'Bağlama']) {
        await closeAll(p);
        await newType.click(); await wait(p, 900);
        const d = dlg(p);
        await d.getByRole('textbox').first().fill(`Gate R2 tara ${typed}`);
        const select = d.locator('select').filter({ has: p.locator('option', { hasText: /Yeni vahid/ }) }).first();
        const value = await select.evaluate((s) => [...s.options].find((o) => /Yeni vahid/.test(o.text))?.value);
        await select.selectOption(value); await wait(p, 300);
        await d.getByRole('textbox', { name: /vahid/i }).last().fill(typed);
        const before = writes.length;
        await clearToasts(p);
        await d.getByRole('button', { name: /^(Əlavə et|Yadda saxla|Yarat)$/ }).last().click(); await wait(p, 1500);
        show(`O tara «+ Yeni vahid» «${typed}»`, { modal: await modal(p), toasts: await toasts(p), writes: writes.slice(before) });
      }
    } else show('O tara new-type button', 'not found');
    await closeAll(p);
    await go(p, '/registry/units');
    show('O units rows after (user rows)', (await unitRows(p)).rows.slice(9));
    await p.context().close();
  }

  if (on('ziyan')) {
    const p = await openApp(browser, '/finance?tab=write-offs', width, 900);
    watch(p, 'sahib');
    await wait(p, 1200);
    const unitOptions = () => dlg(p).evaluate((d) =>
      [...d.querySelectorAll('select')].map((s) => [...s.options].map((o) => o.text)).find((o) => o.some((t) => /^(kq|əd|metr)$/.test(t))) ?? null);
    const openDrawer = async () => {
      await go(p, '/finance?tab=write-offs');
      await p.getByRole('button', { name: 'Yeni', exact: true }).first().click(); await wait(p, 1200);
      return unitOptions();
    };
    show('Z before', await openDrawer());
    await closeAll(p);
    show('Z journal unit cells (before)', await p.locator('main').evaluate((m) => m.innerText.match(/\d[\d ,]* (kq|əd|metr|L|ədəd|QA-[^\s]+|q9|cüt)\b/g)?.slice(0, 6) ?? null));
    await go(p, '/registry/units');
    const sw = p.locator('main tr, main ul > li', { has: p.getByText('QA-Qutu', { exact: true }) }).locator('[role=switch]').locator('visible=true').first();
    await sw.click(); await wait(p, 400);
    await dlg(p).getByRole('button', { name: /Deaktiv/ }).click(); await wait(p, 900);
    show('Z add «Qutu9»', await createUnit(p, 'Qutu9', 'q9'));
    await closeAll(p);
    show('Z at once', await openDrawer());
    await closeAll(p);
    // Switch QA-Qutu back on: the picker lists it again at once.
    await go(p, '/registry/units');
    const sw2 = p.locator('main tr, main ul > li', { has: p.getByText('QA-Qutu', { exact: true }) }).locator('[role=switch]').locator('visible=true').first();
    await sw2.click(); await wait(p, 400);
    const ok = dlg(p).getByRole('button', { name: /Aktiv/ });
    if (await ok.count()) await ok.click();
    await wait(p, 900);
    show('Z after switch on', await openDrawer());
    await p.context().close();
  }

  if (on('roles')) {
    for (const [email, farm] of [
      ['sahib@shoomla.az', null], ['menecer@shoomla.az', null], ['muhasib@shoomla.az', null], ['baxis@shoomla.az', null],
      ['yeni@shoomla.az', null], ['sezon@shoomla.az', null], ['sezonbaxis@shoomla.az', null], ['teskilat@shoomla.az', null],
      ['bos@shoomla.az', null],
    ]) {
      const p = await openUnits(email);
      const v = await unitRows(p);
      const main = p.locator('main');
      const counts = {
        url: new URL(p.url()).pathname,
        farm: await p.getByRole('button', { name: /^Bağ seçimi/ }).innerText().catch(() => null),
        subtitle: v.subtitle,
        newUnit: await p.getByRole('button', { name: 'Yeni vahid' }).count(),
        switches: await main.getByRole('switch').count(),
        pencils: await main.getByRole('button', { name: /^Redaktə et/ }).count(),
        deletes: await main.getByRole('button', { name: /^Sil/ }).count(),
        first: v.rows.slice(0, 2),
        user: v.rows.slice(9, 11),
      };
      show(`P ${email}`, counts);
      // A user row's detail: which buttons it offers.
      const userName = await main.getByRole('button', { name: 'test', exact: true }).count();
      if (userName) {
        await main.getByRole('button', { name: 'test', exact: true }).first().click(); await wait(p, 600);
        show(`P ${email} detail «test»`, await modal(p));
        await closeAll(p);
      }
      // The material form's unit select: «+ Yeni vahid» only for a caller who covers every orchard (Q495 a).
      if (/sahib|menecer|yeni|sezon@|teskilat/.test(email)) {
        await go(p, '/registry/materials');
        const btn = p.getByRole('button', { name: 'Yeni material' }).first();
        if (await btn.count()) {
          await btn.click(); await wait(p, 900);
          show(`P ${email} material unit options`, await dlg(p).locator('select').first().evaluate((s) => [...s.options].map((o) => o.text).slice(-2)).catch(() => null));
          await closeAll(p);
        } else show(`P ${email} material «Yeni material»`, 0);
      }
      show(`P ${email} overflow`, await overflow(p));
      await p.context().close();
    }
  }
} finally {
  show('writes', writes);
  show('console errors', errors);
  await browser.close();
}
