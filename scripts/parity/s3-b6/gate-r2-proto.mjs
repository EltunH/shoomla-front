// S3 B6 gate round 2 (prototype side): the readers of the round 1 fixes, on owner data changed for this session only.
// Parts:
//   virt     a product without any season (Nar, no `userSeasons` array → virtual season P:7263-7265) with a real area:
//            does the farm-wide group line give it a share (P:12135-12137)?
//   closed   Şaftalı with only a closed season that ends before today: out of the group split
//   arch     f1k2 (the only Gala kvartal) archived 2026-10-01: options, group count, Alma group sorts, Maya delta
//   archlate QA-SEZON with every Gilas kvartal archived: options and the closed-season box of a Gilas group line
//   explain  Xərc-izahat parts of the record (Alma group + Gala 1000, Quba group 800)
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b6/gate-r2-proto.mjs [width] [part]
import { chromium, openFin, modal, show, finTab } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'virt';
const browser = await chromium.launch();

const fill = async (p, placeholder, v, nth = 0) => {
  await p.locator(`input[placeholder="${placeholder}"]`).nth(nth).fill(v);
  await p.waitForTimeout(250);
};
const ddItems = (p, label) =>
  p.evaluate((label) => {
    const dd = [...document.querySelectorAll('div[data-selbox] div')].find((d) => getComputedStyle(d).position === 'absolute' && d.offsetParent);
    if (!dd) return [];
    const kids = [...dd.children].filter((k) => k.innerText.trim());
    const hit = label === '__none' ? null : label ? kids.find((k) => k.innerText.trim() === label || k.innerText.trim().startsWith(label)) : kids[0];
    if (hit) hit.click();
    return kids.map((k) => k.innerText.trim());
  }, label ?? null);
const pick = async (p, placeholder, label, nth = 0) => {
  await p.locator(`input[placeholder="${placeholder}"]`).nth(nth).click();
  await p.waitForTimeout(300);
  const items = await ddItems(p, label);
  await p.waitForTimeout(300);
  return items;
};
const btn = (p, name) => p.getByRole('button', { name, exact: true }).last().click().then(() => p.waitForTimeout(300));
const SORT = 'sort axtar… (boş = hamısı)';
const KV = 'kvartal axtar…';
async function start(p) {
  await btn(p, 'Yeni məsrəf');
  await pick(p, 'işçi axtar…');
  await pick(p, 'işçi axtar…', null, 1);
  await btn(p, 'Kvartal üzrə bölgü');
}
const kvGrid = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('.agri-row')]
      .filter((e) => e.offsetParent && getComputedStyle(e).display === 'grid' && e.children.length >= 5 && /kvartal/.test(e.innerText))
      .map((r) => [...r.children].map((c) => c.innerText.trim().replace(/\s+/g, ' ')).join(' | ')),
  );
const delta = (a, b) =>
  b.map((row) => {
    const name = row.split(' | ')[0];
    const old = a.find((x) => x.startsWith(`${name} |`));
    const cost = (r) => Number((r?.split(' | ')[3] ?? '0').replace(/[^\d,]/g, '').replace(',', '.'));
    return `${name} | ${old?.split(' | ')[1] ?? '—'} → ${row.split(' | ')[1]} | ${cost(old)} → ${cost(row)} (+${cost(row) - cost(old)})`;
  });
/** Save Alma group + Gala 1000 and/or Quba group 800 from Məsrəf; Maya grid before / after. */
async function groupRecord(p, lines) {
  await finTab(p, 'Maya');
  const before = await kvGrid(p);
  await finTab(p, 'Məsrəf');
  await start(p);
  for (const [i, [label, sort, amount]] of lines.entries()) {
    if (i > 0) await btn(p, '+ Kvartal əlavə et');
    const items = await pick(p, KV, '__none', i);
    await p.keyboard.press('Escape');
    const full = items.find((x) => x.startsWith(label));
    await pick(p, KV, full, i);
    if (sort) await pick(p, SORT, sort, i);
    await fill(p, '₼ *', String(amount), i);
  }
  await btn(p, 'Məsrəfi qeyd et');
  await finTab(p, 'Maya');
  const after = await kvGrid(p);
  return { before, after, delta: delta(before, after) };
}
const ownerKv = (u, id) => u.userKvartals[id];

