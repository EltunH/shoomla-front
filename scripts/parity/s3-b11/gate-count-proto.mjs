// Gate S3 B11e1 (round 1) on the prototype: toast kinds (colour) of the count / delete texts, the «Yer» «—» option,
// Escape / outside click on the count, delete and stale cards, «0» and a positive save, «Bütün bağlar», and the stale
// card for Mühasib (test@agroshefa.az) and Sahib after a Sərmayə cancel (SR-003 ↔ TA-002).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-count-proto.mjs [width] [part: main|all|role]
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';
import { finFarm, finTab, LOGINS, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'main';
const browser = await chromium.launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();
const cardText = (p) => p.evaluate(() => [...document.querySelectorAll('div.agri-modal-card')].at(-1)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? null);
// Toast stack (z 130): text + background + border colour of each toast.
const toastKinds = (p) =>
  p.evaluate(() => {
    const stack = [...document.querySelectorAll('div')].find((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && c.zIndex === '130'; });
    if (!stack) return [];
    return [...stack.children].map((e) => { const c = getComputedStyle(e); return `${e.innerText.replace(/\n+/g, ' ').trim()} | bg ${c.backgroundColor} border ${c.borderTopColor}/${c.borderLeftColor} c ${c.color}`; });
  });
const toTara = async (p) => {
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
};
const setTotal = async (p, v) => {
  const i = card(p).locator('input[type=number]');
  await i.fill(v);
  await i.dispatchEvent('change');
  await wait(p, 250);
};

try {
  if (part === 'main') {
    const p = await openFin(browser, width, { email: LOGINS.sahib, noNav: true });
    await toTara(p);
    await p.getByRole('button', { name: /^Sayım$/ }).click();
    await wait(p);
    show('M1 Yer options «—»', await card(p).locator('select').first().evaluate((s) => [...s.options].filter((o) => o.text.trim() === '—').map((o) => `value=${o.value} disabled=${o.disabled}`)));
    await p.keyboard.press('Escape');
    await wait(p);
    show('M2 after Escape open', !!(await cardText(p)));
    await p.mouse.click(5, 5);
    await wait(p);
    show('M3 after outside click open', !!(await cardText(p)));
    await card(p).locator('select').nth(1).selectOption({ label: 'Bim' });
    await wait(p);
    await setTotal(p, '0');
    show('M4 total 0', (await cardText(p)).filter((t) => /Fərq|Faktı/.test(t)));
    await setTotal(p, '535');
    await card(p).getByRole('button', { name: /^Yadda saxla$/ }).click();
    await wait(p, 300);
    show('M5 no-diff toast', await toastKinds(p));
    await wait(p, 4500);
    await p.getByRole('button', { name: /^Sayım$/ }).click();
    await wait(p);
    await card(p).locator('select').nth(1).selectOption({ label: 'Bim' });
    await setTotal(p, '540');
    const r = card(p).locator('input:not([type=number])');
    await r.fill('artıq tapıldı');
    await r.dispatchEvent('change');
    await wait(p, 250);
    await card(p).getByRole('button', { name: /^Yadda saxla$/ }).click();
    await wait(p, 300);
    show('M6 surplus toast', await toastKinds(p));
    show('M6 open after save', !!(await cardText(p)));
    await wait(p, 4500);
    // trash on a type with receipts
    const trash = p.locator('button[title="Sil (yalnız qəbzsiz növ)"]');
    await trash.first().click();
    await wait(p, 300);
    show('M7 has-receipts toast', await toastKinds(p));
    // trash on dwadsaw: card, Escape, outside click
    const idx = await p.evaluate(() => [...document.querySelectorAll('button[title="Sil (yalnız qəbzsiz növ)"]')].findIndex((b) => { let r = b; for (let i = 0; i < 8 && r; i++) { if (/^dwadsaw/.test(r.innerText ?? '')) return true; r = r.parentElement; } return false; }));
    await trash.nth(idx).click();
    await wait(p);
    show('M8 delete card', await cardText(p));
    await p.keyboard.press('Escape');
    await wait(p);
    await p.mouse.click(5, 5);
    await wait(p);
    show('M8 after Escape + outside open', !!(await cardText(p)));
    await card(p).getByRole('button', { name: /^İmtina$/ }).click();
    await wait(p);
    // stale after a Məsrəf cancel (MS-049 ↔ TA-013; SR-003 ↔ TA-002 is blocked: its debt is paid)
    await protoNav(p, width, 'Maliyyə');
    await finTab(p, 'Məsrəf');
    await p.locator('input[placeholder^="axtar: tərəf"]').fill('MS-049');
    await wait(p, 600);
    const row = p.locator('tr', { hasText: 'MS-049' });
    show('M9 MS-049 rows', await row.count());
    if (await row.count()) {
      await row.first().locator('button[title="Ləğv et"]').click();
      await wait(p);
      await card(p).locator('textarea').fill('test ləğv');
      await card(p).locator('textarea').dispatchEvent('change');
      await card(p).getByRole('button').last().click();
      await wait(p, 900);
      show('M9 stale card', await cardText(p));
      await p.keyboard.press('Escape');
      await wait(p);
      await p.mouse.click(5, 5);
      await wait(p);
      show('M9 after Escape + outside open', !!(await cardText(p)));
      await card(p).getByRole('button', { name: /^Aydındır$/ }).click();
      await wait(p);
      show('M9 after Aydındır open', !!(await cardText(p)));
    }
  }
  if (part === 'all') {
    // «Bütün bağlar»: «Sayım», the trash, and «Sayıma keç»
    const p = await openFin(browser, width, { email: LOGINS.sahib, noNav: true });
    await finFarm(p, 'Bütün bağlar');
    await toTara(p);
    const say = p.getByRole('button', { name: /^Sayım$/ });
    show('A1 Sayım count', await say.count());
    if (await say.count()) {
      await say.click();
      await wait(p);
      show('A1 after click', { card: (await cardText(p))?.slice(0, 1), sel: await p.evaluate(() => [...document.querySelectorAll('div.agri-modal-card select')].map((s) => s.options[s.selectedIndex]?.text)), toasts: await toastKinds(p) });
      const c = card(p).getByRole('button', { name: /^İmtina$/ });
      if (await c.count()) await c.click();
    }
    await wait(p, 300);
    const trash = p.locator('button[title="Sil (yalnız qəbzsiz növ)"]');
    show('A2 trash count', await trash.count());
    if (await trash.count()) { await trash.first().click(); await wait(p, 300); show('A2 trash toast', await toastKinds(p)); }
  }
  if (part === 'role') {
    for (const email of [LOGINS.muhasib, LOGINS.operator, LOGINS.baxis, 'aqronom@agroshefa.az']) {
      const p = await openFin(browser, width, { email, noNav: true });
      const hasMat = await p.locator('.agri-nav', { hasText: 'Materiallar & Anbar' }).count();
      if (hasMat) {
        await toTara(p);
        show(`R ${email} Sayım / trash`, { sayim: await p.getByRole('button', { name: /^Sayım$/ }).count(), trash: await p.locator('button[title="Sil (yalnız qəbzsiz növ)"]').count() });
      } else show(`R ${email}`, 'no Materiallar nav');
      const hasFin = await p.locator('.agri-nav', { hasText: 'Maliyyə' }).count();
      if (!hasFin) { show(`R ${email}`, 'no Maliyyə nav'); continue; }
      await protoNav(p, width, 'Maliyyə');
      await finTab(p, 'Məsrəf');
      await p.locator('input[placeholder^="axtar: tərəf"]').fill('MS-049').catch(() => {});
      await wait(p, 600);
      const btn = p.locator('tr', { hasText: 'MS-049' }).locator('button[title="Ləğv et"]');
      show(`R ${email} MS-049 cancel buttons`, await btn.count());
      if (!(await btn.count())) continue;
      await btn.first().click();
      await wait(p);
      await card(p).locator('textarea').fill('test ləğv');
      await card(p).locator('textarea').dispatchEvent('change');
      await card(p).getByRole('button').last().click();
      await wait(p, 900);
      show(`R ${email} toasts`, await toastKinds(p));
      show(`R ${email} stale`, await cardText(p));
      const go = card(p).getByRole('button', { name: /Sayıma keç/ });
      if (await go.count()) {
        await go.click();
        await wait(p, 900);
        show(`R ${email} after Sayıma keç`, (await cardText(p))?.slice(0, 1));
        if (await cardText(p)) {
          await card(p).locator('select').nth(1).selectOption({ index: 0 });
          await setTotal(p, '1');
          const r = card(p).locator('input:not([type=number])');
          await r.fill('rol testi');
          await r.dispatchEvent('change');
          await card(p).getByRole('button', { name: /^Yadda saxla$/ }).click();
          await wait(p, 300);
          show(`R ${email} count save toast`, await toastKinds(p));
        }
      }
    }
  }
} finally {
  await browser.close();
}
