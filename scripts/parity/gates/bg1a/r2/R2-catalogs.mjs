// Gate BG1a round 2: re-check of G-9 (product category with no chip), G-11 («Bütün bağlar» sorts per product),
// G-15 / G-16 (hand norm texts), G-18 (base materials and finance categories on every orchard), G-23 (finance quick add
// of a look-alike) and G-27 («oxşar ad var» for system rows), with the controls that read the same data. App only.
// Usage: node scripts/parity/gates/bg1a/r2/R2-catalogs.mjs [width=1280] [part=all]
// Parts: prodcat, varieties, tasks, seed, quick, similar
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (n) => part === 'all' || part === n;
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const writes = [];
const errors = [];

const watch = (p, who) => {
  p.on('request', (r) => {
    if (r.url().includes('/v1/') && r.method() !== 'GET' && !/preview/.test(r.url())) writes.push(`${who} ${r.method()} ${new URL(r.url()).pathname} ${r.postData() ?? ''}`.slice(0, 200));
  });
  p.on('response', (r) => { if (r.url().includes('/v1/') && r.status() >= 400) errors.push(`${who} ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${who} ${m.text().slice(0, 160)}`); });
};
const go = async (p, to) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, to);
  await wait(p, 1400);
};
const dlg = (p) => p.locator('[role="dialog"], [role="alertdialog"]').last();
const modal = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!card) return null;
  const b = card.getBoundingClientRect();
  return {
    box: `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`,
    notes: card.innerText.split('\n').map((t) => t.trim()).filter((t) => /artıq var|Oxşar ad|oxşar|digər bağdan|yazılmayıb|bağ seçin|Norma/.test(t)),
    buttons: [...card.querySelectorAll('button')].filter((x) => x.innerText.trim()).map((x) => `${x.innerText.trim()}|${x.disabled ? 'disabled' : 'on'}`).slice(0, 8),
  };
});
const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => t && t.length > 1));
const clearToasts = (p) => p.evaluate(() => document.querySelectorAll('[data-toaster] li, [data-sonner-toast]').forEach((t) => t.remove())).then(() => wait(p, 150));
const closeAll = async (p) => { for (let i = 0; i < 4 && (await modal(p)); i += 1) { await p.keyboard.press('Escape'); await wait(p, 300); } };
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const listing = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const rows = [...main.querySelectorAll('tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim());
  const cards = [...main.querySelectorAll('ul[aria-label] > li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim());
  return {
    subtitle: main.querySelector('h1')?.nextElementSibling?.innerText ?? null,
    chips: [...main.querySelectorAll('[role=group] button')].map((b) => `${b.innerText.replace(/\s+/g, ' ').trim()}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`).filter((t) => t && !/^Yeni/.test(t)).slice(0, 14),
    rows: rows.length ? rows : cards,
  };
});
const pickFarm = async (p, farm) => {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name: new RegExp(`^${farm}`) }).click();
  await wait(p, 1200);
};
async function open(path, email = 'sahib@shoomla.az') {
  const p = await openApp(browser, path, width, 900, email);
  watch(p, email);
  await wait(p, 1300);
  return p;
}
const since = (n) => writes.slice(n);