try {
  if (part === 'virt') {
    const p = await openFin(browser, width, {
      tab: 'Maya',
      farm: 'Quba Bağı',
      mutate: (u) => {
        const kv = ownerKv(u, 'u1790852415449'); // Nar 1-ci kvartal, f1, no `userSeasons['f1|Nar']`
        Object.assign(kv, { rows: 60, rowLen: 300, rowGroups: [{ count: 60, len: 300, tpr: 100 }] });
      },
    });
    show('V0 f1 season arrays', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('agriUserData.v1')).userSeasons)));
    const r = await groupRecord(p, [['Quba Bağı — bütün kvartallar', null, 800]]);
    show('V1 before', r.before);
    show('V1 delta (Nar: share?)', r.delta);
    await p.context().close();
  }

  if (part === 'closed') {
    const p = await openFin(browser, width, {
      tab: 'Maya',
      farm: 'Quba Bağı',
      mutate: (u) => {
        u.userSeasons['f1|Şaftalı'] = [{ id: 'szGateClosed', start: '2026-07-08', end: '2026-08-31', status: 'closed' }];
      },
    });
    const r = await groupRecord(p, [['Quba Bağı — bütün kvartallar', null, 800]]);
    show('Z1 delta (Şaftalı: no season today → out)', r.delta);
    await p.context().close();
  }

  if (part === 'arch') {
    const p = await openFin(browser, width, {
      tab: 'Məsrəf',
      farm: 'Quba Bağı',
      mutate: (u) => {
        u.userKvArchive = { ...(u.userKvArchive ?? {}), f1k2: { who: 'gate', when: '01.10.2026 10:00', iso: '2026-10-01', reason: 'gate r2' } };
      },
    });
    await start(p);
    show('R1 options', await pick(p, KV, '__none'));
    await p.keyboard.press('Escape');
    const items = await pick(p, KV, '__none');
    await p.keyboard.press('Escape');
    await pick(p, KV, items.find((x) => x.startsWith('Alma bağı — bütün')));
    show('R2 Alma group sorts (Gala only on the archived f1k2)', await pick(p, SORT, '__none'));
    await p.keyboard.press('Escape');
    await p.context().close();
    const q = await openFin(browser, width, {
      tab: 'Maya',
      farm: 'Quba Bağı',
      mutate: (u) => {
        u.userKvArchive = { ...(u.userKvArchive ?? {}), f1k2: { who: 'gate', when: '01.10.2026 10:00', iso: '2026-10-01', reason: 'gate r2' } };
      },
    });
    const r = await groupRecord(q, [['Alma bağı — bütün kvartallar', 'Gala', 1000]]);
    show('R3 delta (f1k2 archived before today: out)', r.delta);
    await q.context().close();
  }

  if (part === 'archlate') {
    const gilas = (u) =>
      Object.entries(u.userKvartals).filter(([, kv]) => kv.farm === 'uf1792578915586' && kv.product === 'Gilas').map(([id]) => id);
    const mutate = (u) => {
      u.userKvArchive = { ...(u.userKvArchive ?? {}) };
      for (const id of gilas(u)) u.userKvArchive[id] = { who: 'gate', when: '01.10.2026 10:00', iso: '2026-10-01', reason: 'gate r2' };
    };
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'QA-SEZON', mutate });
    await start(p);
    await p.locator('input[type="date"]').last().fill('2026-03-01');
    await p.waitForTimeout(300);
    const items = await pick(p, KV, '__none');
    await p.keyboard.press('Escape');
    show('Q1 options with Gilas / bütün', items.filter((x) => /Gilas|bütün/.test(x)));
    const label = items.find((x) => /^Gilas bağı — bütün/.test(x));
    if (label) {
      await pick(p, KV, label);
      await fill(p, '₼ *', '10');
      const m = await modal(p);
      show('Q2 Gilas group, 2026-03-01', m.text.filter((x) => /BAĞLI|CƏMİ|₼$/.test(x)));
    }
    await p.context().close();
  }

  if (part === 'explain') {
    const p = await openFin(browser, width, { tab: 'Maya', farm: 'Quba Bağı' });
    const r = await groupRecord(p, [['Alma bağı — bütün kvartallar', 'Gala', 1000], ['Quba Bağı — bütün kvartallar', null, 800]]);
    show('E0 delta', r.delta);
    await p.locator('.agri-view input[placeholder="axtar: tərəf, sənəd №, təsvir"]').fill('MS-120');
    await p.waitForTimeout(800);
    const grp = p.locator('.agri-view .agri-row[title^="Bölgünü aç"]');
    show('E1 record rows', await p.locator('.agri-view .agri-row[title^="Bölgünü aç"], .agri-view .agri-row[title^="Ətraflı bax — ümumi"]').allInnerTexts().then((x) => x.map((t) => t.replace(/\n/g, ' | '))));
    if (await grp.count()) {
      await grp.first().click();
      await p.waitForTimeout(500);
      show('E2 parts', await p.evaluate(() => [...document.querySelectorAll('.agri-row[title="Ətraflı bax — bu hissənin bölgü qaydası"]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\n/g, ' | '))));
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
