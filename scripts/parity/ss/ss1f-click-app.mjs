// Slice SS1F (SS1 gate G-1), rows SS1-14 .. SS1-16: with a SearchSelect list open, a mouse click on (14) a plain field,
// (15) a second picker, (16) a button of the same dialog. Expected: the clicked control gets the focus, the first list
// closes (15: the second picker's list opens). The gate's seven places (gate `r1-gate.mjs` PLACES). Mock 5173, no save.
// Usage: timeout 280 node scripts/parity/ss/ss1f-click-app.mjs [width] > scripts/parity/ss/out/ss1f-click-<width>.txt
import { launch } from '../gates/bg5/lock.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

const PLACES = [
  { id: 'A', what: 'machinery add «Sürücü» (Modal)', route: '/machinery', open: [['button', 'Özügedən əlavə et']], name: '^Sürücü' },
  { id: 'C', what: 'materials purchase «Təchizatçı» (Drawer)', route: '/materials', open: [['button', 'Alış', true]], name: '^Təchizatçı' },
  { id: 'P1', what: 'finance expense drawer, first picker', route: '/finance?tab=opex', open: [['button', 'Yeni məsrəf']], nth: 0 },
  { id: 'P2', what: 'finance payment dialog, first picker', route: '/finance?tab=cash', open: [['button', /^Verəcək — kənar/], ['button', 'Ödə — Box Pak MMC']], nth: 0 },
  { id: 'P3', what: 'field-work plan drawer, work type', route: '/field-work', open: [['button', 'Yeni iş qeydi']], name: 'iş növü' },
  { id: 'P4', what: 'materials transfer dialog, first picker', route: '/materials', open: [['transfer']], nth: 0 },
  { id: 'P5', what: 'land wizard «Meyvə» (no add row, not clearable)', route: '/orchards', open: [['button', /Kvartal əlavə et/]], name: 'Meyvə', label: true },
];

const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const bad = [];
  page.on('pageerror', (e) => bad.push(`pageerror ${String(e).slice(0, 160)}`));
  page.on('console', (m) => {
    if (m.type() === 'error') bad.push(m.text().split('\n')[0].slice(0, 160));
  });
  const wait = (ms = 250) => page.waitForTimeout(ms);
  // Focus on the marked target? Expanded state of every picker in the top dialog.
  const st = (mark) =>
    page.evaluate((m) => {
      const a = document.activeElement;
      const nm = (e) => `${e?.tagName}|${(e?.getAttribute('aria-label') ?? e?.labels?.[0]?.textContent ?? e?.textContent ?? '').trim().slice(0, 26)}`;
      const target = m ? document.querySelector(`[${m}]`) : null;
      const dialogs = [...document.querySelectorAll('[role=dialog]')];
      return {
        focus: nm(a),
        onTarget: target ? a === target : null,
        gateExpanded: document.querySelector('[data-gate]')?.getAttribute('aria-expanded'),
        targetExpanded: target?.getAttribute('aria-expanded') ?? undefined,
        listboxes: document.querySelectorAll('[role=listbox]').length,
        dialogs: dialogs.length,
      };
    }, mark);

  const openPlace = async (p) => {
    await page.goto(`${APP}${p.route}`);
    await page.waitForLoadState('networkidle');
    await wait(600);
    for (const [kind, name, exact] of p.open) {
      if (kind === 'transfer')
        await page.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..').getByRole('button', { name: 'Transfer' }).click();
      else await page.getByRole(kind, { name, exact: !!exact }).first().click();
      await wait(500);
    }
    const dialog = page.getByRole('dialog').last();
    await dialog.waitFor({ timeout: 8000 });
    await wait(500);
    const input = p.name
      ? p.label
        ? dialog.getByLabel(new RegExp(p.name)).first()
        : dialog.getByRole('combobox', { name: new RegExp(p.name) }).first()
      : dialog.locator('input[role=combobox]').nth(p.nth);
    await input.evaluate((el) => el.setAttribute('data-gate', '1'));
    // Mark the targets once: a plain field, another picker, a plain button (no save / close / clear / add row), none
    // under the open list (a click there lands on an option, by design).
    await input.click();
    await wait();
    const names = await dialog.evaluate((d) => {
      const gate = d.querySelector('[data-gate]');
      const list = document.getElementById(gate.getAttribute('aria-controls'))?.parentElement?.getBoundingClientRect();
      const free = (e) => {
        const r = e.getBoundingClientRect();
        return !list || r.bottom <= list.top || r.top >= list.bottom || r.right <= list.left || r.left >= list.right;
      };
      const visible = (e) => e.offsetParent !== null && !e.disabled && free(e);
      const nm = (e) => `${e.tagName}|${(e.getAttribute('aria-label') ?? e.labels?.[0]?.textContent ?? e.textContent ?? '').trim().slice(0, 26)}`;
      const plain = [...d.querySelectorAll('input:not([role=combobox]):not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea')].find(visible);
      const other = [...d.querySelectorAll('input[role=combobox]:not([data-gate])')].find(visible);
      const skip = /^(Bağla|Təmizlə|İmtina|Ləğv et|Yadda saxla|Saxla|Əlavə et|Ödə|Təsdiq|Sil|Geri|İrəli|Növbəti)/;
      const button = [...d.querySelectorAll('button[type=button]')].find(
        (b) => visible(b) && !skip.test((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()) && !b.closest('[data-gate]') && !/^\+/.test(b.textContent.trim()),
      );
      plain?.setAttribute('data-plain', '1');
      other?.setAttribute('data-other', '1');
      button?.setAttribute('data-btn', '1');
      return { plain: plain && nm(plain), other: other && nm(other), button: button && nm(button) };
    });
    await page.keyboard.press('Escape');
    await wait();
    show(`${p.id} ${p.what} targets`, names);
    return { dialog, input, names };
  };

  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');

  for (const p of PLACES) {
    try {
      const { dialog, input, names } = await openPlace(p);
      if (names.plain) {
        await input.click();
        await wait();
        await dialog.locator('[data-plain]').click();
        await wait();
        show(`${p.id} SS1-14 list open -> click plain field`, await st('data-plain'));
      } else show(`${p.id} SS1-14`, 'no plain field');
      if (names.other) {
        await input.click();
        await wait();
        await dialog.locator('[data-other]').click();
        await wait();
        show(`${p.id} SS1-15 list open -> click second picker`, await st('data-other'));
        await page.keyboard.press('Escape');
        await wait();
        show(`${p.id} SS1-15 then Escape (second list closes, dialog stays)`, await st('data-other'));
      } else show(`${p.id} SS1-15`, 'no second picker');
      if (names.button) {
        await input.click();
        await wait();
        await dialog.locator('[data-btn]').click();
        await wait(400);
        show(`${p.id} SS1-16 list open -> click button`, await st('data-btn'));
      } else show(`${p.id} SS1-16`, 'no plain button');
    } catch (e) {
      const lines = String(e).split('\n');
      show(`${p.id} FAILED`, [lines[0].slice(0, 200), ...lines.filter((l) => /intercepts|not visible|not stable/.test(l)).slice(-1).map((l) => l.trim().slice(0, 200))].join(' | '));
    }
  }
  if (bad.length) show('errors', [...new Set(bad)]);
} finally {
  await browser.close();
}
