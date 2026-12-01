// Gate BG1b checker E: the readers of the «Tənzimləmələr» settings in the app (MSW, Sahib): level names on several
// screens, start point / row spacing in the new kvartal form, lease days on the parcel lease banner, tara days on the
// tara balances, lot days on the lot options.
// Usage: node scripts/parity/gates/bg1b/E-app-readers.mjs [width=1280] [part=all: terms|wizard|lease|tara]
import {
  launchLocked, openCfg, show, wait, field, value, reqs, resetReqs, pickFarm, runPart, navTo, registryTab, apiGet,
  mainLines, toasts,
} from './E-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await launchLocked();
const go = async (p, path) => {
  await p.evaluate((to) => { window.history.pushState({}, '', to); window.dispatchEvent(new PopStateEvent('popstate')); }, path);
  await wait(p, 1300);
};
const save = async (p, label, v) => { await field(p, label).fill(v); await field(p, label).blur(); await wait(p, 900); };

try {
  await runPart('terms', part, async () => {
    const p = await openCfg(browser, width);
    const g = p.getByRole('group', { name: '2-ci səviyyənin adı' });
    await g.getByRole('button', { name: 'Parsel' }).click(); await wait(p, 900);
    await p.getByRole('group', { name: '3-cü səviyyənin adı' }).getByRole('button', { name: 'Blok' }).click(); await wait(p, 900);
    show('settings labels', await p.locator('main section p').evaluateAll((a) => a.slice(0, 4).map((x) => x.innerText)));
    for (const path of ['/orchards', '/field-work', '/plantings', '/finance']) {
      await go(p, path);
      show(`${path} term lines`, await mainLines(p, /[Kk]vartal|[Pp]arsel|[Ss]eksiya|[Bb]lok/));
    }
    show('header / topbar', await p.locator('header').innerText().then((t) => t.split('\n').filter((x) => /[Kk]vartal|[Pp]arsel/.test(x))));
    await go(p, '/registry/config');
    await field(p, '2-ci səviyyənin adı').fill('Sahə'); await field(p, '2-ci səviyyənin adı').blur(); await wait(p, 900);
    await go(p, '/orchards');
    show('/orchards after «Sahə»', await mainLines(p, /[Ss]ahə|[Kk]vartal|[Pp]arsel/));
    await pickFarm(p, 'Şamaxı Bağı');
    show('/orchards Şamaxı (own terms)', await mainLines(p, /[Ss]ahə|[Kk]vartal|[Pp]arsel/));
  });

  await runPart('wizard', part, async () => {
    const p = await openCfg(browser, width);
    await save(p, 'Kvartal başlanğıc nöqtəsi', 'Çay tərəfi');
    await save(p, 'Cərgə arası məsafə (m)', '3,5');
    show('saved', [await value(p, 'Kvartal başlanğıc nöqtəsi'), await value(p, 'Cərgə arası məsafə (m)')]);
    await go(p, '/orchards');
    await p.getByRole('button', { name: /Kvartal əlavə et/ }).first().click(); await wait(p, 1200);
    show('wizard inputs', await p.locator('[role="dialog"] input').evaluateAll((a) => a.map((i) => `${i.getAttribute('aria-label') || i.name || i.id}=«${i.value}»`).slice(0, 25)));
    show('wizard text with Çay / 3,5', await p.locator('[role="dialog"]').evaluate((d) => d.innerText.split('\n').filter((x) => /Çay|3,5|Cərgə|Başlanğıc/i.test(x)).slice(0, 8)));
    await p.keyboard.press('Escape'); await wait(p, 500);
    // Şamaxı keeps its own (Yol tərəfi, 2,0)
    await go(p, '/registry/config'); await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 600);
    show('Şamaxı start / row', [await value(p, 'Parsel başlanğıc nöqtəsi').catch(() => null), await value(p, 'Cərgə arası məsafə (m)')]);
  });

  await runPart('lease', part, async () => {
    const p = await openCfg(browser, width);
    await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 600);
    const LEASE = 'İcarə bitmə xəbərdarlığı (gün)';
    show('Şamaxı lease', await value(p, LEASE));
    await go(p, '/orchards/f2k2');
    show('f2k2 banner (default)', await mainLines(p, /İcarə müqaviləsi/));
    await go(p, '/registry/config');
    await save(p, LEASE, '40');
    await go(p, '/orchards/f2k2');
    show('f2k2 banner (40)', await mainLines(p, /İcarə müqaviləsi/));
    await go(p, '/registry/config');
    await save(p, LEASE, '41');
    await go(p, '/orchards/f2k2');
    show('f2k2 banner (41)', await mainLines(p, /İcarə müqaviləsi/));
    await go(p, '/registry/config');
    await save(p, LEASE, '366');
    await pickFarm(p, 'Quba Bağı'); await wait(p, 600);
    show('Quba lease unchanged', await value(p, LEASE));
  });

  await runPart('tara', part, async () => {
    const p = await openCfg(browser, width);
    const TARA = 'Kənar tara xəbərdarlığı (gün)';
    const LOT = 'Saxlama lotu xəbərdarlığı (gün) — DEFAULT';
    const before = await apiGet(p, '/tara/balances?farmId=f1');
    const rowsOf = (r) => (r.json?.data ?? []).filter((x) => x.partyId).map((x) => `${x.partyName ?? x.partyId}:${x.typeName ?? x.typeId ?? ''} age ${x.ageDays} warn ${x.isWarn}`);
    show('tara f1 (30)', [before.status, rowsOf(before)]);
    await save(p, TARA, '1');
    show('tara f1 (1)', rowsOf(await apiGet(p, '/tara/balances?farmId=f1')));
    show('lot options f1 before', (await apiGet(p, '/finance/storage-lots/options?farmId=f1')).json?.data?.defaultWarnDays);
    await save(p, LOT, '45');
    show('lot options f1 (45)', (await apiGet(p, '/finance/storage-lots/options?farmId=f1')).json?.data?.defaultWarnDays);
    show('lot options f2', (await apiGet(p, '/finance/storage-lots/options?farmId=f2')).json?.data?.defaultWarnDays);
    // the tara screen itself
    await go(p, '/materials');
    const taraTab = p.getByRole('button', { name: /^Tara/ }).first();
    if (await taraTab.count()) { await taraTab.click(); await wait(p, 1200); }
    show('tara screen warn lines', await p.locator('main .text-warning').evaluateAll((a) => a.map((e) => e.innerText.trim()).filter(Boolean).slice(0, 10)));
    show('toasts', await toasts(p));
  });
} finally {
  await browser.close();
}
