// Gate FW-04 round 2: every cell of the «İŞƏ GÖRƏ ÖDƏNİŞ» block (height, k / v / sub gaps), the total bar's row and
// column gaps when it wraps, the finance line, and the distance from the block's last line to the plan / fact boxes.
// App: a new piece plan made through the plan drawer (Budama, rows 1-4, 1,50 ₼ per «cərgə», unit WORK), its detail
// pending, then completed with 3 cərgə; plus Sİ-015 completed in crew mode (paid trees cell without a sub).
// Prototype: owner Sİ-074 and the proto.mjs clones Sİ-301 (pending, rows), Sİ-304 (unit cərgə), Sİ-307 (trees, no calc).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-piece/r2.mjs proto|app [width]
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { show } from './measure.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const APP = 'http://localhost:5173';

const deep = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const head = [...document.querySelectorAll('*')].find(
      (e) => vis(e) && e.children.length === 0 && e.innerText?.trim() === 'İŞƏ GÖRƏ ÖDƏNİŞ' && !e.closest('form'),
    );
    if (!head) return null;
    const R = (e) => e.getBoundingClientRect();
    const box = head.nextElementSibling;
    const grid = box.firstElementChild;
    const cells = [...grid.children].filter(vis).map((c) => {
      const parts = [...c.children];
      const [k, v, s] = parts;
      return {
        t: parts.map((x) => x.innerText.trim()).join(' | '),
        h: Math.round(R(c).height),
        kv: v ? Math.round(R(v).top - R(k).bottom) : null,
        vs: s ? Math.round(R(s).top - R(v).bottom) : null,
        subRendered: Boolean(s),
        subH: s ? Math.round(R(s).height) : null,
      };
    });
    const bar = box.lastElementChild;
    const [left, total] = [...bar.children];
    const [label, formula] = [...left.children];
    const cs = getComputedStyle(bar);
    const fin = box.nextElementSibling && vis(box.nextElementSibling) ? box.nextElementSibling : null;
    const last = fin ?? box;
    const plan = [...document.querySelectorAll('*')].find((e) => vis(e) && e.children.length === 0 && e.innerText?.trim() === 'Səhər: plan');
    return {
      cells,
      bar: {
        h: Math.round(R(bar).height),
        gap: `${cs.rowGap} / ${cs.columnGap}`,
        leftGap: getComputedStyle(left).rowGap,
        labelToFormula: formula ? Math.round(R(formula).top - R(label).bottom) : null,
        formulaH: formula ? Math.round(R(formula).height) : null,
        formulaText: formula?.innerText ?? null,
        totalWrapped: R(total).top > R(label).bottom,
        totalGapY: Math.round(R(total).top - R(left).bottom),
        total: total.innerText.trim(),
        totalFont: getComputedStyle(total).fontFamily.slice(0, 40),
        totalW: Math.round(R(total).width),
      },
      fin: fin && { t: fin.innerText.trim(), color: getComputedStyle(fin).color, mt: getComputedStyle(fin).marginTop },
      lastToPlan: plan ? Math.round(R(plan.parentElement).top - R(last).bottom) : null,
    };
  });

