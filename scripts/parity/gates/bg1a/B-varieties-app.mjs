// Gate BG1a round 1, checker B: Reyestr › Sortlar on the app (MSW mock in the page; client navigation keeps it).
// Usage: node scripts/parity/gates/bg1a/B-varieties-app.mjs [width] [roles]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1300);
};
const rows = (p) =>
  p.evaluate((isPhone) => {
    if (isPhone) {
      const list = document.querySelector('[aria-label="Siyahının qeydləri"]');
      return list ? [...list.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' · ')) : [];
    }
    return [...document.querySelectorAll('table tbody tr')].map((tr) =>
      [...tr.querySelectorAll('td')]
        .map((td) => {
          const sw = td.querySelector('[role=switch]');
          if (sw) return `sw[${sw.getAttribute('aria-checked')}]`;
          const ring = [...td.querySelectorAll('button')].find((b) => getComputedStyle(b).boxShadow !== 'none');
          if (td.querySelectorAll('button').length > 5) return `pal[${ring ? ring.title : 'none'}]`;
          return td.innerText.trim() || [...td.querySelectorAll('button,span')].map((b) => b.title || b.getAttribute('aria-label') || '').join(',');
        })
        .join(' | ') + ` (op ${getComputedStyle(tr).opacity})`,
    );
  }, phone);
const dialogInfo = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((e) => e.getClientRects().length).at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { box: [r.x, r.y, r.width, r.height].map(Math.round), text: d.innerText.split('\n').filter(Boolean) };
  });
const dialog = (p) => p.locator('[role=dialog], [role=alertdialog]').last();
const item = (p, name) =>
  (phone ? p.locator('li') : p.locator('table tbody tr')).filter({ has: p.getByText(name, { exact: true }) }).first();
const editOf = async (p, name) => {
  if (phone) await item(p, name).getByRole('button', { name: 'Redaktə', exact: true }).click();
  else await p.getByRole('button', { name: `Redaktə et: ${name}` }).click();
  await wait(p, 600);
};
const detailOf = async (p, name) => {
  await p.getByText(name, { exact: true }).filter({ visible: true }).first().click();
  await wait(p, 900);
  const info = await dialogInfo(p);
  await p.keyboard.press('Escape');
  await wait(p, 400);
  return info;
};
const step = async (p, tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await p.keyboard.press('Escape').catch(() => {});
    await wait(p, 300);
  }
};
const fill = async (p, { name, product, ripen, low, high }) => {
  const d = dialog(p);
  if (name !== undefined) await d.getByLabel(/^Sort adı/).fill(name);
  if (product) await d.getByLabel(/^Məhsul/).selectOption({ label: product });
  if (ripen !== undefined) await d.getByLabel(/^Yetişmə/).selectOption(ripen ? { label: ripen } : '');
  if (low !== undefined) await d.getByLabel(/ən az/).fill(low);
  if (high !== undefined) await d.getByLabel(/ən çox/).fill(high);
  await wait(p, 150);
};
const save = async (p, label) => {
  const b = dialog(p).getByRole('button', { name: label });
  const enabled = await b.isEnabled();
  if (enabled) await b.click();
  await wait(p, 800);
  return { enabled, open: Boolean(await dialogInfo(p)), dialog: (await dialogInfo(p))?.text, toasts: await toasts(p) };
};
async function drawerSorts(p) {
  await go(p, '/plantings');
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await wait(p, 1000);
  const d = p.getByRole('dialog', { name: 'Yeni əkmə' });
  await d.getByLabel(/^Kvartal/).first().click();
  await d.getByRole('option', { name: 'Alma bağı · 3-cü kvartal' }).click();
  await wait(p, 500);
  await d.getByLabel(/^Sort/).first().click();
  await wait(p, 400);
  const options = await d.getByRole('listbox').getByRole('option').allInnerTexts();
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  await wait(p, 400);
  await go(p, '/registry/products');
  const alma = (await p.evaluate(() => [...document.querySelectorAll('table tbody tr, li')].map((x) => x.innerText.replace(/\n/g, ' · ')).filter((t) => /^Alma/.test(t))))[0];
  await go(p, '/registry/varieties');
  return { options, alma };
}

