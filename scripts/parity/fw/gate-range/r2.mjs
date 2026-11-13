// Gate fieldwork-journal-range round 2: the page view kept for the session (G-1 fix), both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//   scripts/parity/fw/gate-range/r2.mjs <proto|app> [width] [scenario,...]
// Scenarios: M module round trip with from + status + kvartal + search, then farm switch and «Təmizlə»;
//            AT attendance dialog orchard / day under «Bütün bağlar» across a module round trip;
//            LO sign-out, sign-in as another user (proto aqronom@agroshefa.az / resad@agroshefa.az; app aqronom@ /
//            operator@ / yeni@); RL reload.
import { chromium, openProto, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const only = (process.argv[4] ?? '').split(',').filter(Boolean);
const run = (n) => only.length === 0 || only.includes(n);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dmyOf = (d) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
const now = new Date();
const plus = (n) => { const d = new Date(now); d.setDate(d.getDate() + n); return d; };
const FROM20 = iso(plus(-20)), YESTERDAY = iso(plus(-1));
const P = side === 'proto';
const PENDING = P ? 'gözləyir' : 'PENDING';
const FARM2 = P ? 'QA-SEZON' : 'Şamaxı Bağı';
const pause = (p, ms = 500) => p.waitForTimeout(ms);

const mutate = (u) => {
  const src = u.fwList.find((e) => e.docNo === 'Sİ-074') ?? u.fwList[0];
  const clean = { status: 'gözləyir', actual: '', diff: '—', mats: undefined, normaAlti: undefined, dozaKen: undefined, phiKen: undefined, phiDone: undefined, water: undefined, payMode: undefined, pieceSplit: undefined, pieceTreesRows: undefined, sortSplit: undefined, actualQty: undefined, groupN: undefined, wageShare: undefined };
  u.fwList = [
    { ...src, ...clean, id: 'probe8', docNo: 'Sİ-998', date: '01.01.2026', plan: 'probe old pending' },
    { ...src, ...clean, id: 'probe7', docNo: 'Sİ-997', date: dmyOf(now), plan: 'probe today pending' },
    ...u.fwList,
  ];
};

const card = (p) =>
  p.evaluate(() => {
    const c =
      [...document.querySelectorAll('section')].find((s) => /Sahə işləri jurnalı/.test(s.querySelector('h2')?.innerText ?? '')) ??
      [...document.querySelectorAll('div')].find((d) => d.firstElementChild && /Sahə işləri jurnalı/.test(d.firstElementChild.innerText || '') && d.querySelector('table'));
    if (!c) return { none: (document.querySelector('main') ?? document.body).innerText.slice(0, 160) };
    const hdr = c.firstElementChild;
    const rows = [...c.querySelectorAll('tbody tr')].map((r) => r.children[0].innerText.split('\n').map((t) => t.trim())[1]);
    const sels = [...hdr.querySelectorAll('select')];
    return {
      search: [...hdr.querySelectorAll('input')].find((i) => i.type !== 'date')?.value,
      dates: [...hdr.querySelectorAll('input[type=date]')].map((i) => i.value),
      selects: sels.map((s) => `${s.value}${s.selectedIndex >= 0 ? '' : ' (no option)'} [${s.options[s.selectedIndex]?.text ?? '-'}]`),
      chip: [...hdr.querySelectorAll('span')].find((s) => / qeyd$/.test(s.innerText.trim()))?.innerText.trim() ?? null,
      empty: /Seçilmiş aralıqda qeyd yoxdur/.test(c.innerText),
      n: rows.length,
      old: rows.filter((d) => ['Sİ-998', 'Sİ-025'].includes(d)),
      rows: rows.slice(0, 6),
    };
  });
const brief = async (p, tag) => { await pause(p, P ? 400 : 1000); show(tag, { url: P ? undefined : new URL(p.url()).pathname, ...(await card(p)) }); };
const dateIn = (p, n) => p.locator('input[type=date]').nth(n);
const sel = (p, n) => p.locator('select').filter({ has: p.locator('option', { hasText: /Bütün (kvartallar|statuslar|iş qrupları)/ }) }).nth(n);
const search = (p) => (P ? p.getByPlaceholder('axtar: sənəd №, iş, kvartal, briqada…') : p.locator('main input[type=search]'));
async function farm(p, name) {
  if (P) return protoFarm(p, name);
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await pause(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await pause(p, 1200);
}
async function nav(p, label) {
  if (P) return protoNav(p, width, label);
  if (width < 820) { await p.getByRole('button', { name: /menyu|Menyu|naviq/i }).first().click().catch(() => {}); await pause(p, 400); }
  await p.getByRole('link', { name: label }).first().click();
  await pause(p, 900);
}
async function roundTrip(p) {
  await nav(p, P ? 'Əkmələr & Mövsümlər' : 'Əkmələr');
  show('   away at', P ? await p.evaluate(() => document.querySelector('h1')?.innerText ?? document.body.innerText.slice(0, 40)) : new URL(p.url()).pathname);
  await nav(p, 'Sahə işləri');
}

const browser = await chromium.launch();
async function fresh(email) {
  if (!P) {
    const p = await openApp(browser, width, email ?? 'sahib@shoomla.az', '/field-work');
    await pause(p, 1200);
    return p;
  }
  const p = await openProto(browser, width, { mutate, noNav: true, email });
  p.on('dialog', (d) => d.dismiss());
  await protoNav(p, width, 'Sahə işləri');
  return p;
}
async function setFilters(p) {
  await dateIn(p, 0).fill(FROM20);
  await sel(p, 1).selectOption(PENDING);
  await sel(p, 0).selectOption({ index: 1 });
  await search(p).fill('a');
  await brief(p, ' set: from + status + kvartal (1st option) + search «a»');
}
// Attendance dialog helpers
const tab = (p, name) => (P ? p.locator('button', { hasText: new RegExp(`^${name}$`) }).click() : p.getByRole('button', { name }).click());
async function dlgOpen(p) {
  await (P ? p.locator('button', { hasText: /^Davamiyyət yaz$/ }) : p.getByRole('button', { name: 'Davamiyyət yaz' })).click();
  await pause(p, 700);
  return P ? p.locator('.agri-modal-card') : p.getByRole('dialog');
}
const dlgRead = (d) => d.evaluate((e) => ({ farm: e.querySelector('select')?.selectedOptions[0]?.text, farmOpts: [...(e.querySelector('select')?.options ?? [])].map((o) => o.text), day: e.querySelector('input[type=date]')?.value }));
const dlgClose = async (p, d) => { await (P ? d.locator('button', { hasText: /^Ləğv et$/ }) : d.getByRole('button', { name: 'Ləğv et' })).click(); await pause(p); };
const tabState = (p) => p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(Jurnal|Davamiyyət tabeli)$/.test(b.innerText.trim())).map((b) => `${b.innerText.trim()}:${b.getAttribute('aria-pressed') ?? getComputedStyle(b).backgroundColor}`));

