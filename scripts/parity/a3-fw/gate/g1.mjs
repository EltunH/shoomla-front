// Gate FW-07 round 1: the fertigation checkbox of «İşi tamamla — axşam faktı», prototype or app, with the edge set.
// Prototype: owner Sİ-068 cloned as pending Sİ-203 (fert off) and Sİ-207 (planned with fert); optional userTaskCfg
// {Suvarma: 1} («Material tələbi» on for Suvarma). App: mock Sİ-016.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate/g1.mjs [proto|app] [width] [scenario] [email]
// Scenarios: look (A-G), save (H), planned (I, proto only), needmat (J, proto only), sys (Sİ-203 as the system task
// «Fertiqasiya», proto only), role (open + checkbox only).
const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const scen = process.argv[4] ?? 'look';
const email = process.argv[5];
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

const { chromium, openProto, openApp } = await import('../../a3-sz/gate-s1/lib.mjs');
const { protoNav } = await import('../../a3-pl/gate/h.mjs');

const mutate = (u) => {
  const w = u.fwList.find((x) => x.docNo === 'Sİ-068');
  const { actual, water, mats, attendees, actualQty, diff, ...rest } = w;
  void actual, water, mats, attendees, actualQty, diff;
  const base = { ...rest, status: 'gözləyir', date: '05.11.2026', groupN: 1 };
  u.fwList = [
    { ...base, id: '920300000000-0', docNo: 'Sİ-203', groupId: 920300000000, fert: undefined },
    { ...base, id: '920700000000-0', docNo: 'Sİ-207', groupId: 920700000000, fert: true },
    ...u.fwList,
  ];
  if (scen === 'needmat') u.userTaskCfg = { ...(u.userTaskCfg || {}), Suvarma: 1 };
  if (scen === 'sys') u.fwList[0].type = 'Fertiqasiya';
};

const snap = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card =
      document.querySelector('[role="dialog"]') ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!card) return null;
    const R = (e) => {
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom) };
    };
    const css = (e, props) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      const o = R(e);
      for (const k of props) o[k] = c[k];
      return o;
    };
    const deepest = (root, re) =>
      [...root.querySelectorAll('*')].filter((e) => vis(e) && re.test((e.innerText ?? '').trim())).at(-1) ?? null;
    const box = [...card.querySelectorAll('input[type="checkbox"]')].find((i) =>
      /fertiqasiya/.test(i.closest('label')?.innerText ?? ''),
    );
    const label = box?.closest('label') ?? null;
    let lab = null;
    if (label) {
      const lr = label.getBoundingClientRect();
      const br = box.getBoundingClientRect();
      // previous visible block above the label (the element whose bottom is the nearest above the label top)
      const above = [...card.querySelectorAll('*')]
        .filter((e) => vis(e) && !label.contains(e) && !e.contains(label) && e.getBoundingClientRect().bottom <= lr.top + 0.5 && e.getBoundingClientRect().height > 0)
        .sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0];
      const title = deepest(label, /^Suya gübrə/);
      const sub = deepest(label, /^İşarələnsə/);
      lab = {
        rect: R(label),
        css: css(label, ['marginTop', 'alignItems', 'gap', 'cursor', 'borderTopWidth', 'paddingBottom', 'paddingRight']),
        boxOff: { dx: Math.round(br.x - lr.x), dy: Math.round(br.y - lr.y), w: Math.round(br.width), h: Math.round(br.height) },
        boxCursor: getComputedStyle(box).cursor,
        title: css(title, ['fontSize', 'fontWeight', 'color', 'lineHeight']),
        sub: css(sub, ['fontSize', 'fontWeight', 'color', 'lineHeight']),
        gapAbove: above ? Math.round(lr.top - above.getBoundingClientRect().bottom) : null,
        aboveText: above ? (above.innerText || above.placeholder || above.tagName).slice(0, 50) : null,
      };
    }
    const doseTitle = deepest(card, /^DOZA YOXLAMASI$/);
    const doseHead = doseTitle?.parentElement?.innerText.replace(/\s*\n\s*/g, ' | ') ?? null;
    const note = deepest(card, /^Fertiqasiya — çən yoxdur/);
    const gate = deepest(card, /material tələb edən işdir/);
    return {
      checked: box ? box.checked : null,
      lab,
      inputs: [...card.querySelectorAll('input, select')].filter(vis).map((i) => `${i.type}|${i.placeholder ?? ''}=${i.type === 'checkbox' ? i.checked : i.value}`),
      matBlock: /MATERİAL SƏRFİ — BİRBAŞA ANBARDAN/i.test(card.innerText),
      gate: gate ? gate.innerText.trim().slice(0, 60) : null,
      noMat: /Materialsız tamamla/.test(card.innerText),
      doseHead,
      tankHint: /Çənin doldurma sırası/.test(card.innerText),
      solution: /İşçi məhlul — su/.test(card.innerText),
      tanks: /Çən sayı/.test(card.innerText),
      note: css(note, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'lineHeight', 'marginBottom']),
      errors: [...card.querySelectorAll('[role="alert"]')].filter(vis).map((e) => e.innerText.trim()),
    };
  });

const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('div, li, [role="status"]')]
      .filter((e) => {
        const c = getComputedStyle(e);
        return (c.position === 'fixed' && c.zIndex === '130') || e.hasAttribute('data-sonner-toast');
      })
      .map((e) => e.innerText.trim())
      .filter(Boolean),
  );

