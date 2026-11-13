// M4 part A: the Maliyyə landing (sub-tab bar, header per sub-tab, roles, drawer frame, «Kassa icazəsi») and the
// «Dövr kilidi» modal on the prototype with the owner's data. Maps: wiki/prototype/Finance Tabs Logic.md and
// wiki/prototype/Finance Period Lock Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-a/tabs-lock.mjs [width] [tabs|roles|drawer|lock|lockroles|kp|all]
import { chromium, openFin, finTab, finFarm, modal, toasts, show, st, LOGINS } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (p) => part === 'all' || part === p;
const browser = await chromium.launch();
const PHONE = width < 820; // the prototype is a phone only below 820 (P:8519)

/** Page title, subtitle and header buttons (texts) of the current view. */
const head = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main');
    const h = main?.firstElementChild;
    const t = h?.firstElementChild?.children || [];
    const btns = [...(h?.querySelectorAll('button') || [])].filter((b) => b.offsetParent).map((b) => b.innerText.trim());
    const ro = [...document.querySelectorAll('main div')].find((d) => /yalnız baxışdır/.test(d.innerText) && d.children.length <= 3);
    return { title: t[0]?.innerText.trim(), subtitle: t[1]?.innerText.trim() ?? '', buttons: btns, roBanner: ro ? ro.innerText.trim() : null };
  });

/** The sticky sub-tab bar: its style and each tab's text and colours. */
const bar = (p) =>
  p.evaluate(() => {
    const sticky = [...document.querySelectorAll('div.agri-view')].find((d) => getComputedStyle(d).position === 'sticky');
    if (!sticky) return null;
    const c = getComputedStyle(sticky);
    const row = sticky.firstElementChild;
    const tabs = [...row.children].map((e) => {
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return `${e.innerText.trim()} | ${s.backgroundColor} ${s.color} ${s.borderTopStyle} ${s.borderTopColor} ${s.fontSize}/${s.fontWeight} ${Math.round(r.width)}x${Math.round(r.height)} r${s.borderRadius} pad ${s.padding}`;
    });
    return { top: c.top, z: c.zIndex, bg: c.backgroundColor, shadow: c.boxShadow, rowOverflowX: getComputedStyle(row).overflowX, rowScrollW: row.scrollWidth, rowW: row.clientWidth, tabs };
  });

/** Count of visible buttons whose text matches. */
const count = (p, re) => p.evaluate((src) => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && new RegExp(src).test((b.innerText || b.title || '').trim())).length, re.source);

