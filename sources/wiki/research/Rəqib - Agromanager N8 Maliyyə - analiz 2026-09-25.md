---
type: research
updated: 2026-09-25
tags: [research, rəqib, agromanager, maliyyə, vergi]
---
# Agromanager N8 (Maliyyə) — agri ilə müqayisəli analiz · 25.09.2026

Mənbə: `uploads/finans/` (N8 hesabatı, 111 ekran, 12 sübut faylı), agri kodu (`agri FMS.dc.html`), [[Backend Handoff]] qaydaları, vergi mənbələri (taxes.gov.az, mks.az, muhasibat.az, fed.az).

## 1. Əsas nəticə
Agromanager-in maliyyəsi mühasibat sistemi deyil. Onu faktura, əmək haqqı və preparat anbarı üçün üç ayrı kalkulyator təşkil edir, mühasibat isə Exact Online-dadır. Maya, mənfəət, kassa və balans yoxdur. **agri isə əks yolla qurulub:** tək pul kitabı (`finLedger`), hər rəqəm qeydlərdən törəyir, maya kq üzrə hesablanır, kassa canlıdır. Buna görə N8-in 20 qüsurundan çoxu bizdə **struktur olaraq mümkün deyil**. [Əminəm: səbəb aşağıda hər bənddə]

Götürməyə dəyər olanlar azdır: sənəd çapı (qaimə PDF), müştəri üzrə qiymət, sifariş ↔ faktura miqdar izi. Ən vacib tapıntı isə rəqibdən yox, vergi araşdırmasından çıxdı (§4).

## 2. Onların qüsuru → bizdə nə vəziyyətdədir

| # | Agromanager qüsuru | agri | Səbəb / sübut |
|---|---|---|---|
| 1 | Bir fakturanın 4 fərqli cəmi | **Yoxdur** [Əminəm] | Cəm saxlanmır, hər ekran eyni `finLedger`-dən oxuyur. Kassa kartı ilə kassa kitabı arasında fərq qadağandır (Cash and Balances, «drift qadağası»). |
| 2 | Yenidən saxlama məbləği dəyişir (yuvarlaq qiymət formaya qayıdır) | **Yoxlanmalıdır** [Ehtimal: risk aşağı] | Redaktə formaları saxlanan xam dəyəri doldurur, `mny()` yalnız göstərir. Amma ayrıca test yoxdur → Checklist-ə namizəd. |
| 3 | Bir sifarişdən limitsiz faktura | **Tətbiq olunmur** | Bizdə satış qeydinin özü sənəddir, sifariş → faktura qatı yoxdur. Artıq ödəniş itmir, tərəfin balansına yazılır (R-03). |
| 4 | Ödəniş fakturaya yalnız OGM ilə bağlanır, 500 xətası | **Yoxdur** | Ödəniş tərəfə yazılır və nisyəni FIFO ilə bağlayır (R-03), mesaj kodu lazım deyil. |
| 5 | Sərfin dəyəri hesabatın tarix aralığından asılıdır, 330 → 383 € | **Yoxdur** [Ehtimal] | Sərf anında FIFO partiya qiyməti ilə qiymətləndirilir (R-07/R-08, R-10). «Qalıq + sərf = alış» invariantı ayrıca test ilə təsdiqlənməyib → Checklist-ə namizəd. |
| 6 | Ödənilmiş vərəqə URL ilə açılır, kilid serverdə deyil | **Prototipdə eyni risk var** [Əminəm] | Dövr kilidi (R-52) və bütün qapılar hələ yalnız brauzerdədir. Handoff-un baş qaydası budur: «hər qayda serverdə TƏKRAR». N8 bunun niyə vacib olduğunun canlı sübutudur, Handoff-a istinad kimi əlavə olunmalıdır. |
| 7 | Kilidli saatlar heç bir vərəqəyə bağlı deyil, amma xərcdə qalır | **Yoxdur** [Ehtimal] | Əmək xərci iş qeydinin öz haqqından (verildi / veriləcək) gəlir, ayrıca vərəqə obyekti yoxdur. |
| 8 | «12,5» → 125, «1234.5» → 0 (səssiz) | **Qismən risk var** [Əminəm] | Vergül də, nöqtə də qəbul olunur (`nn`, `_tnum`). **Amma** mininlik boşluq pozur: «126 708,50» → `Number()` NaN → **0**. Material qiymətində regex «1 200» mətnindən yalnız **1**-i götürür (`matPriceOf`). Göstərilən rəqəmi kopyalayıb geri yazanda bu baş verir. → v1 fix namizədi (§5). |
| 9 | Əmək xərci hesabatı ≠ ödənən əmək haqqı | **Yoxdur** [Ehtimal] | Mayaya düşən əmək = kassaya / borca düşən haqq (tək mənbə). |
| 10 | Mənfi xalis maaş xəbərdarlıqsız | **Yoxdur** [Ehtimal] | Mənfi qiymət heç bir hesaba girmir (A3, `nn`), kassa mənfiyə düşmür (R-01). |
| 11 | Hesabatda €/kq = 0 kq-da ümumi xərc | **Yoxdur** [Əminəm] | Yığımsız sezon → «Ziyan» (C-3), bölmə sıfıra aparılmır. |
| 12 | Soft-delete: silinmiş qeyd ID ilə açılır | **Fərqli model** | Bizdə ləğv = status + audit, qeyd görünən qalır. Bu, qəsdən seçilib (kağız-dəftər izi). |

