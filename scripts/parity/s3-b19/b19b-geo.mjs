// S3 B19b own live run (draft docs/inventory/drafts/fieldwork-norm-dose-b19b.md): the entry detail «NƏTİCƏ NORMADAN
// AŞAĞIDIR» block (box, title, each row's label / value text, font and colour, footer) and the dose line (box, icon,
// text), plus the journal chips' titles, on the prototype with the owner data or on the app (MSW). Read-only: never
// saves. The prototype run adds the synthetic Sİ-991 (no heads), Sİ-992 (no figures), Sİ-993 (two dose items, solution
// and tanks) to the page's own localStorage, as detail-proto.mjs does.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b19/b19b-geo.mjs proto <width> <sahib|operator|aqronom|baxis> <Sİ-n,...>
//        node scripts/parity/s3-b19/b19b-geo.mjs app <width> <email> <Sİ-n,...>
import { chromium, openFin, show } from '../fin-a/lib.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';
import { openApp } from '../proto.mjs';

const [target, widthArg, who, docsArg] = process.argv.slice(2);
const width = Number(widthArg ?? 1280);
const docs = (docsArg ?? '').split(',').filter(Boolean);
const PROTO_EMAIL = {
  sahib: 'sahib@agroshefa.az',
  operator: 'resad@agroshefa.az',
  aqronom: 'aqronom@agroshefa.az',
  baxis: 'qa-baxis@qa.az',
};

function mutate(u) {
  const base = u.fwList.find((w) => w.docNo === 'Sİ-093');
  const strip = ({ water, normaAlti, dozaKen, phiKen, phiDone, actualQty, ...rest }) => rest;
  const b = strip(base);
  u.fwList = [
    { ...b, id: 'zz991-0', docNo: 'Sİ-991', date: '04.11.2026', workers: [], pay: [], monthly: false, normaAlti: { reason: 'syn heads0', val: 3.25, avg: 5, unit: 'kq', src: 'median', n: 7 } },
    { ...b, id: 'zz992-0', docNo: 'Sİ-992', date: '04.11.2026', type: 'Budama', normaAlti: { reason: '' } },
    { ...b, id: 'zz993-0', docNo: 'Sİ-993', date: '04.11.2026', type: 'Dərmanlama', solL: 250, tankN: 3,
      dozaKen: { items: [{ name: 'Syn A', act: 1.5, norm: 1.2, u: 'L/ha', pct: 25 }, { name: 'Syn B', act: 0.5, norm: 1, u: 'kq/ha', pct: -50 }] } },
    ...u.fwList,
  ];
}

