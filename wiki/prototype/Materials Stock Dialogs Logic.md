---
type: prototype
updated: 2026-11-06
tags: [prototype, materials, stock, logic-map]
---
# Materials stock dialogs - prototype logic map

The exact logic of the four dialogs the «Anbar» tab of «Materiallar & Anbar» opens in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): stocktake «{material} — sayım», bulk price
«Toplu qiymət — qiymətsiz qeydlər», inter-orchard transfer «Anbarlararası transfer — {ad}» (`matXfer*`), and the orphan
return / loss dialogs «Anbara qaytarılsın?» / «Ziyan yazılsın?». Owner rule [[Working Rules]] «Prototype logic map»
(2026-11-05): a slice reads this page, not the prototype code; the live check stays. Every line names its P:line.
Re-check the P:lines after a new owner export. The model, helpers (`materials`, `matPriceOf`, `numf`, `mny`, `fmt`),
roles and the buttons that open these dialogs are on [[Materials Stock Logic]].

Covered: markup P:3923-3957 (orphan), P:4016-4040 (bulk price), P:6165-6196 (stocktake), P:6475-6555 (transfer);
logic P:10227-10280, P:10292-10304, P:11941-11956, P:14830-14868, P:15429-15477, P:16189-16190, P:16984-17031;
shared P:34-59 (modal CSS), P:7757-7758 (lock), P:7767-7781 (`mkSel`), P:15408-15428 (person lists), P:7572-7596
(`persistUser`). Only referenced: the kvartal panel openers of the orphan dialogs (`src 'kv'`, P:10706-10713,
P:10807-10808, Plantings maps), the Ziyan journal and inter-farm balances that receive the rows (finance maps).

## 0. Shared behaviour

| rule | P:line | effect |
|---|---|---|
| overlay | each | `position:fixed; inset:0`, centred, padding 20; colour / z per dialog below; the overlay has no click handler and there is no Escape handler: an outside click or Escape does nothing (live: all four stay open) |
| card | P:37-39 | `.agri-modal-card`: padding-top / bottom 0, border-top / bottom 16px solid #fff; first child sticky top (white, z 5, border-bottom 1 #eef2f7, padding-bottom 10), last child sticky bottom (border-top 1 #eef2f7, padding-top 10) |
| ≥ 960 px | P:57-59 | padding 0 34px, borders 26px; a card with ≥ 5 direct children widens to `min(880px, 92vw)` |
| enter | P:35 | `agriFade .18s` (opacity 0 → 1, 6px rise) where the card names it |
| outline button | each | border 1 #e2e8f0, #fff, radius 9, padding 10px 18px, 14px / 600 #334155, pointer |
| label | each | 12px / 600 #334155, margin-bottom 6; required star #dc2626; grey note #94a3b8 / 500 |
| input | each | border 1 #e2e8f0, radius 9, padding 10px 12px (selects 9px 11px), 13.5-14px, #0f172a; inputs apply on `change` |
| write gate / toast | P:7580-7596 | every save goes through `persistUser`: a view-only role gets «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»; a save without its own text toasts «Yadda saxlanıldı» |
| lock | P:7757-7758 | `lockBad(date, farm)` = the farm's lock date set and date ≤ it; toast «Dövr bağlıdır ({farm}): {DD.MM.YYYY} və əvvəli kilidlidir. Yalnız Sahib Maliyyədəki kilid çipindən aça bilər.» |

## 1. «{material} — sayım» (markup P:6165-6196, logic P:10227-10229, P:14830-14868)

