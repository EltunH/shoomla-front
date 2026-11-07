---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, period-lock, logic-map]
---
# Finance period lock - prototype logic map

The exact logic of the period lock («Dövr kilidi») in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-11-03): the chip in the Maliyyə tab bar, the modal, the per-farm lock store, the delegate (R-54) and the check every
write calls. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype
code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:1436, P:3414-3440; logic P:7754-7759, P:7881-7887, P:16105-16146, values P:16895; the delegate switch
in «Kassa icazəsi» P:4433-4437, P:9612-9613. Only referenced: the tab bar itself ([[Finance Tabs Logic]]), the
callers of the check (each finance page names its own call).

## 1. Store and helpers

| name | P:line | exact effect |
|---|---|---|
| `cfgLockByFarm` | P:7754, P:16140 | persisted `{farmId: 'YYYY-MM-DD' or ''}`; written for every farm on each save (`_m0`) |
| `cfgLockDate` | P:7754 | legacy single date; used only while `cfgLockByFarm` is not an object; every save writes `cfgLockDate:''` |
| `lockIso(f)` | P:7754 | the lock date of farm f (no f: the active farm, else `f1`); `'all'` → the latest (max string) date over all farms, '' when none |
| `lockBad(d, f)` | P:7757 | true when the farm has a lock and `d` is non-empty and `String(d) <= lock` (the lock day itself is closed); remembers f in `this._lkF` for the toast |
| `lockToast()` | P:7758 | toast «Dövr bağlıdır ({farm label}): {dmy(lockIso(f))} və əvvəli kilidlidir. Yalnız Sahib Maliyyədəki kilid çipindən aça bilər.»; the « ({farm})» part only when f is a farm id (not empty, not 'all') |
| `_isSahibName(n)` | P:7881 | a system user with that name has role «Sahib» |
| `canLock(n)` | P:7886 | Sahib → true; else `userRegOff['lockmgr|'+n]` is set and n is a system user (delegate, «Task 25») |
| `lockNotice()` | P:7887 | walks `userAudit` newest first: an entry «kilid bildirişi görüldü» first → null; else the first «dövr bağlandı» / «kilid götürüldü» entry whose `rol` is set and not «Sahib» (persistUser stamps `rol` = the writer's role, P:7593) |

The check is per record farm and its business date. Callers (each `lockBad(...)` then `lockToast()` and return, unless
noted): Gəlir save P:15701, Məsrəf save P:15848, Sərmayə save P:15884, Kassa op save P:15957 (the source kassa only),
payment save P:15980 (`pw.kassa`), void P:16293, date edit P:16097 (old and new date, inline error, no toast), kassa count
P:12725 (today), İlkin borc qalığı P:15896 (inline «Bu tarix bağlı dövrdədir»), materials / fuel / tara / Ziyan / field
work / attendance (P:11349, P:11374, P:11391, P:11673, P:11704, P:13861, P:14159, P:14216, P:14582, P:14818, P:15231,
P:15464), import validation P:9460, P:9477. The monthly salary «Təsdiqlə» has no lock check (no `lockBad` in the salary
code, see [[Finance Salary Logic]]).

## 2. Chip in the tab bar (P:1436, P:16145-16146)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| chip | P:1436 | `div`, title «Dövr kilidi — bağlanmış aya qeyd yazılmır», icon `lock` 12px, text `white-space:nowrap` | click `lockOpen`; always rendered for every role that sees Maliyyə |
| style | P:16146 | `inline-flex;gap:6px;padding:8px 13px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer;flex:none;margin-left:auto` | lock on: `#fffbeb` / `#b45309`, `1px solid #fde68a`; off: `#fff` / `#64748b`, `1px dashed #cbd5e1` |
| text | P:16145 | | «Bütün bağlar» and the farms' dates differ → «Kilid: bağ-bağ»; lock on → «Kilid: {dmy}»; else «Dövr kilidi» |

`lockOn = !!lockIso(activeFarm)`; in «Bütün bağlar» it is the latest farm date, so the chip turns amber when any farm is
locked, and reads «Kilid: bağ-bağ» as soon as two farms differ (also when one is '' and one is set).

## 3. Modal «Dövr kilidi» (markup P:3414-3440)

Opened by the chip: `lockAsk:true, lockDraft: lockIso(activeFarm), lockReason:'', lockAll:false` (P:16111).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:3416 | fixed, `rgba(15,23,42,.42)`, z 60, padding 20, centred | no click handler: outside click and Escape do nothing |
| card | P:3417 | `agri-modal-card`, white, radius 16, padding 22px 24px, `max-width:540px`, shadow `0 24px 70px rgba(15,23,42,.28)` | global CSS P:56-59 at ≥ 960px: padding 0 34px + 26px white top/bottom borders; ≥ 5 direct children → `min(880px,92vw)` (measured 880 wide) |
| head | P:3418 | tile 34×34 radius 9 `#fffbeb`, icon `lock` 17px `#b45309`; title 16px / 700 | «Dövr kilidi» |
| text | P:3419 | 12.5px `#475569` line 1.6 | «Seçilən tarix və ondan əvvəlki günlər **bağlanır**: o dövrə yeni qeyd yazılmır, tarix dəyişilmir, ləğv olunmur — gəlir, məsrəf, sərmayə, ödəniş, kassa köçürməsi, anbar alışı/transferi, yanacaq, tara, ziyan, davamiyyət, sahə işi (yaratma·tamamlama·ləğv) daxil. Ayın hesabatı veriləndən sonra bağlayın — hesabat sabah da eyni rəqəmi göstərsin.» |
| info | P:3420, P:16147 | 12.5px / 600 `#0f172a` | more than one farm: «Hazırkı kilid: {farm} — {dmy or «yoxdur»}» joined « · » over all farms; one farm: «Hazırkı kilid: {dmy} və ondan əvvəlki bütün tarixlər bağlıdır.» or «Hazırda kilid yoxdur — bütün tarixlər açıqdır.» |
| scope | P:3421, P:16128-16133 | only when one farm is active and the org has > 1 farm; two buttons `flex:1;min-height:40px;padding:8px 10px;border-radius:9px;font-size:12px;font-weight:700`; on `1px solid #b45309` `#fffbeb` `#b45309`, off `#e2e8f0` `#fff` `#64748b` | «Yalnız {farm}» (default) / «Bütün bağlara eyni ({N})» (N = all farms) |
| date | P:3423 | `type=date` (`agri-dinp`), border `#e2e8f0`, radius 9, padding 9px 11px, 13px | `lockDraft` |
| «Keçən ayın sonu» | P:3424, P:16134 | ghost, 12px / 600 `#475569`, padding 9px 12px | sets the draft to the last day of the previous month (local) |
| «Kilidi götür (tarixi boşalt)» | P:3425, P:16135 | only when lock on (active farm or latest in «Bütün bağlar») and the user is Sahib; border `#fecaca`, 12px / 600 `#b91c1c` | sets the draft to '' (Sahib only) |
| open items | P:3427, P:16123-16127 | 11.5px `#92400e` on `#fffbeb`, border `#fde68a`, radius 8, padding 8px 11px | see §4 |
| not allowed | P:3428 | 11.5px `#b45309` on `#fffbeb` | `!canLock`: «Dövr kilidini yalnız Sahib və ona həvalə edilən şəxs dəyişə bilər — sizin yalnız baxış hüququnuz var.» |
| delegate note | P:3429 | 11.5px `#475569` on `#f8fafc`, border `#e2e8f0` | delegate (canLock, not Sahib): «Sizə həvalə edilib: kilidi yalnız irəli çəkə bilərsiniz (yeni dövrü bağlamaq). Dəyişiklik Sahibə bildirilir.» |
| back blocked | P:3430 | 11.5px `#b91c1c` on `#fef2f2`, border `#fecaca` | delegate pulling back: «Seçilən tarix hazırkı kiliddən əvvəldir — bu, bağlı dövrü açmaq deməkdir. Bunu yalnız Sahib edə bilər.» |
| reason | P:3431 | Sahib pulling back; label 12px / 600 `#334155` «Səbəb * — bağlı dövr açılır» (star `#dc2626`); input placeholder «məs. sentyabr satışı gec gəldi», border `#fde68a`, background `#fffbeb`, radius 9, padding 10px 12px, 13px | `lockReason` |
| notice | P:3432, P:16136-16138 | Sahib only, when `lockNotice()` finds an entry; 12px `#b45309` on `#fffbeb`; button «Gördüm» 12px / 700 min-height 36 | «{who} dövr kilidini dəyişdi: {diff without «dövr kilidi: »} · {when}» |
| «Bağla» | P:3435 | ghost, 13px / 600 `#475569`, padding 10px 16px | `lockAsk = null` |
| «Saxla» | P:3436, P:16144 | 13px / 700, padding 10px 16px; ok `#b45309` white pointer, else `#cbd5e1` white not-allowed | `lockSave` |

## 4. Derived values (P:16106-16127)

- Targets: «Bütün bağlar» active or the scope «Bütün bağlara eyni» → every farm; else the active farm.
- `lockIsBack` = some target has a lock and (the draft is empty or draft < that lock): pulling back / clearing.
- `lockBackBlocked` = back and not Sahib; `lockNeedReason` = back and Sahib; `lockReasonOk` = not needed or
  `reason.trim().length >= 5`.
- `_lkChanged` = some target's lock differs from the draft.
- `lockSaveOk` = canLock ∧ ¬backBlocked ∧ reasonOk ∧ changed. A future date is allowed (no max): 2099-01-01 saves.
- Open items (only when the draft is a full ISO date, the modal is open and not back): pending work = `fwList` entries
  with status «gözləyir» of a target farm (`w.farm` or `f1`) dated ≤ draft; unpriced batches = materials «anbarda», not
  `tree-…`, not cancelled, qty > 0, of a target farm, price ≤ 0 (QS-061). Text: «Bağlanan dövrdə açıq işlər: {n}
  gözləyən plan (Tamamla və ya ləğv et) · {m} qiymətsiz material partiyası (Toplu qiymət ver). Kilid qoyulsa, bunlar o
  dövrdə dəyişdirilə bilməyəcək.» (only the non-zero parts). Not blocking.

## 5. Save `lockSave` (P:16138-16143)

1. Not canLock → nothing. Draft not empty and not `YYYY-MM-DD` → nothing.
2. Unchanged → closes the modal, no write.
3. Back blocked → toast «Bağlı dövrü açmaq (kilidi geri çəkmək) yalnız Sahibin səlahiyyətidir.»; reason short → toast
   «Kilidi geri çəkmək üçün səbəb yazın (ən azı 5 simvol).» (the grey button still calls the handler).
4. Writes (`_force:1`, so the view-only gate of persistUser does not stop it) `cfgLockByFarm` = every farm's current
   lock with the targets set to the draft, `cfgLockDate:''`; audit module «Maliyyə», action «dövr bağlandı» (draft set) or
   «kilid götürüldü» (draft empty), diff «dövr kilidi · {scope}: {old} → {dmy(new) or —}[ · səbəb: {reason}]» where scope
   = «bütün bağlar ({n})» or the farm label and old = for several targets «{farm} {dmy or —}» of the changed ones joined
   «, », else the one old date or «—».
5. One toast: «Dövr bağlandı ({scope}): {dmy} və əvvəli» or «Dövr kilidi götürüldü ({scope})». Closes the modal.

«Gördüm» (P:16138): Sahib only; writes audit «kilid bildirişi görüldü» (diff = the notice text), toast «Bildiriş
bağlandı»; the notice disappears (the newest audit entry now stops `lockNotice`).

Delegate switch (in «Kassa icazəsi», [[Finance Tabs Logic]] §6, P:4433-4437, P:9612-9613): Sahib toggles
`userRegOff['lockmgr|{name}']` for a system user; audit «dövr kilidi həvalə edildi» / «dövr kilidi həvaləsi alındı»,
toast «{name} — dövr kilidi həvaləsi verildi|alındı».

## 6. Roles

- Sahib: everything; pull back / clear with reason ≥ 5.
- Delegate (any role with `lockmgr`): forward only; Sahib sees the change notice.
- Everyone else who sees Maliyyə (Mühasib, Baxış): modal opens, «Saxla» grey, the not-allowed notice; scope buttons and
  «Keçən ayın sonu» still change the draft (no effect).
- Operator / Aqronom: no Maliyyə (default perm 0, P:7864-7869), so no chip.

## Live checks
2026-11-07, `node scripts/parity/fin-a/tabs-lock.mjs 1280 all` (owner data `agri-data-2026-11-03.json`, all locks '' in
the export):
- Chip off: «Dövr kilidi», 104×36, `#fff` / `#64748b`, dashed `#cbd5e1`, 12px / 700, padding 8px 13px, radius 9.
- Modal (Sahib, Quba Bağı): overlay `rgba(15,23,42,.42)` z 60, card 880 × 366, padding 0 34px; info «Hazırkı kilid: Quba
  Bağı — yoxdur · Şamaxı Bağı — yoxdur · Test — yoxdur · QA-Bağ — yoxdur · qa-bağ — yoxdur · QA-SEZON — yoxdur · QA-SEZON-2
  — yoxdur»; scope «Yalnız Quba Bağı» (on) / «Bütün bağlara eyni (7)»; date empty; «Saxla» `#cbd5e1` not-allowed. Escape and
  a click outside keep it open.
- «Keçən ayın sonu» → 2026-10-31, «Saxla» `#b45309`; 2099-01-01 also ok; save 2026-09-30 → toast «Dövr bağlandı (Quba
  Bağı): 30.09.2026 və əvvəli», modal closed, chip «Kilid: 30.09.2026» `#fffbeb` / `#b45309` / `#fde68a`.
- Reopen: «Kilidi götür (tarixi boşalt)» shown; 2026-08-31 → reason field «Səbəb * — bağlı dövr açılır»; «abcd» and
  « abcd » grey, «abcde» `#b45309`; grey click → toast «Kilidi geri çəkmək üçün səbəb yazın (ən azı 5 simvol).»; an
  unchanged save closes without a toast.
- Lock 2099-01-01 then «Kassanı say» → toast «Dövr bağlıdır (Quba Bağı): 01.01.2099 və əvvəli kilidlidir. Yalnız Sahib
  Maliyyədəki kilid çipindən aça bilər.»; «Bütün bağlar» chip «Kilid: bağ-bağ», no scope buttons there.
- Open items: Quba 2026-10-31 → «Bağlanan dövrdə açıq işlər: 4 gözləyən plan (Tamamla və ya ləğv et). Kilid qoyulsa,
  bunlar o dövrdə dəyişdirilə bilməyəcək.»; 2000-01-01 → none.
- Mühasib (`test@agroshefa.az`) and custom Baxış (`qa-baxis@qa.az`, scope «Yalnız QA-SEZON»): not-allowed notice, «Saxla»
  grey, click does nothing (no toast).
- Delegate (Mühasib with `lockmgr`, lock 30.09): delegate note; 2026-08-31 → red back-blocked box, click → toast «Bağlı
  dövrü açmaq (kilidi geri çəkmək) yalnız Sahibin səlahiyyətidir.»; forward 31.10 → «Dövr bağlandı (Quba Bağı):
  31.10.2026 və əvvəli». Sahib then sees «Test Testov dövr kilidini dəyişdi: dövr kilidi · Quba Bağı: — → 31.10.2026 · …»
  + «Gördüm»; «Gördüm» → toast «Bildiriş bağlandı», notice gone.
- Not verified live: the modal at 390 px; the unpriced-batch part of the open items (no unpriced in-stock batch on Quba).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the lock date per farm (`GET /v1/farm-settings`, built), the 423 R-52
answer on every write (the frontend only pre-warns by comparing the picked date with `lockDate`), the open items before
the save and the delegate list / change notice (AN-107: today the backend returns `openItems` only after the save and
knows no delegate), «Kilid: bağ-bağ» needs every farm's date (AN-117 for «Bütün bağlar»). Pure input checks stay in the
form: date format, «Keçən ayın sonu», reason length ≥ 5 (prototype; backend ≥ 3, D-17), the back / forward comparison
with the read lock date.
