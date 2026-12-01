// Gate BG1a round 1, checker B: Reyestr › İtki səbəbləri on the app (MSW mock in the page; client navigation keeps it).
// Usage: node scripts/parity/gates/bg1a/B-losses-app.mjs [width] [roles]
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
          if (sw) return `switch[${sw.getAttribute('aria-checked')}|${sw.title}]`;
          return td.innerText.trim() || [...td.querySelectorAll('button')].map((b) => `btn:${b.title || b.getAttribute('aria-label')}`).join(',');
        })
        .join(' | ') + ` (op ${getComputedStyle(tr).opacity})`,
    );
  }, phone);
const item = (p, name) =>
  (phone ? p.locator('li') : p.locator('table tbody tr')).filter({ has: p.getByText(name, { exact: true }) }).first();
const dialog = (p) => p.locator('[role=dialog], [role=alertdialog]').last();
const dialogInfo = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((e) => e.getClientRects().length).at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { box: [r.x, r.y, r.width, r.height].map(Math.round), text: d.innerText.split('\n').filter(Boolean) };
  });
const fieldText = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const b = d && [...d.querySelectorAll('button')].find((x) => /Əlavə et|Yadda saxla/.test(x.innerText));
    return { err: d ? [...d.querySelectorAll('[id$=-error], [role=alert], .text-danger, p')].map((x) => x.innerText).filter(Boolean) : null, save: b ? !b.disabled : null };
  });
const openAdd = async (p) => {
  await p.getByRole('button', { name: 'Yeni səbəb' }).first().click();
  await wait(p, 500);
};
const typeAdd = async (p, value, click = true) => {
  await dialog(p).locator('input').first().fill(value);
  await wait(p, 150);
  const before = await fieldText(p);
  if (click && before.save) {
    await dialog(p).getByRole('button', { name: 'Əlavə et' }).click();
    await wait(p, 700);
  }
  return { value, before, open: Boolean(await dialogInfo(p)), after: click ? await fieldText(p) : null, toasts: await toasts(p) };
};
const editOf = async (p, name) => {
  if (phone) await item(p, name).getByRole('button', { name: 'Redaktə', exact: true }).click();
  else await item(p, name).locator('button[title="Redaktə et"]').click();
  await wait(p, 500);
};
async function lossPicker(p) {
  await go(p, '/plantings');
  const kv = p.getByRole('button', { name: '1-ci kvartal' }).first();
  if (await kv.count()) {
    await kv.click();
    await wait(p, 800);
  }
  const btn = p.getByRole('button', { name: 'İtki / köçür' }).first();
  if (!(await btn.isVisible().catch(() => false))) {
    await p.getByRole('button', { name: /Fuji/ }).first().click();
    await wait(p, 500);
  }
  await btn.click();
  await wait(p, 700);
  const m = p.getByRole('dialog', { name: 'Ağac itkisi / köçürmə' });
  const sel = m.getByLabel('Səbəb', { exact: true });
  const opts = await sel.evaluate((s) => [...s.options].map((o) => o.text));
  const value = await sel.inputValue();
  await p.keyboard.press('Escape');
  await wait(p, 400);
  await go(p, '/registry/losses');
  return { opts, value };
}
const step = async (p, tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await p.keyboard.press('Escape').catch(() => {});
    await wait(p, 300);
  }
};