Opened by «Sayım» on an Anbarda material row (write role, not Operator, not «Bütün bağlar»). `matCountOpen(name,
state)` (P:10227-10229): `its` = `materials` rows with that name and state, not trees, visible (FIFO order); `sysTotal`
= round2(Σ qty); state `matCount = {name, state, unit (first row, else «ədəd»), ids [{id, qty}], sysTotal}`,
`matCountVal ''`, `matCountReason ''`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:6167 | rgba(15,23,42,.44), z 70 | |
| card | P:6168 | #fff, radius 16, max-width 430, padding 22 (≥ 960: 0 34px), `agriFade` | 6 children → 880 wide at ≥ 960 (live 880 × 354; 390: 350 × 368) |
| head | P:6169-6172 | flex gap 11, margin-bottom 4; tile 38 radius 10 #dcfce7 + `clipboard-check` 18 #16a34a; title 16px / 700 | «Parsinka (stolba) — sayım» |
| sub | P:6173 | 12.5px #64748b, margin-bottom 14 | «{state label} — fiziki qalığı sistemlə tutuşdurun» → «Anbarda — …» |
| grid | P:6174 | 2 columns, gap 12, margin-bottom 12 | |
| «Sistemdə» | P:6175-6178 | read-only box border 1 #e2e8f0, radius 9, padding 10px 12px, 14px / 700, #f8fafc, `tnum` | «{sysTotal} {unit}» plain number: «2000 ədəd», «0 ədəd» |
| «Fiziki sayım *» | P:6179-6182 | `type=number min=0`, placeholder «anbarda neçə var?», 14px, `tnum` | `matCountVal` = raw text |
| diff box | P:6184 | radius 9, padding 10px 12px, 12.5px / 600, margin-bottom 12, colours below | `mcDiffStr` |
| «Fərqin səbəbi *» | P:6185-6188 | only with a difference; input placeholder «məs. sınıq/korlanma, yağışda itdi, əvvəl səhv sayılıb», 13.5px, margin-bottom 8 | `matCountReason` |
| note | P:6189 | 11.5px #94a3b8 line 1.5, margin-bottom 16 | «Sayım pula toxunmur — material alışda onsuz da yazılıb; bu yalnız fiziki qalığı düzəldir. Fərq və səbəb Audit jurnalına düşür; ƏSKİK həm də Maliyyə → Ziyan jurnalında görünür (dəyəri partiya qiymətindən).» |
| «İmtina» | P:6191 | outline | `matCount = null` (value and reason reset only on the next open) |
| «Yadda saxla» | P:6192, P:14851 | ok: #16a34a white pointer; else #cbd5e1 white not-allowed (still clickable, returns) | `matCountSave` |

Derived (P:14834-14845): `n = _pnum(text)` (keeps the sign); valid = text ≠ '' ∧ finite ∧ n ≥ 0 («-5» → invalid);
`diff = round2(n − sysTotal)`; reason shown = valid ∧ diff ≠ 0; reason ok = no difference or trimmed reason ≥ 3; save ok
= valid ∧ reason ok. Diff text and colours: invalid «Fiziki sayı daxil edin» #94a3b8 on #f8fafc; 0 «Uyğundur —
düzəliş yoxdur» #16a34a on #f0fdf4; < 0 «Əskik {|diff|} {unit} — anbardan silinəcək» #dc2626 on #fef2f2; > 0 «Artıq
{diff} {unit} — anbara əlavə olunacaq» #0369a1 on #eff6ff. Numbers are plain JS («Əskik 0.5 ədəd»).

Save (P:14852-14868), no lock check, no date field (today):
- diff 0: audit «Materiallar & Anbar» «sayım» «{name} ({state label}) sayıldı: {sysTotal} {unit} — uyğun»; toast
  «Sayım uyğundur — düzəliş yoxdur»; closes. Nothing else changes.
- shortage: walks `ids` oldest first, cutting `min(need, row qty)` into `matDeltas[id]` (a row never goes below 0); the
  Ziyan value = Σ cut × `matPriceOf` of priced rows (round2). Writes a Ziyan row `{id 'zy{t}', date today, farm (active,
  «f1» in «Bütün bağlar»), kvId null, cat 'Material', desc «Sayım əskiyi — {name} ({state label})», qty |diff|, unit,
  value (null when 0), reason, who, when, sayim true}`; toast «Əskik yazıldı — anbar azaldı, Ziyan jurnalına düşdü».
- surplus: the whole difference is added to the FIRST (oldest) row's delta at its price; toast «Artıq yazıldı — anbar
  artırıldı».
- both: audit «sayım düzəlişi» «{name} ({state label}) {sysTotal} → {n} {unit} · {əskik {x} · Ziyan jurnalına düşdü |
  artıq {x}} · səbəb: {reason}»; closes.

