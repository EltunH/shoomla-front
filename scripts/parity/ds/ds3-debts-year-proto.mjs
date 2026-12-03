// Group DS slice DS3: «Borclar» (B1 Alacaq, B2 Verəcək) and «Gəlir–xərc · Sərmayə · Ziyan» (I1-I4) of the İdarə
// paneli (map `wiki/prototype/Dashboard Logic.md` §4, §5; markup P:318-352, logic P:8693-8749, P:10961-10980). Reads per
// orchard: texts, the bar segments, the line dots, the styles of label / value / lines / sub, card sizes, cursor and
// keyboard reach; each card's click (with the open Kassa section and the open Maliyyə tab). Writes stay in the
// throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ds/ds3-debts-year-proto.mjs [width] [part]
//   part: all (default: farms, clicks) | farms | clicks
import { chromium, LOGINS, openAs, show, wait, step, mainLines } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

const blocks = (p) =>
  p.evaluate(() => {
    const view = document.querySelector('main div.agri-view');
    if (!view) return null;
    const st = (el) => { if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} fs ${c.fontSize} fw ${c.fontWeight} col ${c.color} mt ${c.marginTop}`; };
    const box = (el) => { const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding} cur ${c.cursor} tab ${el.tabIndex}`; };
    const row = view.children[2];
    const [borcCol, ilCol] = row.children;
    const g = (el) => { const c = getComputedStyle(el); return `${c.gridTemplateColumns} gap ${c.gap}`; };
    const headSt = (el) => { const c = getComputedStyle(el); return `${el.innerText.trim()} ${c.fontSize} ${c.fontWeight} ls ${c.letterSpacing} ${c.textTransform} ${c.color} mb ${c.marginBottom}`; };
    const borc = [...borcCol.children[1].children].map((c) => {
      const bar = c.children[2]; const lines = c.children[3];
      return {
        text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
        card: box(c), label: st(c.children[0]), value: st(c.children[1]),
        bar: `${Math.round(bar.getBoundingClientRect().height)} ${getComputedStyle(bar).backgroundColor} r ${getComputedStyle(bar).borderTopLeftRadius} mt ${getComputedStyle(bar).marginTop}`,
        segs: [...bar.children].map((s) => `${s.style.width} ${getComputedStyle(s).backgroundColor}`),
        lines: lines ? [...lines.children].map((l) => { const dot = l.querySelector('span[style*="8px"], div[style*="8px"]') ?? l.firstElementChild?.firstElementChild; const v = l.lastElementChild; return `${l.innerText.replace(/\n/g, ' | ')} · dot ${dot ? getComputedStyle(dot).backgroundColor : '-'} · key ${st(l.firstElementChild)} · val ${st(v)}`; }) : [],
      };
    });
    const il = [...ilCol.children[1].children].map((c) => ({ text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean), card: box(c), label: st(c.children[0]), value: st(c.children[1]), sub: st(c.children[2]) }));
    return { row: g(row), borcGrid: g(borcCol.children[1]), ilGrid: g(ilCol.children[1]), borcHead: headSt(borcCol.children[0]), ilHead: headSt(ilCol.children[0]), borc, il, overflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}` };
  });

const pickFarm = async (p, label) => {
  await p.locator('header button').nth(1).click(); await wait(p, 500);
  const row = p.locator('div.agri-row:visible').filter({ has: p.locator('span', { hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) });
  await row.first().click({ timeout: 5000 }); await wait(p, 900);
  if (width < 820) await p.keyboard.press('Escape');
};

const goNav = async (p, label) => {
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
  await p.locator('.agri-nav', { hasText: label }).click(); await wait(p, 900);
};

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  if (part === 'all' || part === 'farms') {
    await step('F farms', async () => {
      for (const n of ['Quba Bağı', 'Bütün bağlar', 'Şamaxı Bağı', 'QA-SEZON', 'qa-bağ', 'QA-SEZON-2', 'Test']) {
        if (n !== 'Quba Bağı') await pickFarm(p, n);
        if (!(await mainLines(p, 1))[0]?.startsWith('İdarə paneli')) await goNav(p, 'İdarə paneli');
        show(`F ${n}`, await blocks(p));
      }
    });
  }
  if (part === 'all' || part === 'clicks') {
    await step('K clicks', async () => {
      await pickFarm(p, 'Bütün bağlar');
      if (!(await mainLines(p, 1))[0]?.startsWith('İdarə paneli')) await goNav(p, 'İdarə paneli');
      const targets = [['B1', 'div:nth-child(1) > div:nth-child(2) > div:nth-child(1)'], ['B2', 'div:nth-child(1) > div:nth-child(2) > div:nth-child(2)']];
      for (let i = 1; i <= 4; i++) targets.push([`I${i}`, `div:nth-child(2) > div:nth-child(2) > div:nth-child(${i})`]);
      for (const [tag, sel] of targets) {
        await p.locator(`main div.agri-view > div:nth-child(3) > ${sel}`).first().click(); await wait(p, 900);
        const ml = await mainLines(p, 40);
        const tabs = await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && b.innerText.trim().length < 30 && (getComputedStyle(b).backgroundColor === 'rgb(22, 163, 74)' || getComputedStyle(b).borderBottomColor === 'rgb(22, 163, 74)' || getComputedStyle(b).backgroundColor === 'rgb(240, 253, 244)')).map((b) => b.innerText.trim()).slice(0, 6));
        const kassa = await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => /^(Bu gün|Alacaq — kənar|Alacaq — bağlararası|Verəcək — kənar|Verəcək — bağlararası)$/.test((d.firstElementChild?.innerText || '').trim()) && getComputedStyle(d).cursor === 'pointer' && getComputedStyle(d).backgroundColor === 'rgb(240, 253, 244)').map((d) => d.firstElementChild.innerText.trim()));
        show(`K ${tag}`, { after: ml.slice(0, 2), activeTabs: tabs, openKassaSection: kassa });
        await goNav(p, 'İdarə paneli');
      }
    });
  }
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