const browser = await (await import('@playwright/test')).chromium.launch();
try {
  if (side === 'proto') {
    const src = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
    const u = typeof src['agriUserData.v1'] === 'string' ? JSON.parse(src['agriUserData.v1']) : src['agriUserData.v1'];
    const base = u.fwList.find((w) => w.docNo === 'Sİ-074');
    const clone = (n, patch) => ({ ...base, id: `93${n}0000000000-0`, docNo: `Sİ-${n}`, date: '05.11.2026', groupId: Number(`93${n}0000000000`), ...patch });
    u.fwList = [
      { ...clone(301, {}), actual: '', status: 'gözləyir', actualQty: undefined, pieceQty: undefined, pieceTreesCalc: undefined, pieceTreesRows: undefined, rows: '1-4' },
      clone(304, { pieceUnit: 'cərgə', pieceRate: 1.5, pieceQty: 12.5, actualQty: 12.5, pieceTreesRows: '', rows: '' }),
      clone(307, { pieceTreesCalc: undefined }),
      ...u.fwList,
    ];
    const tmp = join(tmpdir(), 'fw-gate-piece-r2.json');
    writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
    process.env.SHOOMLA_OWNER_DATA = tmp;
    const { openProto } = await import('../../a3-sz/gate-s1/lib.mjs');
    const { protoNav } = await import('../../a3-pl/gate/h.mjs');
    const p = await openProto(browser, width, { noNav: true });
    await protoNav(p, width, 'Sahə işləri');
    for (const no of ['Sİ-074', 'Sİ-301', 'Sİ-304', 'Sİ-307']) {
      await p.locator('tr', { hasText: no }).first().click();
      await p.waitForTimeout(600);
      show(`proto ${no}`, await deep(p));
      await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
      await p.waitForTimeout(300);
    }
  } else {
    const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
    p.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && console.log(`console error: ${m.text().slice(0, 120)}`));
    await p.goto(`${APP}/field-work`);
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1200);
    const clear = async () => {
      const c = p.getByRole('button', { name: 'Təmizlə', exact: true });
      if (await c.count()) await c.first().click();
      await p.waitForTimeout(500);
    };
    await clear();
    const closeAll = async () => {
      for (let i = 0; i < 3 && (await p.getByRole('dialog').count()); i++) {
        await p.keyboard.press('Escape');
        await p.waitForTimeout(300);
      }
    };
    const pickCombos = async (d) => {
      const combos = d.getByRole('combobox');
      for (let i = 0; i < (await combos.count()); i++) {
        const c = combos.nth(i);
        if (!(await c.isVisible())) continue;
        if ((await c.evaluate((e) => e.tagName)) === 'SELECT') continue;
        if (await c.inputValue().catch(() => '')) continue;
        await c.click().catch(() => {});
        await p.waitForTimeout(250);
        const opt = p.locator('[role="option"]:visible').first();
        if (await opt.count()) await opt.click();
        await p.waitForTimeout(250);
      }
    };
    const issues = async () => {
      const d = p.getByRole('dialog').last();
      if (!(await d.count())) return null;
      return (await d.innerText()).split('\n').filter((x) => /yazın|seçin|məcburi|olmalı|xəta|səbəb/i.test(x)).slice(0, 8);
    };
    const openDetail = async (text) => {
      await p.locator('tr', { hasText: text }).first().locator('td').first().click();
      await p.waitForTimeout(700);
    };

    // 1. A piece plan per unit of work with rows, through the plan drawer.
    await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
    await p.waitForTimeout(800);
    const dr = p.getByRole('dialog').last();
    const task = dr.getByPlaceholder('iş növü axtar…').first();
    await task.click();
    await task.fill('Budama');
    await p.waitForTimeout(300);
    await p.getByRole('option', { name: /^Budama/ }).first().click().catch(() => {});
    await p.waitForTimeout(300);
    await pickCombos(dr);
    const hc = dr.getByLabel('Nəfər sayı').first();
    if ((await hc.count()) && !(await hc.inputValue())) await hc.fill('2');
    await dr.getByLabel('cərgə — məs. 1-10 (boş = bütün kvartal)').first().fill('1-4');
    await dr.getByRole('button', { name: 'İşə görə', exact: true }).click();
    await p.waitForTimeout(300);
    await dr.getByLabel('Budama — qiymət').fill('1,50');
    const unitSel = dr.getByLabel('Budama — ödəniş vahidi');
    if (await unitSel.count()) await unitSel.selectOption('WORK');
    await dr.getByLabel('Səhər planı — nə görüləcək (təsvir)').fill('Gate parça vahid');
    await dr.getByRole('button', { name: 'Yadda saxla' }).click();
    await p.waitForTimeout(1200);
    if (await p.getByRole('dialog').count()) show('drawer still open', await issues());
    await closeAll();
    await clear();
    const row = p.locator('tr', { hasText: 'Gate parça vahid' }).first();
    show('new row', (await row.count()) ? (await row.innerText()).replace(/\s+/g, ' ').slice(0, 160) : 'missing');
    if (await row.count()) {
      await openDetail('Gate parça vahid');
      show('app unit pending', await deep(p));
      await closeAll();
      await row.getByRole('button', { name: 'Tamamla' }).click();
      await p.waitForTimeout(900);
      const d = p.getByRole('dialog').last();
      await d.getByLabel('Axşam: faktiki kəmiyyət').fill('3').catch(async () => d.getByPlaceholder('məs. 250').fill('3'));
      await p.waitForTimeout(300);
      await pickCombos(d);
      const why = d.getByPlaceholder(/^Səbəb \* — məs\. yağış/);
      if (await why.count()) await why.fill('Gate yoxlaması');
      show('complete piece lines', (await d.innerText()).split('\n').filter((x) => /₼|cərgə/.test(x)).slice(0, 8));
      await d.getByRole('button', { name: 'İşi tamamla' }).click();
      await p.waitForTimeout(1300);
      if (await p.getByRole('dialog').count()) show('complete still open', await issues());
      await closeAll();
      await openDetail('Gate parça vahid');
      show('app unit done', await deep(p));
      await closeAll();
    }

    // 2. Sİ-015 pending, then completed in crew mode with rows 1-3.
    await openDetail('Sİ-015');
    show('app Sİ-015 pending', await deep(p));
    await closeAll();
    await p.locator('tr', { hasText: 'Sİ-015' }).first().getByRole('button', { name: 'Tamamla' }).click();
    await p.waitForTimeout(900);
    const d = p.getByRole('dialog').last();
    await d.getByPlaceholder('məs. 250').fill('3');
    await d.locator('#work-complete-piece-rows').fill('1-3');
    await p.waitForTimeout(400);
    const why = d.getByPlaceholder(/^Səbəb \* — məs\. yağış/);
    if (await why.count()) await why.fill('Gate yoxlaması');
    // The two wage persons (Tapşırıq verən, Ödəyən), as app.mjs.
    const persons = d.getByPlaceholder('işçi axtar…');
    for (let i = 0; i < (await persons.count()); i++) {
      await persons.nth(i).click();
      await p.waitForTimeout(300);
      await p.getByRole('option').first().click();
      await p.waitForTimeout(300);
    }
    await d.getByRole('button', { name: 'İşi tamamla' }).click();
    await p.waitForTimeout(1300);
    if (await p.getByRole('dialog').count()) show('Sİ-015 still open', await issues());
    await closeAll();
    await openDetail('Sİ-015');
    show('app Sİ-015 crew', await deep(p));
    await closeAll();

    // 3. The shared Modal: another dialog keeps the screen-less-40 cap (only the detail passes maxHeight).
    await p.locator('tr', { hasText: 'Sİ-014' }).first().getByRole('button', { name: 'Tamamla' }).click();
    await p.waitForTimeout(800);
    show('complete dialog cap', await p.evaluate(() => getComputedStyle([...document.querySelectorAll('[role="dialog"]')].at(-1)).maxHeight));
    await closeAll();
  }
} finally {
  await browser.close();
}
