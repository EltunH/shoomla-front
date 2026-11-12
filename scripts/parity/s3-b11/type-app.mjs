// S3 B11e2a on the app: the behaviour table of the tara type form (inventory docs/inventory/materials-tara-type-form.md
// I-1 .. I-14) live on the dev server with the MSW seed, Quba Bağı, Sahib. Prints one line per check; compare with
// the prototype run of scripts/parity/s3-b11/b11e2-proto-type.mjs (draft «Live summary»).
// Usage: node scripts/parity/s3-b11/type-app.mjs [width] [write]
// `write` also saves (the mock lives in this page only).
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

try {
  const p = await openApp(browser, '/materials', width);
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);
  const dialog = () => p.getByRole('dialog').last();
  const saveState = async () => {
    const b = dialog().getByRole('button', { name: 'Yadda saxla' });
    return b.evaluate((e) => `${e.disabled ? 'grey' : 'green'} ${getComputedStyle(e).backgroundColor}`);
  };
  const lines = () => dialog().evaluate((c) => [...c.querySelectorAll('p')].map((e) => e.innerText.trim()).filter(Boolean).map((t) => t.slice(0, 70)));
  const name = () => dialog().getByRole('textbox', { name: /^Ad/ });
  const setName = async (v) => { await name().fill(v); await wait(p); };
  const open = async () => { await p.getByRole('button', { name: 'Tara növü', exact: true }).click(); await dialog().getByRole('combobox', { name: 'Vahid' }).waitFor(); };

  // N0: open, empty values, units, Escape / outside click keep it.
  await open();
  show('N0 title', await dialog().getByRole('heading').first().innerText());
  show('N0 units', await dialog().getByRole('combobox', { name: 'Vahid' }).evaluate((s) => `${s.value}: ${[...s.options].map((o) => o.text).join(' / ')}`));
  show('N0 inputs', await dialog().evaluate((c) => [...c.querySelectorAll('input')].map((i) => `«${i.value}» ph «${i.placeholder}»`)));
  show('N0 save', await saveState());
  await p.keyboard.press('Escape');
  await wait(p);
  await p.mouse.click(5, 5);
  await wait(p);
  show('N0 after Escape + outside click open', await p.getByRole('dialog').count());

  // N1: name and duplicate.
  for (const v of ['', ' ', 'a', ' a ', 'ab', 'Bim', 'bim', 'BİM', 'Bım', 'B-i-m', 'plastik yesik', 'Taxta palet', 'Köhnə səbət', 'Bim 2']) {
    await setName(v);
    show(`N1 «${v}»`, [await saveState(), ...(await lines()).filter((l) => /artıq var|İnventar/.test(l))]);
  }
  // N2 / N3: similar material and its reason.
  for (const v of ['Anker qutusu', 'Plastik qutu', 'Taxta yeşik', 'Kran', 'Kiçik səbət', 'Yeni anker']) {
    await setName(v);
    show(`N2 «${v}»`, [await saveState(), ...(await lines()).filter((l) => /İnventar/.test(l))]);
  }
  await setName('Anker qutusu');
  const reason = dialog().getByRole('textbox', { name: /İnventar materialı/ });
  for (const v of ['', 'ab', ' ab ', 'abc']) {
    await reason.fill(v);
    await wait(p, 150);
    show(`N3 reason «${v}»`, await saveState());
  }
  // N4: new unit.
  await setName('Qutu');
  const unit = dialog().getByRole('combobox', { name: 'Vahid' });
  await unit.selectOption({ label: '+ Yeni vahid əlavə et…' });
  const fresh = dialog().getByRole('textbox', { name: 'Yeni vahid' });
  for (const v of ['', ' ', 'qutu']) {
    await fresh.fill(v);
    await wait(p, 150);
    show(`N4 new unit «${v}»`, [await saveState(), ...(await lines()).filter((l) => /Reyestr/.test(l))]);
  }
  await unit.selectOption('dəst');
  await unit.selectOption({ label: '+ Yeni vahid əlavə et…' });
  show('N4 kept after switch', await dialog().getByRole('textbox', { name: 'Yeni vahid' }).inputValue());
  await unit.selectOption('ədəd');
  // N5 / N7: price and opening stock.
  const price = dialog().getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' });
  const init = dialog().getByRole('spinbutton', { name: 'İlkin qalıq (say)' });
  await init.fill('5');
  for (const v of ['', '0', '-2', '2']) {
    await price.fill(v);
    await wait(p, 150);
    show(`N7 init 5 price «${v}»`, [await saveState(), ...(await lines()).filter((l) => /qiymət yazın/.test(l))]);
  }
  await price.fill('');
  await init.fill('1.5');
  await wait(p, 150);
  show('N7 init 1.5 price «»', [await saveState(), ...(await lines()).filter((l) => /qiymət yazın/.test(l))]);
  for (const v of ['-3', '0', '']) {
    await init.fill(v);
    await wait(p, 150);
    show(`N7 init «${v}»`, [await saveState(), ...(await lines()).filter((l) => /qiymət yazın/.test(l))]);
  }
  // N6: life never blocks.
  const life = dialog().getByRole('spinbutton', { name: 'Ömür (il)' });
  for (const v of ['', '0', '-1', '1.5']) {
    await life.fill(v);
    await wait(p, 150);
    show(`N6 life «${v}»`, await saveState());
  }
  await dialog().getByRole('button', { name: 'İmtina' }).click();
  await wait(p);
  await open();
  show('N9 reopen empty', await name().inputValue());

  if (write) {
    // W1: save new with a double click.
    await setName(' Yeni test yeşiyi ');
    await unit.selectOption({ label: '+ Yeni vahid əlavə et…' });
    await dialog().getByRole('textbox', { name: 'Yeni vahid' }).fill('qutu');
    await dialog().getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' }).fill('2');
    await dialog().getByRole('spinbutton', { name: 'Ömür (il)' }).fill('0');
    await dialog().getByRole('spinbutton', { name: 'İlkin qalıq (say)' }).fill('5');
    await dialog().getByRole('textbox', { name: 'Qeyd' }).fill(' test qeyd ');
    await wait(p);
    await dialog().getByRole('button', { name: 'Yadda saxla' }).dblclick();
    await wait(p, 1200);
    show('W1 toast', await p.locator('[role=status], [role=alert]').allInnerTexts());
    show('W1 dialogs', await p.getByRole('dialog').count());
    show('W1 rows', await p.getByRole('button', { name: /^Redaktə · Yeni test yeşiyi$/ }).count());
    show('W1 row', (await p.locator('li', { hasText: 'Yeni test yeşiyi' }).first().innerText()).replace(/\s+/g, ' '));
    show('W1 journal', (await p.locator('tr, li', { hasText: 'İlkin qalıq' }).first().innerText().catch(() => '-')).replace(/\s+/g, ' '));
    await open();
    show('W1 units now', await dialog().getByRole('combobox', { name: 'Vahid' }).evaluate((s) => [...s.options].map((o) => o.text).join(' / ')));
    await dialog().getByRole('button', { name: 'İmtina' }).click();
    // E1 / E4: edit a type without receipts, opening stock 4 at 3 ₼.
    await p.getByRole('button', { name: 'Redaktə · Köhnə səbət' }).click();
    await dialog().getByRole('combobox', { name: 'Vahid' }).waitFor();
    show('E1 title', await dialog().getByRole('heading').first().innerText());
    show('E1 inputs', await dialog().evaluate((c) => [...c.querySelectorAll('input')].map((i) => `«${i.value}»`)));
    await dialog().getByRole('spinbutton', { name: 'İlkin qalıq (say)' }).fill('4');
    await wait(p, 150);
    show('E4 init 4 no price', [await saveState(), ...(await lines()).filter((l) => /qiymət yazın/.test(l))]);
    await dialog().getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' }).fill('3');
    await wait(p);
    await dialog().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 1200);
    show('E4 toast', await p.locator('[role=status], [role=alert]').allInnerTexts());
    await p.getByRole('button', { name: 'Redaktə · Köhnə səbət' }).click();
    await dialog().getByRole('combobox', { name: 'Vahid' }).waitFor();
    show('E5 init shown after its receipt', await dialog().getByRole('spinbutton', { name: 'İlkin qalıq (say)' }).count());
    await wait(p);
    await dialog().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 1200);
    show('E5 no-change save toast', await p.locator('[role=status], [role=alert]').allInnerTexts());
  }
} finally {
  await browser.close();
}
