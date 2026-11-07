// M4 part A: Kassa & Balanslar (section cards, Bu gün, Alacaq / Verəcək, bağlararası, İlkin qalıq, detail modals), the
// kassa cards + «Kassa sayımı» + «Kassa hərəkətləri» journal, and the «Kassa əməliyyatı» drawer on the prototype with
// the owner's data. Maps: wiki/prototype/Finance Kassa Logic.md, Finance Cashbook Logic.md, Finance Kassa Drawer Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-a/kassa.mjs [width] [sections|cashbook|drawer|all]
import { chromium, openFin, modal, toasts, show, st, LOGINS } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (p) => part === 'all' || part === p;
const browser = await chromium.launch();

const mainText = (p) => p.locator('main').first().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const card = (p, label) => p.locator('main div', { has: p.locator(`div:text-is("${label}")`) }).last();
const clickCard = async (p, label) => { await p.locator('main').getByText(label, { exact: true }).first().click(); await p.waitForTimeout(500); };
const after = (t, from, n) => { const i = t.findIndex((x) => x.startsWith(from)); return i >= 0 ? t.slice(i, i + n) : null; };
const pick = async (p, placeholder, label, nth = 0) => {
  await p.locator(`input[placeholder="${placeholder}"]`).nth(nth).click();
  await p.waitForTimeout(300);
  const items = await p.evaluate((label) => {
    const dd = [...document.querySelectorAll('div[data-selbox] div')].find((d) => getComputedStyle(d).position === 'absolute' && d.offsetParent);
    if (!dd) return [];
    const kids = [...dd.children].filter((k) => k.innerText.trim());
    const hit = label ? kids.find((k) => k.innerText.trim() === label) : kids[0];
    if (hit) hit.click();
    return kids.map((k) => k.innerText.trim());
  }, label ?? null);
  await p.waitForTimeout(300);
  return items;
};

