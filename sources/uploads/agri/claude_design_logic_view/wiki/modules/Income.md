---
type: module
updated: 2026-09-24
tags: [module, finance, sales]
---
# Income (Gəlir)

> **2026-09-24 — ALINMIŞ MƏHSUL (ticarət malı):** lot «Mənbə: Alış» (MS-№ atomar, nağd/nisyə, reyestrdən satıcı/tapşıran/ödəyən); Mənfəətə satıldıqca (satılan kq × alış ₼/kq). Satışda: sort bağda əkilmirsə lot MƏCBURİ (qalıq çatmırsa sərt blok); əkilirsə və açıq alış lotu varsa «Öz yığımı / Lotdan» seçimi məcburi. Qarışıq qiymət = iki satış. Satış detalında status `pay`-dan (köhnə «veriləcək» xətası düzəldi). → [[log]] 24.09·6–10.

> **2026-07-09 — MƏHSUL QALIĞI (Task 1, törəmə — stok modeli YOXDUR):** (1) satış formasında sort seçiləndə
> canlı «Bu sezon: yığılıb / satılıb / qalıq» sətri; miqdar qalıqdan çox olduqda amber izah — SAVE BLOKLANMIR;
> (2) səhifə başında «Məhsul qalığı — bu sezon» kartı (bağ+sort; mənfi qalıq qırmızı + izah); (3) qalıq mənfi →
> Xəbərdarlıqlar tabında «satış yığımı üstələyir» siqnalı. Hesab: sezon başlanğıcından tamamlanmış yığım
> faktlarının sort bölgüsü (R-09) − sezon satışları (product→sort prefiksi); «Digər məhsul» GİRMİR (sahib qərarı),
> retro girir, ləğvli girmir. Gələcək `product_lot` modeli: [[Backend Handoff]] §5.

> **2026-07-08 — qeyd-görünmə düzəlişi:** satış qeydinə yazılan «Qeyd» artıq gəlir sətrində (doc№+tarix altında)
> VƏ maliyyə-detal modalının «Qeyd» sətrində görünür (əvvəl saxlanılırdı, amma çəkilmirdi — istifadəçi tapıntısı).

> **2026-07-04:** Drawer artıq REAL qeyd yaradır: bağ + canlı sort seçimi (əkmə qeydlərindən), kq × ₼/kq
> avto-məbləğ, kanal/müştəri Reyestrdən («+ Yeni» modalı), ödəniş [Ödənildi → kassa | Nisyə → alacaq],
> GS-№, ləğv (üstüxətli, təsir geri qayıdır), yığımdan artıq satışa yumşaq xəbərdarlıq. Kassa = bağın
> kassası (seçilmir). **2026-07-05:** xülasədəki maya artıq CANLIDIR — sezon xərcləri ÷ yığım çəkisi
> (qələndərilmiş, sizin qeydlər); maya çıxarılacaq data yoxdursa «—» + izah göstərilir. Statik ≈0.37 silindi.

> **2026-07-05 (axşam):** üçüncü ödəniş seqmenti «Köhnə qeyd» düzgün stilləndi (exposure buraxılışı idi).
> İki yeni amber xəbərdarlıq: (a) əkməsi olmayan bağda satış — «bağı düzgün seçdin?»; (b) «Digər məhsul…»
> sərbəst ad əkmə/yığıma BAĞLANMIR — maya və sort-mənfəətə düşmür (yalnız gəlir cəmi + kassa); retro
> qeyd və qeyri-məhsul gəliri üçündür. Heç biri bloklamr — xəbərdarlıq konvensiyası.

Event-based sales (per shipment), not monthly → [[Sales Channels]].

## Summary strip
Satış gəliri − Maya dəyəri = **Xalis marja**, plus quantity & average price (maya CANLI blenddir).

## Sales-channel cards
Sezon / Sezon sonu / İxrac with price and share bars.

## Sales table (sortable)
**Məhsul (+lot) · Miqdar · Kanal · Qiymət/kq · Müştəri · Məbləğ · Ödəniş**. Payment "borc" shows as
**nisyə**. Cancelled rows struck through. → [[Cash Position]].
