// Gate SS1 round 2: the G-1 fix as a design (`onBlur={() => startTransition(close)}`, commit b5ddd875). Per place, with
// a frame sampler (requestAnimationFrame) and a MutationObserver on the gate input's aria-expanded:
//   S1 list open -> click a second picker: how many painted frames show two lists, ms until the first list closes;
//   S2 list open -> click a plain field: ms until the list closes, frames with the list still shown after the focus left;
//   S3 list open -> click a plain field and type at once: the text lands in the field, the list is gone, never comes back;
//   S4 list open -> click a plain field and at once back on the picker: the picker ends open (update order kept);
//   S6 list open -> click the dialog's «Bağla» (unmount with a close pending): no list left, no console error.
// Mock 5173 only, no save. Usage: timeout 280 node scripts/parity/gates/ss/r2-design.mjs [width] [ids] [throttle]
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null;
const throttle = Number(process.argv[4] ?? 0);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

const PLACES = [
  { id: 'A', what: 'machinery add «Sürücü» (Modal)', route: '/machinery', open: [['button', 'Özügedən əlavə et']], name: '^Sürücü' },
  { id: 'C', what: 'materials purchase «Təchizatçı» (Drawer, debounced preview)', route: '/materials', open: [['button', 'Alış', true]], name: '^Təchizatçı', plain: 'input[inputmode=decimal]' },
  { id: 'P1', what: 'finance expense drawer, first picker', route: '/finance?tab=opex', open: [['button', 'Yeni məsrəf']], nth: 0 },
  { id: 'P2', what: 'finance payment dialog, first picker', route: '/finance?tab=cash', open: [['button', /^Verəcək — kənar/], ['button', 'Ödə — Box Pak MMC']], nth: 0 },
  { id: 'P3', what: 'field-work plan drawer, work type', route: '/field-work', open: [['button', 'Yeni iş qeydi']], name: 'iş növü' },
  { id: 'P4', what: 'materials transfer dialog, first picker', route: '/materials', open: [['transfer']], nth: 0 },
  { id: 'P5', what: 'land wizard «Meyvə»', route: '/orchards', open: [['button', /Kvartal əlavə et/]], name: 'Meyvə', label: true },
  { id: 'F', what: 'fuel purchase «Təchizatçı» (Modal, debounced preview)', route: '/machinery', open: [['tab', 'Yanacaq'], ['main', 'Alış (mədaxil)']], name: '^Təchizatçı', plain: 'input[inputmode=decimal]' },
  // The second «Tamamla» row has a material row, «Tapşırıq verən» and «Ödəyən» pickers (`out/r2-probe-p6.txt` row 1).
  { id: 'P6', what: 'field-work CompleteDialog «Tapşırıq verən» (Modal)', route: '/field-work', open: [['nth', 'Tamamla', 1]], name: 'Tapşırıq verən', label: true },
];

