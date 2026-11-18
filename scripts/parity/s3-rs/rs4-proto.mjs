// Group RS slice RS4 (Registry «Tənzimləmələr», `registryTab==='config'`), prototype side, owner data (Sahib, Quba Bağı
// unless named). Parts: layout (sections, rows, labels, descriptions, controls, placeholders, default hints, styles and
// geometry), inputs (number rows: '', 0, -3, abc, 12.5, 1,5, same value again, focus + Tab, ✓ vs blur, Enter, Escape,
// reload after an empty value), terms (level names: chips, free text, empty → base, effect on another page), pct (dose /
// norm per orchard, «Bütün bağlar» write-all), seg (pay period, pay day, below-norm window, Xəbərdarlıqlar chip), month
// (salary start month: text, input, confirm modal, write), storage («Brauzer yaddaşı» with a seeded test key), roles
// (Mühasib read-only; a non-Sahib Reyestr writer made through the prototype's own role and user forms), allfarms.
// Writes happen only inside the throw-away browser context (seeded from SHOOMLA_OWNER_DATA, the file is never touched).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rs/rs4-proto.mjs [width=1280] [part=all]
import {
  chromium, openAs, regTab, farm, topModal, clickBtn, toasts, stored, lastAudit, show, wait, styleOf, nav, fillOv,
  selectOv, markOv,
} from './rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();

async function openCfg(email = 'sahib@agroshefa.az') {
  const p = await openAs(browser, width, email);
  await regTab(p, width, 'config');
  return p;
}