// Runs in the page: the two warning boxes of the open detail (background #fffbeb).
const measure = () => {
  const px = (n) => Math.round(n * 10) / 10;
  // eslint-disable-next-line no-undef
  const css = (el) => getComputedStyle(el);
  const font = (el) => `${css(el).fontSize}/${css(el).fontWeight} ${css(el).color} lh ${css(el).lineHeight}`;
  const boxOf = (el) => {
    let b = el;
    while (b && css(b).backgroundColor !== 'rgb(255, 251, 235)') b = b.parentElement;
    return b;
  };
  const geo = (el, card) => {
    const r = el.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    return `x${px(r.left - c.left)} w${px(r.width)} h${px(r.height)}`;
  };
  // eslint-disable-next-line no-undef
  const leaves = [...document.querySelectorAll('span, p, dt, dd')].filter((s) => s.offsetParent);
  const title = leaves.find((s) => s.innerText.trim() === 'NƏTİCƏ NORMADAN AŞAĞIDIR');
  const doseText = leaves.find((s) => /^Doza kənarı \(±/.test(s.innerText.trim()) && s.children.length === 0);
  const card = (title ?? doseText)?.closest('[role="dialog"], .agri-modal-card');
  const out = {};
  if (title && card) {
    const box = boxOf(title);
    const b = css(box);
    // The prototype's title is a span beside the icon; the app's is the <p> holding both.
    const header = title.querySelector('svg') ? title : title.parentElement;
    const rowsWrap = header.nextElementSibling && header.nextElementSibling !== box.lastElementChild ? header.nextElementSibling : null;
    const footer = box.lastElementChild;
    out.norm = {
      box: `${geo(box, card)} pad ${b.padding} radius ${b.borderRadius} border ${b.borderTopColor}`,
      title: font(title),
      icon: (() => {
        const i = header.querySelector('svg');
        return i ? `${px(i.getBoundingClientRect().width)} ${css(i).color}` : null;
      })(),
      headerGap: `${css(header).gap} mb ${css(header).marginBottom}`,
      rowsGap: rowsWrap ? `${css(rowsWrap).gap} mb ${css(rowsWrap).marginBottom}` : null,
      rows: rowsWrap
        ? [...rowsWrap.children].map((row) => {
            const [k, v] = row.children;
            const r = row.getBoundingClientRect();
            return `${k.innerText.trim()} | ${v.innerText.trim()} :: h${px(r.height)} k ${font(k)} v ${font(v)} ${css(v).whiteSpace}`;
          })
        : [],
      footer: `${footer.innerText.trim()} :: ${font(footer)} border-top ${css(footer).borderTopStyle} pt ${css(footer).paddingTop}`,
    };
  }
  if (doseText && card) {
    const box = boxOf(doseText);
    const b = css(box);
    const i = box.querySelector('svg');
    out.dose = {
      box: `${geo(box, card)} pad ${b.padding} radius ${b.borderRadius} gap ${b.gap}`,
      icon: i ? `${px(i.getBoundingClientRect().width)} ${css(i).color}` : null,
      text: `${doseText.innerText.trim()} :: ${font(doseText)}`,
    };
  }
  // eslint-disable-next-line no-undef
  out.pageScroll = document.documentElement.scrollWidth > window.innerWidth;
  return out;
};

const chips = (row) =>
  row.locator('[title]').evaluateAll((els) =>
    els.filter((x) => /norma altı|doza kənarı/.test(x.innerText)).map((x) => `${x.innerText.trim()} :: ${x.title}`),
  );

const browser = await chromium.launch();
if (target === 'proto') {
  const p = await openFin(browser, width, { email: PROTO_EMAIL[who], mutate, noNav: true });
  await protoNav(p, width, 'Sahə işləri');
  try {
    await p.locator('header button, button').filter({ hasText: /Quba Bağı|Bütün bağlar|QA-SEZON/ }).first().click({ timeout: 2000 });
    await p.waitForTimeout(300);
    const all = p.getByText('Bütün bağlar', { exact: true });
    if (await all.count()) { await all.last().click(); await p.waitForTimeout(700); }
    else await p.keyboard.press('Escape');
  } catch { /* no switcher */ }
  await p.getByRole('button', { name: 'Təmizlə' }).first().click().catch(() => {});
  await p.waitForTimeout(400);
  const q = p.locator('input[placeholder="axtar: sənəd №, iş, kvartal, briqada…"]');
  for (const doc of docs) {
    await q.fill(doc);
    await p.waitForTimeout(350);
    const r = p.locator('tr', { hasText: doc }).first();
    if (!(await r.count())) { show(doc, 'row not in journal'); continue; }
    show(`${doc} chips`, await chips(r));
    await r.locator('button[title="Ətraflı bax"]').first().click();
    await p.waitForTimeout(450);
    show(doc, await p.evaluate(measure));
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
    await p.waitForTimeout(250);
  }
} else {
  const p = await openApp(browser, '/field-work', width, 900, who);
  await p.goto('http://localhost:5173/field-work');
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  const clear = p.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(1000); }
  for (const doc of docs) {
    const r = p.locator('tr', { hasText: doc }).first();
    if (await r.count()) show(`${doc} chips`, await chips(r));
    const open = p.getByRole('button', { name: `${doc} — ətraflı bax`, exact: true });
    if (!(await open.count())) { show(doc, 'row not in journal'); continue; }
    await open.first().click();
    await p.waitForTimeout(700);
    show(doc, await p.evaluate(measure));
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
    await p.waitForTimeout(300);
  }
}
await browser.close();