const browser = await launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  if (throttle) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    show('cpu throttle', throttle);
  }
  let bad = [];
  page.on('pageerror', (e) => bad.push(`pageerror ${String(e).slice(0, 160)}`));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') bad.push(`${m.type()} ${m.text().split('\n')[0].slice(0, 160)}`);
  });
  const wait = (ms = 250) => page.waitForTimeout(ms);

  // Recorder: frames [t, lists, gateExpanded, focus mark]; gate aria-expanded changes [t, value]; pointerdown time.
  const arm = () =>
    page.evaluate(() => {
      const gate = document.querySelector('[data-gate]');
      const mark = () => {
        const a = document.activeElement;
        for (const k of ['gate', 'plain', 'other', 'btn']) if (a?.hasAttribute(`data-${k}`)) return k;
        return a?.tagName ?? 'null';
      };
      const r = { t0: performance.now(), frames: [], exp: [], down: null, stop: false };
      const now = () => Math.round(performance.now() - r.t0);
      r.mo = new MutationObserver(() => r.exp.push([now(), gate.getAttribute('aria-expanded'), mark(), document.querySelectorAll('[role=listbox]').length]));
      r.mo.observe(gate, { attributes: true, attributeFilter: ['aria-expanded'] });
      document.addEventListener('pointerdown', () => (r.down = now()), { capture: true, once: true });
      const tick = () => {
        if (r.stop) return;
        r.frames.push([now(), document.querySelectorAll('[role=listbox]').length, gate.isConnected ? gate.getAttribute('aria-expanded') : 'gone', mark()]);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      window.__r = r;
    });
  const collect = () =>
    page.evaluate(() => {
      const r = window.__r;
      r.stop = true;
      r.mo.disconnect();
      const after = r.frames.filter((f) => r.down !== null && f[0] >= r.down);
      const closedAt = r.exp.find((e) => e[1] === 'false');
      return {
        down: r.down,
        frames: after.length,
        twoListFrames: after.filter((f) => f[1] >= 2).length,
        gateOpenFramesFocusAway: after.filter((f) => f[2] === 'true' && f[3] !== 'gate').length,
        closeMs: closedAt && r.down !== null ? closedAt[0] - r.down : null,
        closeSeen: closedAt ? { focus: closedAt[2], lists: closedAt[3] } : null,
        firstFrames: after.slice(0, 4).map((f) => f.join(',')),
        last: after.at(-1)?.join(','),
      };
    });
  const st = () =>
    page.evaluate(() => {
      const a = document.activeElement;
      const nm = (e) => `${e?.tagName}|${(e?.getAttribute('aria-label') ?? e?.labels?.[0]?.textContent ?? e?.textContent ?? '').trim().slice(0, 24)}`;
      return {
        focus: nm(a),
        gate: document.querySelector('[data-gate]')?.getAttribute('aria-expanded') ?? 'gone',
        other: document.querySelector('[data-other]')?.getAttribute('aria-expanded'),
        lists: document.querySelectorAll('[role=listbox]').length,
        dialogs: document.querySelectorAll('[role=dialog]').length,
      };
    });

  const openPlace = async (p) => {
    await page.goto(`${APP}${p.route}`);
    await page.waitForLoadState('networkidle');
    await wait(600);
    for (const [kind, name, exact] of p.open) {
      if (kind === 'transfer')
        await page.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..').getByRole('button', { name: 'Transfer' }).click();
      else if (kind === 'nth') await page.getByRole('button', { name, exact: true }).nth(exact).click();
      else if (kind === 'main') await page.locator('main').getByRole('button', { name, exact: true }).first().click();
      else await page.getByRole(kind, { name, exact: !!exact }).first().click();
      await wait(700);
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
    await input.click();
    await wait();
    const names = await dialog.evaluate((d, plainSel) => {
      const gate = d.querySelector('[data-gate]');
      const list = document.getElementById(gate.getAttribute('aria-controls'))?.parentElement?.getBoundingClientRect();
      const free = (e) => {
        const r = e.getBoundingClientRect();
        return !list || r.bottom <= list.top || r.top >= list.bottom || r.right <= list.left || r.left >= list.right;
      };
      const visible = (e) => e.offsetParent !== null && !e.disabled && !e.readOnly && free(e);
      const nm = (e) => `${e.tagName}|${(e.getAttribute('aria-label') ?? e.labels?.[0]?.textContent ?? e.textContent ?? '').trim().slice(0, 26)}`;
      const plainAll = [...d.querySelectorAll(plainSel ?? 'input:not([role=combobox]):not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea')];
      const plain = plainAll.find(visible);
      const other = [...d.querySelectorAll('input[role=combobox]:not([data-gate])')].find(visible);
      const close = [...d.querySelectorAll('button')].find((b) => /^(Bağla|İmtina)$/.test((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()) && b.offsetParent !== null);
      plain?.setAttribute('data-plain', '1');
      other?.setAttribute('data-other', '1');
      close?.setAttribute('data-close', '1');
      return { gate: nm(gate), plain: plain && nm(plain), other: other && nm(other), close: close && nm(close) };
    }, p.plain ?? null);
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
  bad = [];

  for (const p of PLACES.filter((x) => !only || only.includes(x.id))) {
    bad = [];
    try {
      const { dialog, input, names } = await openPlace(p);
      const plain = dialog.locator('[data-plain]');
      if (process.argv[5] === 'control') {
        // Control for S6: the same close with the focus on a plain field (no list open, no close pending).
        await plain.click();
        await wait(300);
        await dialog.locator('[data-close]').click();
        await wait(800);
        show(`${p.id} S6-control focus on plain field -> click «${names.close}»`, await st());
        continue;
      }
      if (names.other) {
        await input.click();
        await wait(300);
        await arm();
        await dialog.locator('[data-other]').click();
        await wait(700);
        show(`${p.id} S1 open -> click second picker`, { ...(await collect()), now: await st() });
        await page.keyboard.press('Escape');
        await wait();
      } else show(`${p.id} S1`, 'no second picker');
      if (names.plain) {
        await input.click();
        await wait(300);
        await arm();
        await plain.click();
        await wait(500);
        show(`${p.id} S2 open -> click plain field`, { ...(await collect()), now: await st() });

        await input.click();
        await wait(300);
        await arm();
        const before = await plain.inputValue();
        await plain.click();
        await page.keyboard.type('75', { delay: 0 });
        const at = await st();
        await wait(1500);
        show(`${p.id} S3 open -> click plain + type at once`, {
          ...(await collect()),
          typedLanded: (await plain.inputValue()) !== before,
          value: await plain.inputValue(),
          atOnce: at,
          after1500: await st(),
        });

        await input.click();
        await wait(300);
        await arm();
        await plain.click();
        await input.click();
        await wait(600);
        show(`${p.id} S4 open -> click plain -> at once back on picker`, { ...(await collect()), now: await st() });
        await page.keyboard.press('Escape');
        await wait();
      } else show(`${p.id} S2..S4`, 'no plain field');
      if (names.close) {
        const dialogsBefore = (await st()).dialogs;
        if (bad.length) show(`${p.id} errors S1..S4`, [...new Set(bad)]);
        bad = [];
        await input.click();
        await wait(300);
        await dialog.locator('[data-close]').click();
        await wait(800);
        show(`${p.id} S6 open -> click «${names.close}» (unmount)`, { dialogsBefore, now: await st(), errors: [...new Set(bad)] });
        bad = [];
      } else show(`${p.id} S6`, 'no close button');
    } catch (e) {
      const lines = String(e).split('\n');
      show(`${p.id} FAILED`, [lines[0].slice(0, 200), ...lines.filter((l) => /intercepts|not visible|not stable/.test(l)).slice(-1).map((l) => l.trim().slice(0, 200))].join(' | '));
    }
  }
  if (bad.length) show('errors (last place)', [...new Set(bad)]);
} finally {
  await browser.close();
}