async function logoutLogin(p, email) {
  if (P) {
    if (width < 820) { await p.locator('button:visible').first().click(); await pause(p, 400); }
    await p.locator('.agri-nav', { hasText: 'Çıxış' }).click();
    await pause(p, 800);
    await p.locator('input').first().fill(email);
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await pause(p, 1500);
    await protoNav(p, width, 'Sahə işləri');
    return;
  }
  if (width < 820) { await p.getByRole('button', { name: /menyu|Menyu|naviq/i }).first().click().catch(() => {}); await pause(p, 400); }
  await p.getByRole('button', { name: 'Çıxış' }).first().click();
  await pause(p, 1200);
  show('   after logout at', new URL(p.url()).pathname);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await pause(p, 800);
  await nav(p, 'Sahə işləri').catch((e) => show('   nav failed', String(e).slice(0, 120)));
}

try {
  if (run('M')) {
    const p = await fresh();
    await brief(p, 'M0 default');
    await setFilters(p);
    await roundTrip(p);
    await brief(p, 'M1 back after a module round trip');
    await farm(p, 'Bütün bağlar');
    await brief(p, 'M2 then «Bütün bağlar»');
    await roundTrip(p);
    await brief(p, 'M3 module round trip on «Bütün bağlar»');
    await p.getByRole('button', { name: 'Təmizlə', exact: true }).click();
    await brief(p, 'M4 «Təmizlə»');
    await roundTrip(p);
    await brief(p, 'M5 module round trip after «Təmizlə» (must stay cleared, not default)');
    await farm(p, 'Quba Bağı');
    await brief(p, 'M6 back to Quba');
    await p.context().close();
  }
  if (run('AT')) {
    const p = await fresh();
    await farm(p, 'Bütün bağlar');
    await tab(p, 'Davamiyyət tabeli'); await pause(p, 1200);
    let d = await dlgOpen(p);
    show('AT0 dialog default', await dlgRead(d));
    await d.locator('select').first().selectOption({ label: FARM2 }); await pause(p);
    await d.locator('input[type=date]').fill(YESTERDAY); await pause(p);
    show('AT1 dialog picked', await dlgRead(d));
    await dlgClose(p, d);
    await roundTrip(p);
    show('AT2 tab after module round trip', await tabState(p));
    await tab(p, 'Davamiyyət tabeli'); await pause(p, 1200);
    d = await dlgOpen(p);
    show('AT3 dialog after module round trip', await dlgRead(d));
    await dlgClose(p, d);
    await p.context().close();
  }
  if (run('LO')) {
    for (const email of P ? ['aqronom@agroshefa.az', 'resad@agroshefa.az'] : ['menecer@shoomla.az', 'operator@shoomla.az', 'yeni@shoomla.az']) {
      const p = await fresh();
      await setFilters(p);
      if (true) {
        await farm(p, 'Bütün bağlar');
        await tab(p, 'Davamiyyət tabeli'); await pause(p, 1200);
        const d = await dlgOpen(p);
        await d.locator('select').first().selectOption({ label: FARM2 }); await pause(p);
        await d.locator('input[type=date]').fill(YESTERDAY); await pause(p);
        await dlgClose(p, d);
        await tab(p, 'Jurnal'); await pause(p, 800);
      }
      await logoutLogin(p, email);
      await brief(p, `LO ${email}: journal after sign-in`);
      show('   tabs', await tabState(p));
      if (true) {
        await farm(p, 'Bütün bağlar').catch(() => {});
        await tab(p, 'Davamiyyət tabeli').catch(() => {}); await pause(p, 1200);
        const d = await dlgOpen(p).catch(() => null);
        show(`LO ${email}: attendance dialog`, d ? await dlgRead(d).catch((e) => String(e).slice(0, 80)) : 'no dialog');
      }
      await p.context().close();
    }
  }
  if (run('RL')) {
    const p = await fresh();
    await setFilters(p);
    await p.reload();
    await pause(p, 1500);
    if (P) { const b = p.getByRole('button', { name: 'Daxil ol' }); if (await b.isVisible().catch(() => false)) { await b.click(); await pause(p, 1500); } await protoNav(p, width, 'Sahə işləri'); }
    await brief(p, 'RL after reload');
    await p.context().close();
  }
} finally {
  await browser.close();
}
