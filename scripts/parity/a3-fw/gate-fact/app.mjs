// Gate FW-02 / FW-03 (journal FAKT cell), app side (MSW mock): FAKT texts, text search over them, the detail fact box,
// a spray completed «Materialsız» with a note, 390 px, every role.
// Usage: node scripts/parity/a3-fw/gate-fact/app.mjs [width] [roles]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const APP = 'http://localhost:5173';

async function login(browser, email, w = width) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${APP}/field-work`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(800);
  if (!p.url().includes('/field-work')) await p.goto(`${APP}/field-work`);
  await p.waitForTimeout(800);
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(600);
  return p;
}
const facts = (p) =>
  p.evaluate(() => {
    const table = [...document.querySelectorAll('table')].find((t) => /FAKT/i.test(t.innerText));
    if (!table) return null;
    const heads = [...table.rows[0].cells].map((h) => h.innerText.trim().toUpperCase());
    const fi = heads.findIndex((h) => h.includes('FAKT'));
    return [...table.rows].slice(1).map((r) => {
      const c = r.children[fi];
      if (!c) return null;
      const cs = getComputedStyle(c);
      const b = c.getBoundingClientRect();
      return { doc: (r.innerText.match(/Sİ-\d+/) ?? [''])[0], text: c.innerText.replace(/ /g, '⍽'), font: `${cs.fontSize} ${cs.fontWeight} ${cs.color}`, w: Math.round(b.width), visible: b.width > 0 };
    });
  });
const rowCount = (p) => p.evaluate(() => [...document.querySelectorAll('tbody tr')].filter((r) => /Sİ-\d+/.test(r.innerText) && r.getBoundingClientRect().height > 0).length);

const browser = await chromium.launch();
try {
  if (process.argv[3] === 'roles') {
    for (const who of ['sahib', 'menecer', 'operator', 'aqronom', 'baxis', 'muhasib']) {
      const p = await login(browser, `${who}@shoomla.az`);
      const f = await facts(p);
      show(`R ${who}`, { url: p.url().replace(APP, ''), rows: f?.length ?? null, pick: (f ?? []).filter((r) => r && /Sİ-00[67]/.test(r.doc)).map((r) => `${r.doc} ${r.text}`) });
      await p.context().close();
    }
  } else {
    const p = await login(browser, 'sahib@shoomla.az');
    const f = await facts(p);
    show('all FAKT', (f ?? []).filter((r) => r && r.text !== '—').map((r) => `${r.doc} ${r.text}`)); show('style', f?.[0]);
    const q = p.getByRole('searchbox', { name: /sənəd №, iş/ }).first();
    for (const v of ['4000', '4 000', '4 000', 'Golden', 'Fuji', 'Ləğv', 'ləğv:', 'LƏĞV', 'Yağış', 'kq (', 'materialsız']) {
      await q.fill(v);
      await p.waitForTimeout(300);
      show(`Q «${v}»`, await rowCount(p));
    }
    await q.fill('');
    await p.waitForTimeout(300);
    for (const no of ['Sİ-007', 'Sİ-006', 'Sİ-027']) {
      await p.locator('tr', { hasText: no }).first().click();
      await p.waitForTimeout(600);
      const d = p.getByRole('dialog').last();
      const t = (await d.innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
      const i = t.findIndex((x) => /Axşam: fakt/i.test(x));
      show(`D ${no}`, { factBox: t.slice(i, i + 4), callouts: t.filter((x) => /Ləğv|səbəb|Qeyd|materialsız/i.test(x)) });
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    }
    // Spray completed without material, with a quantity and a note.
    const pending = (f ?? []).filter(Boolean).map((r) => r.doc);
    show('docs', pending);
    const row = p.locator('tr', { hasText: 'Sİ-014' }).first();
    if (await row.count()) {
      await row.getByRole('button', { name: 'Tamamla' }).click();
      await p.waitForTimeout(800);
      const d = p.getByRole('dialog').last();
      const nm = d.getByText('Materialsız tamamla');
      // remove the seeded material line so the gate opens
      const rm = d.getByRole('button', { name: /Sərfi sil|sil/i });
      show('S remove buttons', await rm.count());
      if (await nm.count()) {
        const cb = d.getByRole('checkbox', { name: 'Materialsız tamamla' });
        if (await cb.count()) await cb.check().catch(() => nm.click());
        else await nm.click();
        await p.waitForTimeout(300);
        const reason = d.getByPlaceholder('Səbəb — məs. dərman sifarişlə birbaşa sahəyə gəlib');
        if (await reason.count()) await reason.fill('Sifarişlə gəlib');
      }
      await d.getByLabel('Axşam: faktiki kəmiyyət').fill('44').catch(() => {});
      const note = d.getByPlaceholder('məs. yağış düşdü, yarıda qaldı');
      if (await note.count()) await note.fill('Külək zəif');
      const combos = d.getByRole('combobox');
      show('S combos', await combos.count());
      for (let i = 0; i < (await combos.count()); i++) {
        const c = combos.nth(i);
        const name = (await c.getAttribute('aria-label')) ?? '';
        if (/material|partiya|Sərf/i.test(name)) continue;
        if (await c.inputValue().catch(() => '')) continue;
        await c.click().catch(() => {});
        await p.waitForTimeout(250);
        const opt = p.getByRole('option').first();
        if (await opt.count()) await opt.click();
        await p.waitForTimeout(250);
      }
      await d.getByRole('button', { name: 'İşi tamamla' }).click();
      await p.waitForTimeout(1200);
      const open = await p.getByRole('dialog').count();
      if (open) show('S still open', (await p.getByRole('dialog').last().innerText()).split('\n').filter((x) => /məcburi|seçin|səbəb|xəta|Səbəb|tələb/i.test(x)).slice(0, 12));
      show('S FAKT Sİ-014', (await facts(p))?.find((r) => r?.doc === 'Sİ-014'));
      await p.locator('tr', { hasText: 'Sİ-014' }).first().click();
      await p.waitForTimeout(600);
      const dt = (await p.getByRole('dialog').last().innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
      const di = dt.findIndex((x) => /Axşam: fakt/i.test(x));
      show('S detail Sİ-014', { factBox: dt.slice(di, di + 2), callouts: dt.filter((x) => /materialsız|Materialsız|Qeyd:|Sifarişlə/i.test(x)) });
      await p.keyboard.press('Escape');
    }
  }
} finally {
  await browser.close();
}
