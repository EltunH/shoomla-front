// S3 group LF step 1: the app's current state (read only) of every LF row on http://localhost:5173 (MSW mock), Sahib
// unless named: land term toggle and tree figures (LND-13, LND-11), the staff sheet note, staff month dialog and the
// complete footer (FW-15, FW-16, FW-20), the plan drawer «Bağ» and info line (FW-22), the stock search, zero rows,
// Operator callout and bulk-price meta (M-10, M-11, M-12, M-17), the bell badge (AR-18). Nothing is saved: dialogs and
// drawers are opened and closed only (MSW state is per page load).
// Usage: node scripts/parity/s3-lf/lf-app-today.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const APP = 'http://localhost:5173';
const go = async (p, path) => { await p.goto(APP + path); await p.waitForLoadState('networkidle'); await wait(p, 900); };
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const dialog = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
  if (!d) return null;
  const r = d.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    selects: [...d.querySelectorAll('select')].map((s) => `${s.disabled ? 'DISABLED ' : ''}${s.value} | ${[...s.options].map((o) => o.text).join(' / ')}`),
  };
});
const mainLines = (p, n = 120) => p.evaluate((n) => (document.querySelector('main') ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);

const p = await openApp(browser, '/', width);
try {
  await step('AR-18 bell', async () => {
    show('AR-18 bell badge', await p.evaluate(() => {
      const a = document.querySelector('a[aria-label="Xəbərdarlıqlar"]');
      if (!a) return null;
      const s = a.querySelector('span');
      return { text: s?.innerText, title: s?.title, bg: s && getComputedStyle(s).backgroundColor };
    }));
  });

  await step('LND-13 toggle', async () => {
    await go(p, '/orchards');
    show('LND-13 toggle', await p.evaluate(() => {
      const label = [...document.querySelectorAll('span')].find((s) => /^TERM.NOLOG.YA$/i.test(s.innerText.trim()));
      if (!label) return null;
      const row = label.parentElement;
      return [...row.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} | disabled ${b.disabled} | ${Math.round(r.width)}x${Math.round(r.height)} | wrapper title ${b.parentElement?.getAttribute('title') ?? b.closest('[title]')?.getAttribute('title') ?? ''}`; });
    }));
  });

  await step('LND-11 trees', async () => {
    const l = await mainLines(p, 140);
    show('LND-11 KPI / header / summaries', l.filter((t) => /ağac|Ağac|AĞAC|tutum/i.test(t)).slice(0, 20));
    show('LND-11 KPI hint', await p.evaluate(() => [...document.querySelectorAll('[title]')].map((e) => e.title).filter((t) => /Tutum/.test(t)).slice(0, 2)));
    // Desktop: the name link of the table row; phone: the card (ParcelTable.tsx:89, ParcelCardList.tsx).
    const row = p.locator('main a').filter({ hasText: /\d+-(ci|cı|cu|cü) kvartal/ }).first();
    if (await row.count()) {
      await row.click(); await wait(p, 900);
      const d = await mainLines(p, 60);
      show('LND-11 detail size', d.filter((t) => / ha · .*ağac|tutum/.test(t)).slice(0, 3));
    } else show('LND-11 detail', 'no row found');
  });

  await step('FW-16 / FW-15 attendance', async () => {
    await go(p, '/field-work');
    await p.getByRole('button', { name: 'Davamiyyət tabeli' }).first().click(); await wait(p, 900);
    const l = await mainLines(p, 200);
    show('FW-16 staff note', l.filter((t) => /^İşdə-günlər/.test(t)));
    show('FW month input', await p.locator('main input[type=month]').first().inputValue().catch(() => null));
    const i = l.findIndex((t) => /Daimi işçilər/.test(t));
    show('FW staff rows', l.slice(i, i + 20));
    const staff = p.locator('main button[title="İştirak etdiyi iş qeydləri"], main [title="İştirak etdiyi iş qeydləri"]').first();
    if (await staff.count()) {
      await staff.click(); await wait(p, 800);
      const d = await dialog(p);
      show('FW-15 staff dialog', { box: d?.box, text: d?.text?.filter((t) => !/^\d+$/.test(t)) });
      await p.keyboard.press('Escape'); await wait(p, 400);
      show('FW-15 after Escape open', Boolean(await dialog(p)));
    } else show('FW-15 staff row', 'none');
  });

  await step('FW-20 complete', async () => {
    await go(p, '/field-work');
    const b = p.getByRole('button', { name: 'Tamamla' }).first();
    if (await b.count()) {
      await b.click(); await wait(p, 900);
      show('FW-20 footer note', (await dialog(p))?.text?.filter((t) => /^Fakt yalnız/.test(t)));
      await p.keyboard.press('Escape'); await wait(p, 400);
    } else show('FW-20 Tamamla', 'none on the first page');
  });

  await step('FW-22 plan drawer', async () => {
    await go(p, '/field-work');
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click(); await wait(p, 900);
    const d = await dialog(p);
    show('FW-22 drawer selects', d?.selects?.slice(0, 2));
    show('FW-22 info line', d?.text?.filter((t) => /^Axşam faktı/.test(t)));
    show('FW-22 info bold', await p.evaluate(() => [...document.querySelectorAll('[role=dialog] span')].find((s) => /^Axşam faktı/.test(s.innerText.trim()))?.querySelectorAll('b, strong').length ?? null));
    await p.keyboard.press('Escape'); await wait(p, 400);
  });

  await step('M-10 search', async () => {
    await go(p, '/materials');
    const inp = p.locator('main input[type=text]').first();
    show('M-10 placeholder', await inp.getAttribute('placeholder'));
    for (const q of ['parsinka', 'PARSİNKA', 'zzz', '   ']) {
      await inp.fill(q); await wait(p, 600);
      const l = await mainLines(p, 200);
      show(`M-10 «${q}»`, l.filter((t) => /qeyd$|Təmizlə|uyğun/.test(t)).slice(0, 10));
    }
    await inp.fill(''); await wait(p, 400);
  });

  await step('M-11 zero rows', async () => {
    const l = await mainLines(p, 300);
    show('M-11 rows with 0', l.filter((t) => /^0 (ədəd|metr|kq|litr)$/.test(t)));
    show('M-11 group heads', l.filter((t) => /^\d+ qeyd$/.test(t)));
  });

  await step('M-17 bulk price', async () => {
    const b = p.getByRole('button', { name: 'Toplu qiymət ver' }).first();
    if (await b.count()) {
      await b.click(); await wait(p, 900);
      const d = await dialog(p);
      show('M-17 bulk dialog', { box: d?.box, text: d?.text?.slice(0, 24) });
      await p.keyboard.press('Escape'); await wait(p, 400);
    } else show('M-17 button', 'none');
  });

  await step('LND-13 settings', async () => {
    await go(p, '/registry/config');
    const l = await mainLines(p, 120);
    const i = l.findIndex((t) => /səviyyənin adı/.test(t));
    show('LND-13 settings term rows', l.slice(i, i + 12));
  });
} finally {
  await p.context().close();
}

const op = await openApp(browser, '/materials', width, 900, 'operator@shoomla.az');
try {
  await step('M-12 operator', async () => {
    await go(op, '/materials');
    const l = await mainLines(op, 40);
    show('M-12 operator callout', l.filter((t) => /yalnız|baxış/i.test(t)).slice(0, 3));
    show('M-12 operator buttons', await op.locator('main button').evaluateAll((a) => a.filter((b) => b.offsetParent && /^(İmport|İxrac|Alış|Transfer|Sayım|Toplu qiymət ver)$/.test(b.innerText.trim())).map((b) => b.innerText.trim())));
  });
  await step('LND-13 operator land', async () => {
    await go(op, '/orchards');
    show('operator /orchards', (await mainLines(op, 6)));
  });
} finally {
  await op.context().close();
}

const vw = await openApp(browser, '/orchards', width, 900, 'baxis@shoomla.az');
try {
  await step('LND-13 viewer toggle', async () => {
    await go(vw, '/orchards');
    show('viewer toggle', await vw.evaluate(() => {
      const label = [...document.querySelectorAll('span')].find((s) => /^TERM.NOLOG.YA$/i.test(s.innerText.trim()));
      return label ? [...label.parentElement.querySelectorAll('button')].map((b) => `${b.innerText.trim()} disabled ${b.disabled}`) : null;
    }));
    show('viewer callout', (await mainLines(vw, 30)).filter((t) => /yalnız/i.test(t)));
  });
} finally {
  await vw.context().close();
  await browser.close();
}
