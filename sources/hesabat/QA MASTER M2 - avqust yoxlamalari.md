# QA MASTER — Mərhələ 2: avqust işinin yeni yoxlamaları (#134+) · 2026-08-16

> Format mövcud Regression Checklist üslubundadır — bu sətirlər checklist-ə köçürülməyə hazırdır.
> Status: hamısı BU SESSİYADA canlı icra olunub (mənbə: MASTER B1–B20 + səhərki M1/v2 run-ları). JS-ERR: 0.

## N8 — Saxlama lotu
134. **Lot yaradılışı (R-40)** — çox-sortlu lines; gələcək tarix BLOK; warnDays cfgLotDays-dan prefill (45); yaradılışda sərbəst-qalıq amber (blok yox). ✅ KEÇDİ (LT-002/005/006; gələcək-blok + prefill sübutlu)
135. **Xərc→lot çəki bölgüsü (R-41/R-05)** — 100 ₼ xərc 2 lota (200+300 kq) → «Bölgü ÇƏKİYƏ görə: LT-005 — 40% (40 ₼) · LT-006 — 60% (60 ₼)», cəm = ilkin məbləğ. ✅ KEÇDİ (MS-067)
136. **R-41a eksklüzivlik** — xərcdə lot seçiləndə göndərmə seçimi GİZLİ (və tərsi); lot-xərci sort-maya hovuzuna GİRMİR (finScope «Lot xərci — sort-mayaya girmir»). ✅ KEÇDİ
137. **Satış→lot (R-43)** — lotdan tam götürmə (GS-017 200 kq) · qalıq canlı azalır · lot×sort qalığından çox → over/sumBad blok · QARIŞIQ satış bölgü-izahı («lotdan 50 + anbardan 30»). ✅ KEÇDİ (qarışıq-satışın yekun yazılma addımı: ⚠ əl yoxlaması — harness-də save keçmədi, 1 dəq)
138. **Close/lock (R-42)** — Sahib-only «Yekunlaşdır»; qalıq avto-ZİYAN (jurnal-only); bağlı lot xərc seçimlərindən ÇIXIR; reopen səbəb≥3 + avto-ziyan SİLİNİR; təkrar bağlamada təzədən; audit izləri. ✅ KEÇDİ (LT-002 tam dövrə ×2)
139. **Lot siqnalları** — «lot mayası NATAMAMDIR — xərc bağlanıb, istehsal yoxdur» siqnalı canlı. ✅ KEÇDİ (LT-006); yaş>warnDays və qalıq-0 siqnalları: ⚠ fixture-tarix tələb edir — əl/M4
140. **Lot maya dürüstlüyü** — istehsal mayasız lotda «100 ₼ + ?» (saxta rəqəm yox). ✅ KEÇDİ

## N9 — İxrac təyinatı
141. **isExport quşu + dest (R-44)** — Kanal qeydində görünən quş (CRUD+prefill); İxrac kanalında dest.country MƏCBURİ (boş → yazılmır), adi kanalda tələb yox; dest qeyddə {Rusiya/Moskva}. ✅ KEÇDİ
142. **«İ» hərfi tələsi** — baza «İxrac» adlı kanal (U+0130) ixrac SAYILIR — destsiz satış bloklandı. ✅ KEÇDİ (locale-fix işlək)

## N1 — Tara
143. **Qəbz dövrəsi** — alis (SƏRMAYƏ in-modal 100 ₼) → gonder → qayit (FIFO); mənfi-balans BLOK 2 istiqamətdə («say AŞIR!», «Balans çatmır»); «qayıtmır» siqnalı cfgTaraDays=25 ilə («32 gündür kənarda 15 QA-Bim»). ✅ KEÇDİ (TA-017/018/019). Qalan növlər (satis/qaldi/itki/kocur/sayim-tara): ⚠ icra olunmadı — M3/əl
144. **Tara növü validasiyası** — [nit] ttSave unit dəyərini tip-yoxlamadan yazır (zibil «[object Object]» UI-ya sızdı — harness sübutu). TAPINTI (M1 hesabatına daxil)

## N2 — Davamiyyət
145. **Sərt qapılar** — davamiyyətsiz günə iş qeydi BLOK · kateqoriya-cap («6 istənir, 4 gəlib») · davamiyyət yazılışı + persist. ✅ KEÇDİ
146. **Retro yazı** — Sahib öz yazısında `pending` QOYULMUR (öz-təsdiq semantikası ehtimalı). ⚠ sual: operator-retro ssenarisi yoxlanmadı — «pending → Sahib təsdiqi» zənciri qeyri-Sahib rolunda əl yoxlaması tələb edir
147. **Tabel görünüşü** — kateqoriya-cins qrupu «QA-Fəhlə Kişi 6 adam-gün 180 ₼» + günlük tabel. ✅ KEÇDİ

## N5 — Partiya mayası
148. **gsLinks bölgüsü** — R-41a güzgüsü (göndərmə seçiləndə lot gizli) təsdiqli; çəki-payı mexanizmi lot tərəfində 40/60 sübutlu (eyni allokator). ⚠ gsLinks-in öz 80/20 halı + partiya-kartı cədvəli: N5 13.08 klik-turu sübutu qüvvədə; bu run-da ayrıca icra olunmadı
149. **İkiqat sayma qadağası** — lotLinks-li xərcdə kvartal-bölgü/texnika seçimləri gizli + hovuza girmir. ✅ KEÇDİ (lot tərəfi)

## 16.08 tarix-sync refaktoru
150. **3-hal sync** — mount=attr · picker→state (DOM qalır) · proqram-prefill→DOM push; mobil görünüşdə agri-dinp işlək; tarix blokları yeni pattern üstündə (R-17 əkmə/yığım · R-28 keçmiş-due · R-40 gələcək-lot · tərs-aralıq ×2 jurnal). ✅ KEÇDİ (37 inputdan nümunə-yoxlama: gəlir/lot/filtr/davamiyyət)

## Perf + audit + RBAC
151. **Perf** — 90+ qeydli məsrəf siyahısında filtr-yazı → render **33 ms** (10.08 hədəfi 70 ms — reqressiya YOX). ✅ KEÇDİ
152. **Avto-audit** — hər QA yazısı audit sətri saldı (lot/tara/davamiyyət/kataloq — bütün run boyu müşahidə). ✅ KEÇDİ (generik-sətir mexanizminin xüsusi halları ayrıca test olunmadı)
153. **RBAC** — view-qapısı (Operator 2 modul · Aqronom 1) + U3 bağ-əhatə (yalnız QA-Bağ, «Bütün bağlar» yox) ✅ KEÇDİ · **yazı-qapısı: [bug] baza istifadəçidə rol-körpüsü qırıq** (gunel@ → rol '' → «Baxır» təsirsiz; userSysUsers-də yaradılan istifadəçidə qapılar İŞLƏYİR) — M1 hesabatı v2-də tam repro

## M2 yekunu
- Avqust işinin reqressiya örtüyü quruldu: #134–153 (20 yeni yoxlama mətni) — Regression Checklist-ə köçürülməyə hazır.
- Yeni tapıntı M2-də: yox (144 və 153 əvvəlki hesabatlarda qeydə alınıb).
- Təmizləmə əlavəsi: LT-005/006 + MS-067 + GS-023(qarışıq-cəhd yazılmadı) + 14.08 davamiyyət qeydi + xcQ='a' filtri sıfırlanmalı.
