// Gate BG6 checker A: prototype side of FC5 (finance-nits-fc5.md) with the owner's data, Sahib, Quba Bağı: «Xalis marja»
// card (P:1453, owner margin colour), salary info / early texts (P:4058, P:17027), Maya line detail width (P:3237-3258,
// P:59), Ziyan header button and the journal-only note per category (P:16758, P:6755-6757, P:16918).
// Usage: SHOOMLA_OWNER_DATA=… node scripts/parity/gates/bg6/A/fc5-proto.mjs <width> > <scratch>/A-fc5-proto-<width>.txt
import { finTab, modal, openFin } from '../../../fin-a/lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const closeModal = async (p) => {
  const close = p.getByRole('button', { name: /^(Bağla|İmtina|Ləğv)$/ }).last();
  if (await close.count()) await close.click().catch(() => undefined);
  await wait(p);
};

const browser = await launch();
try {
  const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı' });
  await step('margin', async () =>
    show(
      'N-1 margin card',
      await p.evaluate(() => {
        const label = [...document.querySelectorAll('div')].find((d) => d.children.length === 0 && d.textContent.trim() === 'Xalis marja');
        if (!label) return null;
        const card = label.parentElement;
        const s = (e) => getComputedStyle(e);
        const r = card.getBoundingClientRect();
        return {
          text: card.innerText.replace(/ | /g, ' ').replace(/\n/g, ' | '),
          box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
          card: `${s(card).backgroundColor} border ${s(card).borderTopColor} r ${s(card).borderTopLeftRadius} pad ${s(card).padding}`,
          label: `${s(label).fontSize}/${s(label).fontWeight} ${s(label).color}`,
          figure: `${s(label.nextElementSibling).fontSize}/${s(label.nextElementSibling).fontWeight} ${s(label.nextElementSibling).color}`,
        };
      }),
    ),
  );
  await step('salary', async () => {
    await finTab(p, 'Məsrəf');
    const btn = p.getByRole('button', { name: 'Maaş hesabla' });
    show('salary button', await btn.count());
    if (!(await btn.count())) return;
    await btn.first().click();
    await wait(p, 700);
    await p.getByText('ⓘ necə işləyir').first().click();
    await wait(p);
    const text = (await modal(p))?.text ?? [];
    show('salary title', text[0]);
    show('N-3 info', text.find((x) => x.startsWith('Maaş işçinin')) ?? null);
    show('N-4 early (default month)', text.find((x) => x.includes('hələ bitməyib')) ?? null);
    show('salary card', (await modal(p))?.box);
    await closeModal(p);
    await p.keyboard.press('Escape');
  });
  await p.context().close();

  const m = await openFin(browser, width, { tab: 'Maya', farm: 'Quba Bağı' });
  await step('maya line', async () => {
    const opener = m.locator('[title^="Ətraflı bax — ümumi məbləğ"]');
    show('maya openers', await opener.count());
    await opener.first().click();
    await wait(m, 600);
    const md = await modal(m);
    show('N-9 line detail', { title: md?.text?.[0], box: md?.box });
  });
  await m.context().close();

  const z = await openFin(browser, width, { tab: 'Ziyan', farm: 'Quba Bağı' });
  await step('ziyan', async () => {
    show(
      'N-11 header buttons',
      await z.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter(Boolean).slice(0, 10)),
    );
    await z.getByRole('button', { name: 'Yeni', exact: true }).first().click();
    await wait(z, 600);
    const sel = z.locator('select').filter({ has: z.locator('option', { hasText: 'İnfrastruktur' }) }).last();
    const values = await sel.evaluate((s) => [...s.options].map((o) => o.value));
    show('categories', values);
    for (const v of values) {
      await sel.selectOption(v);
      await wait(z, 400);
      show(
        `N-10 ${v} note`,
        await z.evaluate(() => {
          const e = [...document.querySelectorAll('div')].find((x) => x.children.length === 0 && /yalnız jurnala düşür/.test(x.textContent));
          return e && e.offsetParent ? `${getComputedStyle(e).fontSize} ${getComputedStyle(e).color}` : null;
        }),
      );
    }
  });
  await z.context().close();
} finally {
  await browser.close();
}