## 2. «Toplu qiymət — qiymətsiz qeydlər» (markup P:4016-4040, logic P:11941-11956)

Opened by «Toplu qiymət ver» on the unpriced banner: `priceFixOpen true, priceFixDraft {}`. List `_priceless`
(P:11941): `materials` rows not trees, `matPriceOf ≤ 0`, qty > 0 (spent rows are NOT listed), state ≠ yararsiz,
visible; so `sahede` rows are included.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4018 | rgba(15,23,42,.5), z 80 | |
| card | P:4019 | #fff, radius 16, max-width 520, padding 22, max-height 85vh, scroll-y, `agriFade` | 4 children: no widening (live 520 × 511; 390: 350 × 560) |
| head | P:4020-4023 | space-between, margin-bottom 6; title 16px / 700; close 28 × 28, transparent, radius 7, #94a3b8, icon `x` 17 | «Toplu qiymət — qiymətsiz qeydlər»; close = `priceFixOpen false` |
| intro | P:4024 | 12px #64748b line 1.55, margin-bottom 14 | «Retro qiymətdir — **pul hərəkəti yaratmır**, yalnız maya dəyəri hesabına girir. Yeni alışlar öz formasında qiymətlə yazılır.» |
| list | P:4025 | column gap 8, margin-bottom 16 | no empty state (the banner, and so the opener, needs N > 0) |
| row | P:4027 | flex gap 10, border 1 #f1f5f9, radius 10, padding 9px 12px | |
| name | P:4028 | 12.5px / 600 #0f172a, one line with ellipsis | |
| meta | P:4028, P:11947 | `tnum` 11px #94a3b8 | «{loc} · {qty with a decimal comma} {unit}» + when spent in a locked period « · KİLİDLİ: bağlı dövrdə sərf olunub ({Sİ-№} · {DD.MM.YYYY}) — qiymət üçün əvvəl kilidi açın» |
| price | P:4029 | `type=number min=0 step=0.01`, placeholder «0.00», width 92, radius 8, padding 8px 9px, 12.5px, right-aligned | draft value per row id (raw text) |
| unit | P:4030 | 11px #94a3b8, width 56 | «₼/{unit}» |
| «Bağla» | P:4035 | outline | `priceFixOpen false` (the draft is cleared on the next open) |
| «Qiymətləri yadda saxla» | P:4036, P:17023 | ok when at least one draft value has `nn > 0`: #16a34a pointer, else #cbd5e1 not-allowed | `priceFixSave` |

Lock (`_pfLockOf`, P:11946): the first not-cancelled work entry that took / used this row (`mats[].srcId`, used or
taken > 0) and whose date is in a locked period of its farm; text «{docNo} · {date}».

Save (P:11953-11956): any row with a value > 0 that is locked → error toast «Dövr bağlıdır — {name} ({docNo · date}),
… bağlı dövrdə sərf olunub; qiymət o dövrün mayasını dəyişərdi. Əvvəl kilidi açın, qiyməti yazın, sonra yenidən
bağlayın. Heç nə yazılmadı.» and nothing is written. Else every draft with `nn > 0` (0, negative, text → skipped) goes
to `priceOverrides[id]`; none → the dialog just closes; else audit «qiymət verildi» «— → {n} qeydə retro alış qiyməti
(pul hərəkətsiz, maya üçün)», toast «{n} qeydə qiymət verildi», closes, draft {}. The override wins over the stored
price everywhere (`matPriceOf`), so the row leaves the list and the banner count drops.

## 3. «Anbarlararası transfer — {ad}» (markup P:6475-6555, logic P:10235-10237, P:15429-15477)

