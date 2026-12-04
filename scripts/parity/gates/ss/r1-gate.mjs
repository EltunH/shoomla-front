// Gate SS1 round 1 (shared SearchSelect keyboard, commit 4eeb4dab): the checker's own live run on the mock, the builder's
// three places plus other SearchSelect users. Mock only (writes allowed there, none made: no save, no quick add).
// Usage: timeout 280 node scripts/parity/gates/ss/r1-gate.mjs [width] [placeIds comma] > out/r1-<width>.txt
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? process.argv[3].split(',') : null;
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

const PLACES = [
  { id: 'A', what: 'machinery add «Sürücü» (Modal)', route: '/machinery', open: [['button', 'Özügedən əlavə et']], name: '^Sürücü' },
  { id: 'C', what: 'materials purchase «Təchizatçı» (Drawer)', route: '/materials', open: [['button', 'Alış', true]], name: '^Təchizatçı' },
  { id: 'P1', what: 'finance expense drawer, first picker', route: '/finance?tab=opex', open: [['button', 'Yeni məsrəf']], nth: 0 },
  { id: 'P2', what: 'finance payment dialog, first picker', route: '/finance?tab=cash', open: [['button', /^Verəcək — kənar/], ['button', 'Ödə — Box Pak MMC']], nth: 0 },
  { id: 'P3', what: 'field-work plan drawer, work type', route: '/field-work', open: [['button', 'Yeni iş qeydi']], name: 'iş növü' },
  { id: 'P4', what: 'materials transfer dialog, first picker', route: '/materials', open: [['transfer']], nth: 0 },
  { id: 'P5', what: 'land wizard «Meyvə» (no add row, not clearable)', route: '/orchards', open: [['button', /Kvartal əlavə et/]], name: 'Meyvə', label: true },
  { id: 'P6', what: 'field-work complete dialog «Tapşırıq verən»', route: '/field-work', open: [['complete']], name: 'Tapşırıq verən', label: true },
];