try {
  if (process.argv[3] !== 'roles') {
    const p = await openApp(browser, '/registry/varieties', width);
    const bad = [];
    const writes = [];
    p.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`));
    p.on('request', (r) => r.url().includes('/v1/varieties') && r.method() !== 'GET' && writes.push(`${r.method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')} ${r.postData() ?? ''}`));
    await wait(p, 1200);
    console.log(`== sahib @${width}`);
    show('head', await p.evaluate(() => [...document.querySelectorAll('main h1, main h2, main p')].slice(0, 2).map((e) => e.innerText)));
    show('header buttons', await p.evaluate(() => [...document.querySelectorAll('main header button, main button')].slice(0, 4).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText}|${[r.x, r.y, r.width, r.height].map(Math.round)}`; })));
    show('heads', await p.evaluate(() => [...document.querySelectorAll('table thead th')].map((x) => x.innerText)));
    show('rows', await rows(p));
    show('detail Golden Delicious', await detailOf(p, 'Golden Delicious'));
    show('detail Fuji', await detailOf(p, 'Fuji'));

    await step(p, 'base edit', async () => {
      await editOf(p, 'Golden Delicious');
      show('base edit modal', await dialogInfo(p));
      await fill(p, { low: '3', high: '' });
      show('storage 3 / empty', await save(p, 'Yadda saxla'));
      await fill(p, { low: '5', high: '3' });
      show('storage 5 / 3', await save(p, 'Yadda saxla'));
      await fill(p, { low: '2,5', high: '-1' });
      show('storage 2,5 / -1', await save(p, 'Yadda saxla'));
      await fill(p, { low: '0', high: '0' });
      show('storage 0 / 0', await save(p, 'Yadda saxla'));
      await editOf(p, 'Golden Delicious');
      await fill(p, { ripen: 'Yay', low: '6', high: '8' });
      show('ripen Yay', await save(p, 'Yadda saxla'));
      show('row', (await rows(p)).slice(0, 1));
      show('detail after (OA10 S10-1)', await detailOf(p, 'Golden Delicious'));
      await editOf(p, 'Golden Delicious');
      await fill(p, { ripen: 'Payız' });
      show('back to seed', await save(p, 'Yadda saxla'));
      show('detail back (S10-7)', await detailOf(p, 'Golden Delicious'));
      await editOf(p, 'Fuji');
      await fill(p, { low: '5', high: '9' });
      show('Fuji storage only', await save(p, 'Yadda saxla'));
      show('detail Fuji (S10-6)', await detailOf(p, 'Fuji'));
    });

    await step(p, 'add', async () => {
      await p.getByRole('button', { name: 'Yeni sort' }).first().click();
      await wait(p, 600);
      show('add modal', await dialogInfo(p));
      show('product options', await dialog(p).getByLabel(/^Məhsul/).evaluate((s) => [...s.options].map((o) => o.text)));
      show('ripen options', await dialog(p).getByLabel(/^Yetişmə/).evaluate((s) => [...s.options].map((o) => o.text)));
      for (const v of ['', 'Q', ' Q ', '  ', 'Qı']) {
        await fill(p, { name: v });
        show(`gate «${v}»`, await dialog(p).getByRole('button', { name: 'Əlavə et' }).isEnabled());
      }
      for (const v of ['golden delicious', 'Golden', 'GOLDEN-DELICIOUS', 'fuji', 'Fuji.']) {
        await fill(p, { name: v, product: 'Alma' });
        show(`dup «${v}» Alma`, await save(p, 'Əlavə et'));
        if (!(await dialogInfo(p))) {
          await p.getByRole('button', { name: 'Yeni sort' }).first().click();
          await wait(p, 600);
        }
      }
      await fill(p, { name: 'Fuji', product: 'Armud' });
      show('Fuji on Armud', await save(p, 'Əlavə et'));
      await p.getByRole('button', { name: 'Yeni sort' }).first().click();
      await wait(p, 600);
      await fill(p, { name: ' Aport ', product: 'Alma', ripen: 'Payız', low: '3', high: '5' });
      await dialog(p).getByRole('button', { name: 'Əlavə et' }).dblclick();
      await wait(p, 1000);
      show('Aport dblclick', { toasts: await toasts(p), rows: (await rows(p)).filter((r) => /Aport|Fuji/.test(r)) });
      await p.getByRole('button', { name: 'Yeni sort' }).first().click();
      await wait(p, 500);
      await p.keyboard.press('Escape');
      await wait(p, 300);
      show('Escape closes add', !(await dialogInfo(p)));
      show('detail Aport (S10-3)', await detailOf(p, 'Aport'));
    });

    await step(p, 'user edit', async () => {
      await editOf(p, 'Aport');
      show('user edit modal', await dialogInfo(p));
      await fill(p, { name: 'Fuji' });
      show('rename onto Fuji', await save(p, 'Yadda saxla'));
      await fill(p, { name: 'golden' });
      show('rename onto «golden» (chip)', await save(p, 'Yadda saxla'));
      await fill(p, { name: 'Aport 2' });
      show('rename ok', await save(p, 'Yadda saxla'));
      await editOf(p, 'Aport 2');
      await dialog(p).getByRole('button', { name: 'Sil' }).click();
      await wait(p, 900);
      show('delete dialog', await dialogInfo(p));
      await p.keyboard.press('Escape');
      await wait(p, 300);
      show('delete after Escape open', Boolean(await dialogInfo(p)));
      if (await dialogInfo(p)) await dialog(p).getByRole('button', { name: 'Sil' }).click();
      await wait(p, 900);
      show('deleted', { toasts: await toasts(p), rows: (await rows(p)).filter((r) => /Aport/.test(r)) });
    });

    await step(p, 'palette', async () => {
      if (phone) return show('palette', 'phone: none');
      const group = p.getByRole('group', { name: 'Rəng: Fuji', exact: true }).first();
      show('cell', await group.evaluate((g) => { const r = g.getBoundingClientRect(); const s = getComputedStyle(g); const b = g.querySelector('button'); return { box: [Math.round(r.width), Math.round(r.height)], flex: s.display, gap: s.gap, wrap: s.flexWrap, max: s.maxWidth, sw: [b.offsetWidth, b.offsetHeight, getComputedStyle(b).borderRadius, getComputedStyle(b).cursor] }; }));
      await group.getByRole('button', { name: '#7c3aed' }).dblclick();
      await wait(p, 1200);
      show('dbl pick', { toasts: await toasts(p), row: (await rows(p)).find((r) => r.startsWith('Fuji')) });
      show('colour writes', writes.filter((w) => w.includes('/color')).length);
    });

    await step(p, 'switch + readers', async () => {
      show('drawer before', await drawerSorts(p));
      if (phone) await item(p, 'Gala').getByRole('switch').click();
      else await item(p, 'Gala').getByRole('switch').click();
      await wait(p, 400);
      show('confirm', (await dialogInfo(p))?.text);
      await dialog(p).getByRole('button', { name: 'Deaktiv et' }).click();
      await wait(p, 900);
      show('switched', { toasts: await toasts(p), row: (await rows(p)).find((r) => r.startsWith('Gala')) });
      show('drawer after Gala off', await drawerSorts(p));
    });

    await step(p, 'all farms', async () => {
      await p.getByRole('button', { name: /Bağı|bağlar/ }).first().click();
      await p.getByText('Bütün bağlar', { exact: true }).last().click();
      await wait(p, 1500);
      show('all rows', await rows(p));
      show('all primary/switch/pencil', [await p.getByRole('button', { name: 'Yeni sort' }).count(), await p.locator('main [role=switch]:visible').count(), await p.locator('main button[aria-label^="Redaktə et"]:visible').count()]);
    });
    show('writes', writes);
    show('bad', bad);
    show('overflow', await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
    await p.context().close();
  } else {
    for (const who of ['muhasib', 'baxis', 'menecer']) {
      const p = await openApp(browser, '/registry/varieties', width, 900, `${who}@shoomla.az`);
      await wait(p, 1500);
      show(`${who} heads`, await p.evaluate(() => [...document.querySelectorAll('table thead th')].map((x) => x.innerText)));
      show(`${who} rows`, (await rows(p)).slice(0, 3));
      show(`${who} main top`, (await p.locator('main').innerText()).split('\n').slice(0, 6));
      show(`${who} detail`, await detailOf(p, 'Golden Delicious'));
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
