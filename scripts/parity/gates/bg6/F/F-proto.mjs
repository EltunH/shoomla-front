// Gate BG6 round 1, checker F: the prototype side of BW8j5 .. BW8j8 with the owner's data (SHOOMLA_OWNER_DATA), Sahib,
// Quba Bağı: Maya (fruit / sort rows, forecast), Gəlir «Satış xülasəsi» + «Canlı maya» + «Məhsul qalığı», Göndərmələr
// (first load card), Saxlama lotları, Ziyan journal, the salary dialog («Maaş hesabla»).
// Usage: SHOOMLA_OWNER_DATA=… node scripts/parity/gates/bg6/F/F-proto.mjs [width] > <scratch>/F-proto-<width>.txt
import { launch } from '../lock.mjs';
import { openProto, protoNav, step, text, wait } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Maliyyə');
  await wait(p, 900);
  // Pattern of scripts/parity/fin-b/maya.mjs `goTab`: exact text, «Daha çox ▾» for the tabs behind it.
  const tab = async (label) => {
    const direct = p.getByText(label, { exact: true });
    if (!(await direct.count()) || !(await direct.last().isVisible())) {
      await p.getByText('Daha çox ▾', { exact: true }).click({ timeout: 5000 });
      await wait(p, 300);
    }
    await p.getByText(label, { exact: true }).last().click({ timeout: 8000 });
    await wait(p, 1200);
  };
  const body = async (max = 3000) => text(p.locator('body'), 20000).then((t) => t);
  await step(p, 'Maya', async () => {
    await tab('Maya');
    const t = await body();
    const i = t.indexOf('Maya dəyəri');
    console.log('maya:', t.slice(i, i + 1800));
  });
  await step(p, 'Gəlir', async () => {
    await tab('Gəlir');
    const t = await body();
    const i = t.indexOf('Satış xülasəsi');
    console.log('summary:', t.slice(i, i + 900));
    const k = t.indexOf('Məhsul qalığı');
    console.log('product balance:', t.slice(k, k + 600));
  });
  await step(p, 'Göndərmələr', async () => {
    await tab('Göndərmələr');
    const t = await body();
    const i = t.indexOf('Göndərmələr —');
    console.log('list:', t.slice(i, i + 900));
  });
  await step(p, 'Saxlama lotları', async () => {
    await tab('Saxlama lotları');
    const t = await body();
    const i = t.indexOf('LT-№');
    console.log('lots:', t.slice(Math.max(0, i - 400), i + 700));
  });
  await step(p, 'Ziyan', async () => {
    await tab('Ziyan');
    const t = await body();
    const i = t.indexOf('ÜMUMİ ZİYAN');
    console.log('ziyan:', t.slice(Math.max(0, i - 50), i + 1300));
  });
  await step(p, 'Məsrəf salary', async () => {
    await tab('Məsrəf');
    const b = p.locator('button:visible', { hasText: /Maaş hesabla/ });
    console.log('Maaş hesabla buttons', await b.count());
    if (await b.count()) {
      await b.first().click();
      await wait(p, 1200);
      const t = await body();
      const i = t.indexOf('maaşları');
      console.log('salary dialog:', t.slice(Math.max(0, i - 40), i + 1200));
    }
  });
} finally {
  await browser.close();
}
