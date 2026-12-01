// S3 group LF slice LF4, app side (docs/inventory/drafts/fieldwork-plan-orchard-lf4.md B-1 .. B-12): the plan drawer
// «Bağ» choice (owner Q396 a), the info line and the multi-kvartal note bold parts, «Bütün bağlar» without «Yeni iş
// qeydi» (owner Q397 b) on http://localhost:5173 (MSW mock). One plan is saved for Şamaxı from Quba and looked up in
// both journals inside the SPA (the MSW state lives in the page).
// Usage: node scripts/parity/s3-lf/lf4-app.mjs [width]
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
async function farm(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(p, 1300);
}
const headerButtons = (p) => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Yeni iş qeydi)$/.test(b.innerText.trim())).map((b) => b.innerText.trim()));
const state = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
  if (!d) return null;
  const r = d.getBoundingClientRect();
  const labelled = (text) => [...d.querySelectorAll('label')].find((l) => l.innerText.trim().startsWith(text));
  const control = (text) => { const l = labelled(text); return l && (document.getElementById(l.htmlFor) ?? l.parentElement?.querySelector('select, input')); };
  const kv = [...d.querySelectorAll('input[role=combobox]')].filter((i) => i.id.includes('-kv-')).map((i) => i.value);
  const who = [...d.querySelectorAll('input[role=combobox]')].filter((i) => i.id.includes('-who-')).map((i) => i.value);
  const sel = (s) => s && `${s.disabled ? 'DISABLED ' : ''}${s.value} | ${[...s.options].map((o) => o.text).join(' / ')}`;
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    farm: sel(control('Bağ')),
    date: control('Tarix')?.value,
    machine: sel(control('Texnika')) ?? 'no machine block',
    implement: sel(control('Aqreqat')) ?? 'none',
    driver: sel(control('Sürücü')) ?? 'none',
    kvartal: kv,
    task: [...d.querySelectorAll('input[role=combobox]')].filter((i) => i.getAttribute('aria-label') === 'iş növü seçin' || i.placeholder?.startsWith('iş növü')).map((i) => i.value),
    plan: [...d.querySelectorAll('textarea, input')].filter((i) => i.name?.endsWith('.planText')).map((i) => i.value),
    workers: who,
    heads: [...d.querySelectorAll('input')].filter((i) => i.name?.endsWith('.headcount')).map((i) => i.value),
    addButton: [...d.querySelectorAll('button')].map((b) => b.innerText.trim()).find((t) => / əlavə et$/.test(t) && !/işçi/i.test(t)),
  };
});
const bold = (p, re) => p.evaluate((src) => {
  const span = [...document.querySelectorAll('[role=dialog] span')].find((s) => new RegExp(src).test(s.innerText.trim()));
  if (!span) return null;
  return { text: span.innerText.trim(), strong: [...span.querySelectorAll('strong')].map((s) => `${s.innerText} ${getComputedStyle(s).fontWeight}`), color: getComputedStyle(span).color, size: getComputedStyle(span).fontSize };
}, re.source);

const p = await openApp(browser, '/field-work', width);
try {
  await step('B-1 open', async () => {
    show('B-12 header buttons Quba', await headerButtons(p));
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    await wait(p, 900);
    show('B-1 drawer', await state(p));
    show('B-9 info line', await bold(p, /^Axşam faktı/));
  });
  await step('B-2 switch', async () => {
    const d = p.getByRole('dialog');
    await d.getByRole('combobox', { name: 'iş növü seçin' }).click();
    await d.getByRole('option', { name: 'Ot biçini' }).click();
    await d.getByLabel('Səhər planı — nə görüləcək (təsvir)').fill('Tam sahə');
    await d.getByLabel('Texnika', { exact: false }).selectOption('mc-f1-mtz82');
    await wait(p, 300);
    await d.getByLabel('Aqreqat', { exact: false }).selectOption('mc-f1-sprayer');
    await d.getByLabel('Nəfər sayı').fill('7');
    await wait(p, 500);
    show('B-10 before the change', await state(p));
    await d.getByLabel('Bağ', { exact: true }).selectOption('f2');
    await wait(p, 1200);
    show('B-2 after «Bağ» → Şamaxı', await state(p));
    await d.getByLabel('Səhər planı — nə görüləcək (təsvir)').fill('yazılmış plan');
    await d.getByLabel('Bağ', { exact: true }).selectOption('f2');
    await wait(p, 500);
    show('B-3 Şamaxı again (plan typed first)', (await state(p))?.plan);
  });
  await step('P-16 multi note', async () => {
    const d = p.getByRole('dialog');
    await d.getByRole('button', { name: 'Parsel əlavə et' }).click();
    await wait(p, 1200);
    show('P-16 multi note', await bold(p, /^Eyni briqada/));
    await d.getByRole('button', { name: 'Parsel sətrini sil' }).last().click();
    await wait(p, 500);
    show('P-16 lines after removing the second', (await state(p))?.kvartal);
  });
  await step('B-11 save for Şamaxı', async () => {
    const d = p.getByRole('dialog');
    await d.getByRole('combobox', { name: 'iş növü seçin' }).first().click();
    await d.getByRole('option', { name: 'Ot biçini' }).click();
    await d.getByLabel('Səhər planı — nə görüləcək (təsvir)').first().fill('LF4 Şamaxı planı');
    await d.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 1200);
    const toast = await p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter((t) => /yaradıldı/.test(t)));
    show('B-11 toast', toast);
    show('B-11 drawer still open', (await p.getByRole('dialog').count()) > 0 ? await p.getByRole('dialog').innerText() : false);
    const docNo = /Sİ-\d+/.exec(toast.join(' '))?.[0];
    show('B-11 saved docNo', docNo);
    await wait(p, 800);
    const clear = p.getByRole('button', { name: 'Təmizlə' });
    if (await clear.count()) { await clear.first().click(); await wait(p, 900); }
    show('B-11 in the Quba journal', docNo ? await p.getByText(docNo, { exact: true }).count() : null);
    await farm(p, 'Şamaxı Bağı');
    const row = docNo ? p.locator('tr', { hasText: docNo }) : null;
    show('B-11 in the Şamaxı journal', row ? (await row.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').slice(0, 160)) : null);
  });
  await step('B-5 Bütün bağlar', async () => {
    await farm(p, 'Bütün bağlar');
    show('B-5 header buttons «Bütün bağlar»', await headerButtons(p));
  });
} finally {
  await p.context().close();
}

const op = await openApp(browser, '/field-work', width, 900, 'operator@shoomla.az');
try {
  await step('B-6 operator', async () => {
    await op.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    await wait(op, 900);
    show('B-6 operator «Bağ»', (await state(op))?.farm);
  });
} finally {
  await op.context().close();
}
const ag = await openApp(browser, '/field-work', width, 900, 'aqronom@shoomla.az');
try {
  await step('B-8 aqronom', async () => show('B-8 aqronom header buttons', await headerButtons(ag)));
} finally {
  await ag.context().close();
  await browser.close();
}
