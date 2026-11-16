// Gate term-f2: does each cited prototype line P:n hold the text the inventory row says it does?
// Usage: node scripts/parity/gate-term-f2/pline-check.mjs
import { readFileSync } from 'node:fs';

const P = readFileSync('sources/agri FMS.dc.html', 'utf8').split('\n');
// [inventory row, P line, expected text on that line]
const checks = [
  ['F2a I-1', 207, 'Axtarış: müştəri, kvartal'], ['F2a I-2', 16690, "' kvartal'"], ['F2a I-3', 14492, 'yığımsız kvartallarda'],
  ['F2a I-4', 1072, 'Kvartallar'], ['F2a I-5', 1075, 'Axtar: kvartal, sort'], ['F2a I-6', 1078, 'Kvartal tapılmadı'],
  ['F2a I-7', 1102, 'Kvartallar'], ['F2a I-7b', 16705, '‹ Kvartallar'], ['F2a I-8', 1190, 'Əkmə bu kvartala'],
  ['F2a I-9', 1137, 'Seksiya'], ['F2a I-10', 17089, 'ekSelMembers:T('], ['F2a I-11', 13563, 'kvartalda'],
  ['F2a I-11b', 6938, 'ekDelBlockStr'], ['F2a I-3b', 14507, 'szcChecks'],
  ['F2b I-1', 5003, 'Kvartal'], ['F2b I-2', 5003, 'kvartal axtar'], ['F2b I-3', 5009, 'seksiyada fərqlidirsə'],
  ['F2b I-4', 13279, "' m)'"], ['F2b I-4b', 16901, 'plantSeksiyaOpts:T('], ['F2b I-5', 5021, 'kvartalda'],
  ['F2b I-6', 5126, 'Kvartal qeydindən'], ['F2b I-7', 5130, 'kvartal həndəsəsindən'], ['F2b I-8', 13417, 'seksiya'],
  ['F2b I-11', 13399, 'seksiyadadır'], ['F2b I-11b', 13410, 'seksiyada'], ['F2b I-14', 13413, 'seksiya'],
  ['F2b I-15', 6567, 'KVARTAL'], ['F2b I-16', 13601, 'lossSeksStr'], ['F2b I-17', 6578, 'Hara — kvartal'],
  ['F2b I-17b', 16923, 'lossMvKvOpts:T('], ['F2b I-18', 6582, 'yeni kvartalın cərgələri'], ['F2b I-19', 6583, 'Köhnə kvartalın'],
  ['F2c I-1', 5319, 'Kvartal(lar)'], ['F2c I-4', 5325, 'kvartal axtar'], ['F2c I-6', 14078, 'bütün kvartal'],
  ['F2c I-7', 5333, 'boş = bütün kvartal'], ['F2c I-8', 5352, 'Kvartal əlavə et'], ['F2c I-9', 5354, 'kvartallara bərabər'],
  ['F2c I-11', 13977, 'kvartalın cərgələrindən'], ['F2c I-12', 14165, 'kvartalın əkmə tarixindən'], ['F2c I-13', 5336, 'kvartalın cərgə sayı'],
  ['F2d I-1', 4730, 'Faktı kvartalın'], ['F2d I-2', 14885, 'Bütün kvartal'], ['F2d I-3', 14892, 'Kvartalda'],
  ['F2d I-5', 4902, 'kvartala düşür'], ['F2d I-6', 17062, 'seksiyada mildiu'], ['F2d I-7', 4825, 'kvartalın mayasına'],
  ['F2d I-8', 4785, 'kvartalın mayasına'], ['F2d I-9', 16864, 'kvartala avto-bağlanır'], ['F2d I-10', 15036, 'bu kvartala vurulub'],
  ['F2d I-11', 15047, 'bu kvartala vurulub'], ['F2d I-12', 15155, 'bu kvartalı suvarır'], ['F2d I-13', 15304, 'kvartalın su'],
  ['F2d I-14', 4844, 'kvartalın sahəsi'], ['F2d I-15', 15085, 'kvartal sahəsi hesablanmır'], ['F2d I-16', 15065, 'bütün kvartal'],
  ['F2d I-17', 4854, 'kvartalın sahəsi'], ['F2d I-18', 14969, "'kvartalda '"],
  ['F2e I-1', 3008, 'kvartal səviyyəsi'], ['F2e I-2', 10299, 'Kvartal redaktəsində'], ['F2e I-3', 3927, 'kvartal-cərgə'],
  ['F2e I-4', 10711, "'bütün kvartal'"], ['F2e I-5', 3945, 'kvartalın mayası'], ['F2e I-6', 728, 'kvartal qeydlərindən'],
  ['F2e I-7', 730, 'Bu kvartal üçün'], ['F2e I-8', 10826, "'kvartalda '"], ['F2e I-9', 752, 'kvartal qeydi'],
  ['F2e I-10', 6631, 'Kvartal/cərgə detalına'], ['F2e I-11', 6727, 'Kvartal'], ['F2e I-12', 6727, 'kvartal axtar'],
  ['F2e I-13', 6730, 'Bu kvartalda son 14'], ['F2e I-14', 6733, 'Bu kvartalda son 14 gündə iş qeydi yoxdur'],
  ['F2e I-15', 6753, 'kvartal quruluş'], ['F2e I-16', 13836, 'Bu kvartalda qeydli sahə'], ['F2e I-17', 13832, 'SEÇİLƏN KVARTALDAKI'],
  ['F2e I-19', 15941, 'kvartal bölgüsü'], ['F2e I-21', 7509, 'kvartal'],
  ['F2f I-1', 16663, 'Kvartal bölgüsü'], ['F2f I-2', 5947, 'Kvartal üzrə bölgü'], ['F2f I-3', 5948, 'Kvartala düşən'],
  ['F2f I-4', 5959, 'kvartal axtar'], ['F2f I-6', 5966, 'Bütün kvartallara aiddir'], ['F2f I-8', 5968, 'kvartalın cərgə sayı'],
  ['F2f I-9', 15741, 'bütün kvartalda'], ['F2f I-10', 5972, 'Kvartal əlavə et'], ['F2f I-12', 15818, 'kvartal bölgüsü'],
  ['F2f I-13', 15836, 'kvartal bölgüsü'], ['F2f I-14', 6042, 'obyekt/kvartal axtar'], ['F2f I-15', 15498, 'bütün kvartallar'],
  ['F2f I-16', 15499, 'bütün kvartallar'], ['F2f I-17', 6075, 'damla xətti 4 kvartal'],
  ['F2g1 I-1', 1598, 'kvartala bağlı'], ['F2g1 I-2', 1617, 'Kvartallar üzrə'], ['F2g1 I-3', 12213, 'mayaKvCountStr'],
  ['F2g1 I-4', 12212, "'Kvartal'"], ['F2g1 I-5', 1630, 'kvartallara hektar'], ['F2g1 I-6', 1664, 'poolOnly'],
  ['F2g1 I-6b', 12186, 'bu kvartalda hələ yığım'], ['F2g1 I-7', 12244, 'kvartal göstər'], ['F2g1 I-8', 12191, 'Cavan kvartallar'],
  ['F2g1 I-11', 12193, 'Yığımsız kvartallar'], ['F2g1 I-12', 12194, 'Yığımsız kvartallarda'], ['F2g1 I-13', 12205, 'kvName'],
  ['F2g1 I-17', 1662, 'Sort sətrinə basanda'],
  ['F2g2 I-1', 12618, 'Bütün kvartallar'], ['F2g2 I-2', 12620, 'Ortaq (kvartal)'], ['F2g2 I-3', 12687, 'bu kvartal üzrə'],
  ['F2g2 I-4', 12687, 'bütün kvartallar'], ['F2g2 I-5', 12690, 'myAvgNote'], ['F2g2 I-6', 1712, 'yığımlı kvartallarda'],
  ['F2g2 I-7', 12640, 'kvartal'], ['F2g2 I-8', 12659, "k:'Kvartal'"], ['F2g2 I-9', 12552, 'bu kvartala düşən'],
  ['F2g2 I-10', 12552, 'Kvartal-daxili'], ['F2g2 I-11', 12552, 'Heç bir kvartala'], ['F2g2 I-12', 12552, 'kvartal-ortaq'],
  ['F2g2 I-13', 12552, 'kvartal-daxili sortlara'],
];
for (const [row, n, want] of checks) {
  const line = P[n - 1] ?? '';
  if (line.includes(want)) continue;
  // Where is it, if not there?
  const near = [];
  for (let i = Math.max(0, n - 40); i < Math.min(P.length, n + 40); i += 1) if (P[i].includes(want)) near.push(i + 1);
  console.log(`${row} P:${n} lacks «${want}»; within ±40: ${near.join(', ') || 'none'}`);
}
console.log('done', checks.length);
