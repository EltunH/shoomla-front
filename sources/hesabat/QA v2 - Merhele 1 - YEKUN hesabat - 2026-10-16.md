# QA v2 · Mərhələ 1 · YEKUN hesabat (16.10.2026)
Detal və sübutlar: `hesabat/QA v2 - Merhele 1 - hesabat -gedis- - 2026-10-15.md` (hissə 1a–1g). Bu mərhələdə kod dəyişmədi — yalnız test. Hər test sessiyasından sonra data bayt-dəqiq bərpa olundu (339 364 bayt, audit 1219, localStorage açarları 3/3).

## 0. Reqressiya nəticəsi (Checklist)
İcra olundu: #1–#28 (#13 a/b/c), #145–#146 (davamiyyət qapısı), #153 (RBAC), #187 (rəqəm), #192, #195, #196, #199, #200, R-52/R-53/R-54/R-55/R-61/R-62.
- **Keçmədi (reqressiya):** #9 (ümumi ödəniş min-tarixi; hədəfli «Ödəniş al» yoxdur) · #153 (bağ əhatəsi) · R-62 (Damla istisnası) · #187 (rəqəm sahələri).
- **Qismən:** #19 (erkən-tarix bloku yoxlanmadı), #20 (tarixi qeyddə qalma), #26/#27 (mətn köhnəlib — sual), R-61 (izahat).
- **Qalanlar:** PASS.

## 1. Buglar — ciddiliyə görə, həll yolu ilə