try {
  if (on('prodcat')) {
    const p = await open('/registry/products');
    show('PC start', await listing(p));
    const add = async (typed, { dbl = false, chipFirst = null } = {}) => {
      await closeAll(p);
      if (chipFirst) {
        const chip = p.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: new RegExp(`^${chipFirst}`) }).first();
        if ((await chip.getAttribute('aria-pressed')) !== 'true') await chip.click();
        await wait(p, 300);
        show(`PC pressed before «${typed}»`, (await listing(p)).chips.filter((c) => c.endsWith('*')));
      }
      await p.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: 'Yeni kateqoriya' }).click();
      await wait(p, 400);
      await dlg(p).getByRole('textbox').first().fill(typed);
      await wait(p, 300);
      const btn = dlg(p).getByRole('button', { name: 'Əlavə et' });
      const disabled = await btn.isDisabled();
      const n = writes.length;
      await clearToasts(p);
      if (!disabled) { if (dbl) await btn.dblclick(); else await btn.click(); }
      await wait(p, 900);
      const l = await listing(p);
      return { disabled, toasts: await toasts(p), modal: await modal(p), subtitle: l.subtitle, pressed: l.chips.filter((c) => c.endsWith('*')), rows: l.rows.length, writes: since(n) };
    };
    for (const typed of ['Üzüm', 'üzüm', 'ÜZÜM', ' Üzüm ', 'Uzum', 'Meyvə', 'MEYVƏ', '', 'Ü']) show(`PC «${typed}»`, await add(typed));
    show('PC dblclick «Üzüm»', await add('Üzüm', { dbl: true }));
    show('PC «Üzüm» while «Meyvə» chip pressed', await add('Üzüm', { chipFirst: 'Meyvə' }));
    show('PC new «Sitrus R2»', await add('Sitrus R2'));
    show('PC «sitrus r2» (user category, no product)', await add('sitrus r2'));
    // Escape keeps nothing.
    await closeAll(p);
    await p.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: 'Yeni kateqoriya' }).click(); await wait(p, 300);
    await dlg(p).getByRole('textbox').first().fill('Üzüm');
    await p.keyboard.press('Escape'); await wait(p, 400);
    show('PC Escape', { modal: await modal(p), toasts: await toasts(p) });
    // The product form «Yeni kateqoriya» inline (a reader of the same category list): «Üzüm» is an existing base category.
    await closeAll(p);
    await p.getByRole('button', { name: 'Yeni məhsul' }).first().click(); await wait(p, 700);
    show('PC product form category options', await dlg(p).locator('select').first().evaluate((s) => [...s.options].map((o) => o.text)).catch(() => null));
    await closeAll(p);
    show('PC overflow', await overflow(p));
    await p.context().close();
  }

  if (on('varieties')) {
    const p = await open('/registry/varieties');
    const n = writes.length;
    await p.getByRole('button', { name: 'Yeni sort' }).click(); await wait(p, 500);
    await dlg(p).getByLabel(/^Sort adı/).fill('Fuji');
    await dlg(p).getByLabel(/^Məhsul/).selectOption({ label: 'Armud' });
    await wait(p, 300);
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 1000);
    show('V Fuji on Armud (Quba)', { toasts: await toasts(p), writes: since(n), rows: (await listing(p)).rows.filter((r) => /Fuji/.test(r)) });
    await pickFarm(p, 'Bütün bağlar');
    const all = await listing(p);
    show('V Bütün bağlar', { subtitle: all.subtitle, fuji: all.rows.filter((r) => /Fuji/.test(r)), n: all.rows.length, rows: all.rows });
    // Gala off in Quba only: the merge keeps it on (Şamaxı has it on).
    await pickFarm(p, 'Quba Bağı');
    const gala = p.locator(phone ? 'main li' : 'main tbody tr').filter({ has: p.getByText('Gala', { exact: true }) }).first();
    await gala.getByRole('switch').click(); await wait(p, 400);
    await dlg(p).getByRole('button', { name: /Deaktiv/ }).click(); await wait(p, 900);
    await pickFarm(p, 'Bütün bağlar');
    show('V Bütün bağlar after Gala off in Quba', (await listing(p)).rows.filter((r) => /Gala/.test(r)));
    // Reader: Məhsullar › Alma detail «Sortlar» under «Bütün bağlar» and Armud's.
    await go(p, '/registry/products');
    for (const name of ['Alma', 'Armud']) {
      await p.locator('main').getByText(name, { exact: true }).filter({ visible: true }).first().click(); await wait(p, 800);
      show(`V products detail ${name} (Bütün bağlar)`, await dlg(p).evaluate((d) => d.innerText.split('\n').map((t) => t.trim()).filter((t) => /Sort|Fuji|Gala|Golden|Simirenko/.test(t))).catch(() => null));
      await closeAll(p);
    }
    show('V overflow', await overflow(p));
    await p.context().close();
    // teskilat@ «Bütün bağlar» over f4 / f5.
    const q = await open('/registry/varieties', 'teskilat@shoomla.az');
    await pickFarm(q, 'Bütün bağlar').catch(() => {});
    show('V teskilat Bütün bağlar', await listing(q));
    await q.context().close();
  }

  if (on('tasks')) {
    const placeholders = (p) => p.locator('main').evaluate((m) =>
      [...m.querySelectorAll('input')].filter((i) => /Norma/.test(i.getAttribute('aria-label') ?? '')).map((i) => `${i.getAttribute('aria-label').replace('Norma — adambaşı/gün: ', '')} = «${i.value}» / ph «${i.placeholder}»`));
    const normBox = (p, name) => p.getByRole('textbox', { name: `Norma — adambaşı/gün: ${name}` }).locator('visible=true').first();
    const detail = async (p, name) => {
      await p.locator('main').getByRole('button', { name, exact: true }).filter({ visible: true }).first().click(); await wait(p, 800);
      const t = await dlg(p).evaluate((d) => d.innerText.split('\n').map((x) => x.trim()).filter(Boolean)).catch(() => []);
      await closeAll(p);
      const i = t.indexOf('Norma — adambaşı/gün');
      return i >= 0 ? t.slice(i, i + 2).join(' = ') : t.slice(0, 6).join(' | ');
    };
    const p = await open('/registry/tasks');
    show('T Quba placeholders', await placeholders(p));
    show('T Quba detail Budama', await detail(p, 'Budama'));
    show('T Quba detail Dərmanlama', await detail(p, 'Dərmanlama'));
    // Write Budama 7 in Quba (Enter), then read it from Şamaxı and «Bütün bağlar».
    const n = writes.length;
    await normBox(p, 'Budama').fill('7'); await normBox(p, 'Budama').press('Enter'); await wait(p, 900);
    show('T Budama 7 in Quba', { writes: since(n), toasts: await toasts(p) });
    show('T Quba detail Budama after 7', await detail(p, 'Budama'));
    await pickFarm(p, 'Şamaxı Bağı');
    show('T Şamaxı placeholders', await placeholders(p));
    // Şamaxı own Budama 2,5 too, then «Bütün bağlar» lists both.
    await normBox(p, 'Budama').fill('2,5'); await normBox(p, 'Budama').press('Enter'); await wait(p, 900);
    await pickFarm(p, 'Bütün bağlar');
    const all = await listing(p);
    show('T Bütün bağlar rows', all.rows.slice(0, 12));
    show('T Bütün bağlar detail Budama', await detail(p, 'Budama'));
    show('T Bütün bağlar detail Baxış (observation)', await detail(p, 'Müşahidə').catch(() => null));
    // Clear Quba's Budama: Quba's placeholder becomes Şamaxı's.
    await pickFarm(p, 'Quba Bağı');
    const m = writes.length;
    await normBox(p, 'Budama').fill(''); await normBox(p, 'Budama').press('Enter'); await wait(p, 900);
    show('T Quba Budama cleared', { writes: since(m), placeholders: (await placeholders(p)).filter((x) => /Budama/.test(x)) });
    show('T Quba detail Budama cleared', await detail(p, 'Budama'));
    // Reader of the task types: the field-work plan drawer still opens and lists tasks.
    await go(p, '/field-work');
    const plan = p.getByRole('button', { name: /Yeni plan|Plan yaz|Yeni iş/ }).first();
    show('T field-work plan button', await plan.count());
    if (await plan.count()) {
      await plan.click(); await wait(p, 1200);
      show('T field-work drawer', (await dlg(p).evaluate((d) => d.innerText.split('\n').filter(Boolean).slice(0, 8)).catch(() => null)));
      await closeAll(p);
    }
    show('T overflow', await overflow(p));
    await p.context().close();
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'menecer@shoomla.az']) {
      const q = await open('/registry/tasks', email);
      const rowsQ = (await listing(q)).rows.filter((r) => /^(Dərmanlama|Budama|Parsinka)/.test(r));
      show(`T ${email} Quba rows`, { rows: rowsQ, inputs: await placeholders(q) });
      show(`T ${email} Quba detail Budama`, await detail(q, 'Budama'));
      await pickFarm(q, 'Bütün bağlar');
      show(`T ${email} Bütün bağlar rows`, (await listing(q)).rows.filter((r) => /^(Dərmanlama|Budama|Parsinka)/.test(r)));
      show(`T ${email} Bütün bağlar detail Budama`, await detail(q, 'Budama'));
      await q.context().close();
    }
  }

  if (on('seed')) {
    for (const [email, farms] of [['yeni@shoomla.az', ['Test Bağı']], ['sezon@shoomla.az', ['Sezon Bağı', 'Böyük Bağ']], ['teskilat@shoomla.az', ['Bütün bağlar']], ['bos@shoomla.az', ['Bütün bağlar']]]) {
      const p = await open('/registry/materials', email);
      for (const farm of farms) {
        await pickFarm(p, farm).catch(() => {});
        await go(p, '/registry/materials');
        const mats = await listing(p);
        await go(p, '/registry/categories');
        const cats = await listing(p);
        await go(p, '/materials');
        const stock = await p.locator('main').evaluate((m) => m.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 30));
        show(`S ${email} ${farm}`, { materials: [mats.subtitle, mats.rows.slice(0, 9)], categories: [cats.subtitle, cats.chips], stock });
        if (farm !== 'Bütün bağlar') {
          await go(p, '/finance?tab=opex');
          const b = p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).first();
          if (await b.count()) {
            await b.click(); await wait(p, 1000);
            const inp = p.getByPlaceholder('kateqoriya axtar…').first();
            const value = await inp.inputValue().catch(() => null);
            await inp.click().catch(() => {}); await wait(p, 300);
            const list = await p.locator('[role="listbox"]').first().evaluate((e) => e.innerText.split('\n').filter(Boolean).slice(0, 20)).catch(() => null);
            show(`S ${email} ${farm} Məsrəf category`, { value, list });
            await closeAll(p);
          } else show(`S ${email} ${farm} Məsrəf`, 'no «Yeni məsrəf»');
          await go(p, '/materials');
          const buy = p.getByRole('button', { name: /Yeni alış|Alış/ }).first();
          if (await buy.count()) {
            await buy.click(); await wait(p, 1000);
            const mi = p.getByPlaceholder(/material/i).first();
            await mi.click().catch(() => {}); await wait(p, 400);
            show(`S ${email} ${farm} purchase material list`, await p.locator('[role="listbox"]').first().evaluate((e) => e.innerText.split('\n').filter(Boolean).slice(0, 12)).catch(() => null));
            await closeAll(p);
          }
        }
      }
      show(`S ${email} overflow`, await overflow(p));
      await p.context().close();
    }
  }

  if (on('quick')) {
    for (const [email, tab, btnName, kind] of [
      ['sahib@shoomla.az', 'opex', 'Yeni məsrəf', 'EXPENSE'],
      ['sahib@shoomla.az', 'capex', 'Sərmayə əlavə et', 'CAPEX'],
      ['muhasib@shoomla.az', 'opex', 'Yeni məsrəf', 'EXPENSE'],
    ]) {
      const p = await open(`/finance?tab=${tab}`, email);
      const openDrawer = async () => {
        await closeAll(p);
        await p.getByRole('button', { name: btnName, exact: true }).first().click(); await wait(p, 1100);
      };
      const ph = kind === 'CAPEX' ? 'kateqoriya axtar və seçin…' : 'kateqoriya axtar…';
      const list = async (q) => {
        const inp = p.getByPlaceholder(ph).first();
        await inp.click(); await inp.fill(q); await wait(p, 500);
        return p.locator('[role="listbox"]').first().evaluate((e) => e.innerText.split('\n').filter(Boolean)).catch(() => null);
      };
      const state = async () => ({
        value: await p.getByPlaceholder(ph).first().inputValue().catch(() => null),
        note: await dlg(p).getByRole('status').allInnerTexts().then((a) => a.filter((t) => /Oxşar/.test(t))).catch(() => []),
        toasts: await toasts(p),
      });
      const quick = async (q, { dbl = false } = {}) => {
        const opts = await list(q);
        const n = writes.length;
        await clearToasts(p);
        const item = p.getByText(new RegExp(`«${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}».*yeni kateqoriya kimi əlavə et`)).first();
        if (!(await item.count())) return { opts, quick: 'no quick add item' };
        if (dbl) await item.dblclick(); else await item.click();
        await wait(p, 900);
        return { opts: opts?.slice(0, 4), ...(await state()), writes: since(n) };
      };
      await openDrawer();
      const target = kind === 'CAPEX' ? (await list('')).find((t) => !/^\+|Yeni/.test(t)) : 'Kommunal';
      show(`Q ${email} ${tab} first category`, target);
      show(`Q ${email} ${tab} «${target}.»`, await quick(`${target}.`));
      // Layout of the note: its box against the category field and the next field.
      show(`Q ${email} ${tab} note layout`, await dlg(p).evaluate((d, phText) => {
        const note = [...d.querySelectorAll('[role=status]')].find((s) => /Oxşar/.test(s.innerText));
        const inp = d.querySelector(`input[placeholder="${phText}"]`);
        const field = inp?.closest('div[class*="grid"] > *') ?? inp?.parentElement;
        const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); };
        const grid = note?.parentElement;
        return { note: box(note), categoryField: box(field), gridCols: grid ? getComputedStyle(grid).gridTemplateColumns : null, next: box(note?.nextElementSibling), nextLabel: note?.nextElementSibling?.innerText.split('\n')[0] ?? null };
      }, ph));
      const n0 = writes.length;
      await dlg(p).getByRole('button', { name: 'Mövcudu seç' }).click(); await wait(p, 600);
      show(`Q ${email} ${tab} «Mövcudu seç»`, { ...(await state()), writes: since(n0) });
      show(`Q ${email} ${tab} «${target}.» again`, await quick(`${target}.`));
      const n1 = writes.length;
      await dlg(p).getByRole('button', { name: 'Yenisini yaz' }).dblclick(); await wait(p, 1200);
      show(`Q ${email} ${tab} «Yenisini yaz» (double click)`, { ...(await state()), writes: since(n1) });
      if (kind === 'EXPENSE') {
        show(`Q ${email} ${tab} «kommunal» (key-equal)`, await quick('kommunal'));
        show(`Q ${email} ${tab} «Temir» (Təmir look-alike)`, await quick('Temir'));
        // The note stays while another category is picked by hand?
        const opts = await list('Yanacaq');
        await p.locator('[role="listbox"] [role="option"]').filter({ hasText: /^Yanacaq/ }).first().click().catch(() => {});
        await wait(p, 400);
        show(`Q ${email} ${tab} after picking «Yanacaq» by hand`, { opts: opts?.slice(0, 3), ...(await state()) });
        // The stale note's «Yenisini yaz» now: does it replace the hand-picked «Yanacaq»?
        const n2 = writes.length;
        const stale = dlg(p).getByRole('button', { name: 'Yenisini yaz' });
        if (await stale.count()) {
          await stale.click(); await wait(p, 1000);
          show(`Q ${email} ${tab} stale note «Yenisini yaz» after «Yanacaq»`, { ...(await state()), writes: since(n2) });
        }
        show(`Q ${email} ${tab} «Komunal» (not similar)`, await quick('Komunal'));
        show(`Q ${email} ${tab} «Su xərci R2» (new)`, await quick('Su xərci R2'));
        // Escape closes the drawer; a new drawer has no note.
        await quick('Temir');
        await p.keyboard.press('Escape'); await wait(p, 500);
        await p.keyboard.press('Escape'); await wait(p, 500);
        await openDrawer();
        show(`Q ${email} ${tab} reopened drawer note`, await state());
      }
      show(`Q ${email} ${tab} overflow`, await overflow(p));
      await p.context().close();
    }
  }

  if (on('similar')) {
    const cases = [
      ['/registry/units', 'Yeni vahid', /Vahid adı/, ['Ədəd.', 'Kiloqram.', 'Hektar-', 'Litr']],
      ['/registry/varieties', 'Yeni sort', /^Sort adı/, ['Gülöyşə.', 'GOLDEN-DELICIOUS', 'Fuji.', 'fuji', 'Simirenko.']],
      ['/registry/tasks', 'Yeni əməliyyat', null, ['Dərmanlama.', 'Ot-biçini', 'ot bicini', 'Budama']],
      ['/registry/materials', 'Yeni material', null, ['Parsinka (stolba).', 'Anker.', 'Karbamid.']],
      ['/registry/categories', 'Yeni kateqoriya', /^Ad/, ['Məhsul satışı.', 'Kommunal.', 'Emek']],
      ['/registry/losses', 'Yeni səbəb', null, ['Quruma.']],
      ['/registry/products', 'Yeni məhsul', null, ['Alma.']],
    ];
    const p = await open('/registry/units');
    for (const [path, btn, label, names] of cases) {
      await go(p, path);
      for (const name of names) {
        await closeAll(p);
        const b = p.locator('main').getByRole('button', { name: btn }).first();
        if (!(await b.count())) { show(`N ${path} «${btn}»`, 'button not found'); break; }
        await b.click(); await wait(p, 600);
        const box = label ? dlg(p).getByLabel(label).first() : dlg(p).getByRole('textbox').first();
        await box.fill(name); await wait(p, 900);
        show(`N ${path} «${name}»`, await modal(p));
      }
      await closeAll(p);
    }
    // Edit of a base variety (its own row is left out) and of a user row typed like a system row.
    await go(p, '/registry/varieties');
    await p.getByRole('button', { name: 'Redaktə et: Fuji' }).first().click().catch(() => {}); await wait(p, 700);
    show('N edit base Fuji (own row)', await modal(p));
    await closeAll(p);
    show('N overflow', await overflow(p));
    await p.context().close();
  }
} finally {
  show('writes', writes);
  show('errors', errors);
  await browser.close();
}
