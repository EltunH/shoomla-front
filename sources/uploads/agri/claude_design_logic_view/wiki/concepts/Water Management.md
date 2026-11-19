---
type: concept
updated: 2026-10-02
tags: [concept, irrigation, göllər]
---
# Water Management (Göllər v1 — 02.10.2026)

> Köhnə (29.06): göl siyahısı demo idi, Bağlar & Torpaq içində. 02.10-dan **ayrıca «Göllər» bölməsi** (menyu), demo göllər çıxıb. Qəbul meyarları: `hesabat/Qəbul meyarları QARALAMA - Aqronom və Göllər - 2026-10-02.md` (B1–B11). Klik tur: `hesabat/Klik-tur Göllər v1 - 2026-10-02.dc.html`.

## Data
- **Göl** — `userGoller[]` {id, name, farm, status Aktiv/Tikilir/Plan, src[] (kanal · quyu · yagis · nasos), source (mətn), vol m³, dims {w,l,d} | null, pump m³/saat, warnPct (defolt 30), kvIds[], note, archived {who,when,reason}}. Köhnə id-siz sətir ad ilə tanınır (`ug:Ad`).
- **Göl qeydləri** — `userLakeMoves[]`: yalnız **doldurma** (m3, src) və **səviyyə ölçüsü** (lvl, unit sm|%, pct). Ləğv: səbəb məcburi, xətli qalır.
- **Suvarma** — Göllərdə YAZILMIR. Sahə işi «Suvarma»/«Fertiqasiya» tamamlananda `fwList[].water` {lakeId | null («göl yoxdur»), kvId, hours, m3, m3Mode calc|meter, pump}. Göllər bunu oxuyur (Sİ-№ ilə); Sahə işi ləğv olunsa su da çıxır. Sonradan yazmaq: detal → «Su faktını yaz» (səbəbsiz) / «düzəlt» (səbəb məcburi).

## Hesablar
- **Qalıq** = son səviyyə ölçüsü (m³: % → həcm×%; sm → həcm×sm÷dərinlik — divarlar şaquli fərz edilir [ehtimal]) + sonrakı doldurma − sonrakı həcmli suvarma. Həcmdən çox / mənfi → amber.
- **İtki** = iki ölçü arası gözlənilən − faktiki (buxarlanma + sızma + qeydsiz suvarma); mənfi → qeydsiz giriş (yağış).
- **Neçə gün çatar** = qalıq ÷ son 14 günün orta suvarması (itki daxil deyil — açıq təklif).
- **Kvartal üzrə su** — Bağlar & Torpaq → kvartal → «Bu sezon su» (m³ · m³/ha, sezon = bağ+məhsulun açıq sezonu) = göl kartındakı «bu sezon X m³» (eyni qeydlər).

## Xəbərdarlıqlar (kateqoriya «Göllər»)
Qalıq < hədd % · son ölçüdən >7 gün (yalnız ölçüsü olan göldə) · Plan/Tikilir göl siqnal vermir.

## İcazələr
Operator tam (suvarmaçı/briqadir yazır) · Aqronom baxır · silmə/arxiv və arxivdən qaytarma yalnız Sahib.

## Gözləyən (sahib cavabı)
B9 su haqqı mayaya (A2) · B10 gölün öz xərcləri (A6) · B11 GlobalGAP su qatı (B6, A8) · real göl siyahısı və nasos gücü (A1, A5).

**Irrigation types (köhnə, qalır):** Damla · Su çəni (traktor) · Kanal — kvartalın «Suvarma» sahəsi.
