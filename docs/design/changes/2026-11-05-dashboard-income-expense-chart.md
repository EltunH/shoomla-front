# Owner change package: Dashboard «Gəlir və xərc» chart (30.10 → 05.11.2026)

Received from the owner 2026-11-06 («ora çatanda onu da edək»). Status: **not built** (the Dashboard module is not
started, wiki Module Status). Use this when the Dashboard is mapped and built.

Notes added when filing (2026-11-06):

- The repo prototype copy `sources/agri FMS.dc.html` (export 03.11) holds the **30.10 version 4a** of this card
  (cumulative lines + monthly **expense-only** bars, P:356-395, P:8767-8790; no `gStyle` / `gK`). The **05.11 version
  below is not in the repo yet**: re-copy the owner's newest export into `sources/` (local machine) before mapping the
  Dashboard; until then this file is the source for the card. The logic comment in §6 still carries the 30.10 text
  («gəlir sütunu YOX»); the 05.11 comment and code inside it are the current behaviour.
- Owner rule «the backend calculates everything»: the monthly income / expense sums, the cumulative series, the year
  net and the month where income passes expense are backend figures (an API need of the Dashboard, to be written with
  its map); axis steps, k-format and the mobile «only the largest» rule are display.
- Not in the package, read from the prototype when mapping: `incF` / `expF` (orchard-filtered records), `M` (mobile
  flag), `this.monthLabels`, `NOW_YEAR`, `this.fmt`.
- The mobile prototype set (`mobil/`, ×4) does not have the 05.11 change yet (owner note §8).

---

## 1. Qısa xülasə

İdarə panelindəki köhnə «Aylıq gəlir / xərc» qrafiki (son 6 ay, hər ayda gəlir+xərc sütunu, rəqəmsiz) **«Gəlir və
xərc · {il}»** kartı ilə əvəzlənib. Yeni kart iki paneldən ibarətdir:

1. **Üst panel (150px)** — təqvim ilinin əvvəlindən **cəm** (kumulyativ) iki xətt: yaşıl = gəlir, narıncı = xərc.
   Gəlir xətti xərc xəttini keçən ay şaquli qırıq yaşıl xətt və «{Ay}: gəlir xərci keçdi» yazısı ilə işarələnir
   (yalnız keçid baş veribsə).
2. **Alt panel «aylıq» (100px)** — 12 ayın hər birində **yan-yana iki sütun**: yaşıl gəlir + narıncı xərc (ortaq
   miqyas). Sütunların üstündə iki sabit sətir rəqəm: yuxarıda yaşıl gəlir, altında narıncı xərc (k-format: 7,2k /
   260).

Başlıqda: «İlin xalisi: ±X ₼» (müsbət yaşıl, mənfi qırmızı) + əfsanə «Gəlir 7,3k · Xərc 15,9k» (ilin cəmi).

## 2. Qərar tarixçəsi (sahib)

- **29.10** — təklif 1b qəbul: məbləğ yazısı, ₼ oxu, ayın xalis fərqi (6 ay). _(sonra əvəzləndi)_
- **30.10** — sahib: «hər meyvənin sezonu fərqlidir → 12 aylıq tək seçim olmalıdır; meyvə bağında gəlir 1 sezonda olur,
  ay-ay gəlir/xərc lazımdırmı?». Təklif 4a seçildi: kumulyativ xətlər + aylıq **yalnız xərc** sütunu. 4b (kassa
  qalığı xətti) — ilkin qalıqlar daxil ediləndən sonraya (v2/Backlog).
- **05.11 (1)** — sahib: «gəlir sütunu yoxdur?» → variant B: ay adının altında yaşıl gəlir rəqəmi. Dar kartda üst-üstə
  düşdü → iki sətrə növbələmə.
- **05.11 (2)** — sahib: «bu dizayn çox pisdir; gəlir **həm yaşıl xətlə, həm sütunla** göstərilsin» → **indiki
  vəziyyət**: hər ayda yaşıl gəlir + narıncı xərc sütunu; ay adı altındakı yaşıl rəqəm çıxarıldı.

## 3. Davranış qaydaları

- **Data mənbəyi:** `incF` / `expF` (bağ filtri tətbiq olunmuş gəlir/xərc qeydləri), yalnız `status==='təsdiqlənmiş'`,
  ay = `r.m` (1–12), il = `NOW_YEAR`.
