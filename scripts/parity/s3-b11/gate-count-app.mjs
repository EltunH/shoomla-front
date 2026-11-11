// Gate S3 B11e1 (round 1) on the app (MSW mock): toast kinds (role + start-border colour) of the count / delete texts,
// Escape / outside click on the count, delete and stale cards, «0» and a positive save, the Ziyan row of a shortfall,
// «Bütün bağlar», roles, double clicks (one request), console errors.
// Usage: node scripts/parity/s3-b11/gate-count-app.mjs [width] [part: main|all|role|dbl]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'main';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dlg = (p) => p.getByRole('dialog').last();
const dlgText = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? null);
const toastKinds = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert]')].filter((e) => e.closest('ol, section, [data-toaster], body') && !e.closest('[role=dialog]')).map((e) => { const c = getComputedStyle(e); return `${e.getAttribute('role')} ${e.innerText.replace(/\n+/g, ' ').trim()} | start ${c.borderInlineStartColor || c.borderLeftColor}`; }).filter((t) => t.length > 12));
const total = async (p, v) => { await dlg(p).getByLabel(/İndi neçə var/).fill(v); await wait(p, 800); };
const toTara = async (p) => { await wait(p, 800); const t = p.getByRole('button', { name: 'Tara', exact: true }); if (!(await t.count())) return false; await t.click(); await wait(p, 900); return true; };
async function setFarm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(800);
}
const watch = (p) => { const errs = []; p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 200)); }); p.on('pageerror', (e) => errs.push(`pageerror ${e.message.slice(0, 200)}`)); return errs; };

