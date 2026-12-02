// Gate BG6 round 1, checker B: the prototype `qtyKgStr` (P:8212, copied verbatim) and the lot form sum rounding
// (`lotSumStr` P:12376: Math.round(Σ×100)/100 first) next to the app's `formatWeight(gram, { exactKg: true })`
// (src/shared/lib/format.ts) for boundary values. No browser.
// Usage: node scripts/parity/gates/bg6/B/B-qtykg-calc.mjs > <scratch>/B-qtykg-calc.txt
const qtyKgStr = (kg) => { const n = +kg || 0; return n >= 1000 ? (String(Math.round(n / 10) / 100).replace('.', ',') + ' t') : (String(Math.round(n * 100) / 100).replace('.', ',') + ' kq'); };
const lotSum = (kg) => { const t = Math.round(kg * 100) / 100; return t > 0 ? `Cəmi: ${qtyKgStr(t)}` : ''; };
// App: Intl az-AZ max 2 decimals on gram / 1000 below 1 000 kq, tons from 1 000 000 g (format.ts formatWeight).
const two = new Intl.NumberFormat('az-AZ', { maximumFractionDigits: 2 });
const app = (gram) => (gram >= 1_000_000 ? `${two.format(gram / 1_000_000)} t` : `${two.format(gram / 1000)} kq`);
for (const kg of [999.99, 999.994, 999.995, 999.999, 1000, 1000.004, 1234.567, 999999]) {
  const gram = Math.round(kg * 1000);
  console.log(`${kg} kq: proto qtyKgStr «${qtyKgStr(kg)}», proto lot sum «${lotSum(kg)}», app «${app(gram).replace(/\s/g, ' ')}»`);
}