/** Every section card and row: title, label, description, control kind with value / placeholder, hints, styles. */
const layout = (p) => p.evaluate(() => {
  const st = (e, ks) => { if (!e) return null; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` }; for (const k of ks) o[k] = c[k]; return o; };
  const main = document.querySelector('main');
  const head = [...main.querySelectorAll('div')].find((d) => getComputedStyle(d).fontSize === '22px');
  const cards = [...main.querySelectorAll('div')].filter((d) => d.style.borderRadius === '14px' && d.style.overflow === 'hidden' && d.getBoundingClientRect().width > 0);
  return {
    title: head?.innerText, sub: head?.nextElementSibling?.innerText,
    headerButtons: [...main.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().y < 160 && b.getBoundingClientRect().width > 0).map((b) => b.innerText.trim()),
    banners: [...main.querySelectorAll('div')].filter((d) => /yalnız baxış|Rolunuz/.test(d.innerText) && d.children.length < 4 && d.getBoundingClientRect().width > 0).map((d) => d.innerText.trim()).slice(0, 2),
    hScroll: document.documentElement.scrollWidth > window.innerWidth,
    cards: cards.map((c) => {
      const hd = c.firstElementChild;
      const rows = [...c.children].slice(1);
      return {
        id: c.id, card: st(c, ['borderTopColor', 'borderRadius', 'backgroundColor']),
        head: { text: hd.innerText.trim(), ...st(hd, ['padding', 'borderBottomColor', 'gap']), icon: hd.querySelector('svg, i')?.getAttribute('data-lucide') ?? hd.querySelector('svg')?.getAttribute('class'), title: st(hd.querySelector('span'), ['fontSize', 'fontWeight', 'color']) },
        rows: rows.map((r) => {
          const [txt, ctl] = r.children;
          const lab = txt?.children[0]; const desc = txt?.children[1];
          const inputs = [...(ctl?.querySelectorAll('input') ?? [])].map((i) => `${i.type}=«${i.value}»|ph=«${i.placeholder}»|${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}|${getComputedStyle(i).fontSize}|${getComputedStyle(i).borderTopColor}|r${getComputedStyle(i).borderRadius}|${getComputedStyle(i).padding}|cls=${i.className}`);
          const buttons = [...(ctl?.querySelectorAll('button') ?? [])].map((b) => `${b.innerText.trim() || b.title}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).color}|${getComputedStyle(b).cursor}|${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}|${getComputedStyle(b).fontSize}/${getComputedStyle(b).fontWeight}|${getComputedStyle(b).padding}`);
          const hint = ctl?.lastElementChild; const spans = [...(ctl?.querySelectorAll('span') ?? [])].map((s) => s.innerText.trim()).filter(Boolean);
          return {
            row: st(r, ['padding', 'borderBottomColor', 'gap', 'flexWrap']),
            label: lab?.innerText, labelSt: st(lab, ['fontSize', 'fontWeight', 'color']),
            desc: desc?.innerText, descSt: st(desc, ['fontSize', 'color', 'lineHeight', 'maxWidth', 'marginTop']),
            ctlBox: st(ctl, ['minWidth', 'maxWidth']), inputs, buttons, spans,
            hint: hint ? { text: hint.innerText.trim(), st: st(hint.querySelector('span'), ['fontSize', 'fontWeight', 'color']) } : null,
          };
        }),
      };
    }),
  };
});

/** A settings row's elements by its label. */
const rowOf = (label) => (p) => p.evaluate((label) => {
  const r = [...document.querySelectorAll('main div')].find((d) => d.style.padding === '14px 20px' && d.children[0]?.children[0]?.innerText.trim() === label);
  if (!r) return null;
  return { text: r.innerText.split('\n').map((t) => t.trim()).filter(Boolean), inputs: [...r.querySelectorAll('input')].map((i) => i.value), ok: [...r.querySelectorAll('button[title="Yadda saxla"]')].length, active: [...r.querySelectorAll('button')].filter((b) => getComputedStyle(b).backgroundColor === 'rgb(22, 163, 74)').map((b) => b.innerText.trim() || b.title) };
}, label);
/** The row's n-th input as a locator: the row (padding 14px 20px, first text = label) is tagged, then located. */
const ROWS = ['Kvartal başlanğıc nöqtəsi', 'Cərgə arası məsafə (m)', '2-ci səviyyənin adı', '3-cü səviyyənin adı',
  'Doza kənarlaşma həddi (±%)', 'Norma kənarlaşma həddi (%)', 'İşçi ödəniş dövrü', 'Maaş uçotunun başlanğıc ayı',
  'Ödəniş günü (həftəlik dövrdə)', 'İcarə bitmə xəbərdarlığı (gün)', 'Kənar tara xəbərdarlığı (gün)',
  'Yanacaq sayım toleransı (%)', 'Saxlama lotu xəbərdarlığı (gün) — DEFAULT', 'Norma-altı siqnal pəncərəsi'];
const inputOf = (p, label, n = 0) => {
  const h = { _p: p, _sel: `main div[data-rs4-row="${ROWS.indexOf(label)}"] input >> nth=${n}` };
  const call = (m) => async (...a) => (await L(h))[m](...a);
  return { fill: call('fill'), blur: call('blur'), inputValue: call('inputValue'), getAttribute: call('getAttribute'), focus: call('focus'), press: call('press') };
};
/** Tag the rows (they re-render on every state change, so tag before each use). */
const tagRows = (p) => p.evaluate((rows) => {
  for (const d of document.querySelectorAll('main div')) {
    if (d.style.padding !== '14px 20px') continue;
    const t = d.children[0]?.children[0]?.innerText.trim();
    const i = rows.indexOf(t);
    if (i >= 0) d.setAttribute('data-rs4-row', String(i));
  }
}, ROWS);
const L = async (h) => { await tagRows(h._p); return h._p.locator(h._sel); };
const chip = (p, label, text) => p.evaluate(({ label, text }) => {
  const r = [...document.querySelectorAll('main div')].find((d) => d.style.padding === '14px 20px' && d.children[0]?.children[0]?.innerText.trim() === label);
  const b = [...(r?.querySelectorAll('button') ?? [])].find((x) => x.innerText.trim() === text);
  b?.click();
  return !!b;
}, { label, text });
const auditN = async (p) => ((await stored(p, 'userAudit')) || []).length;

async function relog(p, email = 'sahib@agroshefa.az') {
  if (await p.locator('input').first().isVisible().catch(() => false) && await p.getByRole('button', { name: 'Daxil ol' }).count()) {
    await p.locator('input').first().fill(email);
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await wait(p, 1500);
  }
}

try {
  if (on('layout')) {
    const p = await openCfg();
    show('LAY Quba Bağı', await layout(p));
    await farm(p, 'Şamaxı Bağı');
    show('LAY Şamaxı Bağı month row', await rowOf('Maaş uçotunun başlanğıc ayı')(p));
    await p.context().close();
  }

  if (on('inputs')) {
    const p = await openCfg();
    const label = 'İcarə bitmə xəbərdarlığı (gün)';
    const inp = inputOf(p, label);
    for (const v of ['', '0', '-3', 'abc', '12.5', '1,5', '180', '180']) {
      const n0 = await auditN(p);
      await inp.fill(v);
      await wait(p, 250);
      const dirty = (await rowOf(label)(p)).ok;
      await inp.blur();
      await wait(p, 450);
      show(`IN lease «${v}»`, { okWhileDirty: dirty, okAfter: (await rowOf(label)(p)).ok, toast: await toasts(p), audits: (await auditN(p)) - n0, audit: (await lastAudit(p))[0], stored: await stored(p, 'cfgLeaseDays'), shown: await inp.inputValue(), ph: await inp.getAttribute('placeholder') });
      await wait(p, 2600);
    }
    // Focus + Tab without typing (twice: the second leaves the next field too).
    for (const k of [1, 2]) {
      const n0 = await auditN(p);
      await inp.focus();
      await p.keyboard.press('Tab');
      await wait(p, 300);
      if (k === 2) { await p.keyboard.press('Tab'); await wait(p, 300); }
      show(`IN focus+Tab ×${k}`, { audits: (await auditN(p)) - n0, audit: await lastAudit(p, 2), toast: await toasts(p) });
      await wait(p, 2600);
    }
    // Enter and Escape while dirty.
    await inp.fill('190');
    await wait(p, 200);
    await inp.press('Enter');
    await wait(p, 300);
    show('IN Enter while dirty', { ok: (await rowOf(label)(p)).ok, toast: await toasts(p), value: await inp.inputValue() });
    await inp.press('Escape');
    await wait(p, 300);
    show('IN Escape while dirty', { ok: (await rowOf(label)(p)).ok, value: await inp.inputValue(), stored: await stored(p, 'cfgLeaseDays') });
    // ✓ click: one audit (the click blurs first).
    const n1 = await auditN(p);
    await p.locator('main button[title="Yadda saxla"]:visible').first().click();
    await wait(p, 450);
    show('IN ✓ click', { audits: (await auditN(p)) - n1, audit: await lastAudit(p, 2), ok: (await rowOf(label)(p)).ok, stored: await stored(p, 'cfgLeaseDays') });
    await inp.fill('191');
    await wait(p, 200);
    show('IN ✓ button style', await styleOf(p.locator('main button[title="Yadda saxla"]:visible').first(), ['width', 'height', 'backgroundColor', 'borderRadius']));
    await inp.blur();
    await wait(p, 2800);
    // The other number rows: '' then 'abc', stored values.
    const rows = [['Kvartal başlanğıc nöqtəsi', 'cfgStartPoint'], ['Cərgə arası məsafə (m)', 'cfgRowSpace'], ['Kənar tara xəbərdarlığı (gün)', 'cfgTaraDays'], ['Yanacaq sayım toleransı (%)', 'cfgFuelTol'], ['Saxlama lotu xəbərdarlığı (gün) — DEFAULT', 'cfgLotDays']];
    for (const [lb, key] of rows) {
      const i2 = inputOf(p, lb);
      for (const v of ['', 'abc']) {
        await i2.fill(v);
        await wait(p, 200);
        await i2.blur();
        await wait(p, 400);
        show(`IN ${key} «${v}»`, { audit: (await lastAudit(p))[0], stored: await stored(p, key), shown: await i2.inputValue(), ph: await i2.getAttribute('placeholder') });
      }
    }
    // Empty values, then reload (same tab: the seed is not re-applied), read the fields again.
    for (const [lb] of [['İcarə bitmə xəbərdarlığı (gün)'], ...rows]) { const i3 = inputOf(p, lb); await i3.fill(''); await wait(p, 150); await i3.blur(); await wait(p, 300); }
    show('IN stored before reload', Object.fromEntries(await Promise.all(['cfgLeaseDays', 'cfgStartPoint', 'cfgRowSpace', 'cfgTaraDays', 'cfgFuelTol', 'cfgLotDays'].map(async (k) => [k, await stored(p, k) ?? '(absent)']))));
    await p.reload();
    await wait(p, 1500);
    await relog(p);
    await nav(p, width, 'Reyestr');
    await regTab(p, width, 'config');
    show('IN after reload', await Promise.all(['İcarə bitmə xəbərdarlığı (gün)', ...rows.map((r) => r[0])].map(async (lb) => `${lb}=«${await inputOf(p, lb).inputValue()}»`)));
    await p.context().close();
  }

  if (on('terms')) {
    const p = await openCfg();
    const l2 = 'Bağlar & Torpaq'; void l2;
    show('TE before', await rowOf('2-ci səviyyənin adı')(p));
    await chip(p, '2-ci səviyyənin adı', 'Parsel');
    await wait(p, 400);
    show('TE chip Parsel', { row: await rowOf('2-ci səviyyənin adı')(p), toast: await toasts(p), stored: await stored(p, 'terminology'), audit: (await lastAudit(p))[0] });
    await chip(p, '2-ci səviyyənin adı', 'Parsel');
    await wait(p, 400);
    show('TE chip Parsel again', { toast: await toasts(p), audit: (await lastAudit(p))[0] });
    await nav(p, width, 'Bağlar & Torpaq');
    show('TE land page with Parsel', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').filter((t) => /arsel|vartal/i.test(t)).slice(0, 6)));
    await nav(p, width, 'Reyestr');
    await regTab(p, width, 'config');
    const i2 = inputOf(p, '2-ci səviyyənin adı');
    await i2.fill('Sahə');
    await wait(p, 300);
    show('TE typed «Sahə» (not saved yet)', { row: await rowOf('2-ci səviyyənin adı')(p), sectionTitles: await p.evaluate(() => [...document.querySelectorAll('main span')].map((s) => s.innerText).filter((t) => /Sahə|Kvartal|Parsel/.test(t)).slice(0, 4)) });
    await i2.blur();
    await wait(p, 400);
    show('TE blur «Sahə»', { toast: await toasts(p), stored: await stored(p, 'terminology'), audit: (await lastAudit(p))[0] });
    await i2.fill('   ');
    await wait(p, 200);
    await i2.blur();
    await wait(p, 400);
    show('TE blur blank → base', { value: await i2.inputValue(), stored: await stored(p, 'terminology'), toast: await toasts(p) });
    const i3 = inputOf(p, '3-cü səviyyənin adı');
    await chip(p, '3-cü səviyyənin adı', 'Blok');
    await wait(p, 400);
    show('TE l3 chip Blok', { row: await rowOf('3-cü səviyyənin adı')(p), stored: await stored(p, 'terminology') });
    await i3.fill('');
    await wait(p, 200);
    await p.locator('main button[title="Yadda saxla"]:visible').first().click();
    await wait(p, 400);
    show('TE l3 empty + ✓', { value: await i3.inputValue(), stored: await stored(p, 'terminology'), toast: await toasts(p) });
    await farm(p, 'Şamaxı Bağı');
    show('TE Şamaxı Bağı l2 row (one terminology for every orchard?)', await rowOf('2-ci səviyyənin adı')(p));
    await p.context().close();
  }

  if (on('pct')) {
    const p = await openCfg();
    const lb = 'Doza kənarlaşma həddi (±%)';
    show('PCT Quba before', { dose: await inputOf(p, lb).inputValue(), norm: await inputOf(p, 'Norma kənarlaşma həddi (%)').inputValue(), F: await stored(p, 'cfgDozaPctF') });
    for (const v of ['15', '', 'abc', '0', '-5']) {
      await inputOf(p, lb).fill(v);
      await wait(p, 200);
      await inputOf(p, lb).blur();
      await wait(p, 400);
      show(`PCT Quba dose «${v}»`, { shown: await inputOf(p, lb).inputValue(), F: await stored(p, 'cfgDozaPctF'), audit: (await lastAudit(p))[0], toast: await toasts(p) });
    }
    await inputOf(p, lb).fill('15');
    await wait(p, 200);
    await inputOf(p, lb).blur();
    await wait(p, 400);
    await farm(p, 'Şamaxı Bağı');
    show('PCT Şamaxı dose', await inputOf(p, lb).inputValue());
    await farm(p, 'Bütün bağlar');
    show('PCT all-farms dose shown', await inputOf(p, lb).inputValue());
    await inputOf(p, lb).fill('25');
    await wait(p, 200);
    await inputOf(p, lb).blur();
    await wait(p, 400);
    show('PCT all-farms dose «25»', { F: await stored(p, 'cfgDozaPctF'), audit: (await lastAudit(p))[0] });
    await farm(p, 'Quba Bağı');
    show('PCT Quba after all-farms write', await inputOf(p, lb).inputValue());
    await p.context().close();
  }

  if (on('seg')) {
    const p = await openCfg();
    for (const [lb, opt, key] of [['İşçi ödəniş dövrü', '2 həftəlik', 'cfgPayPeriod'], ['İşçi ödəniş dövrü', '2 həftəlik', 'cfgPayPeriod'], ['Ödəniş günü (həftəlik dövrdə)', 'B.', 'cfgPayDay'], ['Ödəniş günü (həftəlik dövrdə)', 'B.', 'cfgPayDay'], ['Norma-altı siqnal pəncərəsi', 'Son 7 gün', 'cfgNaPeriod'], ['Norma-altı siqnal pəncərəsi', 'Son 7 gün', 'cfgNaPeriod']]) {
      const n0 = await auditN(p);
      await chip(p, lb, opt);
      await wait(p, 450);
      show(`SEG ${lb} → ${opt}`, { row: (await rowOf(lb)(p))?.active, toast: await toasts(p), audits: (await auditN(p)) - n0, audit: (await lastAudit(p))[0], stored: await stored(p, key) });
      await wait(p, 2700);
    }
    show('SEG pay day chips', await p.evaluate(() => { const r = [...document.querySelectorAll('main div')].find((d) => d.style.padding === '14px 20px' && d.children[0]?.children[0]?.innerText.trim() === 'Ödəniş günü (həftəlik dövrdə)'); return [...r.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim()}|${c.backgroundColor}|${c.color}|${c.padding}|${c.fontSize}/${c.fontWeight}|${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`; }); }));
    // The Xəbərdarlıqlar page window chips follow the same key.
    if (await nav(p, width, 'Xəbərdarlıqlar')) show('SEG alerts page chips', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => /^(Bu gün|Son 7 gün|Son 30 gün|Hamısı)$/.test(b.innerText.trim())).map((b) => `${b.innerText.trim()}|${getComputedStyle(b).backgroundColor}`)));
    // Reload: pay day 0 survives?
    await p.reload();
    await wait(p, 1500);
    await relog(p);
    await nav(p, width, 'Reyestr');
    await regTab(p, width, 'config');
    show('SEG after reload', { period: (await rowOf('İşçi ödəniş dövrü')(p))?.active, day: (await rowOf('Ödəniş günü (həftəlik dövrdə)')(p))?.active, na: (await rowOf('Norma-altı siqnal pəncərəsi')(p))?.active });
    await p.context().close();
  }

  if (on('month')) {
    const p = await openCfg();
    const mlb = 'Maaş uçotunun başlanğıc ayı';
    show('MO Quba Bağı', await rowOf(mlb)(p));
    await farm(p, 'Bütün bağlar');
    show('MO Bütün bağlar', await rowOf(mlb)(p));
    await farm(p, 'Şamaxı Bağı');
    const mi = p.locator('main input[type="month"]');
    const ok = p.locator('main button', { hasText: 'Təsdiqlə…' });
    show('MO Şamaxı row', { row: await rowOf(mlb)(p), input: await styleOf(mi, ['width', 'height', 'borderRadius', 'fontSize', 'borderTopColor']), btn: await styleOf(ok, ['backgroundColor', 'cursor', 'color', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'minHeight']) });
    await ok.click();
    await wait(p, 300);
    show('MO empty click → modal', await topModal(p));
    await mi.fill('2026-08');
    await wait(p, 300);
    show('MO «2026-08» button', await styleOf(ok, ['backgroundColor', 'cursor']));
    await ok.click();
    await wait(p, 400);
    show('MO confirm modal', await topModal(p));
    show('MO modal texts', await p.evaluate(() => { const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '90').at(-1); return ov ? [...ov.querySelectorAll('div, button')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => { const c = getComputedStyle(e); return `${e.innerText.trim().slice(0, 40)}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.lineHeight}|${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`; }) : null; }));
    await p.keyboard.press('Escape');
    await wait(p, 250);
    show('MO after Escape open', Boolean(await topModal(p)));
    await p.mouse.click(5, 300);
    await wait(p, 250);
    show('MO after outside click open', Boolean(await topModal(p)));
    await clickBtn(p, 'Geri');
    await wait(p, 300);
    show('MO after Geri', { open: Boolean(await topModal(p)), draft: await mi.inputValue(), stored: await stored(p, 'userSalStart') });
    await ok.click();
    await wait(p, 400);
    await clickBtn(p, 'Təsdiq edirəm');
    await wait(p, 500);
    show('MO confirmed', { open: Boolean(await topModal(p)), toast: await toasts(p), audit: (await lastAudit(p))[0], stored: await stored(p, 'userSalStart'), row: await rowOf(mlb)(p) });
    // Past and far-future months on another orchard (not confirmed).
    await farm(p, 'QA-Bağ');
    for (const v of ['2019-01', '2099-12']) {
      await mi.fill(v);
      await wait(p, 250);
      await ok.click();
      await wait(p, 350);
      show(`MO QA-Bağ «${v}»`, (await topModal(p))?.text);
      await clickBtn(p, 'Geri');
      await wait(p, 250);
    }
    // Draft kept across an orchard switch?
    await farm(p, 'Test');
    show('MO Test draft after switch', await p.locator('main input[type="month"]').inputValue().catch(() => '(none)'));
    await p.context().close();
  }

  if (on('storage')) {
    const p = await openCfg();
    const card = () => p.evaluate(() => { const t = [...document.querySelectorAll('main span')].find((s) => s.innerText.trim() === 'Brauzer yaddaşı'); const c = t?.parentElement?.parentElement; return c ? { text: c.innerText.split('\n').map((x) => x.trim()).filter(Boolean), buttons: [...c.querySelectorAll('button')].map((b) => `${b.innerText.trim()}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).color}|${getComputedStyle(b).borderTopColor}|${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`) } : null; });
    show('ST card (owner data)', await card());
    await p.evaluate(() => localStorage.setItem('__probeParity', 'x'.repeat(20000)));
    await regTab(p, width, 'customers');
    await regTab(p, width, 'config');
    show('ST card (1 seeded copy)', await card());
    await clickBtn(p, 'Köhnə test nüsxələrini sil (1)');
    await wait(p, 300);
    show('ST ask', await card());
    await clickBtn(p, 'Ləğv et');
    await wait(p, 300);
    show('ST after Ləğv et', await card());
    await clickBtn(p, 'Köhnə test nüsxələrini sil (1)');
    await wait(p, 300);
    await clickBtn(p, 'Təsdiqlə — sil');
    await wait(p, 500);
    show('ST confirmed', { card: await card(), toast: await toasts(p), audit: (await lastAudit(p))[0], key: await p.evaluate(() => localStorage.getItem('__probeParity') === null ? 'removed' : 'kept') });
    await p.context().close();
  }

  if (on('roles')) {
    const p = await openCfg('test@agroshefa.az');
    show('RO Mühasib', await layout(p));
    await p.context().close();
    // A non-Sahib Reyestr writer: give «QA-Rol» Reyestr «Tam» in the role modal, add a user with it, sign in as that user.
    const q = await openAs(browser, width);
    await regTab(q, width, 'users');
    await q.evaluate(() => { const th = [...document.querySelectorAll('main th')].find((h) => h.innerText.trim().toLowerCase().startsWith('qa-rol')); th?.querySelector('button')?.click(); });
    await wait(q, 400);
    await markOv(q);
    const picked = await q.evaluate(() => { const row = [...document.querySelectorAll('[data-probe-ov] div')].find((d) => d.children.length === 2 && d.firstElementChild.innerText.trim() === 'Reyestr'); const b = [...(row?.querySelectorAll('button') ?? [])].find((x) => x.innerText.trim() === 'Tam'); b?.click(); return !!b; });
    await wait(q, 400);
    show('RO QA-Rol Reyestr Tam', { picked, audit: (await lastAudit(q))[0] });
    await q.evaluate(() => { const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42, 0\.5\)/.test(getComputedStyle(e).backgroundColor)).at(-1); ov?.querySelector('button')?.click(); });
    await wait(q, 400);
    await q.locator('main button:visible', { hasText: 'Yeni istifadəçi' }).first().click();
    await wait(q, 400);
    await fillOv(q, 0, 'QA Yazan Rol');
    await fillOv(q, 1, 'qa-yazan@agroshefa.az');
    await selectOv(q, 0, 'QA-Rol');
    await clickBtn(q, 'Əlavə et');
    await wait(q, 600);
    show('RO user created', { toast: await toasts(q), audit: (await lastAudit(q))[0] });
    if (width < 820) { await q.locator('button:visible').first().click(); await wait(q, 400); }
    await q.locator('.agri-nav', { hasText: 'Çıxış' }).click();
    await wait(q, 700);
    await q.locator('input').first().fill('qa-yazan@agroshefa.az');
    await q.getByRole('button', { name: 'Daxil ol' }).click();
    await wait(q, 1500);
    show('RO writer signed in, header', await q.evaluate(() => document.querySelector('header')?.innerText.replace(/\n+/g, ' | ').slice(0, 160)));
    const has = await nav(q, width, 'Reyestr');
    if (has) {
      await regTab(q, width, 'config');
      const l = await layout(q);
      show('RO writer config', { cards: l.cards.map((c) => c.head.text), month: l.cards.find((c) => c.id === 'cfgsec-emek')?.rows.map((r) => [r.label, r.inputs, r.spans, r.buttons.length]) });
      await farm(q, 'Şamaxı Bağı');
      show('RO writer Şamaxı month row', await rowOf('Maaş uçotunun başlanğıc ayı')(q));
      const i = inputOf(q, 'İcarə bitmə xəbərdarlığı (gün)');
      await i.fill('150');
      await wait(q, 200);
      await i.blur();
      await wait(q, 400);
      show('RO writer lease write', { toast: await toasts(q), stored: await stored(q, 'cfgLeaseDays'), audit: (await lastAudit(q))[0] });
    } else show('RO writer has no Reyestr nav', true);
    await q.context().close();
  }

  if (on('allfarms')) {
    const p = await openCfg();
    await farm(p, 'Bütün bağlar');
    const l = await layout(p);
    show('AF Bütün bağlar', { banners: l.banners, rows: l.cards.map((c) => [c.head.text, c.rows.map((r) => `${r.label}=${r.inputs.join(',') || r.spans.join(',')}`)]) });
    await p.context().close();
  }
} finally {
  await browser.close();
}