const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const bad = [];
  page.on('pageerror', (e) => bad.push(`pageerror ${String(e).slice(0, 160)}`));
  page.on('console', (m) => {
    if (m.type() === 'error') bad.push(m.text().split('\n')[0].slice(0, 160));
  });
  const wait = (ms = 200) => page.waitForTimeout(ms);
  const st = () =>
    page.evaluate(() => {
      const a = document.activeElement;
      const dialogs = [...document.querySelectorAll('[role=dialog]')];
      const input = document.querySelector('[data-gate]');
      const listbox = input && document.getElementById(input.getAttribute('aria-controls'));
      const addRow = listbox?.parentElement?.querySelector(':scope > div > button');
      const ad = input?.getAttribute('aria-activedescendant');
      const adEl = ad ? document.getElementById(ad) : null;
      const opts = listbox ? [...listbox.querySelectorAll('[role=option]')] : [];
      const lab = (el) =>
        (el?.getAttribute('aria-label') ?? (el?.getAttribute('aria-labelledby') ? document.getElementById(el.getAttribute('aria-labelledby'))?.textContent : null) ?? el?.labels?.[0]?.textContent ?? el?.textContent ?? '').trim().slice(0, 32);
      return {
        focus: `${a?.tagName}|${lab(a)}|${a?.closest('[role=dialog]') ? 'in' : 'OUT'}`,
        value: input?.value,
        expanded: input?.getAttribute('aria-expanded'),
        ad: ad ? `${adEl ? adEl.getAttribute('role') ?? adEl.tagName : 'MISSING'}|${(adEl?.textContent ?? '').trim().slice(0, 30)}|bg=${adEl ? getComputedStyle(adEl).backgroundColor : ''}` : null,
        options: opts.length,
        addRow: addRow ? `tabindex=${addRow.getAttribute('tabindex')} dis=${addRow.disabled} bg=${getComputedStyle(addRow).backgroundColor}` : null,
        dialogs: dialogs.length,
      };
    });

  const openPlace = async (p) => {
    await page.goto(`${APP}${p.route}`);
    await page.waitForLoadState('networkidle');
    await wait(600);
    for (const [kind, name, exact] of p.open) {
      if (kind === 'transfer')
        await page.getByRole('button', { name: /^Topaz 100 EC/ }).first().locator('..').getByRole('button', { name: 'Transfer' }).click();
      else if (kind === 'complete') {
        await page.getByRole('button', { name: 'Tamamla' }).first().click();
        await wait(600);
        await page.getByRole('dialog').last().getByRole('button', { name: 'Veriləcək — işçi borcu' }).click();
      }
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
    const meta = await input.evaluate((el) => ({
      role: el.getAttribute('role'),
      ariaLabel: el.getAttribute('aria-label'),
      labelText: el.labels?.[0]?.textContent?.trim().slice(0, 40) ?? null,
      disabled: el.disabled,
    }));
    show(`${p.id} ${p.what} meta`, meta);
    return { dialog, input };
  };

  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');

  for (const p of PLACES) {
    if (only && !only.includes(p.id)) continue;
    try {
      const { dialog, input } = await openPlace(p);
      await input.click();
      await wait();
      show(`${p.id} K1 click`, await st());
      await page.keyboard.press('Tab');
      await wait(150);
      show(`${p.id} K8 Tab list open no text`, await st());
      await page.keyboard.press('Tab');
      await wait(150);
      show(`${p.id} K8 second Tab`, (await st()).focus);
      await input.click();
      await wait(150);
      await page.keyboard.press('Shift+Tab');
      await wait(150);
      show(`${p.id} K11 Shift+Tab list open`, await st());
      await input.click();
      await wait(150);
      await page.keyboard.press('ArrowDown');
      await wait(100);
      show(`${p.id} K3 ArrowDown 1 (option mark)`, await st());
      for (let i = 0; i < 60; i += 1) await page.keyboard.press('ArrowDown');
      await wait(150);
      show(`${p.id} K5 ArrowDown to end`, await st());
      if (p.id === 'A' || p.id === 'P5') {
        // Chrome's own accessibility tree: is the marked row exposed as the combobox's active descendant?
        const cdp = await page.context().newCDPSession(page);
        const { nodes } = await cdp.send('Accessibility.getFullAXTree');
        const combo = nodes.find((n) => n.role?.value === 'combobox' && n.properties?.some((q) => q.name === 'focused' && q.value?.value));
        const rel = combo?.properties?.find((q) => q.name === 'activedescendant');
        const target = rel ? nodes.find((n) => n.backendDOMNodeId === rel.value?.relatedNodes?.[0]?.backendDOMNodeId) : null;
        show(`${p.id} AX active descendant`, {
          comboName: combo?.name?.value?.slice(0, 40),
          expanded: combo?.properties?.find((q) => q.name === 'expanded')?.value?.value,
          activedescendant: rel ? `${target?.role?.value}|${target?.name?.value?.slice(0, 40)}` : 'none',
        });
        await cdp.detach();
      }
      await page.keyboard.press('Escape');
      await wait(150);
      show(`${p.id} K7 Escape`, await st());
      await page.keyboard.press('Tab');
      await wait(150);
      show(`${p.id} K10 Tab list closed`, await st());
      await input.click();
      await input.fill('zzq');
      await wait(200);
      show(`${p.id} K2 typed zzq`, await st());
      await page.keyboard.press('Tab');
      await wait(150);
      show(`${p.id} K9 Tab with text`, await st());
      // Mouse pick of the first option.
      await input.click();
      await wait(150);
      const first = page.locator('[role=listbox] [role=option]').first();
      const label = (await first.textContent())?.trim();
      await first.click();
      await wait(200);
      show(`${p.id} M1 mouse pick «${label?.slice(0, 30)}»`, await st());
      await page.keyboard.press('Tab');
      await wait(150);
      show(`${p.id} K14 Tab with value (list closed? focus)`, (await st()).focus);
      await input.click();
      await wait(150);
      await page.keyboard.press('Tab');
      await wait(150);
      show(`${p.id} K14b click then Tab with value`, (await st()).focus);
      const clear = input.locator('..').getByRole('button', { name: 'Təmizlə' });
      if (await clear.count()) {
        await clear.click();
        await wait(200);
        show(`${p.id} X clear`, await st());
      } else show(`${p.id} X clear`, 'no clear button');
      await input.click();
      await wait(150);
      await dialog.getByRole('heading').first().click({ force: true }).catch(() => dialog.locator('h2').first().click());
      await wait(200);
      show(`${p.id} K13 outside click (dialog title)`, await st());
      if (p.id === 'P2' || p.id === 'A') {
        await input.click();
        await wait(150);
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await wait(300);
        show(`${p.id} K4 keyboard Enter pick`, await st());
        const clear2 = input.locator('..').getByRole('button', { name: 'Təmizlə' });
        if (await clear2.count()) await clear2.click();
        await wait(200);
      }
      if (p.id === 'P2' || p.id === 'P1' || p.id === 'P4') {
        await input.click();
        await wait(150);
        for (let i = 0; i < 60; i += 1) await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await wait(700);
        const after = await st();
        const titles = await page.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => (d.querySelector('h2')?.textContent ?? '').trim().slice(0, 40)));
        show(`${p.id} K5 Enter on add row`, { ...after, titles });
        await page.keyboard.press('Escape');
        await wait(400);
        show(`${p.id} K5 Escape nested`, { dialogs: (await st()).dialogs });
      }
    } catch (e) {
      show(`${p.id} FAILED`, String(e).split('\n')[0].slice(0, 200));
    }
  }
  if (bad.length) show('errors', [...new Set(bad)]);
} finally {
  await browser.close();
}