const roleRun = process.argv[3] === 'roles';
try {
  if (!roleRun) {
    const p = await openApp(browser, '/registry/losses', width);
    const bad = [];
    const writes = [];
    p.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`));
    p.on('request', (r) => r.url().includes('/v1/loss-reasons') && r.method() !== 'GET' && writes.push(`${r.method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')} ${r.postData() ?? ''}`));
    p.on('console', (m) => m.type() === 'error' && bad.push(`console ${m.text().slice(0, 150)}`));
    await wait(p, 1200);
    console.log(`== sahib @${width}`);
    show('head', await p.evaluate(() => [...document.querySelectorAll('main h1, main h2, main p')].slice(0, 3).map((e) => e.innerText)));
    show('rows', await rows(p));
    if (!phone) {
      show('Quruma row', await item(p, 'Quruma').evaluate((tr) => ({
        h: Math.round(tr.getBoundingClientRect().height),
        cells: [...tr.querySelectorAll('td')].map((td) => `${getComputedStyle(td).fontSize}/${getComputedStyle(td).fontWeight}/${getComputedStyle(td).color}/${getComputedStyle(td).cursor}`),
        sw: (() => { const s = tr.querySelector('[role=switch]'); const r = s.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(s).backgroundColor]; })(),
      })));
      await item(p, 'Quruma').locator('td').first().click();
      await wait(p, 300);
      show('row click opens', await dialogInfo(p));
    } else {
      show('Quruma card', await item(p, 'Quruma').evaluate((li) => { const r = li.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
      await item(p, 'Quruma').click();
      await wait(p, 300);
      show('card click opens', await dialogInfo(p));
    }
    show('picker before', await lossPicker(p));

    await step(p, 'add', async () => {
      await openAdd(p);
      show('add modal', await dialogInfo(p));
      for (const v of ['', 'D', ' D ', '0', 'Do', 'Qu', '000']) show('gate', await typeAdd(p, v, false));
      await p.keyboard.press('Escape');
      await wait(p, 300);
      show('after Escape open', Boolean(await dialogInfo(p)));
      await openAdd(p);
      await p.mouse.click(5, 5);
      await wait(p, 300);
      show('after outside click open', Boolean(await dialogInfo(p)));
      if (!(await dialogInfo(p))) await openAdd(p);
      for (const v of ['Quruma', 'quruma', 'QURUMA', ' Quruma ', 'Quruma.', 'Şaxta/dolu', 'saxta dolu', 'Mexaniki-zədə']) {
        show('dup', await typeAdd(p, v));
        if (!(await dialogInfo(p))) await openAdd(p);
      }
      show('valid', await typeAdd(p, 'Dolu test'));
      show('rows', await rows(p));
      await openAdd(p);
      show('dup user', await typeAdd(p, 'DOLU TEST'));
      await dialog(p).locator('input').first().fill(' Su basması ');
      await dialog(p).getByRole('button', { name: 'Əlavə et' }).dblclick();
      await wait(p, 1000);
      show('dbl add rows', await rows(p));
    });

    await step(p, 'edit', async () => {
      await editOf(p, 'Dolu test');
      show('edit modal', await dialogInfo(p));
      await dialog(p).getByRole('button', { name: 'Yadda saxla' }).click();
      await wait(p, 700);
      show('unchanged save', { open: Boolean(await dialogInfo(p)), toasts: await toasts(p) });
      await editOf(p, 'Dolu test');
      await dialog(p).locator('input').first().fill('DOLU TEST');
      await dialog(p).getByRole('button', { name: 'Yadda saxla' }).click();
      await wait(p, 700);
      show('rename case only', { open: Boolean(await dialogInfo(p)), toasts: await toasts(p), err: await fieldText(p) });
      if (await dialogInfo(p)) await p.keyboard.press('Escape');
      await wait(p, 300);
      await editOf(p, 'DOLU TEST');
      for (const v of ['Quruma', 'su basması', 'Qu', '']) {
        await dialog(p).locator('input').first().fill(v);
        await wait(p, 150);
        const f = await fieldText(p);
        if (f.save) {
          await dialog(p).getByRole('button', { name: 'Yadda saxla' }).click();
          await wait(p, 600);
        }
        show(`rename «${v}»`, { before: f, open: Boolean(await dialogInfo(p)), after: await fieldText(p) });
      }
      await p.keyboard.press('Escape');
      await wait(p, 300);
    });

    await step(p, 'switch', async () => {
      await item(p, 'Quruma').getByRole('switch').click();
      await wait(p, 400);
      show('switch confirm', await dialogInfo(p));
      await p.keyboard.press('Escape');
      await wait(p, 300);
      show('after Escape', { dialog: Boolean(await dialogInfo(p)), rows: (await rows(p)).slice(0, 1) });
      await item(p, 'Quruma').getByRole('switch').click();
      await wait(p, 400);
      await dialog(p).getByRole('button', { name: 'Deaktiv et' }).click();
      await wait(p, 900);
      show('switched', { toasts: await toasts(p), rows: (await rows(p)).slice(0, 1) });
      show('picker Quruma off', await lossPicker(p));
      await item(p, 'Quruma').getByRole('switch').dblclick();
      await wait(p, 1200);
      show('dbl on', { toasts: await toasts(p), rows: (await rows(p)).slice(0, 1), dialog: await dialogInfo(p) });
      if (await dialogInfo(p)) await p.keyboard.press('Escape');
      show('picker after on + new rows', await lossPicker(p));
    });

    await step(p, 'delete', async () => {
      await editOf(p, 'Su basması');
      await dialog(p).getByRole('button', { name: 'Sil' }).click();
      await wait(p, 900);
      show('delete dialog', await dialogInfo(p));
      await p.keyboard.press('Escape');
      await wait(p, 300);
      show('after Escape', await dialogInfo(p));
      if (!(await dialogInfo(p))) {
        await editOf(p, 'Su basması');
        await dialog(p).getByRole('button', { name: 'Sil' }).click();
        await wait(p, 900);
      }
      await dialog(p).getByRole('button', { name: 'Sil' }).click();
      await wait(p, 900);
      show('deleted', { toasts: await toasts(p), rows: await rows(p) });
    });

    await step(p, 'all farms', async () => {
      await p.getByRole('button', { name: /Bağı|bağlar/ }).first().click();
      await p.getByText('Bütün bağlar', { exact: true }).last().click();
      await wait(p, 1500);
      show('all rows', await rows(p));
      show('all primary', await p.getByRole('button', { name: 'Yeni səbəb' }).count());
      show('all switches', await p.locator('main [role=switch]').count());
    });
    show('writes', writes);
    show('bad', bad);
    show('overflow', await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
    await p.context().close();
  } else {
    for (const who of ['muhasib', 'baxis', 'aqronom', 'menecer', 'operator', 'teskilat', 'yeni']) {
      const p = await openApp(browser, '/registry/losses', width, 900, `${who}@shoomla.az`);
      await wait(p, 1500);
      show(`${who} url`, p.url().replace(/^https?:\/\/[^/]+/, ''));
      show(`${who} heads`, await p.evaluate(() => [...document.querySelectorAll('table thead th')].map((x) => x.innerText)));
      show(`${who} rows`, (await rows(p)).slice(0, 6));
      show(`${who} primary/switch/pencil`, [
        await p.getByRole('button', { name: 'Yeni səbəb' }).count(),
        await p.locator('main [role=switch]').count(),
        await p.locator('main button[title="Redaktə et"]').count(),
      ]);
      show(`${who} banner`, await p.evaluate(() => [...document.querySelectorAll('main [role=status], main [role=note]')].map((x) => x.innerText.slice(0, 120))));
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
