// Gate BG5 round 1, checker C: the prototype Tara tab with the owner data (Quba Bağı, Sahib). Segment buttons, «Tara
// sayımı» (edges, saves), the type form (new / edit, edges, opening save), the active toggle, the delete (used / unused),
// «harada nə qədər», the inter-farm block and its «Qaytar», the journal (counter, filters, the opening receipt), and
// «Say balansı köhnə qaldı» after a finance cancel of MS-049 (TA-013). Writes stay in this page's localStorage.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg5/C/proto.mjs [width] > <scratchpad>/proto-<width>.txt
import { openProto, protoNav } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { finTab } from '../../../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const full = width >= 960;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const modal = (p) =>
  p.evaluate(() => {
    const ovs = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.44)');
    const ov = ovs.sort((a, b) => Number(getComputedStyle(b).zIndex) - Number(getComputedStyle(a).zIndex))[0];
    if (!ov) return null;
    const card = ov.firstElementChild;
    const r = card.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    return {
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...card.querySelectorAll('input')].filter(vis).map((i) => `${i.type}=${i.value}|${i.placeholder}`),
      selects: [...card.querySelectorAll('select')].filter(vis).map((s) => `${s.options[s.selectedIndex]?.text} [${s.options.length}: ${[...s.options].slice(0, 12).map((o) => o.text).join(' / ')}]`),
      buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => { const c = getComputedStyle(b); const q = b.getBoundingClientRect(); return `${b.innerText.trim() || b.title} ${Math.round(q.width)}x${Math.round(q.height)} ${c.backgroundColor} ${c.cursor}`; }),
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const card = (p) => p.locator('div.agri-modal-card').last();
const fillP = async (p, placeholder, value) => {
  const el = card(p).locator(`input[placeholder^="${placeholder}"]`).first();
  await el.fill(value);
  await el.dispatchEvent('change');
  await wait(p, 250);
};
const diffLine = (p) => p.evaluate(() => {
  const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
  const all = [...c.querySelectorAll('div,span')].filter((e) => /^(Fərq|Faktı)/.test(e.innerText.trim())); const d = all.find((e) => !all.some((o) => o !== e && e.contains(o)));
  if (!d) return null;
  const s = getComputedStyle(d);
  return `${d.innerText.trim()} | ${s.backgroundColor} ${s.color}`;
});
const saveBtn = (p, name) => p.evaluate((name) => {
  const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
  const b = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === name);
  return b ? getComputedStyle(b).backgroundColor : null;
}, name);
const escOutside = async (p, tag) => {
  await p.keyboard.press('Escape');
  await wait(p);
  show(`${tag} open after Escape`, !!(await modal(p)));
  await p.mouse.click(4, 450);
  await wait(p);
  show(`${tag} open after outside click`, !!(await modal(p)));
};
const closeBy = async (p, name) => {
  await card(p).getByRole('button', { name: new RegExp(`^${name}$`) }).click();
  await wait(p);
};
const body = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const browser = await launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 800);
  show('overflow', await body(p));
  show('segment buttons', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(Sayım|Tara növü|Yeni tara qəbzi)$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${c.color} ${c.fontSize}/${c.fontWeight} pad ${c.padding}`; })));

  // `rest` skips the count and the type form sections (already measured) and starts at the edit.
  // `tail` starts at «harada nə qədər» (W), skipping C, T, E and D.
  const tail = process.argv[3] === 'tail';
  if (tail) {
    // nothing: jump to W below
  } else if (process.argv[3] !== 'rest') {
  // C. count
  await p.getByRole('button', { name: /^Sayım$/ }).click();
  await wait(p);
  show('C0 count open', await modal(p));
  await escOutside(p, 'C0');
  const sel = (i) => card(p).locator('select').nth(i);
  await sel(1).selectOption({ label: 'Bim' });
  await wait(p);
  for (const v of ['', '535', '535.004', '530', '540', '-1', '1.5', '0']) {
    await fillP(p, 'cari cəm', v);
    show(`C1 total «${v}»`, { diff: await diffLine(p), save: await saveBtn(p, 'Yadda saxla'), reasonShown: await card(p).locator('input[placeholder^="məs. sınıb"]').count() });
  }
  await fillP(p, 'cari cəm', '533');
  for (const r of ['', '   ', 'ab', ' ab ', 'abc']) {
    await fillP(p, 'məs. sınıb', r);
    show(`C2 reason «${r}»`, await saveBtn(p, 'Yadda saxla'));
  }
  show('C2 count with diff', await modal(p));
  await sel(0).selectOption({ label: 'Fermer dostu' });
  await wait(p);
  show('C3 party Fermer dostu', await modal(p));
  await sel(0).selectOption({ label: 'Quba Bağı' });
  await sel(1).selectOption({ label: 'Bim' });
  await fillP(p, 'cari cəm', '535');
  await card(p).getByRole('button', { name: /^Yadda saxla$/ }).click();
  await wait(p, 500);
  show('C4 save no diff toasts', await toasts(p));
  show('C4 open after', !!(await modal(p)));
  await p.waitForTimeout(3500);
  await p.getByRole('button', { name: /^Sayım$/ }).click();
  await wait(p);
  await sel(1).selectOption({ label: 'Bim' });
  await fillP(p, 'cari cəm', '533');
  await fillP(p, 'məs. sınıb', 'sınıb');
  await card(p).getByRole('button', { name: /^Yadda saxla$/ }).click();
  await wait(p, 600);
  show('C5 save diff toasts', await toasts(p));
  show('C5 journal first row', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')][0]?.innerText.replace(/\s+/g, ' ')));
  await p.waitForTimeout(3500);

  // T. type form
  await p.getByRole('button', { name: /^Tara növü$/ }).click();
  await wait(p);
  show('T0 new form', await modal(p));
  await escOutside(p, 'T0');
  for (const n of ['', '   ', 'a', ' a ', 'ab', 'Bim', 'BİM', 'bim', 'Bım', 'plastik yesik', 'Anker qutusu']) {
    await fillP(p, 'məs. Bim', n);
    const m = await modal(p);
    show(`T1 name «${n}»`, { save: await saveBtn(p, 'Yadda saxla'), lines: m.text.filter((t) => /artıq var|İnventar/.test(t)) });
  }
  await fillP(p, 'məs. Bim', 'Yeni gate yeşiyi');
  for (const [lbl, ph, vals] of [['life', '5', ['0', '-1', '60', '1.5', '']], ['price', 'istəyə bağlı', ['-2', '0', '2.5']], ['init', 'bu bağda', ['-3', '5', '1.5']]]) {
    for (const v of vals) {
      await fillP(p, ph, v);
      const m = await modal(p);
      show(`T2 ${lbl} «${v}»`, { save: await saveBtn(p, 'Yadda saxla'), amber: m.text.filter((t) => /qiymət yazın/.test(t)) });
    }
  }
  await fillP(p, 'istəyə bağlı', '2');
  await fillP(p, 'bu bağda', '5');
  await fillP(p, '5', '');
  show('T3 before save', await modal(p));
  await card(p).getByRole('button', { name: /^Yadda saxla$/ }).click();
  await wait(p, 600);
  show('T3 save toasts', await toasts(p));
  show('T3 type rows', await p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim())));
  const opening = await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].map((e) => e.innerText.replace(/\s+/g, ' ')).find((t) => /Yeni gate/.test(t)));
  show('T3 journal opening row', opening);
  if (opening) {
    await p.locator('tr.agri-row').filter({ hasText: 'Yeni gate yeşiyi' }).first().click();
    await wait(p);
    show('T3 opening detail', await modal(p));
    await closeBy(p, 'Bağla');
  }
  // journal kind filter «Sayım» includes the opening receipt?
  const kindSel = p.locator('select').filter({ has: p.locator('option', { hasText: 'Növ — hamısı' }) }).last();
  show('J kind options', await kindSel.locator('option').allInnerTexts());
  await kindSel.selectOption({ label: 'Sayım' });
  await wait(p, 500);
  show('J kind Sayım rows', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 70))));
  await kindSel.selectOption({ index: 0 });
  await wait(p, 300);
  await p.waitForTimeout(3000);
  } else {
    // the new type the edit / toggle steps use
    await p.getByRole('button', { name: /^Tara növü$/ }).click();
    await wait(p);
    await fillP(p, 'məs. Bim', 'Yeni gate yeşiyi');
    await fillP(p, 'istəyə bağlı', '2');
    await fillP(p, 'bu bağda', '5');
    await card(p).getByRole('button', { name: /^Yadda saxla$/ }).click();
    await wait(p, 3500);
  }

  // E. edit + toggle
  const rowBtn = (name, title) => ({
    click: async () => {
      await p.evaluate(([name, title]) => {
        document.querySelectorAll('[data-pwb]').forEach((e) => e.removeAttribute('data-pwb'));
        const b = [...document.querySelectorAll(`button[title="${title}"]`)].find((x) => {
          let el = x.parentElement;
          while (el && !el.innerText.trim().startsWith(name)) el = el.parentElement;
          return el && el.querySelectorAll(`button[title="${title}"]`).length === 1;
        });
        b?.setAttribute('data-pwb', '1');
      }, [name, title]);
      await p.locator('[data-pwb="1"]').click();
    },
  });
  if (!tail) {
  await rowBtn('Plastik yeşik', 'Redaktə').click();
  await wait(p);
  show('E1 edit Plastik yeşik', await modal(p));
  await fillP(p, 'məs. Bim', 'plastik YEŞİK');
  show('E1 case-only rename save', await saveBtn(p, 'Yadda saxla'));
  await closeBy(p, 'İmtina');
  await rowBtn('Yeni gate yeşiyi', 'Redaktə').click();
  await wait(p);
  show('E2 edit the new type (has its opening receipt)', (await modal(p)).inputs);
  await closeBy(p, 'İmtina');
  show('E3 buttons near Yeni gate', await p.evaluate(() => {
    const row = [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].find((e) => e.innerText.trim().startsWith('Yeni gate'));
    const b = [...(row?.querySelectorAll('button') ?? [])];
    b.find((x) => x.innerText.trim() === 'Aktiv')?.setAttribute('data-pwt', '1');
    return b.map((x) => `${x.innerText.trim()}|${x.title}`);
  }));
  await p.locator('[data-pwt="1"]').click();
  await wait(p, 400);
  show('E3 toggle off toasts', await toasts(p));
  show('E3 row', await p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].filter((e) => e.innerText.trim().startsWith('Yeni gate')).map((e) => `${e.innerText.replace(/\s+/g, ' ')} | opacity ${getComputedStyle(e).opacity}`)));
  await p.getByRole('button', { name: /^Sayım$/ }).click();
  await wait(p);
  show('E3 count type options after off', (await modal(p))?.selects);
  await closeBy(p, 'İmtina');
  await p.waitForTimeout(3000);

  // D. delete
  await rowBtn('Plastik yeşik', 'Sil (yalnız qəbzsiz növ)').click();
  await wait(p, 400);
  show('D1 used toasts', await toasts(p));
  show('D1 modal', !!(await modal(p)));
  await rowBtn('dwadsaw', 'Sil (yalnız qəbzsiz növ)').click();
  await wait(p);
  show('D2 modal', await modal(p));
  await escOutside(p, 'D2');
  await closeBy(p, 'Sil');
  await wait(p, 400);
  show('D2 toasts', await toasts(p));
  }

  // W. harada, inter-farm
  await p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].find((e) => e.innerText.trim().startsWith('Plastik yeşik'))?.click());
  await wait(p);
  show('W1 harada', await modal(p));
  await closeBy(p, 'Bağla');
  show('B1 places (order)', await p.evaluate(() => [...document.querySelectorAll('div[title="Klik — ətraflı"]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim())));
  await p.evaluate(() => [...document.querySelectorAll('div[title="Klik — ətraflı"]')].find((e) => e.innerText.trim().startsWith('Quba Bağı'))?.click());
  await wait(p);
  show('B2 Quba store detail (item order)', await modal(p));
  await closeBy(p, 'Bağla');
  show('K1 inter-farm', await p.evaluate(() => {
    const h = [...document.querySelectorAll('div')].find((e) => e.innerText.trim() === 'Bağlararası köçürmə');
    const cardEl = h?.closest('div[style*="border-radius:14px"]') ?? h?.parentElement?.parentElement?.parentElement;
    if (!cardEl) return null;
    const r = cardEl.getBoundingClientRect();
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: cardEl.innerText.split('\n').map((t) => t.trim()).filter(Boolean) };
  }));
  const qaytar = p.getByRole('button', { name: /^Qaytar$/ }).first();
  if (await qaytar.count()) {
    await qaytar.click();
    await wait(p);
    show('K3 Qaytar form', await modal(p));
    await closeBy(p, 'İmtina');
  }
  show('J counter', await p.evaluate(() => [...document.querySelectorAll('div,span')].map((e) => e.innerText.trim()).find((t) => /^\d+ \/ \d+ qəbz$/.test(t))));
  show('J more', await p.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.innerText.trim()).find((t) => /^Daha çox/.test(t)) ?? null));

  // S. stale card
  await protoNav(p, width, 'Maliyyə');
  await wait(p, 500);
  await finTab(p, 'Məsrəf');
  await p.locator('input[placeholder^="axtar: tərəf"]').fill('MS-049');
  await wait(p, 700);
  await p.evaluate(() => { const row = [...document.querySelectorAll('tr')].find((e) => /MS-049/.test(e.innerText)); row?.setAttribute('data-pwrow', '1'); });
  const cancelBtn = p.locator('[data-pwrow="1"] button[title="Ləğv et"]');
  show('S0 cancel buttons', await cancelBtn.count());
  if (await cancelBtn.count()) {
    await cancelBtn.first().click();
    await wait(p);
    await card(p).locator('textarea').fill('test ləğv');
    await card(p).locator('textarea').dispatchEvent('change');
    await wait(p);
    await card(p).getByRole('button').last().click();
    await wait(p, 900);
    show('S1 toasts', await toasts(p));
    show('S1 stale card', await modal(p));
    if (await modal(p)) {
      await escOutside(p, 'S1');
      await card(p).getByRole('button', { name: /Sayıma keç/ }).click();
      await wait(p, 900);
      show('S2 after Sayıma keç', await modal(p));
    }
  }
  show('overflow end', await body(p));
  void full;
} finally {
  await browser.close();
}
