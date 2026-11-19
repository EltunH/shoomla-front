// Group BW slice BW7 (docs/inventory/drafts/bw7-all-farms-finance.md, conflict record only; owner OQ-2 c overrules
// these rows): what the prototype offers in Maliyyə under «Bütün bağlar» with the owner's data, as the Sahib. Per
// sub-tab: the header buttons, the visible buttons with a write label (Yeni / Ödə / Ödəniş al / Kassanı say / Qaytar /
// Təsdiqlə / Maaş hesabla / Dəyiş / İlkin qalıq / × ...), whether a Maliyyə notice says «Bütün bağlar»; then the
// «Yeni gəlir» drawer's farm and the lock chip dialog. Read-only (nothing saved).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-bw/bw7-proto.mjs [width]
import { chromium, openProto, protoFarm, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const WRITE =
  /^(\+ ?)?(Yeni|Ödə|Ödəniş al|Kassanı say|Qaytar|Təsdiqlə|Maaş hesabla|Dəyiş|İlkin qalıq|Kassa əməliyyatı|Xərc əlavə et|Yekunlaşdır|Yenidən aç|Tarixi düzəlt|Saxla)/i;
const TABS = ['Gəlir', 'Məsrəf', 'Kassa', 'Maya', 'Sərmayə', 'Göndərmələr', 'Saxlama lotları', 'Ziyan'];

const writes = (p) =>
  p.evaluate((src) => {
    const re = new RegExp(src, 'i');
    const main = document.querySelector('main') ?? document.body;
    const buttons = [...main.querySelectorAll('button')].filter((b) => b.offsetParent);
    const labels = buttons.map((b) => (b.innerText.trim() || b.title || b.getAttribute('aria-label') || '').replace(/\s+/g, ' '));
    const counts = {};
    for (const l of labels.filter((x) => re.test(x) || x === '×' || x === '✕')) counts[l.slice(0, 40)] = (counts[l.slice(0, 40)] ?? 0) + 1;
    return {
      writes: counts,
      notice: [...main.querySelectorAll('div, p, span')].some(
        (e) => e.children.length === 0 && /Bütün bağlar seçilib|yalnız baxış/.test(e.innerText),
      ),
    };
  }, WRITE.source);

/** The sub-tabs are divs (P:1435); «Sərmayə» .. «Ziyan» sit behind «Daha çox ▾» (P:16955-16958). */
const clickText = async (p, text) => {
  const click = (label) =>
    p.evaluate((l) => {
      const el = [...document.querySelectorAll('div, button, span')].filter((e) => e.offsetParent && e.innerText?.trim() === l).at(-1);
      el?.click();
      return Boolean(el);
    }, label);
  if (!(await click(text))) {
    await click('Daha çox ▾');
    await wait(p, 500);
    if (!(await click(text))) throw new Error(`no tab ${text}`);
  }
  await wait(p, 900);
};

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Maliyyə');
  await protoFarm(p, 'Bütün bağlar');
  show('header farm', await p.evaluate(() => document.querySelector('header')?.innerText.match(/Quba Bağı|Şamaxı Bağı|Bütün bağlar/)?.[0] ?? null));
  for (const tab of TABS) {
    try {
      await clickText(p, tab);
      show(`${tab}`, await writes(p));
    } catch (e) {
      show(`${tab} FAILED`, String(e).split('\n')[0]);
    }
  }
  // «Yeni gəlir» under «Bütün bağlar»: which farm the form takes (P:16623).
  try {
    await clickText(p, 'Gəlir');
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && /Yeni gəlir/.test(b.innerText))?.click());
    await wait(p, 900);
    show('Yeni gəlir drawer selects', await p.evaluate(() =>
      [...document.querySelectorAll('select')].filter((s) => s.offsetParent).map((s) => s.options[s.selectedIndex]?.text).slice(0, 4),
    ));
    await p.keyboard.press('Escape');
    await wait(p, 500);
  } catch (e) {
    show('Yeni gəlir FAILED', String(e).split('\n')[0]);
  }
  // Lock chip dialog under «Bütün bağlar» (P:16107, P:16128-16129).
  try {
    await p.evaluate(() => [...document.querySelectorAll('button, span, div')].filter((e) => e.offsetParent && /^🔒|^Kilid/.test(e.innerText?.trim() ?? '') && e.innerText.length < 40).at(-1)?.click());
    await wait(p, 800);
    show('lock dialog', await p.evaluate(() => {
      const box = [...document.querySelectorAll('div')].filter((d) => d.offsetParent && /Dövr kilidi/.test(d.innerText) && d.innerText.length < 1500).at(-1);
      return box
        ? {
            dates: box.querySelectorAll('input[type=date]').length,
            buttons: [...box.querySelectorAll('button')].map((b) => b.innerText.trim()).filter(Boolean),
          }
        : null;
    }));
  } catch (e) {
    show('lock FAILED', String(e).split('\n')[0]);
  }
  await p.context().close();
} finally {
  await browser.close();
}