- **Cari ay** = `new Date().getMonth()+1`. Gələcək aylar: sütun boz 2px, rəqəm yoxdur, ay adı açıq boz (#cbd5e1). Cari
  ay adı qalın (#0f172a, 700).
- **Kumulyativ xətlər** yalnız cari aya qədər çəkilir. Y oxu: 3 addım, «gözəl» addım seti
  `[1,1.5,2,2.5,3,4,5,6,8,10]×10^n`; etiketlər solda (0 / 6k / 12k / 18k kimi).
- **Keçid işarəsi:** ilk ay ki, `cumG >= cumX` və əvvəlki ayda `cumG < cumX`. İşarə yazısı ay ≥ İyul olanda xəttin
  solunda, əks halda sağında; ağ fon (xətlə toqquşmasın).
- **Alt sütunlar:** ortaq miqyas `_bmx = max(ayların ən böyük gəliri, ən böyük xərci)`, maks. hündürlük 58px; hər
  sütun eni ayın 44%-i, maks. 14px, aralarında 2px. Gəlir 0 olan ayda yaşıl sütun hündürlüyü 0 (görünmür); xərc
  minimum 2px.
- **Rəqəmlər:** `_ck`: ≥1000 → «7,2k» (vergüllə, 1 onluq), <1000 → tam ədəd; mənfi «−».
- **Mobil (`M`, ≤820px və ya məcburi mobil):** yalnız ən böyük gəlir ayının və ən böyük xərc ayının rəqəmi yazılır (12
  ay × 2 rəqəm sığmır); aylar arası gap 2px (masaüstü 4px); ay adı 10px.
- **Tooltip** (`title`): «{Ay}: xərc X ₼ · gəlir Y ₼».
- **Bilinən güzəşt:** ortaq miqyasda gəlirin böyük olduğu ildə kiçik xərc ayları alçaq görünür — buna görə rəqəmlər
  sütunların üstündə yazılır.
- **DOM:** ~12×7 + xətlər ≈ 110 element; performans həddi (≤1 500) daxilində.

## 4. Kodun yeri (agri FMS.dc.html, 05.11)

- **Template:** sətir ~356 — «Gəlir və xərc · {{ chartYear }}» kartının gövdəsi (aşağıda tam).
- **Logic:** sətir ~8767 — `// — 30.10 (sahib: təklif 4a)` şərhi ilə başlayan blok, dashboard `renderVals` hissəsi
  (aşağıda tam).
- **Return açarları:** `chartMonths, chartTicks, chartNet, chartNetStyle, chartYear, chartGT, chartXT, chartGap,
chartCumG, chartCumX, chartCrossShow, chartCrossLine, chartCrossLbl, chartCrossText`
- Köhnə açarlar silinib: `chartMob`, `chartDesk`, `gLabel/xLabel`, `netK/netStyle/gHStyle/xHStyle/netMStyle`,
  `gKStyle`, `_gTwo`.

## 5. Template (tam)

```html
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap">
              <div style="display:flex;flex-direction:column;gap:3px">
                <div style="font-size:15px;font-weight:600">Gəlir və xərc · {{ chartYear }}</div>
                <div style="font-size:12px;color:#64748b">təsdiqlənmiş · ilin əvvəlindən cəm · ₼</div>
              </div>
              <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                <div class="tnum" style="font-size:13px;color:#64748b">İlin xalisi: <span style="{{ chartNetStyle }}">{{ chartNet }}</span></div>
                <div style="display:flex;gap:14px;font-size:12px;color:#64748b;flex-wrap:wrap;justify-content:flex-end">
                  <span style="display:flex;align-items:center;gap:6px"><span style="width:14px;height:3px;border-radius:2px;background:#16a34a"></span>Gəlir <b class="tnum" style="color:#15803d">{{ chartGT }}</b></span>
                  <span style="display:flex;align-items:center;gap:6px"><span style="width:14px;height:3px;border-radius:2px;background:#fb923c"></span>Xərc <b class="tnum" style="color:#c2410c">{{ chartXT }}</b></span>
                </div>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:34px minmax(0,1fr);gap:6px">
              <div></div>
              <div style="position:relative;height:150px">
                <sc-for list="{{ chartTicks }}" as="t" hint-placeholder-count="4"><div style="{{ t.lineStyle }}"></div><div class="tnum" style="{{ t.lblStyle }}">{{ t.label }}</div></sc-for>
                <sc-if value="{{ chartCrossShow }}" hint-placeholder-val="{{ false }}">
                  <div style="{{ chartCrossLine }}"></div>
                  <div style="{{ chartCrossLbl }}">{{ chartCrossText }}</div>
                </sc-if>
                <svg viewBox="0 0 1200 150" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible">
                  <polyline points="{{ chartCumX }}" fill="none" stroke="#fb923c" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"></polyline>
                  <polyline points="{{ chartCumG }}" fill="none" stroke="#16a34a" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"></polyline>
                </svg>
              </div>
              <div style="font-size:10.5px;color:#94a3b8;line-height:1.3;padding-top:8px">aylıq</div>
              <div style="position:relative;height:100px;border-top:1px dashed #e2e8f0;padding-top:6px;display:flex;align-items:flex-end;gap:{{ chartGap }}">
                <sc-for list="{{ chartMonths }}" as="m" hint-placeholder-count="12">
                  <div title="{{ m.tip }}" style="flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center">
                    <div class="tnum" style="font-size:9px;line-height:11px;height:11px;color:#15803d;font-weight:700;white-space:nowrap">{{ m.gK }}</div>
                    <div class="tnum" style="font-size:9px;line-height:11px;height:11px;color:#c2410c;font-weight:700;white-space:nowrap">{{ m.xK }}</div>
                    <div style="flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;gap:2px;margin-top:3px">
                      <div style="{{ m.gStyle }}"></div>
                      <div style="{{ m.xStyle }}"></div>
                    </div>
                  </div>
                </sc-for>
              </div>
              <div></div>
              <div style="display:flex;gap:{{ chartGap }}">
                <sc-for list="{{ chartMonths }}" as="m" hint-placeholder-count="12"><div style="flex:1;min-width:0;display:flex;justify-content:center"><div style="{{ m.lblStyle }}">{{ m.label }}</div></div></sc-for>
              </div>
            </div>
          </div>
```

## 6. Logic (tam)

```js
// — 30.10 (sahib: təklif 4a): 12 ay · üstdə ilin əvvəlindən gəlir/xərc cəmi (xətt) · altda aylıq xərc sütunu; gəlir sütunu YOX (meyvə bağında gəlir 1–3 aya yığılır) —
const _curM = new Date().getMonth() + 1;
const _ck = (v) => {
  const a = Math.abs(v),
    s0 = v < 0 ? '−' : '';
  if (a >= 1000) return s0 + String(Math.round(a / 100) / 10).replace('.', ',') + 'k';
  return s0 + String(Math.round(a));
};
const mAgg = [];
for (let m = 1; m <= 12; m++) {
  const g = incF
    .filter((r) => r.m === m && r.status === 'təsdiqlənmiş')
    .reduce((a, b) => a + b.amount, 0);
  const x = expF
    .filter((r) => r.m === m && r.status === 'təsdiqlənmiş')
    .reduce((a, b) => a + b.amount, 0);
  mAgg.push({ m, g, x });
}
let _cg = 0,
  _cx = 0;
const _CG = [],
  _CX = [];
mAgg.forEach((o) => {
  if (o.m > _curM) return;
  _cg += o.g;
  _cx += o.x;
  _CG.push(_cg);
  _CX.push(_cx);
});
const _niceS = (mx, n) => {
  const raw = Math.max(1, mx) / n,
    p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((q) => f <= q) * p;
};
const _cStep = _niceS(Math.max(_cg, _cx), 3),
  _cAx = _cStep * 3;
const chartTicks = [0, 1, 2, 3].map((i) => {
  const t = i * _cStep,
    pc = (t / _cAx) * 100;
  return {
    label: t ? _ck(t) : '0',
    lblStyle:
      'position:absolute;left:-40px;width:34px;text-align:right;bottom:' +
      pc +
      '%;transform:translateY(50%);font-size:10.5px;color:#94a3b8',
    lineStyle:
      'position:absolute;left:0;right:0;bottom:' +
      pc +
      '%;height:1px;background:' +
      (i ? '#f1f5f9' : '#e2e8f0'),
  };
});
const _px = (i) => (((i + 0.5) / 12) * 1200).toFixed(1),
  _pcx = (i) => ((i + 0.5) / 12) * 100 + '%';
const _ln = (arr) =>
  arr.map((v, i) => _px(i) + ',' + (150 - (v / _cAx) * 150).toFixed(1)).join(' ');
const _ci = _CG.findIndex((v, i) => i > 0 && _CX[i] > 0 && v >= _CX[i] && _CG[i - 1] < _CX[i - 1]);
const _cNetT = _cg - _cx;
const chartNet = this.fmt(Math.round(_cNetT * 100) / 100),
  chartNetStyle =
    'font-weight:700;color:' + (_cNetT > 0 ? '#15803d' : _cNetT < 0 ? '#dc2626' : '#334155');
const _xmx = Math.max(1, ...mAgg.map((o) => o.x));
const _gmx = Math.max(1, ...mAgg.map((o) => o.g)),
  _bmx = Math.max(_gmx, _xmx);
const chartMonths = mAgg.map((o) => {
  const fut = o.m > _curM;
  return {
    label: this.monthLabels[o.m],
    tip: this.monthLabels[o.m] + ': xərc ' + this.fmt(o.x) + ' · gəlir ' + this.fmt(o.g),
    // — 05.11 sahib («gəlir həm yaşıl xətlə, həm sütunla»): ayda yan-yana gəlir (yaşıl) + xərc (narıncı) sütunu, ortaq miqyas; rəqəmlər sütunların üstündə iki sabit sətirdə (yaşıl üstdə) — mobil-də yalnız ən böyükləri —
    xK: fut || o.x <= 0.004 || (M && o.x < _xmx) ? '' : _ck(o.x),
    gK: fut || o.g <= 0.004 || (M && o.g < _gmx) ? '' : _ck(o.g),
    gStyle:
      'width:44%;max-width:14px;border-radius:3px 3px 0 0;background:' +
      (fut ? '#f1f5f9' : '#16a34a') +
      ';height:' +
      (fut ? 2 : o.g > 0.004 ? Math.max(2, Math.round((o.g / _bmx) * 58)) : 0) +
      'px',
    xStyle:
      'width:44%;max-width:14px;border-radius:3px 3px 0 0;background:' +
      (fut ? '#f1f5f9' : '#fb923c') +
      ';height:' +
      (fut ? 2 : Math.max(2, Math.round((o.x / _bmx) * 58))) +
      'px',
    lblStyle:
      'text-align:center;font-size:' +
      (M ? '10px' : '11px') +
      ';color:' +
      (fut ? '#cbd5e1' : o.m === _curM ? '#0f172a' : '#475569') +
      ';font-weight:' +
      (o.m === _curM ? '700' : '400'),
  };
});
const chartYear = String(NOW_YEAR),
  chartGT = _ck(_cg),
  chartXT = _ck(_cx),
  chartGap = M ? '2px' : '4px';
const chartCumG = _ln(_CG),
  chartCumX = _ln(_CX),
  chartCrossShow = _ci >= 0;
const chartCrossLine =
  'position:absolute;top:0;bottom:0;left:' +
  (_ci >= 0 ? _pcx(_ci) : '0') +
  ';width:0;border-left:1.5px dashed #15803d';
const chartCrossLbl =
  'position:absolute;bottom:4px;left:' +
  (_ci >= 0 ? _pcx(_ci) : '0') +
  ';transform:translateX(' +
  (_ci >= 6 ? '-100%' : '0') +
  ');margin-left:' +
  (_ci >= 6 ? '-6px' : '6px') +
  ';padding:1px 5px;background:#fff;border-radius:4px;font-size:11px;font-weight:600;color:#15803d;white-space:nowrap';
const chartCrossText = _ci >= 0 ? this.monthLabels[_ci + 1] + ': gəlir xərci keçdi' : '';
```

## 7. Yoxlama siyahısı (agent üçün)

1. Dashboard-da kart başlığı «Gəlir və xərc · 2026», alt başlıq «təsdiqlənmiş · ilin əvvəlindən cəm · ₼».
2. Üst panel: iki `polyline`, nöqtə sayı = cari ay sayı; Y oxu 4 etiket.
3. Alt panel: 12 ay sütunu, hər birində 2 sütun; gəlirsiz ayda yaşıl sütun 0px.
4. Gəlirli ayların üstündə yaşıl rəqəm, xərcli ayların üstündə narıncı rəqəm; mobil rejimdə yalnız maksimumlar.
5. 365px kartda üfüqi daşma yoxdur (`card.scrollWidth <= card.clientWidth`).
6. Konsol təmiz; `document.querySelectorAll('*').length` ≤ 1 500.

## 8. Toxunulmayanlar

- «Bu mövsüm yığım — fakt» kartı (29.10 dəyişikliyi: bir rəng #16a34a + pay % + başlıqda cəm) — bu paketdə dəyişmir.
- Mobil ×4 (`mobil/`) hələ 05.11 dəyişikliklərini daxil etmir — növbəti batch rebuild.