Opened by «Transfer» on an Anbarda row (write role, not Operator, > 1 farm, total > 0, not «Ting…»).
`matXferOpen(name, unit)` (P:10235-10237): source = the active farm, or in «Bütün bağlar» the farm of the first
anbarda row of that name with qty > 0 (else «f1»); target = the first farm of ALL farms ≠ source; state `matXfer
{name, unit}`, `mtFrom`, `mtTo`, `mtQty ''`, `mtDate` today, `mtIsteyen ''`, `mtVeren ''`, `mtNote ''`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:6477 | rgba(15,23,42,.44), z 70 | |
| card | P:6478 | #fff, radius 16, max-width 480, padding 22, max-height 92vh, overflow auto, `agriFade` | 8 children → 880 at ≥ 960 (live 880 × 537; 390: 350 × 598) |
| head | P:6479-6482 | as §1, tile #e0f2fe + `arrow-right-left` 18 #0369a1 | «Anbarlararası transfer — Parsinka (stolba)» |
| sub | P:6483 | 12.5px #64748b, margin-bottom 14 | «Yalnız «anbarda» qalıq daşınır; partiya öz alış qiymətini aparır — maya düz qalır.» |
| «Haradan — göndərən bağ» | P:6486-6493 | a farm active: read-only box (border 1 #e2e8f0, radius 9, padding 10px 12px, 13px / 600, #f8fafc) with the farm label; «Bütün bağlar»: select of the scope farms (`formFarms`) | `onMtFrom`: a new source equal to the target moves the target to the first other farm |
| «Haraya — qəbul edən bağ» | P:6495-6498 | select | every farm except the source (all farms, not the scope); live: Şamaxı Bağı, Test, QA-Bağ, qa-bağ, QA-SEZON, QA-SEZON-2 |
| «Miqdar ({unit}) *» | P:6501-6505 | `type=number min=0`, placeholder «neçə {unit}?», 14px; under it 11px #94a3b8 `tnum` «mövcud: {avail} {unit}» (plain number: «mövcud: 1990 ədəd») | |
| «Tarix *» | P:6507-6508 | `type=date` (`agri-dinp`), padding 9px 12px, 14px | default today; no min / max |
| qty error | P:6511-6513 | 11.5px / 600 #dc2626, margin -4px 0 10px | «Miqdar 0-dan böyük olmalı və mövcud qalıqdan çox olmamalıdır.» when the text is not empty and (≤ 0 or > available); shown while typing |
| «İstəyən * — qəbul edən bağ» | P:6517-6519, P:16189 | search picker (`mkSel`, placeholder «işçi axtar…», clear «×» 20 × 20) | persons of the TARGET farm (`_persOptsFor(mtTo)`: active system users of that scope + its staff); «+ Yeni işçi əlavə et… (tam forma)» opens the worker form |
| «Təhvil verən * — göndərən bağ» | P:6521-6523, P:16190 | same | persons of the SOURCE farm |
| «Qeyd — istəyə bağlı» | P:6526-6528 | input, placeholder «məs. Şamaxıda parsinka çatmır» | |
| batch box | P:6529-6544 | only when the allocation has rows; #f8fafc, border 1 #f1f5f9, radius 10, padding 11px 13px; title 11px / 700 #94a3b8 letter-spacing .03em «PARTİYA BÖLGÜSÜ — FIFO (ƏN KÖHNƏ ƏVVƏL)»; row: text 12px #475569, qty 12px / 600, value 12px #64748b width 80 right; «Dəyər» 12.5px / 700 + 14px / 700; debt line 11.5px / 600 #0369a1 | row «{docNo} · {mny(p)} ₼/{unit}» or «… · qiymətsiz», qty «{take} {unit}», value `fmt` or «—» |
| unpriced note | P:6545-6547 | #fffbeb, border #fde68a, radius 9, padding 9px 12px, 11.5px #92400e, icon `tag` 13 | «{n} {unit} qiymətsiz partiyadan gedir — borca girmir. «Toplu qiymət ver» ilə qiyməti tamamlaya bilərsiniz.» |
| note | P:6548 | 11.5px #94a3b8, margin-bottom 16 | «Pul hərəkəti YOXDUR — kassalara toxunulmur. Dəyər bağlararası borc kimi Balanslar səhifəsinə düşür (kassa köçürməsindəki borc prinsipi); transfer Audit jurnalına yazılır.» |
| «İmtina» | P:6550 | outline | `matXfer = null` |
| «Transfer et» | P:6551, P:15462 | ok: #16a34a white pointer; else #e2e8f0 / #94a3b8 not-allowed (a different grey from the other dialogs) | `matXferSave` |

Derived (P:15435-15461): batches = `materials` rows of that name, anbarda, not trees, qty > 0, `matFarmOf` = source
(FIFO order); `avail` = round2 Σ qty; `qtyN = nn(text)` (negative → 0); allocation takes `min(qtyN, avail)` from the
oldest batches (so a too-large qty still lists every batch: live «99999» → four rows); `docNo` = `buy.docNo`, else
`xfer.docNo`, else «Partiya #{id}» (live «Partiya #3», «MA-003»); value = round2 Σ take × price of priced batches;
unpriced qty = Σ take of unpriced. Debt line: value > 0 ∧ target → «{target}, {source}-a {fmt(value)} borclu
yazılacaq (Balanslar → Bağlararası)» (live «Şamaxı Bağı, Quba Bağı-a 70 ₼ borclu yazılacaq …»); else «Seçilən qalıq
qiymətsiz partiyalardandır — borc yazılmayacaq (dəyər 0)». Ok = qtyN > 0 ∧ ≤ avail ∧ target set ∧ target ≠ source ∧
both persons set ∧ a date.

Save (P:15464-15477): today (not the chosen date) locked for the source or the target farm → lock toast. `TR-NNN` = 1 +
the number of `userFin` rows with kind 'anbar' and op 'transfer' (only valued transfers write such a row, so after an
unpriced transfer the next one reuses the number). Each allocated batch: `matDeltas[id] −= take`; a new
`userMaterials` row `{id 'tr{t}-{i}', name, unit, qty take, state anbarda, farm target, loc «{target} anbarı», price
«{p} ₼/{unit}» or «—», xfer {docNo, from, to, date, isteyen, veren, srcId, unitPrice|null}}`. Audit «transfer» «{TR}
{name} {qty} {unit} · {source} → {target} · {dəyər {fmt} — {target} borclu | dəyər 0 (qiymətsiz partiya)} · istəyən:
{x} · təhvil verən: {y}». Value > 0 → `userFin` row `{kind 'anbar', op 'transfer', debt true, docNo, farm / kassa source,
kassaTo target, amount, tapsiran = istəyən, odeyen = təhvil verən, date, note «{qty} {unit} {name}[ — {note}]»}` (it
never touches a kassa, only the inter-farm balance). Toast «Transfer edildi» + « — {fmt} borc yazıldı» when valued;
closes. Transfers have no void; a correction is a transfer back.

## 4. Orphan return «Anbara qaytarılsın?» and loss «Ziyan yazılsın?» (markup P:3923-3957, logic P:10239-10280, P:10292-10298, P:16984-17000)

Opened from a location row's pills «anbara qaytar» / «ziyan yaz» (only on an orphan location, see [[Materials Stock
Logic]] §10) with `{ids (orphan row ids of that place + price), name, unit, qty numf(Σ), qtyN Σ, loc, farm}`; the loss
opener also computes `valN` = round2 Σ qty × the stored price of those user rows (P:10295-10296, overrides ignored).
The qty field starts at the full orphan qty. The kvartal panel opens the same dialogs with `src 'kv'` (other map).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:3924, P:3937 | rgba(15,23,42,.42), z 61 | |
| card | P:3925, P:3938 | #fff, radius 16, padding 22px 24px, max-width 430, shadow 0 24px 70px rgba(15,23,42,.28) | return 4 children, loss 5 or 6 → the loss card widens to 880 at ≥ 960 |
| return head | P:3926 | flex gap 9, margin-bottom 10; tile 34 radius 9 #f0fdf4 + `warehouse` 17 #16a34a; 16px / 700 | «Anbara qaytarılsın?» |
| return text | P:3927 | `tnum` 12.5px #475569 line 1.7 | «**{qty} {unit} «{name}»** — «{loc}» yerindən **{farm} anbarı**na köçürüləcək. Material yenidən istifadəyə açılır (götürmə/sərf/transfer); kvartal-cərgə istinadı təmizlənir, əməliyyat auditə yazılır. Pul hərəkəti yoxdur.» |
| return qty | P:3928 | label «Qaytarılan miqdar (maks {qty} {unit})»; `type=number min=0`; handler drops every «-» | error 11px / 600 #dc2626 «Maksimumdan çoxdur — {qty} {unit}-dən artıq qaytarıla bilməz.» when > max + 0.004; hint 10.5px #64748b «Az yazsan qalanı sahədə (istinadlı) qalır — ona sonra ayrıca qərar verərsən (məs. qalanını ziyan yaz).» |
| return buttons | P:3930-3931 | «İmtina» outline; «Anbara qaytar» always #16a34a pointer | |
| loss head | P:3939 | tile #fffbeb + `alert-triangle` 17 #b45309 | «Ziyan yazılsın?» (kvartal opener: «Yararsız — ziyan, yoxsa maya?») |
| loss text | P:3940 | as return | «**{qty} {unit} «{name}»** — «{loc}» yerindən **«Yararsız»** qrupuna köçürüləcək. {valStr}»; valStr: valN > 0 «Tam miqdarın dəyəri (FIFO): {fmt(valN)} — qismən yazsan dəyər mütənasib hesablanır.», else «Qiymət qeydlərdə yoxdur — ziyan dəyərsiz (yalnız say) yazılacaq.» |
| «Dəyər hara yazılsın? *» | P:3941-3948 | only for `src 'kv'`; grid 2 × gap 8; buttons min-height 48, radius 9, padding 8px 10px, 13px / 700; on: border #b45309, #fffbeb, #92400e; off: #e2e8f0, #fff, #334155 | «Ziyan» + 11px «gözlənilməz itki — Ziyan jurnalı»; «Maya» + «normal köhnəlmə — kvartalın mayası» |
| loss qty | P:3949 | label «Ziyan yazılan miqdar (maks {qty} {unit})» | error «Maksimumdan çoxdur — {qty} {unit}-dən artıq yazıla bilməz.»; hint «Az yazsan qalanı sahədə (istinadlı) qalır — salamat hissəni «anbara qaytar» ilə ayrıca qaytara bilərsən.» |
| loss note | P:3950 | 11.5px #64748b line 1.6, margin-bottom 16 | «Pul hərəkəti yoxdur — alış xərci vaxtında yazılıb; bu qeyd itkini sənədləşdirir (jurnal + audit). Material salamatdırsa bunun əvəzinə «anbara qaytar» istifadə edin.» |
| loss button | P:3953, P:16995 | #b45309 pointer, or #cbd5e1 not-allowed for `src 'kv'` without a choice | «Ziyan yaz»; «Mayaya yaz» when Maya picked; «Seçin» for `src 'kv'` without a choice |