## 3. Bizdə yoxdur — götürməyə dəyərmi?

| Agromanager-də | Tövsiyə | Səbəb |
|---|---|---|
| Faktura / qaimə PDF çapı | **Sual → sahibə** | Alıcıya kağız sənəd verilirsə, satış qeydindən çap v1 üçün ucuzdur. Verilmirsə, lazım deyil. |
| Müştəri üzrə qiymət siyahısı | v2 | Faydalıdır (topdançıya xüsusi qiymət), amma satış formu qiyməti onsuz da əl ilə alır. Pul məntiqinə toxunmur. |
| Açıq borc ekranı + borc yaşı | **Var** | Alacaqlar kartı + borc-yaşı çipləri (S2). |
| Xatırlatma şablonu | v2 | Məktub göndərmə yoxdur. Əvəzinə «vaxtı keçib» siqnalı artıq var. |
| Tara kirayə qiyməti | Sual (aşağı prioritet) | Bizdə tara depozit / qaytarma modeli var. Kirayə praktikası varsa, sahib deyəcək. |
| Sifariş marjası (satış − xərc) | **Var, daha dolğun** | Partiya kartı (N5): satış − (istehsal mayası + yük xərcləri), onlarda isə istehsal xərci yoxdur. |
| Əmək haqqı komponentləri (bonus, yaşayış xərci, düstur) | S2d ilə birgə | S2d (işçi ödəniş qrafiki) sahibin narazılığı ilə açıqdır. Komponent ideyası orada müzakirə olunsun, düstur dili YOX (N8: düstursuz komponent səssiz saxlanmır, UX tələsi). |
| Bank çıxarışı importu | Onlarda da yoxdur | Backend mərhələsi. |
| Sətir növü → mühasibat hesabı xəritəsi | **Faza 2 ilə əlaqəli** | Gələcəkdə mühasibata ötürmə (AZ-da adətən 1C) lazım olsa, maliyyə kateqoriyası → hesab kodu xəritəsi lazımdır. Bağ-bağ kateqoriyada xəritə ada görə qurulursa, problem yoxdur. |

## 4. ★ Vergi tapıntıları (AZ) — sahibə və mühasibə
1. **Öz istehsalı olan kənd təsərrüfatı məhsulunun satışı ƏDV-dən və mənfəət vergisindən azaddır** (VM 164.1.18, 106.1.14). [Əminəm: taxes.gov.az]
2. **Güzəştin müddəti:** 2014-dən 10 il idi. 2023-də daha 3 il uzadıldı, 2026 mənbələri «13 il» yazır, yəni **31.12.2026-da bitir**. Yenidən uzadılması barədə mənbə tapmadım. [Ehtimal] → **3 ay qalıb.** Uzadılmasa, 2027-dən ƏDV ödəyicisi olan bağın satışında 18% ƏDV və e-qaimə tələbi yaranır. Bu, satış formuna, qiymətə, maya ↔ mənfəət hesabına təsir edir.
3. **Alınmış məhsulun təkrar satışı azad deyil** (istehsalçı olmayan satıcı nümunəsi, mks.az). 24.09-da qurduğumuz «Alınmış məhsul (ticarət malı)» məhz budur: güzəşt yalnız **öz istehsalına** aiddir. [Əminəm: qayda; tətbiqi mühasiblə dəqiqləşməlidir]
4. Bazarda və yarmarkada öz məhsulunun pərakəndə satışında kassa aparatı tələb olunmur, satış kassa mədaxil orderi ilə rəsmiləşdirilə bilər. [Əminəm: muhasibat.az] → Satış qeydindən mədaxil orderi çapı (§3, PDF sualı) buna uyğun gəlir.
5. ƏDV ödəyicisi olanlar üçün qaimə-fakturalar elektron formada təqdim edilir (e-qaimə, 2017-dən). [Əminəm: taxes.gov.az] Bağın ƏDV qeydiyyatı var, ya yox? Sual sahibədir.

## 5. Nəticə: təkliflər (sahib qərarı ilə)
- **v1 fix (kiçik):** rəqəm daxiletməsi — boşluq və mininlik ayırıcıları təmizlənsin («126 708,50» → 126708.50), `matPriceOf` regex-i tam rəqəmi götürsün. Anlaşılmayan dəyər **0 yox, xəta** versin. Səbəb: N8 #8-in bizdəki analoqu, pul rəqəmi səssizcə pozulur.
- **Checklist-ə 2 test:** (a) redaktə → saxla, dəyişiklik etmədən məbləğ bayt-dəqiq qalsın; (b) istənilən tarix aralığında «anbar qalığının dəyəri + sərfin dəyəri = alış».
- **Handoff:** R-52 və ümumi baş qaydaya N8 sübutu əlavə olunsun («ödənildi» kilidi URL ilə yan keçildi).
- **Sahibə 4 sual:** ① Bağın ƏDV qeydiyyatı varmı, mühasib 2027 güzəşti barədə nə deyir? ② Alıcıya sənəd (qaimə, mədaxil orderi) verilirmi? ③ Alınmış məhsulun təkrar satışı necə rəsmiləşir? ④ Mühasibat hansı proqramdadır (1C / Excel / yoxdur)?
- **Götürülmür:** əmək haqqı düstur dili, OGM ilə ödəniş bağlama, sifariş → faktura qatı. Səbəb: bizim modeldə ehtiyac yoxdur və N8-də məhz bunlar xəta mənbəyidir.
