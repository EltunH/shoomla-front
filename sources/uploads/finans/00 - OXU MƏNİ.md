# finans — Agromanager maliyyə modulu (N8) · 2026-09-24

Bu qovluqda Agromanager-in maliyyə ilə bağlı bütün hissələrinin çıxarışı və canlı testi var. Testlər ən kiçik əməliyyatdan (ədəd daxil etmə, yuvarlaqlaşdırma) ən böyüyünə (sifariş → faktura → ödəniş, əmək haqqı, anbar dəyəri, mühasibat) qədər aparılıb.

## Nə haradadır

| Fayl / qovluq | Nədir |
|---|---|
| `Agromanager çıxarış N8 - Maliyyə modulu - nəticələr.md` | **Əsas hesabat.** 20 bölmə: xəritə, ədəd və yuvarlaqlaşdırma, əsas məlumatlar, faktura, ödəniş, borc, sifariş, sifariş → faktura, alış borderosu, qablaşdırma, əmək haqqı, əmək xərci, anbar dəyəri, hesabatlar, Exact Online, tapılmayanlar, təmizlik, qüsurlar siyahısı, agri üçün nəticə, metod |
| `ekranlar/` | 111 ekran şəkli (adlandırma aşağıda) |
| `subut/` | 12 sübut faylı: faktura PDF/XLSX, 3 əmək haqqı vərəqəsi, əmək xərci hesabatları, anbar maliyyə icmalının 4 variantı |
| `xam/canli-qeydler.md` | Sessiyanın xam qeydləri (ingiliscə): URL-lər, Hollandca sahə adları, bütün rəqəmlər |

## Ekranların adlandırılması

| Prefiks | Mövzu |
|---|---|
| `N8-B-` | Əsas məlumatlar: ƏDV, qiymət siyahısı, qablaşdırma, e-poçt şablonu, öz şirkət, kontakt |
| `N8-C-` | Sifarişlər: 4 sehrbaz, satış sifarişi, sifariş → faktura, analiz |
| `N8-D-` | Faktura, ödəniş, alış borderosu, açıq borclar, nömrə unikallığı, dublikat, kontakt |
| `N8-E-00-` | Əmək haqqı siyahıları (test datasından əvvəl) |
| `N8-E-01…26` | Əmək haqqının canlı testi: müqavilə, işçi, saat, tranzaksiya, komponent, vərəqə, ödəmə, kilid, silmə |
| `N8-F-` | Preparat anbarı və maliyyə icmalı |
| `N8-R-` | Faktura hesabatlarının formaları |
| `N8-X-` | LotStatus, LeveringStatus, Applications |

**Diqqət — ad ilə məzmun fərqli olan 2 ekran:**
- `N8-D-02-invoice-3-lines-calc.png` sıfırları göstərir. Bu, nöqtəli ədəd yazılanda sətrin səssizcə 0 olmasının sübutudur.
- `N8-E-16a-loonfiche-overlap-NOT-blocked.png` — üst-üstə düşən dövr bloklanmadı.

## Ən vacib 5 nəticə

1. Agromanager-də mühasibat yoxdur. Faktura, əmək haqqı və anbar ayrı-ayrı hesablanır, mühasibat Exact Online-dadır. Ona ötürmə 4 ayardan ibarətdir.
2. Bir fakturanın cəmi ekrandan ekrana fərqlidir: 801.90 / 801.89 / 805.99. Fakturanı yenidən saxlamaq sətrin məbləğini dəyişir (535.61 → 539.48).
3. Bir sifarişdən 3 faktura yazmaq mümkün oldu, xəbərdarlıq olmadı. Ödəniş yalnız OGM mesajı ilə bağlanır və düzgün OGM-də HTTP 500 verdi.
4. «Ödənildi, geri qaytarılmaz» əmək haqqı vərəqəsi URL ilə yenidən açılır və məbləği səssizcə dəyişir.
5. Preparat sərfinin dəyəri hesabatın tarix aralığından asılıdır (35.00 / 38.50 / 45.50 €). Anbar qalığı son qiymətlə hesablanır, nəticədə 330 € alışdan 383 € dəyər yaranır.

## Açıq qalanlar

- **Sahib icazəsi gözlənilir:** faktura «Tamamlayın» (Exact Online-a yazır) və «Göndər» (e-poçt). Bunsuz tamamlanmış faktura ilə bağlı heç nə test edilə bilmir: ödəniş uyğunlaşdırılması, qismən ödəniş, xatırlatma, kredit notun avtomatik əvəzləşdirilməsi, Exact-a köçürmə.
- Analiz hesabatında hər kodun niyə 360 kq göstərildiyi (sifarişdə 300 kq) tapılmadı.

## Test datası və qalıq

Hər şey `AZ-N8-` prefiksi ilə yaradılıb və silinib. Fakturalar, sifariş və işçi soft-delete olunub: siyahıdan gediblər, amma ID ilə hələ açılırlar.

**Silinə bilməyən qalıq:**
- 2 əmək haqqı tranzaksiyası (−20, +15);
- 2 iş saatı qeydi (22–23.09.2026, 13 saat, AZ Alma 1).

Bunlar ödəmə → yenidən açma → silmə testindən sonra «ödənilib» kilidində qalıb. Server silməni HTTP 500 ilə rədd edir. Saatlar əmək xərci hesabatlarında görünür. Tam siyahı hesabatın §17 bölməsindədir.