Confirm (both, P:10247-10280): `want = min(nn(text) || max, max)`: an EMPTY or 0 field means the full qty; text >
max + 0.004 → nothing happens (no toast). The ids are walked in `userMaterials` array order (not purchase date): a
row that fits whole changes state; the row that is cut keeps `qty − rest` and a new row `{…, id '{id}-r{t}' |
'{id}-z{t}', qty rest}` takes the change. No lock check on the screen path (the `src 'kv'` loss checks today against
the kvartal farm's lock).
- Return: the rows become `{state 'anbarda', loc «{farm} anbarı», kvId null, rowRange null, note «silinmiş cərgədən
  qaytarılıb — əvvəl: {loc}»}`; audit «Anbar» «anbara qaytarıldı» «{qty} {unit} {name}: «{loc}» → {farm} anbarı
  (silinmiş cərgəyə istinad düzəlişi)[ — qismən, {rest} {unit} sahədə qaldı]»; toast «Anbara qaytarıldı — {qty}
  {unit} yenidən istifadəyə hazırdır»; closes.
- Loss (screen path = ziyan): rows `{state 'yararsiz', kvId null, rowRange null, note «silinmiş cərgə istinadı →
  ziyan»}`; value = round2 Σ moved qty × stored price; Ziyan row `{id 'zyOR{t}', date today, farm, kvId null, cat
  'Material', desc «Silinmiş cərgəyə istinad — {name} («{loc}»)», qty, unit, value|null, reason «cərgə azaldılması»}`;
  audit «ziyan yazıldı» «{qty} {unit} {name}: «{loc}» → yararsız + ziyan jurnalı[ ({fmt})][ — qismən, …]»;
  `persistUser` without text («Yadda saxlanıldı») and then toast «Ziyan yazıldı — {qty} {unit} «Yararsız» qrupuna
  köçdü.»; closes. The `src 'kv'` Maya path writes `woMaya {kvId, date, val}` and toasts «Yararsız yazıldı — dəyər
  {kvartal} mayasına düşdü.» (kvartal map).

## Live checks
2026-11-06, `scripts/parity/mat/modals.mjs proto 1280 all` and `… 390 all`, owner export `agri-data-2026-11-03.json`,
Sahib, Quba Bağı:
- Stocktake «Parsinka (stolba) — sayım»: 880 × 354; «Sistemdə 2000 ədəd»; '' → «Fiziki sayı daxil edin» grey save;
  2000 → «Uyğundur — düzəliş yoxdur» green save; 1999.5 → «Əskik 0.5 ədəd — anbardan silinəcək» + reason field, save
  grey; 2010 → «Artıq 10 ədəd — anbara əlavə olunacaq»; 0 → «Əskik 2000 ədəd …»; -5 → «Fiziki sayı daxil edin»;
  reason «ab» grey, «abc» green. Saved 1990 → toast «Əskik yazıldı — anbar azaldı, Ziyan jurnalına düşdü», row «1 990
  ədəd». «Ting (nar)» at 0, typed 0 → toast «Sayım uyğundur — düzəliş yoxdur». A number field takes no text.
- Transfer: 880 × 537; source box «Quba Bağı», target select of six farms (default Şamaxı Bağı); «mövcud: 1990 ədəd»;
  0 / -3 / 99999 → the qty error; 10 → «Partiya #3 · 7 ₼/ədəd · 10 ədəd · 70 ₼», «Dəyər 70 ₼», «Şamaxı Bağı, Quba
  Bağı-a 70 ₼ borclu yazılacaq …»; 600 → two batches, 4 200 ₼; 2.5 → «2.5 ədəd · 17,50 ₼». İstəyən list (Şamaxı): Elçin
  Şəfa, Zaur Əliyev, Test Testov, Abbas Zamanov + «+ Yeni işçi …»; Təhvil verən (Quba) eight names. Button #e2e8f0 /
  #94a3b8 until persons are set, then #16a34a; save → toast «Transfer edildi — 70 ₼ borc yazıldı», closed.
- Bulk price: 520 × 511; five rows «Anker · Nar · 1-ci kvartal · 2 ədəd · ₼/ədəd» …; 0 / -2 → save grey; 1.5 → green;
  save → «1 qeydə qiymət verildi», banner «4 material qeydinin …».
- 390: stocktake 350 × 368, transfer 350 × 598, bulk price 350 × 560 (padding 0 22px, borders 16px). Escape and an
  outside click keep every dialog open.
- Not verified live: the orphan dialogs (no orphan row in the owner data), the bulk-price lock text and its error
  toast, the transfer from «Bütün bağlar» (source select), the transfer lock toast, an unpriced transfer, the surplus
  toast «Artıq yazıldı — anbar artırıldı».

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything». Stocktake: the system figure, the difference and its direction, the
shortage FIFO value (AN-85 preview; `POST /v1/stocktakes`, 409 `STALE_UPDATE`); the form may only check «a number ≥ 0
is typed» and «reason ≥ 3 when the typed value differs from the shown one». Bulk price: the unpriced list (`unpriced=true`)
and the lock flag per batch (AN-88); the form checks price > 0. Transfer: available qty, FIFO split, value, unpriced qty,
debt, `TR-` number, person lists per farm (AN-86 preview, AN-102 inter-farm); the form checks qty > 0, source ≠ target,
persons and date set. Orphan return / loss: the orphan rows, max qty, FIFO split, value (AN-87); the form checks 0 <
qty ≤ the returned max.