try {
  if (on('tabs')) {
    const p = await openFin(browser, width);
    show('T0 bar Gəlir', await bar(p));
    for (const t of ['Gəlir', 'Məsrəf', 'Kassa', 'Maya']) {
      await finTab(p, t);
      show(`T1 head ${t}`, await head(p));
    }
    await p.getByText('Daha çox ▾', { exact: true }).click();
    await p.waitForTimeout(400);
    show('T2 bar more open', (await bar(p)).tabs.map((x) => x.split(' | ')[0]));
    for (const t of ['Sərmayə', 'Göndərmələr', 'Saxlama lotları', 'Ziyan']) {
      await finTab(p, t);
      show(`T3 head ${t}`, await head(p));
      show(`T3 bar after ${t}`, (await bar(p)).tabs.map((x) => x.split(' | ')[0]));
    }
    // Header «İxrac» on Gəlir → export drawer preset.
    await finTab(p, 'Gəlir');
    await p.locator('main button', { hasText: 'İxrac' }).first().click();
    await p.waitForTimeout(500);
    const m = await modal(p);
    show('T4 export drawer', { text: m?.text.slice(0, 8), inputs: m?.inputs });
    await p.locator('button', { hasText: /^Ləğv et$/ }).last().click();
    await p.waitForTimeout(300);
    // Ziyan / Maya export type.
    for (const t of ['Maya', 'Ziyan']) {
      await finTab(p, t);
      await p.locator('main button', { hasText: 'İxrac' }).first().click();
      await p.waitForTimeout(400);
      show(`T5 export type on ${t}`, (await modal(p))?.inputs);
      await p.locator('button', { hasText: /^Ləğv et$/ }).last().click();
      await p.waitForTimeout(300);
    }
    await p.context().close();
  }

  if (on('drawer')) {
    const p = await openFin(browser, width);
    for (const [tab, label] of [['Gəlir', 'Yeni gəlir'], ['Məsrəf', 'Yeni məsrəf'], ['Kassa', 'Kassa əməliyyatı']]) {
      await finTab(p, tab);
      await p.locator('main button', { hasText: label }).first().click();
      await p.waitForTimeout(600);
      const m = await modal(p);
      show(`D1 drawer ${tab}`, { overlay: m?.overlay, z: m?.z, box: m?.box, head: m?.text.slice(0, 2), footer: m?.buttons.slice(-2), firstInputs: m?.inputs.slice(0, 3) });
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
      show(`D2 ${tab} open after Escape`, Boolean(await modal(p)));
      await p.mouse.click(5, 450);
      await p.waitForTimeout(300);
      show(`D3 ${tab} open after outside click`, Boolean(await modal(p)));
      await p.locator('button', { hasText: /^Ləğv et$/ }).last().click();
      await p.waitForTimeout(300);
    }
    await finTab(p, 'Sərmayə');
    await p.locator('main button', { hasText: 'Sərmayə əlavə et' }).first().click();
    await p.waitForTimeout(600);
    const m = await modal(p);
    show('D4 drawer Sərmayə', { box: m?.box, head: m?.text.slice(0, 2), footer: m?.buttons.slice(-2) });
    await p.locator('button', { hasText: /^Ləğv et$/ }).last().click();
    await p.waitForTimeout(300);
    // «Bütün bağlar»: header create opens the drawer on which orchard?
    await finFarm(p, 'Bütün bağlar');
    await finTab(p, 'Məsrəf');
    await p.locator('main button', { hasText: 'Yeni məsrəf' }).first().click();
    await p.waitForTimeout(600);
    show('D5 all-farms Yeni məsrəf inputs', (await modal(p))?.inputs.slice(0, 4));
    await p.context().close();
  }

  if (on('roles')) {
    for (const [role, email] of Object.entries(LOGINS)) {
      const p = await openFin(browser, width, { email, noNav: true });
      if (PHONE) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
      const navs = (await p.locator('.agri-nav').allInnerTexts()).map((t) => t.trim());
      const hasFin = navs.some((t) => /Maliyyə/.test(t));
      if (!hasFin) { show(`R ${role}`, { maliyyeNav: false, navs }); await p.context().close(); continue; }
      await p.locator('.agri-nav', { hasText: 'Maliyyə' }).click();
      await p.waitForTimeout(900);
      const out = { gelir: await head(p) };
      await finTab(p, 'Məsrəf');
      out.xercHead = (await head(p)).buttons;
      out.xercPay = await count(p, /^Ödə$/);
      out.xercCancel = await p.locator('main button[title="Ləğv et"]').evaluateAll((b) => b.filter((e) => e.offsetParent).length);
      if (role === 'baxis' && out.xercCancel) {
        // View-only: the row × still opens the void modal; the central write gate refuses the save.
        await p.locator('main button[title="Ləğv et"]').first().click();
        await p.waitForTimeout(400);
        const vm = await modal(p);
        out.voidModal = vm?.text.slice(0, 3);
        await p.locator('textarea').last().fill('baxış testi');
        await p.waitForTimeout(200);
        await p.locator('button', { hasText: /^Ləğv et$/ }).last().click();
        await p.waitForTimeout(400);
        out.voidToasts = await toasts(p);
        out.voidStillOpen = Boolean(await modal(p));
        if (out.voidStillOpen) await p.locator('button', { hasText: /^İmtina$/ }).last().click().catch(() => {});
      }
      out.salaryBtn = await count(p, /^Maaş hesabla$/);
      await finTab(p, 'Kassa');
      out.kassaHead = (await head(p)).buttons;
      out.kassaCount = await count(p, /Kassanı say/);
      out.kassaPay = await count(p, /^(Ödə|Ödəniş al)$/);
      show(`R ${role}`, out);
      await p.context().close();
    }
  }

  if (on('lock')) {
    const p = await openFin(browser, width);
    const chip = p.locator('div[title^="Dövr kilidi"]');
    show('L0 chip', { text: await chip.innerText(), ...(await st(chip, ['backgroundColor', 'color', 'borderTopStyle', 'borderTopColor', 'fontSize', 'fontWeight', 'padding', 'borderRadius', 'marginLeft'])) });
    await chip.click();
    await p.waitForTimeout(500);
    show('L1 modal Sahib one farm', await modal(p));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    show('L1 open after Escape', Boolean(await modal(p)));
    await p.mouse.click(5, 450);
    await p.waitForTimeout(300);
    show('L1 open after outside click', Boolean(await modal(p)));
    await p.getByRole('button', { name: 'Keçən ayın sonu' }).click();
    await p.waitForTimeout(300);
    const date = p.locator('input[type="date"]').last();
    const m2 = await modal(p);
    show('L2 prev month', { inputs: m2.inputs, open: m2.text.filter((t) => /açıq işlər/.test(t)), buttons: m2.buttons });
    await date.fill('2099-01-01');
    await p.waitForTimeout(300);
    show('L3 future 2099-01-01', (await modal(p)).buttons);
    await p.getByRole('button', { name: 'Bütün bağlara eyni (7)' }).click().catch(async () => { show('L3 all-scope label', (await modal(p)).buttons); });
    await p.waitForTimeout(200);
    show('L3b scope all', (await modal(p)).buttons.slice(0, 3));
    await p.getByRole('button', { name: /^Yalnız / }).click();
    await p.waitForTimeout(200);
    // Save a lock on the active orchard.
    await date.fill('2026-09-30');
    await p.waitForTimeout(200);
    await p.getByRole('button', { name: 'Saxla' }).click();
    await p.waitForTimeout(400);
    show('L4 after save: toasts', await toasts(p));
    show('L4 modal open', Boolean(await modal(p)));
    show('L4 chip', { text: await chip.innerText(), ...(await st(chip, ['backgroundColor', 'color', 'borderTopColor'])) });
    await chip.click();
    await p.waitForTimeout(400);
    show('L5 reopened', (await modal(p)).text);
    await date.fill('2026-08-31');
    await p.waitForTimeout(300);
    show('L6 pull back', await modal(p));
    const reason = p.locator('input[placeholder="məs. sentyabr satışı gec gəldi"]');
    for (const v of ['abcd', ' abcd ', 'abcde']) {
      await reason.fill(v);
      await p.waitForTimeout(200);
      show(`L7 reason «${v}»`, (await modal(p)).buttons.at(-1));
    }
    await reason.fill('abcd');
    await p.getByRole('button', { name: 'Saxla' }).click();
    await p.waitForTimeout(300);
    show('L8 grey save click: toasts', await toasts(p));
    await p.getByRole('button', { name: 'Kilidi götür (tarixi boşalt)' }).click();
    await p.waitForTimeout(300);
    show('L9 cleared', (await modal(p)).inputs);
    await date.fill('2026-09-30');
    await p.waitForTimeout(200);
    await p.getByRole('button', { name: 'Saxla' }).click();
    await p.waitForTimeout(300);
    show('L10 unchanged save closes', Boolean(await modal(p)));
    // Lock today+future so a write today hits the lock: kassa count.
    await chip.click();
    await p.waitForTimeout(300);
    await date.fill('2099-01-01');
    await p.getByRole('button', { name: 'Saxla' }).click();
    await p.waitForTimeout(400);
    show('L11 future saved: toasts / chip', { t: await toasts(p), chip: await chip.innerText() });
    await finTab(p, 'Kassa');
    const cnt = p.getByRole('button', { name: /Kassanı say/ }).first();
    if (await cnt.count()) {
      await cnt.click();
      await p.waitForTimeout(400);
      const km = await modal(p);
      const sys = (km.text.find((t) => /₼/.test(t)) || '0').replace(/[^\d,]/g, '').replace(',', '.');
      await p.locator('input').filter({ hasNot: p.locator('[type=date]') }).last().fill(sys || '0');
      await p.waitForTimeout(200);
      await p.getByRole('button', { name: 'Sayımı qeyd et' }).click();
      await p.waitForTimeout(300);
      show('L12 kassa count under lock: toasts', await toasts(p));
      await p.locator('button', { hasText: /^İmtina$/ }).last().click().catch(() => {});
      await p.waitForTimeout(300);
    }
    // «Bütün bağlar»: chip and modal.
    await p.keyboard.press('Escape');
    await finFarm(p, 'Bütün bağlar');
    show('L13 chip all farms', await chip.innerText());
    await chip.click();
    await p.waitForTimeout(400);
    show('L14 modal all farms', await modal(p));
    await p.locator('input[type="date"]').last().fill('2099-12-31');
    await p.waitForTimeout(300);
    show('L15 all farms 2099-12-31 open items', (await modal(p)).text.filter((t) => /açıq işlər/.test(t)));
    await p.context().close();
  }

  if (on('lockroles')) {
    for (const [role, email] of [['muhasib', LOGINS.muhasib], ['baxis', LOGINS.baxis]]) {
      const p = await openFin(browser, width, { email });
      const chip = p.locator('div[title^="Dövr kilidi"]');
      show(`LR ${role} chip`, await chip.innerText().catch(() => null));
      await chip.click();
      await p.waitForTimeout(400);
      show(`LR ${role} modal`, await modal(p));
      await p.locator('input[type="date"]').last().fill('2026-10-31');
      await p.waitForTimeout(200);
      await p.getByRole('button', { name: 'Saxla' }).click();
      await p.waitForTimeout(300);
      show(`LR ${role} save click: open / toasts`, { open: Boolean(await modal(p)), t: await toasts(p) });
      await p.context().close();
    }
    // Open items: four Quba Bağı work entries turned «gözləyir» (as a3-sz gate-s1 pendingWork).
    const pend = (u) => { for (const w of u.fwList) if (['Sİ-071', 'Sİ-072', 'Sİ-070', 'Sİ-063'].includes(w.docNo)) w.status = 'gözləyir'; };
    const o = await openFin(browser, width, { mutate: pend });
    await o.locator('div[title^="Dövr kilidi"]').click();
    await o.waitForTimeout(400);
    await o.locator('input[type="date"]').last().fill('2026-10-31');
    await o.waitForTimeout(300);
    show('LO open items Quba 2026-10-31', (await modal(o)).text.filter((t) => /açıq işlər/.test(t)));
    await o.locator('input[type="date"]').last().fill('2000-01-01');
    await o.waitForTimeout(300);
    show('LO open items Quba 2000-01-01', (await modal(o)).text.filter((t) => /açıq işlər/.test(t)));
    await o.context().close();
    // Delegate: Test Testov (Mühasib) gets lockmgr; Quba Bağı locked 2026-09-30 first.
    const deleg = (u) => { u.userRegOff = { ...(u.userRegOff || {}), 'lockmgr|Test Testov': 1 }; u.cfgLockByFarm = { ...(u.cfgLockByFarm || {}), f1: '2026-09-30' }; };
    const p = await openFin(browser, width, { email: LOGINS.muhasib, mutate: deleg });
    const chip = p.locator('div[title^="Dövr kilidi"]');
    await finFarm(p, 'Quba Bağı');
    await chip.click();
    await p.waitForTimeout(400);
    show('LD delegate modal', await modal(p));
    const date = p.locator('input[type="date"]').last();
    await date.fill('2026-08-31');
    await p.waitForTimeout(200);
    show('LD back', await modal(p));
    await p.getByRole('button', { name: 'Saxla' }).click();
    await p.waitForTimeout(300);
    show('LD back save click toasts', await toasts(p));
    await date.fill('2026-10-31');
    await p.waitForTimeout(200);
    await p.getByRole('button', { name: 'Saxla' }).click();
    await p.waitForTimeout(400);
    show('LD forward save toasts / chip', { t: await toasts(p), chip: await chip.innerText() });
    await p.context().close();
    // Sahib notice: a delegate's lock change at the top of the audit.
    const notice = (u) => { u.userAudit = [{ who: 'Test Testov', rol: 'Mühasib', module: 'Maliyyə', action: 'dövr bağlandı', diff: 'dövr kilidi · Quba Bağı: — → 31.10.2026', when: '05.11.2026 10:00' }, ...(u.userAudit || [])]; };
    const q = await openFin(browser, width, { mutate: notice });
    await q.locator('div[title^="Dövr kilidi"]').click();
    await q.waitForTimeout(400);
    show('LN Sahib notice', (await modal(q)).text.filter((t) => /dəyişdi|Gördüm/.test(t)));
    await q.getByRole('button', { name: 'Gördüm' }).click();
    await q.waitForTimeout(400);
    show('LN after Gördüm', { t: await toasts(q), still: ((await modal(q))?.text || []).filter((t) => /dəyişdi/.test(t)) });
    await q.context().close();
  }

  if (on('kp') && !PHONE) {
    for (const email of [LOGINS.sahib, LOGINS.muhasib]) {
      const p = await openFin(browser, width, { email, noNav: true });
      await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
      await p.waitForTimeout(700);
      await p.getByText('Sistem girişi & Rollar', { exact: true }).first().click();
      await p.waitForTimeout(700);
      const cell = p.locator('button[title="Kassa icazəsi — kim pul verə / qəbul edə bilər"]');
      show(`K0 ${email} cells`, await cell.allInnerTexts());
      const target = cell.filter({ hasNotText: 'Sahib — hər yerdə' }).first();
      await cell.first().click();
      await p.waitForTimeout(300);
      show(`K1 ${email} Sahib cell toasts`, await toasts(p));
      await target.click();
      await p.waitForTimeout(400);
      const m = await modal(p);
      show(`K2 ${email} modal`, m);
      if (!m) show(`K2 ${email} toasts`, await toasts(p));
      if (m) {
        await p.getByRole('button', { name: /Pul verir/ }).first().click();
        await p.waitForTimeout(400);
        show(`K3 ${email} toggle toasts`, await toasts(p));
        await p.getByRole('button', { name: 'Bağla' }).last().click();
      }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