try {
  if (on('sections')) {
    for (const farm of ['Quba Bağı', 'QA-SEZON', 'Bütün bağlar']) {
      const p = await openFin(browser, width, { tab: 'Kassa', farm });
      const t = await mainText(p);
      show(`K0 ${farm} cards`, after(t, 'Bu gün', 16));
      show(`K0 ${farm} card styles`, await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.children.length >= 2 && d.children.length <= 3 && /^(Bu gün|Alacaq — kənar|Alacaq — bağlararası|Verəcək — kənar|Verəcək — bağlararası)$/.test((d.children[0].textContent||"").trim())).map((d) => { const c = getComputedStyle(d); const v = getComputedStyle(d.children[1]); return `${d.children[0].textContent} | ${c.backgroundColor} ${c.borderTopStyle} ${c.borderTopWidth} ${c.borderTopColor} ${c.padding} | ${v.fontSize}/${v.fontWeight} ${v.color}`; })));
      show(`K1 ${farm} Bu gün`, after(t, 'Verəcəyik — bu gün', 22));
      if (farm !== 'Bütün bağlar') {
        await clickCard(p, 'Alacaq — kənar');
        let u = await mainText(p);
        show(`K2 ${farm} Alacaq kənar`, after(u, 'Alacaq — kənar tərəflər', 14));
        const chip = p.locator('main button', { hasText: /^(0-30|31-60|61-90|90\+) gün:/ });
        show(`K2 ${farm} aging chips`, await chip.allInnerTexts());
        if (await chip.count()) {
          await chip.first().click(); await p.waitForTimeout(400);
          show(`K2 ${farm} after chip`, (await p.locator('main button', { hasText: /Hamısı ×|gün:/ }).allInnerTexts()));
          await p.getByRole('button', { name: 'Hamısı ×' }).click().catch(() => {}); await p.waitForTimeout(300);
        }
        const arRow = p.locator('main .agri-row[title^="Sətrə klik — tərəfin"]');
        if (await arRow.count()) {
          await arRow.first().click(); await p.waitForTimeout(500);
          show(`K3 ${farm} party detail`, await modal(p));
          const item = p.locator('.agri-row[title="Sətrə klik — satışın tam detalı"]');
          if (await item.count()) { await item.first().click(); await p.waitForTimeout(500); show(`K3 ${farm} nisyə detail`, await modal(p)); }
          await p.keyboard.press('Escape'); await p.waitForTimeout(200);
          show(`K3 ${farm} open after Escape`, Boolean(await modal(p)));
          await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(300);
        }
        await clickCard(p, 'Verəcək — kənar');
        u = await mainText(p);
        show(`K4 ${farm} Verəcək kənar`, after(u, 'Verəcək — kənar tərəflər', 18));
        const typeChips = p.locator('main button', { hasText: /^(Hamısı|Təchizatçı|İşçi \/ briqada|Torpaq sahibi)$/ });
        show(`K4 ${farm} type chips`, await typeChips.allInnerTexts());
        if (await typeChips.count() > 1) { await typeChips.nth(1).click(); await p.waitForTimeout(300); show(`K4 ${farm} type filtered`, after(await mainText(p), 'Verəcək — kənar tərəflər', 10)); await typeChips.first().click(); }
        await p.getByRole('button', { name: 'Tarix ↓' }).click().catch(() => {}); await p.waitForTimeout(300);
        show(`K4 ${farm} sort by date`, after(await mainText(p), 'Məbləğ ↓', 12));
        await p.locator('input[title="Bu tarixdən"]').fill('2026-07-01'); await p.waitForTimeout(300);
        await p.locator('input[title="Bu tarixə"]').fill('2026-07-31'); await p.waitForTimeout(400);
        show(`K4 ${farm} range`, (await mainText(p)).filter((x) => /Bu aralıqda|tarix: gözlənilən/.test(x)));
        const sched = p.locator('main button[title^="Ödəniş qrafiki (S2d)"]');
        show(`K4 ${farm} schedule chips`, await sched.allInnerTexts().then((a) => a.slice(0, 3)));
        const ob = p.getByRole('button', { name: '+ İlkin qalıq' });
        show(`K5 ${farm} İlkin qalıq buttons`, await ob.count());
        if (await ob.count()) {
          await ob.first().click(); await p.waitForTimeout(400);
          show(`K5 ${farm} ob modal`, await modal(p));
          await p.getByRole('button', { name: 'Yaz', exact: true }).click(); await p.waitForTimeout(200);
          show(`K5 ${farm} ob empty`, (await modal(p)).text.filter((x) => /seçin|0-dan|Tarix/.test(x)));
          const sel = p.locator('select').filter({ has: p.locator('option', { hasText: '— seçin' }) }).last();
          const opts = await sel.locator('option').allInnerTexts();
          if (opts.length > 1) await sel.selectOption({ index: 1 });
          await p.waitForTimeout(200);
          for (const v of ['0', '-5', '1 250,50']) {
            await p.locator('input[placeholder="məs. 1 250,50"]').fill(v); await p.waitForTimeout(250);
            show(`K5 ${farm} ob amount «${v}»`, { err: (await modal(p)).text.filter((x) => /Məbləğ|Tarix|artıq var|bağlı/.test(x)), save: (await modal(p)).buttons.at(-1) });
          }
          await p.locator('input[type="date"][max]').last().fill('2099-01-01'); await p.waitForTimeout(250);
          show(`K5 ${farm} ob future`, (await modal(p)).text.filter((x) => /gələcək/.test(x)));
          await p.locator('button', { hasText: /^×$/ }).last().click(); await p.waitForTimeout(200);
        }
        await clickCard(p, 'Alacaq — bağlararası');
        show(`K6 ${farm} arB`, after(await mainText(p), 'Alacaq — bağlararası', 8));
        await clickCard(p, 'Verəcək — bağlararası');
        show(`K6 ${farm} apB`, after(await mainText(p), 'Verəcək — bağlararası', 8));
      } else {
        await clickCard(p, 'Verəcək — bağlararası');
        show('K7 all apB', after(await mainText(p), 'Verəcək — bağlararası', 12));
        const q = p.getByRole('button', { name: 'Qaytar' });
        if (await q.count()) { await q.first().click(); await p.waitForTimeout(500); show('K7 Qaytar drawer', (await modal(p))?.inputs); }
      }
      await p.context().close();
    }
  }

  if (on('cashbook')) {
    for (const farm of ['Quba Bağı', 'Bütün bağlar']) {
      const p = await openFin(browser, width, { tab: 'Kassa', farm });
      const t = await mainText(p);
      show(`C0 ${farm} kassa cards`, t.filter((x, i) => /kassa qalığı|Ümumi kassa qalığı/.test(x) || /kassa qalığı$/.test(t[i - 1] || '') || /^son sayım|sayım aparılmayıb|indi kassada|Hər bağın/.test(x)));
      show(`C1 ${farm} journal head`, after(t, 'Kassa hərəkətləri', 14));
      const rows = p.locator('main table tbody tr');
      show(`C1 ${farm} rows`, { n: await rows.count(), first: await rows.evaluateAll((r) => r.slice(0, 3).map((x) => x.innerText.replace(/\s+/g, ' ').trim())) });
      show(`C1 ${farm} more`, t.filter((x) => /daha köhnə hərəkət/.test(x)));
      if (farm === 'Quba Bağı') {
        for (const chip of ['Satış', 'Məsrəf & Sərmayə', 'Anbar alışı', 'Köçürmə', 'Mədaxil/Məxaric', 'Sahibkar çıxışı', 'ÖD — alınan', 'ÖD — verilən']) {
          await p.getByRole('button', { name: chip, exact: true }).click(); await p.waitForTimeout(400);
          const u = await mainText(p);
          show(`C2 chip ${chip}`, { n: await rows.count(), hint: u.filter((x) => /Burada yalnız|Cəmi (alınan|verilən)|Hələ kassa hərəkəti/.test(x)), first: await rows.first().innerText().then((x) => x.replace(/\s+/g, ' ')).catch(() => null) });
        }
        await p.getByRole('button', { name: 'Hamısı', exact: true }).last().click(); await p.waitForTimeout(300);
        await p.locator('input[placeholder="hərəkətlərdə axtar…"]').fill('ÖD-0'); await p.waitForTimeout(400);
        show('C3 search ÖD-0', { chip: (await mainText(p)).filter((x) => /qeyd|nəticə|\d+ \/ \d+/.test(x)).slice(0, 3), n: await rows.count() });
        await p.locator('input[placeholder="hərəkətlərdə axtar…"]').fill(''); await p.waitForTimeout(300);
        show('C3 cancel buttons', await p.locator('main button[title="Ödənişi ləğv et"]').count());
        await rows.first().click(); await p.waitForTimeout(400);
        show('C4 movement detail', await modal(p));
        await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(300);
        const cnt = p.getByRole('button', { name: /Kassanı say/ });
        await cnt.first().click(); await p.waitForTimeout(400);
        show('C5 count modal', await modal(p));
        const sys = (await modal(p)).text[3];
        const inp = p.locator('input[placeholder="məs. 5 230,50"]');
        for (const v of ['', 'abc', '-10', '0', String(sys).replace(/[^\d,]/g, ''), '999999', '1 000,50']) {
          await inp.fill(v); await p.waitForTimeout(250);
          const m = await modal(p);
          show(`C6 counted «${v}»`, { diff: m.text.filter((x) => /Sayılan məbləği|Fərq yoxdur|Artıq|Əskik/.test(x)), reason: m.inputs.filter((x) => /qəbzsiz/.test(x)).length, save: m.buttons.at(-1) });
        }
        await p.locator('input[placeholder="məs. qəbzsiz xırda xərc, sayım səhvi"]').fill('abcd'); await p.waitForTimeout(200);
        show('C7 reason abcd', (await modal(p)).buttons.at(-1));
        await p.getByRole('button', { name: 'Sayımı qeyd et' }).click(); await p.waitForTimeout(300);
        show('C7 grey click toasts', await toasts(p));
        await p.locator('input[placeholder="məs. qəbzsiz xırda xərc, sayım səhvi"]').fill('abcde'); await p.waitForTimeout(200);
        await p.getByRole('button', { name: 'Sayımı qeyd et' }).click(); await p.waitForTimeout(500);
        show('C8 saved toasts', await toasts(p));
        show('C8 card after', (await mainText(p)).filter((x) => /^son sayım/.test(x)));
        show('C8 first journal row', await rows.first().innerText().then((x) => x.replace(/\s+/g, ' ')));
      }
      await p.context().close();
    }
    const b = await openFin(browser, width, { tab: 'Kassa', email: LOGINS.baxis });
    show('C9 Baxış count buttons', await b.getByRole('button', { name: /Kassanı say/ }).count());
    show('C9 Baxış ÖD cancel buttons', await b.locator('main button[title="Ödənişi ləğv et"]').count());
    await b.context().close();
  }

  if (on('drawer')) {
    const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
    await p.getByRole('button', { name: 'Kassa əməliyyatı', exact: true }).click(); await p.waitForTimeout(500);
    show('R0 transfer', await modal(p));
    const amt = p.locator('input[placeholder="0.00"]');
    await amt.fill('10'); await p.waitForTimeout(200);
    show('R1 amount 10 no other farm', (await modal(p)).buttons.at(-1));
    const other = p.locator('select').filter({ has: p.locator('option', { hasText: '— bağ seçin *' }) }).first();
    show('R1 other options', await other.locator('option').allInnerTexts());
    await other.selectOption({ label: 'QA-SEZON' }); await p.waitForTimeout(300);
    show('R2 Pul gətir from QA-SEZON', (await modal(p)).text.filter((x) => /qalıq|Tapşırıq|Ödəyən|Aktiv bağ/.test(x)));
    await amt.fill('99999999'); await p.waitForTimeout(200);
    show('R3 overdraft (in)', (await modal(p)).text.filter((x) => /kassasında qalıq/.test(x)));
    await p.getByRole('button', { name: 'Pul göndər — digər bağa' }).click(); await p.waitForTimeout(200);
    show('R3 overdraft (out)', (await modal(p)).text.filter((x) => /kassasında qalıq/.test(x)));
    await amt.fill('10'); await p.waitForTimeout(200);
    show('R4 sender list', await pick(p, 'işçi axtar…', null, 1));
    show('R4 taps list', await pick(p, 'işçi axtar…', null, 0));
    show('R4 save', (await modal(p)).buttons.at(-1));
    const op = p.locator('select').first();
    for (const v of ['cixis', 'medaxil', 'mexaric']) {
      await op.selectOption(v); await p.waitForTimeout(300);
      const m = await modal(p);
      show(`R5 op ${v}`, { text: m.text.slice(2, 14), inputs: m.inputs, save: m.buttons.at(-1) });
    }
    await p.locator('input[placeholder="məs. bank kreditinin qaytarılması"]').fill('ab'); await p.waitForTimeout(200);
    show('R6 mexaric note ab', (await modal(p)).text.filter((x) => /Məxaric üçün/.test(x)));
    await p.locator('input[placeholder="məs. bank kreditinin qaytarılması"]').fill('abc'); await p.waitForTimeout(200);
    show('R6 mexaric note abc', { err: (await modal(p)).text.filter((x) => /Məxaric üçün/.test(x)), save: (await modal(p)).buttons.at(-1) });
    await p.context().close();
    const q = await openFin(browser, width, { tab: 'Kassa', farm: 'Bütün bağlar' });
    await q.getByRole('button', { name: 'Kassa əməliyyatı', exact: true }).click(); await q.waitForTimeout(500);
    show('R7 all farms transfer', await modal(q));
    await q.context().close();
  }
} finally {
  await browser.close();
}
