---
type: module
updated: 2026-07-14
tags: [module, finance]
---
# Cash & Balances (Kassa & Balanslar)

> **2026-07-14 — cashbook ORDERING fix (owner: latest 1 ₼ sahibkar çıxışı appeared out of order):** the
> journal sort was date-only with an inconsistent comparator (never returned 0 on equal dates → same-day
> rows landed arbitrarily). Now **date DESC, then creation order DESC within the day** (`seq` = timestamp
> digits from the record id, added to all 9 source paths: satış / məsrəf / sərmayə / köçürmə×2 /
> sahibkar çıxışı / mədaxil / məxaric / ödənişlər / anbar alışı). Demo seeds (small ids) naturally sort
> as older within a day. Note: the journal follows the GLOBAL bağ switcher + text search — local kassa
> chips were removed the same morning (log ·4).

> **2026-07-10 — REDIZAYN (sahib «çox qarışıq» rəddi + cashbook praktikası):** səhifənin yeni onurğası:
> (1) **hesab kartları** (ümumi + bağ-bağ); (2) **«Kassa hərəkətləri» jurnalı** — BÜTÜN pul giriş-çıxışları
> xronoloji (satış+, ödənilmiş məsrəf/sərmayə−, köçürmə cüt sətir, mədaxil/məxaric/sahibkar çıxışı,
> borc ödənişləri ±, nağd anbar alışı−) — şərtlər `finLedger.kassa` ilə BİRƏBİR (drift qadağası), kassa
> filtri çipləri, son 25 hərəkət + «daha köhnələr göstərilmir» qeydi (kart qalığı = açılış + hamısı);
> (3) **Alacaqlar / Verəcəklər AYRI kartlar** (köhnə qarışıq «Balanslar» cədvəli ləğv) — alacaq cəmi
> tərəf üzrə nisyə+müsbət balans, başlıqda borc-yaşı çipləri (köhnə bar-kart ləğv); hər sətirdə
> «Ödəniş al / Ödə» — eyni `_openPay` modalı; (4) Bağlar-arası + **Nisyə (qeyd-qeyd; cəmi Alacaqlarda)**
> + Sahibkar çıxışı kartları; (5) Ödəniş tarixçəsi (ləğv axını ilə) sonda. → [[Decisions]] 2026-07-10

> **2026-07-05 (axşam):** **Ödəniş ləğvi** — Ödəniş tarixçəsində hər istifadəçi ödənişinin yanında ×
> (səbəb məcburi): təsir avto geri qayıdır (borc yenidən açılır, kassa düzəlir), sətir üstüxətli +
> «ləğv: səbəb» qalır, ÖD-№ təkrar istifadə olunmur. «Ödəniş al» ləğvi kassa qalığını aşarsa BLOK.
> Qayda (Xero pattern): ödənilmiş borc qeydi birbaşa ləğv olunmur — ƏVVƏL ödəniş ləğv edilir, sonra qeyd.
> **Maaş kassa kilidi:** aylıq maaş HƏMİŞƏ işçinin öz bağının kassasından (seçim yoxdur). Borcların
> ödənişi artıq Məsrəf səhifəsindən də mümkündür (→ [[Operating Cost]]).

> **2026-07-04:** Balanslar heç yerdə saxlanmır — hamısı qeydlərdən törədilir (ləğv təsiri özü geri açır).
> Kassa əməliyyatları **aktiv bağa** bağlıdır: köçürmə = «pul gətir / göndər» istiqaməti (+borc
> münasibəti → bağlar-arası alacaq/verəcək); sahibkar çıxışı; mədaxil/məxaric (məxaricdə səbəb məcburi).
> Bütün çıxışlar canlı qalıqla məhdudlaşır — **kassa mənfiyə düşə bilməz** (blok). Balans cədvəlində
> «Ödəniş al / Ödə»: müştəri ödənişi nisyəni FIFO bağlayır, artığı balansa; tamamlanmamış haqqlar
> **İşçi** tipli borc kimi görünür. Hər qeyd KS/ÖD-№ daşıyır.

The money-truth module behind [[Cash Position]].

- **Kassa cards:** total cash on hand + per-orchard balances (each orchard's account is separate).
- **Balanslar table:** party, type (müştəri/təchizatçı), last payment, **aging bucket**, balance.
- **Borc yaşı** (aged receivable) bars + **Ödəniş tarixçəsi** (payment history).
- **Bağlar-arası alacaq / verəcək:** inter-orchard transfers tagged Alacaq/Verəcək.
- **Nisyə:** goods out, cash pending. **Sahibkar çıxışı:** owner withdrawal (dividend — *not* an expense).
