// LIC2 inventory: prototype Super Admin (owner data seeded) at one width. Layout positions only: the prototype has no
// payment records (DOC3 BR-170 «Prototype»). Usage: node scripts/parity/lic/proto-lic.mjs [1280|390]
// Out: scripts/parity/lic/out/proto-lic-<w>.json (gitignored). Own browser, closed in finally.
import { mkdirSync, writeFileSync } from 'node:fs';
import { SA_URL, chromium, measure, ownerStorage, stepper, wait } from '../agv/sa/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const mobile = width <= 480;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const r = { width };
const step = stepper(r);
const seed = ownerStorage();

const mainText = (page) => page.evaluate(() => document.querySelector('main').innerText);
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const clickNav = async (page, i) => {
  await page.locator(mobile ? 'main > nav button' : 'aside button').nth(i).click();
  await wait(450);
};
const MODAL = 'div[style*="max-width: 540px"], div[style*="max-width:540px"]';
const modalBox = (page) => page.locator(MODAL).first();
const closeX = async (page) => {
  await modalBox(page).locator('button').first().click();
  await wait(250);
};
const tab = async (page, label) => {
  await page
    .locator('nav', { has: page.getByRole('button', { name: 'Xülasə', exact: true }) })
    .getByRole('button', { name: label, exact: true })
    .click();
  await wait(300);
};
const headBtn = (page, label) =>
  page.locator('main section').first().getByRole('button', { name: label, exact: true });

/** Text and box of every child of the first match (a KPI grid, a row, a modal body). */
const kids = (page, sel) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return {
      box: { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) },
      gtc: getComputedStyle(el).gridTemplateColumns,
      kids: [...el.children].map((c) => {
        const q = c.getBoundingClientRect();
        return { t: c.innerText.replace(/\s+/g, ' ').trim().slice(0, 90), x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) };
      }),
    };
  }, sel);

/** The open modal: title, labels, controls with heights, footer buttons, card box. */
const modalFacts = (page) =>
  page.evaluate((sel) => {
    const card = document.querySelector(sel);
    if (!card) return null;
    const b = card.getBoundingClientRect();
    const ctl = [...card.querySelectorAll('input, select, textarea, button')].map((c) => {
      const q = c.getBoundingClientRect();
      return { tag: c.tagName, type: c.type ?? null, ph: c.placeholder ?? null, t: (c.innerText || c.value || '').slice(0, 40), x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) };
    });
    return { text: card.innerText.replace(/\n+/g, ' | ').slice(0, 700), box: { x: Math.round(b.x), w: Math.round(b.width), h: Math.round(b.height) }, ctl };
  }, MODAL);

/** Profile head: meta lines and alert boxes. */
const head = (page) =>
  page.evaluate(() => {
    const sec = document.querySelector('main section');
    const lines = [...sec.querySelectorAll('span[style*="font-size:12px"], span[style*="font-size: 12px"], span[style*="font-size:13px"], span[style*="font-size: 13px"]')].map((s) => s.innerText).slice(0, 4);
    const alerts = [...sec.children].filter((c) => c.querySelector('strong')).map((a) => {
      const q = a.getBoundingClientRect();
      return { t: a.innerText.replace(/\s+/g, ' '), bg: getComputedStyle(a).backgroundColor, color: getComputedStyle(a).color, w: Math.round(q.width), h: Math.round(q.height) };
    });
    return { lines, alerts };
  });

async function openTenant(page, name) {
  await clickNav(page, 1);
  await page.locator('main section button', { hasText: name }).first().click();
  await wait(500);
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript((s) => {
    if (location.port !== '8090' || localStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    localStorage.setItem('__seeded', '1');
  }, seed);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(SA_URL);
  await wait(1800);

  // İcmal: KPI cards (P:89-96, P:879-886) and «Diqqət tələb edir» (P:99-108, P:888-892).
  await step('icmal.kpis', () => kids(page, 'main div[style*="minmax(150px"]'));
  await step('icmal.alerts', () =>
    page.evaluate(() => {
      const sec = [...document.querySelectorAll('main section')].find((s) => s.innerText.startsWith('Diqqət tələb edir'));
      return sec ? sec.innerText.split('\n').slice(0, 30) : null;
    }),
  );

  // Müştərilər: sort options (P:927), first row cells (P:179-190).
  await clickNav(page, 1);
  await step('cust.sortOpts', () =>
    page.evaluate(() => [...document.querySelectorAll('main select')].map((s) => [...s.options].map((o) => o.text))),
  );
  await step('cust.firstRow', () => kids(page, 'main section > button > div:last-child'));

  // Lisenziya & tarif (P:330-347, P:994-1008).
  await clickNav(page, 2);
  await step('lic.main', () => mainText(page));
  await step('lic.kpis', () => kids(page, 'main div[style*="minmax(160px"]'));
  await step('lic.firstRow', () => kids(page, 'main section > div'));
  await step('lic.measure', () => measure(page, { section: 'main section', firstRow: 'main section > div' }));

  // Licence modal from the page (P:460-484, P:1066-1071): field order, heights, footer.
  await step('lic.modal', async () => {
    await btn(page, 'Dəyiş').first().click();
    await wait(300);
    const facts = await modalFacts(page);
    await closeX(page);
    return facts;
  });

  // Profile of the demo customer Quba Meyvə Bağları (4 / 5): head, Lisenziya tab (P:290-303, P:981-985).
  await openTenant(page, 'Quba Meyvə Bağları');
  await step('quba.head', () => head(page));
  await step('quba.licTab', async () => {
    await tab(page, 'Lisenziya');
    const grid = await kids(page, 'main section[style*="minmax(150px"]');
    const hist = await page.evaluate(() => {
      const sec = [...document.querySelectorAll('main section')].find((s) => s.innerText.startsWith('Lisenziya tarixçəsi'));
      if (!sec) return null;
      const b = sec.getBoundingClientRect();
      return { text: sec.innerText.slice(0, 500), w: Math.round(b.width), h: Math.round(b.height) };
    });
    return { grid, hist };
  });
  await step('quba.statusModal', async () => {
    await headBtn(page, 'Dondur').click();
    await wait(300);
    const facts = await modalFacts(page);
    await closeX(page);
    return facts;
  });
  await step('quba.licModal', async () => {
    await headBtn(page, 'Lisenziya').click();
    await wait(300);
    const facts = await modalFacts(page);
    await closeX(page);
    return facts;
  });

  // Expired / trial customers: the alert rows the payment and trial kinds take the place of (P:719-730).
  for (const [key, name] of [
    ['goycay', 'Göyçay Nar Kooperativi'],
    ['zaqatala', 'Zaqatala Bağ'],
    ['qebele', 'Qəbələ Fındıq MMC'],
  ]) {
    await step(`${key}.head`, async () => {
      await openTenant(page, name);
      return head(page);
    });
  }
  await context.close();
} finally {
  await browser.close();
  writeFileSync(new URL(`proto-lic-${width}.json`, outDir), JSON.stringify(r, null, 2));
}
console.log('saved', `proto-lic-${width}.json`);
