// Group AG inventory AG2 (cards: chips, meta, structured lines, late line, text, order, closed line, linked work, fact,
// result, evaluation block, execution buttons; map `wiki/prototype/Agronomy Logic.md` §3, §4, §5 order / card), live on
// the prototype at one width. Part `owner`: the owner data as it is (Sahib, «Bütün bağlar»). Part `inj`: states the owner
// data lacks, injected into the throw-away context's copy (never the real data):
//   AQ-003 + a «gözləyir» line Sİ-901 → «iş qeydində»; AQ-004 + a «tamamlandı» line Sİ-902 of today with `agDiff` → exec,
//   0 days (no due line), fact «fərq səbəbi»; AQ-005 + a «ləğv» line Sİ-903 → stays «açıq», priority 'xyz';
//   AQ-006 + a «yarımçıq» line Sİ-904 of 20.10.2026 → two linked lines; AQ-007 eval «təkrar lazımdır» → AQ-099;
//   AQ-008 a second preparation; AQ-010 target '' and its dose null.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ag/ag2-agronomy-cards-proto.mjs [width] > scripts/parity/ag/out/ag2-agronomy-cards-proto-<width>.txt
import { chromium, LOGINS, openAs, nav, farm, show, wait } from '../s3-lf/lf-lib.mjs';
import { defS, inject } from './ag-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

/** Every card: its own box, then each child (line 1 split into its spans; button rows into buttons with icons). */
const cards = (p) =>
  p.evaluate(() => {
    const v = __view();
    const list = [...v.querySelectorAll('span.tnum')].filter((s) => /^AQ-/.test(s.innerText.trim())).map((s) => s.parentElement.parentElement);
    return {
      listBox: list[0] ? __S(list[0].parentElement) : null,
      cards: list.map((c) => ({
        card: __S(c),
        parts: [...c.children].map((ch, i) => {
          if (i === 0) return { line1: __S(ch), spans: [...ch.children].map(__S) };
          const btns = [...ch.querySelectorAll('button')];
          if (btns.length) return { row: __S(ch), lines: [...ch.children].filter((x) => !x.querySelector('button') && x.tagName !== 'BUTTON').map(__S), buttons: btns.map((b) => ({ ...__S(b), svg: __S(b.querySelector('svg')) })) };
          const bs = [...ch.querySelectorAll('b')];
          return bs.length ? { struct: __S(ch), label: __S(bs[0]), items: [...ch.children].map(__S) } : __S(ch);
        }),
      })),
    };
  });

const INJECT = `
  const t = new Date(); const dmy = String(t.getDate()).padStart(2,'0') + '.' + String(t.getMonth()+1).padStart(2,'0') + '.' + t.getFullYear();
  const base = d.fwList.find((w) => w.docNo === 'Sİ-073');
  const line = (id, no, status, date, agId, extra) => { const c = { ...JSON.parse(JSON.stringify(base)), id, docNo: no, status, date, agId, agDiff: null, dozaKen: null, ...extra }; delete c.obs; return c; };
  const id = (no) => d.userAgroTasks.find((x) => x.docNo === no)?.id;
  const old = { 'AQ-003': 'ag1783426067622', 'AQ-004': 'ag1783433364403', 'AQ-005': 'ag1783433370896' };
  d.fwList.unshift(
    line('inj-1', 'Sİ-901', 'gözləyir', dmy, old['AQ-003'], { mats: [] }),
    line('inj-2', 'Sİ-902', 'tamamlandı', dmy, old['AQ-004'], { agDiff: { reason: 'inj fərq' } }),
    line('inj-3', 'Sİ-903', 'ləğv', dmy, old['AQ-005'], {}),
    line('inj-4', 'Sİ-904', 'yarımçıq', '20.10.2026', id('AQ-006'), {}),
  );
  d.userAgroTasks = d.userAgroTasks.map((x) => {
    if (x.id === old['AQ-005']) return { ...x, prio: 'xyz' };
    if (x.docNo === 'AQ-007') return { ...x, eval: { res: 'təkrar lazımdır', who: 'Inj Aqronom', when: '22.10.2026 09:00', repeat: 'AQ-099' } };
    if (x.docNo === 'AQ-008') return { ...x, mats: [...x.mats, { name: 'QA-S Herbisid Raundap', dose: 3, unit: 'kq/ha' }] };
    if (x.docNo === 'AQ-010') return { ...x, target: '', mats: x.mats.map((m) => ({ ...m, dose: null })) };
    return x;
  });
  return { today: dmy, base: !!base };
`;

try {
  await step('O owner data', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await nav(p, width, 'Aqronomluq');
    await farm(p, width, 'Bütün bağlar');
    await defS(p);
    show('O cards', await cards(p));
    await p.context().close();
  });
  await step('I injected', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await defS(p);
    show('I inject', await inject(p, INJECT));
    await nav(p, width, 'Aqronomluq');
    await farm(p, width, 'Bütün bağlar');
    await defS(p);
    show('I head', await p.evaluate(() => __view().firstElementChild.innerText.split('\n').map((t) => t.trim()).filter(Boolean)));
    show('I cards', await cards(p));
    await p.context().close();
  });
  await step('A qa-aqronom (evaluation without execution)', async () => {
    const p = await openAs(browser, width, LOGINS.qaAqronom);
    if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); await p.locator('.agri-nav', { hasText: 'Aqronomluq' }).click(); await wait(p, 900); }
    else await nav(p, width, 'Aqronomluq');
    await defS(p);
    show('A buttons', await p.evaluate(() => [...__view().querySelectorAll('span.tnum')].filter((s) => /^AQ-/.test(s.innerText.trim())).map((s) => `${s.innerText.trim()}: ${[...s.parentElement.parentElement.querySelectorAll('button')].map((b) => b.innerText.trim()).join(', ')}`)));
    await p.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