const browser = await chromium.launch();
try {
  const p =
    side === 'proto'
      ? await openProto(browser, width, { noNav: true, mutate, email })
      : await openApp(browser, width, email ?? 'sahib@shoomla.az', '/field-work');
  if (side === 'proto') await protoNav(p, width, 'Sahə işləri');
  else {
    await p.waitForTimeout(800);
    const clear = p.getByRole('button', { name: 'Təmizlə' });
    if (await clear.count()) await clear.first().click();
  }
  await p.waitForTimeout(800);
  const no = side === 'proto' ? (scen === 'planned' ? 'Sİ-207' : 'Sİ-203') : 'Sİ-016';
  const row = p.locator('tr', { hasText: no }).first();
  const tam = row.getByRole('button', { name: 'Tamamla' });
  show('role: Tamamla on row', await tam.count());
  if (!(await tam.count())) process.exit(0);
  await tam.click();
  await p.waitForTimeout(900);
  const card = side === 'proto' ? p.locator('.agri-modal-card').last() : p.getByRole('dialog');
  const box = card.getByRole('checkbox', { name: /Suya gübrə \/ dərman qatılıb/ });
  const tick = async () => {
    await box.click();
    await p.waitForTimeout(700);
  };
  show('A open', await snap(p));
  if (scen === 'role') process.exit(0);
  if (scen === 'sys') {
    show('S1 text', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card')].at(-1).innerText.split(/\n/).filter((l) => /Fertiqasiya|gübrə|Materialsız|anbar/.test(l))));
    await card.getByRole('button', { name: 'İşi tamamla' }).click();
    await p.waitForTimeout(900);
    show('S2 save toast', await toasts(p));
    process.exit(0);
  }
  if (scen === 'planned' || scen === 'needmat') {
    if (await box.count()) {
      await tick();
      show('I/J toggled', await snap(p));
      await tick();
      show('I/J toggled back', await snap(p));
    }
    process.exit(0);
  }
  if (scen === 'look') {
    await tick();
    show('B on', await snap(p));
    const used = card.getByPlaceholder('sərf');
    await used.first().fill('12');
    await p.waitForTimeout(900);
    show('C1 qty 12', await snap(p));
    await tick();
    show('C2 off after qty', await snap(p));
    await tick();
    show('C3 on again', await snap(p));
    // D: remove the line, no-material path, then off / on
    const x = side === 'proto'
      ? card.locator('button.agri-icbtn').filter({ has: p.locator('svg, i') }).last()
      : card.getByRole('button', { name: /sil|Remove|Sətri sil|Sərfi sil/i }).last();
    await x.click();
    await p.waitForTimeout(500);
    show('D1 line removed', await snap(p));
    await card.getByText('Materialsız tamamla').click();
    await p.waitForTimeout(300);
    await card.getByPlaceholder('Səbəb — məs. dərman sifarişlə birbaşa sahəyə gəlib').fill('abc');
    await p.waitForTimeout(300);
    show('D2 no-material abc', await snap(p));
    await tick();
    show('D3 off', await snap(p));
    await tick();
    show('D4 on again', await snap(p));
    await tick();
    show('D5 off', await snap(p));
    // E: keyboard
    await box.focus();
    await p.keyboard.press('Space');
    await p.waitForTimeout(600);
    show('E1 Space', { checked: await box.isChecked(), outline: await box.evaluate((e) => { const c = getComputedStyle(e); return `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} fv=${e.matches(':focus-visible')}`; }) });
    await p.keyboard.press('Space');
    await p.waitForTimeout(600);
    show('E2 Space again', await box.isChecked());
    // F: double click on the title text
    await card.locator('label').filter({ hasText: 'Suya gübrə' }).first().dblclick();
    await p.waitForTimeout(700);
    show('F double click title', { checked: await box.isChecked(), matBlock: (await snap(p)).matBlock });
    // G: hover
    await card.getByText('İşarələnsə material sərfi', { exact: false }).hover();
    show('G hover label', await snap(p).then((s) => s.lab?.css));
  }
  if (scen === 'save') {
    // H1: fert on, line empty, no reason, hours 4 → save
    await tick();
    const brief = async () => {
      const s = await snap(p);
      return s && { checked: s.checked, gate: s.gate, noMat: s.noMat, errors: s.errors, inputs: s.inputs.filter((i) => /sərf|Səbəb|material/.test(i)) };
    };
    await card.getByPlaceholder('məs. 250').fill('84');
    await card.getByPlaceholder('məs. 4').first().fill('4');
    await p.waitForTimeout(300);
    await card.getByRole('button', { name: 'İşi tamamla' }).click();
    await p.waitForTimeout(900);
    show('H1 save, fert on, no material', { snap: await brief(), toasts: await toasts(p) });
    await tick();
    show('H2 off after failed save', await brief());
    await tick();
    await card.getByPlaceholder('sərf').first().fill('12');
    await p.waitForTimeout(900);
    show('H3 on + 12', await brief());
    await card.getByRole('button', { name: 'İşi tamamla' }).click();
    await p.waitForTimeout(1500);
    show('H4 after save', { open: await brief(), toasts: await toasts(p) });
    const r2 = p.locator('tr', { hasText: no }).first();
    if (await r2.count()) show('H5 row', (await r2.innerText()).replace(/\s*\n\s*/g, ' | '));
  }
} finally {
  await browser.close();
}