try {
  if (part === 'main') {
    const p = await openApp(browser, '/materials', width);
    const errs = watch(p);
    await toTara(p);
    await p.getByRole('button', { name: 'Sayım', exact: true }).click();
    await dlg(p).getByTestId('tara-count-system').waitFor();
    show('M1 Yer «—» option', await dlg(p).getByLabel('Yer').evaluate((s) => [...s.options].filter((o) => o.text.trim() === '—').map((o) => `value=${o.value} disabled=${o.disabled}`)));
    await p.keyboard.press('Escape');
    await wait(p);
    show('M2 after Escape open', !!(await dlgText(p)));
    await p.mouse.click(5, 5);
    await wait(p);
    show('M3 after outside click open', !!(await dlgText(p)));
    await total(p, '0');
    show('M4 total 0', await dlg(p).getByTestId('tara-count-diff').innerText());
    const sys = (await dlg(p).getByTestId('tara-count-system').innerText()).split(' ')[0];
    await total(p, sys);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 400);
    show('M5 no-diff toast', await toastKinds(p));
    await wait(p, 4500);
    await p.getByRole('button', { name: 'Sayım', exact: true }).click();
    await dlg(p).getByTestId('tara-count-system').waitFor();
    await total(p, String(Number(sys) + 5));
    await dlg(p).getByLabel(/Fərqin səbəbi/).fill('artıq tapıldı');
    await wait(p, 300);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 900);
    show('M6 surplus toast', await toastKinds(p));
    show('M6 open after save', !!(await dlgText(p)));
    await wait(p, 4500);
    // shortfall → Ziyan row
    await p.getByRole('button', { name: 'Sayım', exact: true }).click();
    await dlg(p).getByTestId('tara-count-system').waitFor();
    await total(p, String(Number(sys) + 5 - 2));
    await dlg(p).getByLabel(/Fərqin səbəbi/).fill('sınıb gate');
    await wait(p, 300);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 900);
    show('M7 shortfall toast', await toastKinds(p));
    await wait(p, 4500);
    // trash on a type with receipts
    await p.getByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Plastik yeşik' }).click();
    await wait(p, 400);
    show('M8 has-receipts toast', await toastKinds(p));
    await p.getByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Köhnə səbət' }).click();
    await wait(p);
    await p.mouse.click(5, 5);
    await wait(p);
    show('M9 delete card after outside click open', !!(await dlgText(p)));
    await dlg(p).getByRole('button', { name: 'İmtina' }).click();
    await wait(p);
    // Ziyan journal
    await p.goto(p.url().replace(/\/materials.*$/, '/finance?tab=write-offs'));
    await wait(p, 1500);
    show('M10 (full reload resets the MSW data: always empty here; the real check is gate-count-app-ziyan.mjs)', await p.evaluate(() => [...document.querySelectorAll('tr, li, [role=row]')].map((e) => e.innerText.replace(/\n+/g, ' | ')).filter((t) => /Tara sayım/.test(t)).slice(0, 3)));
    // stale: Escape / outside click
    await p.goto(p.url().replace(/\/finance.*$/, '/finance?tab=opex'));
    await p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first().waitFor();
    await p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first().click();
    await wait(p);
    await dlg(p).getByRole('textbox').fill('test ləğv');
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
    await wait(p, 900);
    show('M11 stale', await dlgText(p));
    await p.keyboard.press('Escape');
    await wait(p);
    await p.mouse.click(5, 5);
    await wait(p);
    show('M11 after Escape + outside open', !!(await dlgText(p)));
    await dlg(p).getByRole('button', { name: 'Aydındır' }).click();
    await wait(p);
    show('M12 after Aydındır', { open: !!(await dlgText(p)), url: new URL(p.url()).pathname + new URL(p.url()).search });
    show('console', errs);
  }
  if (part === 'all') {
    const p = await openApp(browser, '/materials', width);
    const errs = watch(p);
    await setFarm(p, 'Bütün bağlar');
    await toTara(p);
    show('A1 Sayım count', await p.getByRole('button', { name: 'Sayım', exact: true }).count());
    const trash = p.getByRole('button', { name: /^Sil \(yalnız qəbzsiz növ\)/ });
    show('A2 trash count', await trash.count());
    if (await trash.count()) { await trash.first().click(); await wait(p, 400); show('A2 trash toast', await toastKinds(p)); show('A2 open', !!(await dlgText(p))); }
    // stale → «Sayıma keç» in «Bütün bağlar»
    await p.goto(p.url().replace(/\/materials.*$/, '/finance?tab=opex'));
    await wait(p, 1200);
    const b = p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first();
    show('A3 MS-002 cancel', await b.count());
    if (await b.count()) {
      await b.click();
      await wait(p);
      await dlg(p).getByRole('textbox').fill('test ləğv');
      await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
      await wait(p, 900);
      show('A3 stale', (await dlgText(p))?.slice(0, 1));
      const go = dlg(p).getByRole('button', { name: 'Sayıma keç' });
      if (await go.count()) {
        await go.click();
        await wait(p, 1500);
        show('A3 after Sayıma keç', { url: new URL(p.url()).pathname, open: (await dlgText(p))?.slice(0, 1) ?? null, toasts: await toastKinds(p), taraActive: await p.getByRole('button', { name: 'Tara', exact: true }).getAttribute('aria-pressed').catch(() => null) });
      }
    }
    show('console', errs);
  }
  if (part === 'role') {
    for (const who of ['menecer', 'muhasib', 'operator', 'baxis', 'aqronom', 'yeni']) {
      const p = await openApp(browser, '/materials', width, 900, `${who}@shoomla.az`);
      const ok = await toTara(p);
      const say = p.getByRole('button', { name: 'Sayım', exact: true });
      const info = { tara: ok, sayim: ok ? await say.count() : null, trash: ok ? await p.getByRole('button', { name: /^Sil \(yalnız qəbzsiz növ\)/ }).count() : null };
      if (who === 'yeni' && info.sayim) { await say.click(); await wait(p, 500); info.click = { toasts: await toastKinds(p), open: !!(await dlgText(p)) }; }
      show(`R ${who} materials`, info);
      await p.goto(p.url().replace(/\/materials.*$/, '/finance?tab=opex'));
      await wait(p, 1500);
      const b = p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first();
      const n = await b.count();
      show(`R ${who} MS-002 cancel`, n);
      if (n) {
        await b.click();
        await wait(p);
        await dlg(p).getByRole('textbox').fill('test ləğv');
        await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
        await wait(p, 900);
        show(`R ${who} stale`, await dlgText(p));
      }
      await p.context().close();
    }
  }
  if (part === 'dbl') {
    const p = await openApp(browser, '/materials', width);
    const reqs = [];
    p.on('request', (r) => { if (/\/tara\/(counts$|types\/)/.test(r.url()) && r.method() !== 'GET') reqs.push(`${r.method()} ${r.url().replace(/^.*\/v1/, '')}`); });
    await toTara(p);
    await p.getByRole('button', { name: 'Sayım', exact: true }).click();
    await dlg(p).getByTestId('tara-count-system').waitFor();
    const sys = (await dlg(p).getByTestId('tara-count-system').innerText()).split(' ')[0];
    await total(p, String(Number(sys) - 1));
    await dlg(p).getByLabel(/Fərqin səbəbi/).fill('qoşa klik');
    await wait(p, 300);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).dblclick();
    await wait(p, 1200);
    show('D1 count requests', reqs.splice(0));
    await p.getByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Köhnə səbət' }).click();
    await wait(p);
    await dlg(p).getByRole('button', { name: 'Sil', exact: true }).dblclick();
    await wait(p, 1200);
    show('D2 delete requests', reqs.splice(0));
    show('D2 open', !!(await dlgText(p)));
    // typing while the preview is in flight: Save must stay off until the answer for the latest figure
    await p.getByRole('button', { name: 'Sayım', exact: true }).click();
    await dlg(p).getByTestId('tara-count-system').waitFor();
    const sys2 = (await dlg(p).getByTestId('tara-count-system').innerText()).split(' ')[0];
    await dlg(p).getByLabel(/İndi neçə var/).fill(sys2);
    await wait(p, 900);
    await dlg(p).getByLabel(/İndi neçə var/).fill(String(Number(sys2) - 3));
    const btn = dlg(p).getByRole('button', { name: 'Yadda saxla' });
    show('D3 right after typing', { diff: await dlg(p).getByTestId('tara-count-diff').innerText(), disabled: await btn.isDisabled(), reason: await dlg(p).getByLabel(/Fərqin səbəbi/).count() });
  }
} finally {
  await browser.close();
}