| № | Yer | Problem | Həll yolu | Əminlik |
|---|---|---|---|---|
| B1 | Sahə işləri · Tara sayımı (Operator) | Operator öz bağ əhatəsindən kənara yazır: forma bütün bağları təklif edir, QA-Bağ operatoru Quba-ya Sİ-081 yazdı | Formalarda bağ siyahısını istifadəçinin `scope`-u ilə süz; saxlamada `farm ∈ scope` sərt yoxlaması (yazı qapısı ilə eyni yerdə) | Əminəm |
| B2 | Kassa → Alacaq → «Ödəniş al» (ümumi) | Ödənmiş köhnə nisyənin tarixi min-tarix olur → ödəniş borcdan əvvəlki tarixlə yazılır | Gəlir sətrinə də `_debtAlloc[id]!=='full'` şərti (~8628) | Əminəm |
| B3 | Nisyə qeydi pəncərəsi | Hədəfli «Ödəniş al» düyməsi yoxdur, izah mətni isə onu göstərir | Pəncərəyə `openPay(recId)` düyməsi; ya da mətni düzəlt | Əminəm |
| B4 | «+ Yeni əkmə», «Yeni iş qeydi» | Forma aktiv bağı yox, Quba-nı açır; sonrakı açılışda kvartal «f1k1» (xam id) başqa bağdan qalır | Açılışda `farm = activeFarm`, kvartal həmin bağın ilk kvartalı; «Bütün bağlar»da seçim məcburi | Əminəm |
| B5 | Tamamla · Suvarma | Damla kvartalında «SUVARMA XƏBƏRDARLIĞI» çıxır — istisna sətir-ortası `//` şərhində qalıb (~13874) | Damla yoxlamasını şərhdən ayrı sətrə çıxar | Əminəm |
| B6 | Maya → Xərc-izahat | Çox-sortlu iş qeydi izahatda çəki ilə (34/66%), maya cədvəlində ağac sayı ilə (6/94%) bölünür → izahat ≠ cədvəl | İzahat da `splitBySorts` istifadə etsin (tək mənbə) | Rəqəm: Əminəm; səbəb: Ehtimal |
| B7 | Reyestr (telefon) | Cədvəllər `overflow-x:hidden` içindədir — Status/Redaktə/Sil düymələri ekrandan kənarda, əlçatmaz | Scroll-wrapper (`overflow-x:auto`) və ya mobil kart görünüşü (Sahə işləri cədvəli kimi) | Əminəm (prototipdə) |
| B8 | Baxır rejimi (Toplu qiymət, Tara sayımı) | Yazı rədd olunur, audit düzgündür, amma ekranda «Yadda saxlanıldı» çıxır, pəncərə bağlanır | Rədd zamanı ayrıca qırmızı toast; baxır modulunda yazı düymələrini gizlət (Göllər kimi) | Əminəm |
| B9 | Rəqəm sahələri | PHI «abc» və göl həcmi «abc» səssiz boş saxlanır; göl səviyyəsi «−5%» → 0% (yalançı «+9 600 m³ giriş» siqnalı yaradır) | `_pnum` + NaN/mənfi → qırmızı xəta, saxlanmasın (#187) | Əminəm |
| B10 | Əkmə detalı | Golden üçün «Cərgələr —» və «Cavan», halbuki 3–5 cərgədə və kvartal məhsuldardır | `rowRanges` üçüncü elementli formatı göstərişdə nəzərə al | Görüntü: Əminəm |

## 2. Risklər
| № | Problem | Təklif |
|---|---|---|
| R1 | Audit jurnalı DOM 2 533 (> 1 500), Məsrəf tabı 2 441 | Səhifə 100 → 50; Məsrəf siyahısını səhifələ |
| R2 | Başqa bağın işçiləri iş qeydi seçimində; «Tapşırıq verən» siyahısı formadan formaya fərqlidir | Bütün işçi seçimlərini `userStaff.farm` ilə süz |
| R3 | Dərmanlama Tamamla-da default sərf ən köhnə material olur (boru); tövsiyədən gələn işdə preparat prefill edilmir | Tövsiyənin `mats`-ını prefill et; dg qrupunda yalnız «Gübrə-dərman» kateqoriyası |
| R4 | Göl qalığı eyni gündə suvarmanı ikinci dəfə çıxır; itki tutumu aşan cəmdən hesablanır | Hərəkətləri `when` vaxtı ilə sırala; qalığı tutumla kəs |
| R5 | `userFuelMoves`-da dd.mm.yyyy tarixlər (Sİ-inteqrasiyası, YN-012) | Avto-YN yazılışını ISO-ya çevir (#195) |
| R6 | ~25 yerdə `sc-for` daxilində dinamik `data-lucide` (#192 dərsi) | Caret-ləri mətn simvoluna (▸/▾) çevir |
| R7 | Telefon önizləməsində başlıq daşır (469 > 403) | `mobil/` faylında yoxla; lazımsa toggle-ı gizlət |
| R8 | Keçmiş tarixli iş qeydi (3 gündən köhnə) davamiyyət qapısından keçir, haqq borcu yaranır | Qəsdəndirsə sənədləşdir; deyilsə köhnə tarixdə amber + səbəb |

## 3. Nit-lər
Boz düyməyə klikdə izah yoxdur (Gəlir/Məsrəf/Sərmayə) · Tamamla toast-ları səbəbi səhv deyir (boş sərf → «anbar qalığından çox olmasın», sortsuz yığım → «faktiki kəmiyyəti yazın») · Veriləcəklər başlığı «bütün bağlar» deyir, cəm isə bağa görədir · davamiyyət «say» sahəsi number deyil · nisyə pəncərəsi ödənişdən sonra köhnə qalığı göstərir · köçürmə rejimində itki mətni · audit sətirləri dəyişən sahəni yazmır (material redaktəsi, kilid həvaləsi) · keçmiş son tarixli tövsiyə qəbul olunur · import «Növ: XYZ», «Telefon: abc» qəbul edir · «Məni xatırla» heç nəyə bağlı deyil · alışda tərəf adı «Təchizatçı» (placeholder) yazılır.

## 4. Təmiz sahələr (PASS)
Login · 9 Maliyyə tabı · gəlir nağd/nisyə · məsrəf overdraft · sərmayə · kassa köçürmə · R-01 tam bərabər sərhəd · alış + alış ləğvi zənciri · sayım · kvartal sehrbazı · əkmə (gələcək, dolu, boş cərgə) · iş planı · davamiyyət qapısı · Tamamla (fakt həddi, materiallı/materialsız, norma median, doza ±20%, tövsiyəsiz səbəb) · PHI yığım və sahəyə çıxış (əl/maşın) · fertiqasiya · yığım sort bölgüsü · Reyestr CRUD/deaktiv/dublikat/import · maaş + dublikat · audit detalı · K1 validator · ixrac · axtarış + tərs aralıq · texnika baxımı · kassa icazəsi · dövr kilidi + həvalə · ad dəyişikliyi · ağac köçürmə · Aqronom dövrü · göndərmə sonlandır · sezon bağlama qapıları · rollar (Aqronom, Mühasib, deaktiv hesab) · JS xətası bütün run boyu 0.

## 5. Ekranların DOM ölçüsü
İdarə paneli 479–511 · Bağlar 345–622 · Əkmələr 284–415 · Sahə işləri 294–826 · Materiallar 473–746 · Maliyyə/Gəlir 1 080–1 098 · **Məsrəf 2 441** · Maya 906–1 398 · Aqronomluq 216–416 · Göllər 211–421 · Texnika 256–295 · Reyestr 298–487 · Xəbərdarlıqlar 517–734 · **Audit 2 533**.

## 6. Sənə suallar (cavabına görə bəzi bəndlər bug ya qəsdən sayılacaq)
1. Giriş ekranı «11 modul / 2 bağ» — nav-da 12 modul, sistemdə 4 bağ var. Mətn yenilənsin?
2. #26 / #27: Operatorda Maliyyə + Göllər, Aqronomda qlobal axtarış görünür (matrisə uyğun). Checklist mətni yenilənsin? (Göllər-matris sualını geri götürdüm — matrisdə var.)
3. Audit ekranı 1226 ↔ yaddaşda 1220 — fərq sistem sətirlərindəndir, qəbul?
4. Alacaq sətrində «son ödəniş» etiketi ləğv olunmuş ödənişi / nisyə tarixini göstərir — etiket dəyişsin?
5. 3 gündən köhnə tarixli iş qeydi davamiyyətsiz yazılır (R8) — qəsdən «köhnə qeyd» davranışıdır?
6. Aylıq maaş borcu ödəniş günü keçəndə «Verəcəyik — bu gün»də və Xəbərdarlıqda görünmür — görünməlidir?
7. «Sahəyə çıxış» və «suvarma gözləməsi» yalnız Tamamla-da var, Xəbərdarlıqda siqnal kimi yox (PHI var) — siqnal lazımdır?
8. Köçürülən ağaclar yeni kvartalda «cavan» sayılır — doğrudur?
9. Sort «yığım bitdi» işarəliykən yeni yığım xəbərdarlıqsız yazılır — amber lazımdır?
10. Günəmuzd kateqoriyaları bütün bağlarda ortaqdır (Faza 2 «bağa məxsus» deyirdi) — qəsdən?
11. Göndərmələr tabında başlıq düyməsi «Yeni gəlir» — qəsdən?
12. Real datada test qalıqları var (Quba-da «QA-Göl», QA-Nərmin; axtarışda «Parsinka — sahədə işlək 201 152 ədəd») — təmizlənsin?

## 7. Fix mərhələsi üçün təklif olunan sıra
1. B1 (bağ əhatəsi) → B2, B3 (ödəniş) → B4 (yanlış bağ) → B5 → B9 → B6 → B8 → B7 → B10, sonra risklər.
2. Hər fix-dən sonra: həmin bəndin klik turu + Checklist-in əlaqəli bəndləri + audit sayı + bərpa.
3. Checklist-ə yeni sətirlər (#203+): bağ əhatəsi formada (B1) · Damla istisnası (B5) · izahat = cədvəl çox-sortda (B6) · baxır rədd toast-ı (B8) · rəqəm NaN/mənfi (B9) · mobil cədvəl wrapper (B7).

## 8. Mərhələ 2 (Dizayner) üçün giriş şərti
Test datası hər dəfə silindi; real data əvvəlki kimidir. Mərhələ 2 üçün ekranlarda məlumat Quba-dadır (real), QA-Bağ-da 1 kvartal, 3 əkmə, 2 işçi var.

**Layihə tamamlanmış sayılmır** — Göllər və Aqronom «tam forma» meyarları hələ razılaşdırılmayıb (★ tamamlanma şərti).
