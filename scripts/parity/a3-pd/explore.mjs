// A3-PD planting drawer, slice 1 (frame + place fields): dump what the drawer shows on open and after each pick.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/explore.mjs [proto|app]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const log = (...a) => console.log(...a);

async function open() {
  if (side === 'app') {
    const p = await openApp(browser, '/plantings');
    await p.waitForTimeout(800);
    return p;
  }
  const p = await openProto(browser);
  await protoNav(p, 1280);
  return p;
}

const drawer = (p) => (side === 'app' ? p.getByRole('dialog') : p.locator('.agri-drawer-body').locator('..'));

async function dump(p, tag) {
  const d = drawer(p);
  const out = await d.evaluate((root) => {
    const vis = (e) => e.offsetParent !== null;
    const inputs = [...root.querySelectorAll('input,select')].filter(vis).map((e) => {
      const lab = e.closest('div')?.parentElement?.querySelector('label')?.innerText?.trim() ?? '';
      if (e.tagName === 'SELECT')
        return { lab, sel: e.options[e.selectedIndex]?.text, opts: [...e.options].map((o) => o.text), disabled: e.disabled };
      return { lab, val: e.value, ph: e.placeholder, type: e.type, disabled: e.disabled };
    });
    return { inputs };
  });
  log(`--- ${tag}`);
  for (const i of out.inputs) log(JSON.stringify(i));
}

async function pickerItems(p, placeholder) {
  const inp = drawer(p).getByPlaceholder(placeholder).first();
  await inp.click();
  await p.waitForTimeout(300);
  const items = await p.evaluate(() => {
    const boxes = [...document.querySelectorAll('[data-selbox] div[style*="max-height"], [role="listbox"]')];
    const b = boxes.find((x) => x.offsetParent);
    if (!b) return null;
    return [...b.children].map((c) => {
      const s = getComputedStyle(c);
      return `${c.innerText.trim()} [${s.backgroundColor} ${s.fontWeight}]`;
    });
  });
  return items;
}

const page = await open();
try {
  const addBtn = page.getByRole('button', { name: side === 'app' ? /^\+ Əkmə$|Əkmə qeyd et|^Əkmə$/ : /Əkmə/ });
  log('header add buttons:', await addBtn.allInnerTexts());
  await addBtn.first().click({ force: true });
  await page.waitForTimeout(800);
  const head = await page.evaluate(() => {
    const t = [...document.querySelectorAll('div,h2')].find((e) => /^(Yeni əkmə|Əkməni redaktə et)$/.test(e.innerText?.trim()));
    return t ? { title: t.innerText, sub: (t.closest('div')?.nextElementSibling ?? t.parentElement?.nextElementSibling)?.innerText } : null;
  });
  log('head', JSON.stringify(head));
  await dump(page, 'header entry open');
  log('kvartal items', JSON.stringify(await pickerItems(page, 'kvartal axtar…')));
  await page.keyboard.type('2');
  await page.waitForTimeout(300);
  log('kvartal "2"', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-selbox] div[style*="max-height"] > div, [role="listbox"] > div')].filter((e) => e.offsetParent).map((e) => e.innerText))));
  await page.keyboard.type('zzz');
  await page.waitForTimeout(300);
  log('kvartal "2zzz" text', JSON.stringify(await page.getByText('Tapılmadı.').count()));
  await page.getByText(/^(Yeni əkmə|Əkməni redaktə et)$/).first().click({ force: true });
  await page.waitForTimeout(300);
  await dump(page, 'after outside click');
  log('product items', JSON.stringify(await pickerItems(page, 'məhsul axtar…')));
  await page.getByText(/^(Yeni əkmə|Əkməni redaktə et)$/).first().click({ force: true });
  log('sort items', JSON.stringify(await pickerItems(page, 'sort axtar…')));
  await page.getByText(/^(Yeni əkmə|Əkməni redaktə et)$/).first().click({ force: true });
} finally {
  await browser.close();
}
