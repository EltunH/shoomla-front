// S3 LF1 (group LF, audit LND-13 toggle part): the «TERMİNOLOGİYA» toggle on the land list of the prototype with the
// owner's data: look, click l2 / l3, the same button again, a double click, the texts it renames, the detail view (no
// toggle), the shared value with Reyestr › Tənzimləmələr (a custom name, an empty name), another orchard and «Bütün
// bağlar», the view roles, phone. Map: wiki/prototype/Land Orchards Logic.md §3 (P:489-495, P:8823-8843),
// Registry Settings Logic.md (`_cfgTerm` P:9987-9992).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-lf/lf1-proto.mjs [width] [part]
//   part: base | settings | farms | roles | all (default). Writes stay in the throw-away browser context.
import { chromium, openAs, nav, farm, mainLines, toasts, styleOf, show, wait, LOGINS, navs } from './lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const LAND = 'Bağlar & Torpaq';
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

/** The toggle row: label and the two buttons (text, box, title, style). */
const toggleRow = (p) =>
  p.evaluate(() => {
    const label = [...document.querySelectorAll('span')].find((s) => s.offsetParent && s.innerText.trim() === 'TERMİNOLOGİYA');
    if (!label) return null;
    const row = label.parentElement;
    const rs = getComputedStyle(row);
    return {
      row: `${rs.justifyContent} gap ${rs.gap} mb ${rs.marginBottom}`,
      label: `${getComputedStyle(label).fontSize} ${getComputedStyle(label).fontWeight} ${getComputedStyle(label).color}`,
      buttons: [...row.querySelectorAll('button')].map((b) => {
        const c = getComputedStyle(b), r = b.getBoundingClientRect();
        return `${b.innerText.trim()} | ${Math.round(r.width)}x${Math.round(r.height)} | ${b.title} | ${c.fontSize} ${c.fontWeight} ${c.color} ${c.borderRadius} ${c.padding} ${c.cursor}`;
      }),
    };
  });
const termButton = (p, i) => p.locator('span', { hasText: /^TERMİNOLOGİYA$/ }).locator('..').locator('button').nth(i);
/** Texts the term renames: title, subtitle, primary action, KPI labels, first ledger lines. */
const renamed = async (p) => (await mainLines(p, 40)).filter((t) => /kvartal|parsel|seksiya|blok|sahə|Bağ|ağac/i.test(t)).slice(0, 18);

try {
  if (on('base')) {
    const p = await openAs(browser, width);
    await nav(p, width, LAND);
    await step('B0', async () => { show('B0 toggle row', await toggleRow(p)); show('B0 texts', await renamed(p)); });
    await step('B1', async () => {
      await termButton(p, 0).click(); await wait(p, 300);
      show('B1 click l2 toasts', await toasts(p));
      show('B1 toggle after', (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0]));
      show('B1 texts after «Parsel»', await renamed(p));
    });
    await step('B2', async () => {
      await wait(p, 3500);
      await termButton(p, 0).click(); await wait(p, 300);
      show('B2 same button again', { toasts: await toasts(p), labels: (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0]) });
    });
    await step('B3', async () => {
      await wait(p, 3500);
      await termButton(p, 0).dblclick(); await wait(p, 400);
      show('B3 double click', { toasts: await toasts(p), labels: (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0]) });
    });
    await step('B4', async () => {
      await wait(p, 3500);
      await termButton(p, 1).click(); await wait(p, 300);
      show('B4 click l3', { toasts: await toasts(p), labels: (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0]) });
    });
    await step('B5', async () => {
      const row = await p.evaluateHandle(() => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && /^1-ci (kvartal|parsel)/.test(d.innerText.trim())));
      if (row.asElement()) {
        await row.asElement().click(); await wait(p, 800);
        show('B5 detail: toggle row', await toggleRow(p));
        show('B5 detail texts', (await mainLines(p, 30)).filter((t) => /seksiya|blok|kvartal|parsel/i.test(t)).slice(0, 8));
      } else show('B5 detail', 'no 1-ci row found');
    });
    await step('B6', async () => { show('B6 Escape on the list does nothing to the toggle', 'n-a: the toggle is a plain button, no popover (P:492-493)'); });
    await p.context().close();
  }

  if (on('settings')) {
    const p = await openAs(browser, width);
    await nav(p, width, LAND);
    await step('S0', async () => { await termButton(p, 0).click(); await wait(p, 300); show('S0 land l2 → Parsel', (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0])); });
    await step('S1', async () => {
      await nav(p, width, 'Reyestr');
      await p.getByText('Tənzimləmələr', { exact: true }).first().click(); await wait(p, 800);
      show('S1 settings term rows', await styleOf(p, /^(Kvartal|Parsel|Seksiya|Blok)$/));
      show('S1 settings term inputs', await p.locator('input[placeholder="öz adını yaz…"]').evaluateAll((a) => a.map((i) => i.value)));
    });
    await step('S2', async () => {
      const inp = p.locator('input[placeholder="öz adını yaz…"]').first();
      await inp.fill('Sahə'); await inp.blur(); await wait(p, 500);
      show('S2 custom «Sahə» toasts', await toasts(p));
      await nav(p, width, LAND);
      show('S2 land toggle with «Sahə»', (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0]));
      show('S2 land texts with «Sahə»', await renamed(p));
      await wait(p, 3500);
      await termButton(p, 0).click(); await wait(p, 300);
      show('S2 click on «Sahə»', { toasts: await toasts(p), labels: (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0]) });
    });
    await step('S3', async () => {
      await nav(p, width, 'Reyestr');
      await p.getByText('Tənzimləmələr', { exact: true }).first().click(); await wait(p, 800);
      const inp = p.locator('input[placeholder="öz adını yaz…"]').first();
      await inp.fill('   '); await inp.blur(); await wait(p, 500);
      await nav(p, width, LAND);
      show('S3 blank name → land toggle', (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0]));
    });
    await p.context().close();
  }

  if (on('farms')) {
    const p = await openAs(browser, width);
    await nav(p, width, LAND);
    await step('F0', async () => { await termButton(p, 0).click(); await wait(p, 300); show('F0 Quba l2 → ', (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0])); });
    for (const f of ['Şamaxı Bağı', 'Test', 'Bütün bağlar']) {
      await step(`F ${f}`, async () => {
        await farm(p, width, f);
        show(`F ${f} toggle`, (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0]) ?? 'no toggle');
        show(`F ${f} texts`, (await renamed(p)).slice(0, 8));
      });
    }
    await p.context().close();
  }

  if (on('roles')) {
    for (const email of [LOGINS.qaBaxis, LOGINS.qaAqronom, LOGINS.qaMuhasib, LOGINS.qaOperator, LOGINS.muhasib]) {
      await step(`R ${email}`, async () => {
        const p = await openAs(browser, width, email);
        const has = (await navs(p)).some((n) => n.includes(LAND));
        show(`R ${email} land nav`, has);
        if (has) {
          await nav(p, width, LAND);
          show(`R ${email} toggle`, await toggleRow(p));
          await termButton(p, 0).click(); await wait(p, 300);
          show(`R ${email} click toasts`, await toasts(p));
          show(`R ${email} labels after`, (await toggleRow(p))?.buttons.map((b) => b.split(' | ')[0]));
        }
        await p.context().close();
      });
    }
  }
} finally {
  await browser.close();
}
