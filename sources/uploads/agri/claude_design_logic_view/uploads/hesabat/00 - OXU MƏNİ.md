# hesabat — Sezon modeli araşdırması (N7) · 2026-09-22

Bu qovluqda son tapşırığın («Sezon modeli — araşdırma tapşırığı») bütün nəticələri var. Başqa yerə baxmaq lazım deyil.

## Nə haradadır

| Fayl / qovluq | Nədir |
|---|---|
| `Agromanager çıxarış N7 - Sezon modeli - nəticələr.md` | **Əsas hesabat.** 10 sual × (Agromanager + Web + SƏBƏB + Tövsiyə + Əminlik), yekun cədvəl, «Fikrimi dəyişdirən tapıntılar», qərar tetikləyiciləri ilə qarşılaşdırma, yan tapıntılar, təmizlik, **yoxlama auditi**, tam URL siyahısı. Tapşırığı verən assistentə **bu fayl** ötürülür. |
| `agromanager-screens-n7/` | Agromanager-dən çəkilmiş bütün ekranlar və sübut faylları (siyahı aşağıda) |
| `xam-menbeler/web-arasdirma-1-esas (83 URL).md` | Birinci web araşdırmasının xam nəticəsi (ingiliscə, hər tapıntıda URL) |
| `xam-menbeler/web-arasdirma-2-bosluqlar.md` | İkinci web raundu: FarmERP, Trimble, AgriWebb, Cornell, Penn State, IAS 2 |
| `xam-menbeler/agromanager-canli-qeydler.md` | Agromanager sessiyasının xam qeydləri (URL-lər, sahə adları, test nəticələri) |

## Ekranların adlandırılması

- `N7-Q<n>-…` — həmin sualın ekranı. Məsələn, `N7-Q10-code-selector.png` Sual 10-a aiddir.
- `N7-GAP-Q<n>-…` — **özünüyoxlama raundunun** ekranları. Birinci versiyada tapılan boşluqları bağlayır.
- `N7-H-…` — Oogst (yığım) modulunun ümumi ekranları.
- `N7-00-packs.png` — modul siyahısı.

**Hesabatda birbaşa istinadı olmayan əlavə ekranlar** (kontekst üçün saxlanılıb):

| Fayl | Nə göstərir |
|---|---|
| `N7-H-Oogstschatting.png` | Yığım təxmini siyahısı: «Seçilmiş dövr üçün … (01/01/2026 - 31/12/2026)» |
| `N7-Q1-04-harvest-estimate-form.png` | Eyni siyahı + «Yeni məhsul təxmini» menyusu (Ton/Ha · Meyvə sayma) + yuxarıda dövr filtri düyməsi |
| `N7-H-Ongesorteerd.png` | Yığım qeydləri siyahısı: `INV/2026/0001`, «50% Complete» (10 stikerdən 8-i aktiv) |
| `N7-H-IndexOogstReport.png` | Yığım icmalı hesabatı: Elstar 2 400 kq |
| `N7-Q10-add-unsorted-dialog.png` | Kod seçicisi (`CodeFilter`), default filtr «Soyuducular», «Dövr filtri» düyməsi |
| `N7-Q10-uitvoer.png` | Çıxış qaimələri siyahısı (boş) |
| `N7-Q10-salesorders.png` | Satış sifarişləri siyahısı (boş) |
| `N7-Q10-delivery-note-0.png` | Mövcud giriş qaiməsi (14.08, Tack Fruit, 0 kq) |
| `N7-GAP-Q5-purchaseOrders.png` | Alış sifarişləri siyahısı (boş) |
| `N7-Q5-activities.png` | Fəaliyyət kataloqu («Plukken») |
| `N7-Q5-group.png` | Qrup vaxt qeydiyyatı siyahısı |

**Sübut faylları:**
- `N7-old-doc4-redownload.xlsx` — keçmiş tarixli qeyddən **əvvəl** yaradılmış maliyyə hesabatı: Affirm 1.75.
- `N7-new-doc5.xlsx` — **sonra** yaradılmış hesabat: 29 208.25. Birlikdə göstərirlər ki, rəqəm canlı hesablanır, köhnə fayl isə donmuş qalır (Sual 4 və 6).
- `N7-GAP-Q1-fiscal-report-2026.pdf` — «Teelt: Fiscaal Rapport»: sistemdə il parametri ilə işləyən yeganə hesabat. Xərc yoxdur, bağın yaşı var (Sual 1).

## Ən vacib 5 nəticə

1. **Agromanager-də sezon yoxdur.** «İl» sənəd nömrəsinin prefiksi, filtrin default dəyəri və fiskal hesabatın parametridir. Mühasibat Exact Online-dadır, kq başına maya hesablanmır. Sezon dizaynı üçün nümunə deyil.
2. **Backlog-dakı «Business Central prinsipi» istinadı səhvdir.** BC gec xərci köhnə obyektə yazır, yalnız yazılış tarixini keçirir.
3. **«Yığım bitəndə sezon bağlansın» qaydası praktikaya ziddir.** Yığımdan sonrakı xərclər yığılan məhsula aiddir.
4. **Ortaq xərc məhsullar arasında çəki ilə yox, hektarla bölünməlidir.** Çəki payını dəstəkləyən heç bir metodologiya yoxdur.
5. **Yığım↔satış:** Agromanager fiziki qaiməni koda bağlayır, fakturanı yox. Maya problemi sərt bağla yox, **uzlaşma** ilə (GlobalG.A.P. mass balance) həll olunur.
6. **Pis məhsul ilində maya süni şişir** — hətta yığım faktları tam olsa belə. IAS 2.13 sabit xərci «normal güc»lə yükləməyi deyir, Cornell hektar üzrə analiz tövsiyə edir.
7. **Yığımdan sonrakı xərclər** növbəti sezona yox, həmin sezonun ayrıca «yığımdan sonra» hissəsinə aiddir (Trimble Farm Works, IAS 2).

## Özünüyoxlama

Birinci versiyadan sonra 5 boşluq tapıldı və bağlandı. Ən vacibi: Q10-da «yığımsız satış mümkün deyil» iddiası **düzəldildi** — Agromanager-də faktura sərbəst sətirlə yığımsız yazılır (canlı test). Tam siyahı hesabatın sonundakı **«Yoxlama auditi»** bölməsindədir.

Açıq qalan 3 şey (səbəbləri ilə):
- Q5-də saatların hektarla bölünməsi canlı sınanmadı: tenant-da ikinci becərmə yoxdur. Mənbə videodur.
- Q2-də son tarix qoyulduqdan **sonrakı** davranış canlı sınanmadı: yeganə becərməni dəyişərdi. Dialoq açılıb ləğv edildi.
- Granular və Agrivi help-center-ləri girişlə bağlıdır — TAPILMADI.

## Test datası və qalıq

Bütün test qeydləri `AZ-N7-` prefiksi ilə yaradılıb və silinib. Agromanager bəzi obyektləri soft-delete edir: hesabat faylları və qaralama faktura siyahıdan getsə də, birbaşa ID ilə hələ açılır. Tam siyahı hesabatın «Təmizlik» bölməsindədir.
