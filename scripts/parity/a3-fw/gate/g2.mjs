// Gate FW-07 round 2: re-checks of the round 1 findings, prototype or app.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate/g2.mjs [proto|app] [width] [scenario]
// Scenarios:
//   tick    the first tick of an irrigation line planned without fertigation: which batch the seeded line takes, then
//           off / on again (proto Sİ-203, app Sİ-016); also lists the batch options in order.
//   sys     (proto only) the system task «Fertiqasiya» planned without fertigation: seeded line, save with 12 → journal
//           row (Sİ-203 retyped). The app side of sys / legacy / an inventory batch first is fw07r2.probe.tsx (the live
//           mock has no such line and its f1 FIFO starts with an agrochemical batch).
//   sysfert (proto only) the same with the plan flag on (Sİ-207 retyped).
//   legacy  (proto only) the legacy «Fertiqasiya (suvarma+dərman)» planned without fertigation (Sİ-203 retyped).
const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const scen = process.argv[4] ?? 'tick';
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
  if (scen === 'sys') u.fwList[0].type = 'Fertiqasiya';
  if (scen === 'sysfert') u.fwList[1].type = 'Fertiqasiya';
  if (scen === 'legacy') u.fwList[0].type = 'Fertiqasiya (suvarma+dərman)';
};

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

/** The material lines: the chosen batch label of each line, the gate text, the no-material choice, the checkbox. */
const lines = (p) =>
  p.evaluate((isApp) => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card = isApp
      ? document.querySelector('[role="dialog"]')
      : [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!card) return null;
    const txt = card.innerText;
    const box = [...card.querySelectorAll('input[type="checkbox"]')].find((i) =>
      /fertiqasiya/.test(i.closest('label')?.innerText ?? ''),
    );
    const qty = [...card.querySelectorAll('input')].filter((i) => vis(i) && i.placeholder === 'sərf');
    const picks = isApp
      ? [...card.querySelectorAll('input[role="combobox"]')].filter(vis).map((i) => i.value)
      : (() => {
          // The prototype picker (mkSel) shows the chosen batch label as text inside the material block.
          const head = [...card.querySelectorAll('div')].find((e) => /^MATERİAL SƏRFİ — BİRBAŞA ANBARDAN$/.test(e.innerText.trim()));
          const block = head?.parentElement;
          return block
            ? [...block.querySelectorAll('input, select, button')]
                .map((e) => (e.value || e.innerText || '').trim())
                .filter((v) => / — /.test(v))
                .map((v) => v.slice(0, 90))
            : [];
        })();
    return {
      checkbox: box ? box.checked : 'none',
      matBlock: /MATERİAL SƏRFİ — BİRBAŞA ANBARDAN/i.test(txt),
      qtyInputs: qty.length,
      picks,
      gate: (txt.match(/[^\n]*(material tələb edən işdir|suya qatılan gübrə)[^\n]*/) ?? [null])[0],
      noMat: /Materialsız tamamla/.test(txt),
      noStock: (txt.match(/[^\n]*anbarında[^\n]*yoxdur[^\n]*/) ?? [null])[0],
      dose: /DOZA YOXLAMASI/.test(txt),
      fertNote: /Fertiqasiya — çən yoxdur/.test(txt),
      matText: (txt.split(/MATERİAL SƏRFİ — BİRBAŞA ANBARDAN/i)[1] ?? '').replace(/\s*\n\s*/g, ' | ').slice(0, 420),
    };
  }, side === 'app');

/** Opens the first material picker and lists its options in order (app combobox / prototype mkSel). */
const options = async (p, card) => {
  if (side === 'app') {
    const pick = card.getByRole('combobox', { name: /Material/i }).first();
    if (!(await pick.count())) return null;
    await pick.click();
    await p.waitForTimeout(400);
    const out = await p.evaluate(() =>
      [...document.querySelectorAll('[role="option"]')].map((o) => o.innerText.trim().replace(/\s*\n\s*/g, ' ').slice(0, 80)),
    );
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    return out;
  }
  return p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card = [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    const sel = card.querySelector('select');
    return sel ? [...sel.options].map((o) => o.text.slice(0, 80)) : null;
  });
};

const browser = await chromium.launch();
try {
  const p =
    side === 'proto'
      ? await openProto(browser, width, { noNav: true, mutate })
      : await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  if (side === 'proto') await protoNav(p, width, 'Sahə işləri');
  else {
    await p.waitForTimeout(800);
    const clear = p.getByRole('button', { name: 'Təmizlə' });
    if (await clear.count()) await clear.first().click();
  }
  await p.waitForTimeout(800);

  if (side === 'app' && scen !== 'tick') throw new Error('app side: tick only (see fw07r2.probe.tsx)');
  const no = side === 'proto' ? (scen === 'sysfert' ? 'Sİ-207' : 'Sİ-203') : 'Sİ-016';
  const row = p.locator('tr', { hasText: no }).first();
  await row.getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(1200);
  const card = side === 'proto' ? p.locator('.agri-modal-card').last() : p.getByRole('dialog');
  show('A open', await lines(p));
  show('A options', await options(p, card));
  const box = card.getByRole('checkbox', { name: /Suya gübrə \/ dərman qatılıb/ });
  if (scen === 'tick') {
    await box.click();
    await p.waitForTimeout(1200);
    show('B first tick', await lines(p));
    await box.click();
    await p.waitForTimeout(600);
    await box.click();
    await p.waitForTimeout(1200);
    show('C off, on again', await lines(p));
  }
  if (scen === 'sys' || scen === 'sysfert') {
    const add = card.getByRole('button', { name: /sərf əlavə|Sərf əlavə|material əlavə|Material əlavə/i });
    show('S add button', await add.count());
    if (!(await lines(p)).qtyInputs && (await add.count())) {
      await add.first().click();
      await p.waitForTimeout(800);
      show('S after add', await lines(p));
    }
    await card.getByPlaceholder('sərf').first().fill('12');
    const hours = side === 'proto' ? card.getByPlaceholder('məs. 4').first() : card.getByLabel(/Neçə saat|saat/i).first();
    await hours.fill('4');
    if (side === 'proto') await card.getByPlaceholder('məs. 250').fill('84');
    else {
      const actual = card.getByLabel(/Faktiki/i).first();
      if (await actual.count()) await actual.fill('84');
    }
    await p.waitForTimeout(900);
    await card.getByRole('button', { name: 'İşi tamamla' }).click();
    await p.waitForTimeout(1800);
    show('S save', { open: await lines(p), toasts: await toasts(p) });
    const r2 = p.locator('tr', { hasText: no }).first();
    if (await r2.count()) show('S row', (await r2.innerText()).replace(/\s*\n\s*/g, ' | '));
  }
  if (scen === 'legacy') {
    show('L checkbox', await box.isChecked().catch(() => 'none'));
  }
} finally {
  await browser.close();
}
