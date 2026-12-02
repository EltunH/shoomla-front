// Gate BG6 round 1, checker E: the prototype side of the BW8j1 .. J4 write forms with the owner's data: «Kassa
// əməliyyatı» (mexaric: amount '', 0, 0.5, abc; note rule; double click → journal rows added), «Kassa sayımı» (double
// click), the supplier payment dialog (amount 0, 0.5, double click → ÖD rows), the void reason length of a payment, and
// the «Yeni məsrəf» amount 0. Prototype at http://127.0.0.1:8090 (sources/agri FMS.dc.html).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg6/E/E-proto.mjs [width] > <scratch>/E-proto-<width>.txt
import { launch } from '../lock.mjs';
import { openFin, modal, toasts, show } from '../../../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const step = async (tag, fn) => {
  console.log(`-- ${tag}`);
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300));
  }
};
const pick = async (p, placeholder, label, nth = 0) => {
  await p.locator(`input[placeholder="${placeholder}"]`).nth(nth).click();
  await p.waitForTimeout(300);
  const items = await p.evaluate((label) => {
    const dd = [...document.querySelectorAll('div[data-selbox] div')].find((d) => getComputedStyle(d).position === 'absolute' && d.offsetParent);
    if (!dd) return [];
    const kids = [...dd.children].filter((k) => k.innerText.trim());
    const hit = label ? kids.find((k) => k.innerText.trim() === label) : kids.find((k) => !/^\+/.test(k.innerText.trim()));
    if (hit) hit.click();
    return kids.map((k) => k.innerText.trim());
  }, label ?? null);
  await p.waitForTimeout(300);
  return items;
};
const journal = (p) => p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => /^(KS|ÖD)-\d+$/.test(e.textContent.trim()) && e.children.length === 0).map((e) => e.textContent.trim()));
try {
  console.log(`== width ${width} ==`);
  await step('P kassa drawer mexaric', async () => {
    const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
    const before = await journal(p);
    show('journal doc numbers before', before.slice(0, 8));
    await p.getByRole('button', { name: 'Kassa əməliyyatı', exact: true }).click();
    await p.waitForTimeout(500);
    await p.locator('select').first().selectOption('mexaric');
    await p.waitForTimeout(300);
    show('taps list', (await pick(p, 'işçi axtar…', null, 0)).slice(0, 4));
    show('payer list', (await pick(p, 'işçi axtar…', null, 1)).slice(0, 4));
    const amt = p.locator('input[placeholder="0.00"]');
    for (const v of ['', '0', '0.5', '-5', '1.234']) {
      await amt.fill(v).catch((e) => show(`fill ${v} refused`, String(e).split('\n')[0].slice(0, 120)));
      await p.waitForTimeout(250);
      const m = await modal(p);
      show(`amount «${v}» value / save`, [await amt.inputValue(), m.buttons.at(-1)]);
    }
    show('note error (empty)', (await modal(p)).text.filter((x) => /Məxaric üçün/.test(x)));
    await p.locator('input[placeholder="məs. bank kreditinin qaytarılması"]').fill('kredit faizi');
    await amt.fill('0.5');
    await p.waitForTimeout(300);
    show('complete save', (await modal(p)).buttons.at(-1));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    show('Escape keeps drawer', Boolean(await modal(p)));
    const save = p.getByRole('button', { name: /qeyd et|Yadda saxla|Saxla/ }).last();
    show('save label', await save.innerText());
    await save.dblclick();
    await p.waitForTimeout(800);
    show('toasts', await toasts(p));
    show('drawer open after', Boolean(await modal(p)));
    const after = await journal(p);
    show('journal doc numbers after', after.slice(0, 8));
    await p.context().close();
  });
  await step('P count double click', async () => {
    const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
    await p.getByRole('button', { name: /Kassanı say/ }).first().click();
    await p.waitForTimeout(400);
    const inp = p.locator('input[placeholder="məs. 5 230,50"]');
    for (const v of ['0', '0,555', '1 234,50']) {
      await inp.fill(v);
      await p.waitForTimeout(250);
      const m = await modal(p);
      show(`counted «${v}»`, { text: m.text.filter((x) => /Sayılan məbləği|Fərq yoxdur|Artıq|Əskik/.test(x)), save: m.buttons.at(-1) });
    }
    await p.locator('input[placeholder="məs. qəbzsiz xırda xərc, sayım səhvi"]').fill('x'.repeat(201));
    await p.waitForTimeout(200);
    show('reason 201 value length / save', [(await p.locator('input[placeholder="məs. qəbzsiz xırda xərc, sayım səhvi"]').inputValue()).length, (await modal(p)).buttons.at(-1)]);
    await p.locator('input[placeholder="məs. qəbzsiz xırda xərc, sayım səhvi"]').fill('sayım fərqi');
    await p.getByRole('button', { name: 'Sayımı qeyd et' }).dblclick();
    await p.waitForTimeout(800);
    show('toasts', await toasts(p));
    show('count rows', (await p.locator('main').innerText()).match(/Kassa sayımı[^\n]*/g)?.slice(0, 4));
    await p.context().close();
  });
  await step('P supplier payment', async () => {
    const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
    await p.locator('main').getByText('Verəcək — kənar', { exact: true }).first().click();
    await p.waitForTimeout(500);
    const pay = p.locator('main button', { hasText: /^Ödə$/ }).first();
    await pay.click();
    await p.waitForTimeout(600);
    const m0 = await modal(p);
    show('dialog', m0.text.slice(0, 30));
    show('inputs', m0.inputs);
    const amt = p.locator('input[type=number]').last();
    for (const v of ['', '0', '0.5']) {
      await amt.fill(v);
      await p.waitForTimeout(250);
      show(`amount «${v}» save`, (await modal(p)).buttons.at(-1));
    }
    const note = p.locator('input[placeholder*="qeyd" i], textarea').last();
    if (await note.count()) {
      await note.fill('n'.repeat(250));
      show('note 250 length', (await note.inputValue()).length);
    }
    await p.context().close();
  });
  await step('P payment void reason', async () => {
    const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
    const x = p.locator('main button[title="Ödənişi ləğv et"]').first();
    show('ÖD × count', await p.locator('main button[title="Ödənişi ləğv et"]').count());
    show('KS × count', await p.locator('main button[title*="ləğv" i]').count());
    if (await x.count()) {
      await x.click();
      await p.waitForTimeout(400);
      const r = p.locator('input, textarea').last();
      for (const v of ['ab', 'abc', 'x'.repeat(201)]) {
        await r.fill(v);
        await p.waitForTimeout(200);
        show(`reason len ${v.length} value / buttons`, [(await r.inputValue()).length, (await modal(p)).buttons.slice(-2)]);
      }
    }
    await p.context().close();
  });
} finally {
  await browser.close();
}
