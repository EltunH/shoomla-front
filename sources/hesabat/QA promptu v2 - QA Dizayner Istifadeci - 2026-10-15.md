# AQRESİV QA v2 — 3 MƏRHƏLƏ: QA · DİZAYNER · İSTİFADƏÇİ (Claude Design üçün prompt)

> 15.10.2026 vəziyyəti. `uploads/QA promptu - Claude Design (2 mərhələ).md` (iyul–avqust) və `uploads/QA MASTER promptu - tam yoxlama (2026-08-16).md` sənədlərini ƏVƏZ EDİR.
> Bu faylı bütöv şəkildə ver. Üç mərhələ var, **sıra pozulmur**. Hər mərhələnin sonunda dayan, hesabatı ver, təsdiq gözlə.

---

# 0.0. ƏVVƏLCƏ WIKI-NI OXU (məcburi)

| Sıra | Fayl | Niyə |
|---|---|---|
| 0 | `CLAUDE.md` (layihə kökü) | Layihə qaydaları: mobil-birinci, test intizamı, persistUser, performans. **Hər şeydən üstündür** |
| 1 | `wiki/index.md` | Status bannerləri — son vəziyyət (13.10, 11.10, 08.10 …) |
| 2 | `wiki/Product Overview.md` | Modullar, rollar, dizayn sistemi |
| 3 | `wiki/Backend Handoff.md` | **Qayda kataloqu R-01…R-61** (+ R-05a, R-07a–f, R-41a) + §1b/§1c sahə əlavələri. Ən vacib fayl |
| 4 | `wiki/Regression Checklist.md` | **#1–#202** hazır yoxlama (bəzi nömrələr boşdur/köhnəlib — faylda işarələnib) |
| 5 | `wiki/Decisions.md` | Qəsdən verilmiş qərarlar və rədd edilmiş fikirlər |
| 6 | `wiki/Backlog.md` | «▶ NÖVBƏTİ SESSİYA» + «Kiçik məhdudiyyətlər (qəsdən)» + ★ Tamamlanma şərtləri |
| 7 | `wiki/log.md` | Son 3 həftə (15.10-dan geriyə 24.09-a qədər) |
| 8 | `wiki/concepts/` · `wiki/modules/` | Modula toxunanda: Sezon, PHI, Tara, Göndərmə, Water Management, Aqronomluq, Registry … |

## Üç qayda hər şeydən üstündür

**1. Mövcud reqressiya siyahısını ƏVVƏLCƏ qaçır.** Checklist #1–#202. Keçmiş sayılan yoxlama indi keçmirsə — **REQRESSİYA**, ən yüksək prioritet. «Kod dəyişməyib, keçmiş sayıram» qəbul olunmur: 16.08-dən sonra kod geniş dəyişib (aşağıda 0.2). Hesabatda ikisini ayır:
- «Mövcud siyahı: N icra olundu · M keçdi · K keçmədi · L icra olunmadı (səbəb)»
- «Siyahıdan kənar yeni tapıntılar»

**2. Qaydalarda wiki üstündür.** Burada qaydalar sadə dillədir; kanonik mətn `Backend Handoff.md` §2. Ziddiyyət görsən wiki-yə tabe ol və ziddiyyəti ayrıca `sual` kimi yaz.

**3. Sənədləşmiş məhdudiyyəti bug kimi yazma.** `Backlog.md` «Kiçik məhdudiyyətlər» və `Decisions.md` qərarları (alışda redaktə yoxdur, gündəlik qeydlər dəyişməzdir, «Fərq» sütunu çıxıb, sahibkar çıxışı kartı ləğv olunub, sezon zolağı UI-ı rədd olunub, «Daimi briqada» çıxıb, Kanal = Yerli/İxrac …). Belə halda `sual` yaz və qərara istinad et.

## 0.2. 16.08-dən sonra əlavə olunan kod (MASTER promptunda YOXDUR)

| Nə | Nə vaxt | Checklist |
|---|---|---|
| Debug qoşqusu silindi, maya tabı səhifələndi (DOM donması) | 21.09 | #164–165 |
| **Sezon modeli** (bağlama/açma, hektar açarı, cavan kvartal, yığımsız sezon → Ziyan, sort yığım pəncərəsi) | 22–23.09 | #168–176 |
| **Alış lotu**, əkilməyən sortun satışı, sərbəst qalıq | 23–24.09 | #177–180 |
| **Bağ-bağ reyestr Faza 2** (tərəf, tara növü, material, sort, əməliyyat, işçi kat., maliyyə kat., kanal, məhsul — bağa məxsus; vahid ortaq) + miqrasiya | 24–25.09 | #181–186 |
| Rəqəm parseri `_pnum`, anbar dəyəri invariantı | 25.09 | #187–189 |
| PHI düzəlişi, tara bağ-bağ yaş + «qayıtmır» siqnalı | 26.09 | #190–192 |
| **Kassa icazəsi** (şəxs × bağ × verir/qəbul) · **dövr kilidi həvaləsi** (R-54) · **ad dəyişikliyi xəritəsi / ID istinadı** (R-55) | 30.09 | yoxdur |
| **Kvartal arxivi** · tara ilkin qalıq + amortizasiya · göndərməni bağlamaq · **Göndərmələr tabı** · material kateqoriyası kataloqdan | 01.10 | yoxdur |
| **Göllər v1** (göl kartı, doldurma/səviyyə, itki, kvartal üzrə su, hədd) · suvarma tək qapı = Sahə işləri | 02.10 | yoxdur |
| **Aqronom v1 A1–A8** (strukturlu tövsiyə, AQ-№, iş qeydinə ID ilə, avto icra, gecikmə, plan↔fakt) · günəmuzd kişi/qadın qiyməti | 06.10 | #193–198 (persist dərsləri) |
| Günəmuzd ödəniş qrafiki · Kassa «Bu gün» (Verəcəyik/Alacağıq) · Texnika Özügedən/Aqreqat tabları · **ağac köçürmə** (ziyan deyil) | 07.10 | #199–202 |
| **İş qrupları** (Adi / Suvarma / Dərman-gübrə) · fertiqasiya = Suvarma + material · **bir qeyd — bir neçə sort** (R-61) · **PHI + sahəyə çıxış (əl/maşın) + suvarma gözləməsi** | 08.10 | yoxdur |
| Aylıq maaşlının **ödəniş günləri** (1–31, ≤7 günlük aralıq) | 11.10 | yoxdur (klik tur 14.10: 8/9) |

**Nəticə:** 30.09-dan sonrakı işin checklist örtüyü yoxdur. Mərhələ 1-in B–J bölmələri məhz bunu örtür; hər keçən ssenarini Checklist üçün yeni sətir təklifi kimi yaz (#203-dən).

---

# 0.3. TƏHLÜKƏSİZLİK VƏ TEST İNTİZAMI (CLAUDE.md-dən — dəyişdirilmir)

1. **Snapshot yaddaşa YAZILMIR.** `agriUserData.v1`-in surətini JS dəyişənində (və ya `sessionStorage`-da) saxla. **localStorage-a əlavə yedək açarı yazma** — 25.09-da 19 köhnə nüsxə yaddaşı ~5,2 MB-a doldurdu və yazılar səssiz alınmadı. Snapshot açarı yaradılıbsa, bərpadan sonra DƏRHAL silinir.
2. **Bərpa bayt-dəqiq** olmalı (uzunluq + hash ilə təsdiqlə). **Bərpadan sonra səhifə DƏRHAL reload** — 30.09-da köhnə səhifənin yaddaşı növbəti yazıda test datasını geri yazdı.
3. **Başqalarının açarlarına toxunma:** `shoomlaDemo.v1` (marketinq demo), köhnə QA yedəkləri, sahibin `__snap…` açarları. Silmək lazımdırsa — sahibə sual.
4. **Real dataya yazma.** Test işini yeni bağda (`QA-Bağ`) apar; Quba, Şamaxı, Test bağına yalnız oxu. Hər yaratdığın qeydin adında `QA-` prefiksi.
5. **Audit sayı:** hər yazı əməliyyatından sonra `userAudit` sayı **+1** artmalıdır, azalmamalıdır (22.09: 726 sətir bir yazıda silinib). Azalma = ən ciddi `bug`.
6. **Testdən əvvəl iframe yenilənir** — köhnə kod yoxlanmasın.
7. `window.onerror` + `console.error` bütün run boyu toplanır. **Keçid meyarı: 0 xəta.**
8. Hər böyük addımdan sonra **reload** → yazdığın qaldımı? (ən çox təkrarlanan bug sinfi).
9. **Klik turu düymənin REAL yerindən** (#197): state ilə ekran açmaq olmaz; sahibin gedəcəyi yolla get.
10. Dağıdıcı testlərdən əvvəl ikinci snapshot (yenə yaddaşa yazmadan).

## 0.4. Hesabat qaydaları

- Dil Azərbaycanca; kod/açar adları ingiliscə. **Emoji və simvol yoxdur.** Ciddilik sözlə: `bug` · `risk` · `nit` · `sual` · `təklif`.
- Hər tapıntı:
```
[bug|risk|nit|sual] · <modul> · <başlıq>
Addımlar: 1) … 2) … 3) …
Gözlənilən: … (qayda: R-xx / Checklist #xx / Decisions tarix)
Faktiki: …
Təsir: məlumat itkisi / yanlış rəqəm / bloklanma / kosmetik
Sübut: konsol xətası, skrinşot, açar adı, rəqəm
Əminlik: Əminəm / Ehtimal / Təxmin edirəm — və SƏBƏBİ
```
- **Uydurma yoxdur.** Ölçmədiyini «ölçdüm» demə; təkrar-istehsal etmədiyini `bug` yazma («təkrarlana bilmədi»).
- **Öz səhvini app-ın bug-u kimi yazma.** Bu layihədə «FAIL»-ların çoxu test skriptinin səhvi olub (regex pəncərəsi, köhnə iframe, state ilə açılan ekran). Hər FAIL-da özündən soruş: «səhv istifadə etdimmi?»
- **Tapıntı çıxmayan sahəni də yaz.** Sükut = «yoxlanmadı».

---

# MƏRHƏLƏ 1 — QA: SIFIRDAN QURULUŞ VƏ MƏNTİQ

> Məqsəd: yeni bağı sıfırdan qurub bütün əməliyyatları və variantları icra etmək; məntiq xətası və bug tapmaq. **Dizayn barədə fikir bildirmə** (Mərhələ 2-yə saxla).

Hər addımda **həm düzgün, həm səhv** giriş sına. Hər addımı **masaüstündə və ≤480px telefonda** et (mobil-birinci məcburidir).

### A. Bağ və konfiqurasiya
1. Yeni bağ (`QA-Bağ`) → lisenziya limiti (R-50/R-51) — limit dolubsa nə olur? Boş bağın onboarding ekranı.
2. Tənzimləmələr: başlanğıc nöqtəsi, cərgə arası, səviyyə adları (**sərbəst mətn**), doza/norma kənarlaşma hədləri, icarə xəbərdarlıq günü, tara qayıtma günü, lot xəbərdarlıq günü, dövr kilidi (`cfgLockDate`), ödəniş dövrü (`cfgPay*`).
3. Hər konfiqdən sonra reload → qaldı? Konfiq köhnə qeydləri dəyişmir (yalnız yeni default).
4. «Brauzer yaddaşı» kartı — ölçü düzgün göstərilirmi (sınaq üçün heç nə silmə).

### B. Reyestr (bağ-bağ kataloqlar — Faza 2)
Müştəri · Təchizatçı · Məhsul · Sort · Vahid (ortaq) · Material (+ kateqoriya kataloqdan) · İşçi kateqoriyası · İşçi · Göl · Maliyyə kateqoriyası · Əməliyyat növü (+ **qrup**) · Kanal · Tara növü · Texnika · İstifadəçi və Rol · Kassa icazələri.

Hər kataloqda:
- Əlavə → formada dərhal seçilir? Başqa bağda **görünmür**? (#181–182)
- Ad dəyiş → köhnə qeydlər köhnə adla qalır, hesabat bir sətirdə birləşir (R-55, Task 11)
- Deaktiv → yeni seçimlərdən çıxır, köhnədə qalır
- Silmə → təsdiq; istifadədəki qeyd üçün xəbərdarlıq; baza/sistem qeydi bloklanır
- Dublikat ad → qoruma
- «Bütün bağlar» rejimində → yalnız baxış izah sətri
- **İmport** (CSV + paste): başlıq avto-map, təkrar ad, rəqəm xətası, naməlum məhsul (#162); **İxrac**

Xüsusi hallar:
- İşçi kateqoriyası: kişi və qadın qiyməti; günəmuzd **ödəniş qrafiki**.
- İşçi: aylıq maaşlı · günəmuzd · saatlıq sürücü. Aylıq maaşlıda **«Ödəniş günləri»**: `5` · `1-8` · `25-31` OK; `1-9` (>7 gün) · `8-3` (tərs) · `0` · `32` · `abc5` · `156-965` → xəta + «Əlavə et» passiv.
- Material: adi · dozalı preparat (doza + **PHI gün + sahəyə çıxış əl gün (`reiH`) + maşınla gün (`reiM`) + suvarma gözləməsi saat (`wash`)**) · minimum qalıqlı.
- Əməliyyat növü: vahidli · müşahidə (vahidsiz) · material tələb edən · əl norması · qrup: Adi / Suvarma / Dərman-gübrə (dərman-gübrədə material həmişə məcburi).
- Rəqəm sahələrinə `126 708,50` · `1.234,50` · `1,234.50` · `12,5` · `1 200 ₼` · `abc` yaz (#187 — anlaşılmayan dəyər 0 deyil, xəta).

### C. Torpaq quruluşu
1. Kvartal sehrbazı — 4 addım: fərqli uzunluqlu cərgə qrupları · seksiyalı/seksiyasız · seksiya boşluğu 0 və >0 · icarəli/mülkiyyət · başlanğıc nöqtəsi boş → blok · material addımı tam keç / «Materialsız keç» / normaları geri qaytar · suvarma tipi (Damla / yağış tipli).
2. Sərhəd: uzunluq ağaca sığmır → blok + izah; seksiya cəmi ≠ ən uzun cərgə → xəbərdarlıq.
3. Redaktə: əkmə varkən cərgə sayını azalt → təsir modalı; məhsulu dəyiş → blok.
4. **Kvartal arxivi**: qeydli kvartal → arxiv + səbəb; geri yalnız Sahib; hesabatda qalır. Qeydsiz kvartal → sil (neçə əkmə/iş silinəcəyi deyilir).

### D. Əkmələr
- Retro (anbara toxunmur) · yeni (ting anbardan) · çox-intervallı cərgə (1-9, 11-19, tək) · seksiya-hədəfli → avto bölünmə · eyni seqment+sort təkrar → blok (seqment konflikti — sərt) · cərgədə çoxsortluluq · əl override · gələcək tarix → blok.
- **İtki**: tək cərgə · aralıq · cərgəsiz; canlıdan çox → blok. **Replant**: boş yer limiti, ikiqat doldurma, dolduran əkmə silinəndə itki açılır.
- **Ağac köçürmə** (Task 6): ziyan deyil (#200), maya köçmür; qəbul edən kvartalda canlı say artır; hər yerdə **görünən say = canlı say** (#199).
- **Cavan kvartal**: məhsuldarlıq ili avto (əkmə ili + N−1), əl dəyişmə persist (#173).

### E. Anbar və materiallar
- Alış: nağd · köçürmə · nisyə · köhnə qeyd; nisyə ödəniş tarixi boş / keçmiş (blok) / gələcək.
- Kassa çatmır → nağd alış **blok** (R-01); **tam bərabər** sərhəd halı.
- Fərqli qiymətli 2-ci partiya ayrı qalır · qiymətsiz alış → toplu qiymət.
- Sayım: fərqsiz · əskik · artıq; səbəb məcburi; pula toxunmur.
- Bağlararası transfer: qismən, FIFO, qiymət daşınır, borc yaranır, kassalar dəyişmir (#28 parsinka nümunəsi).
- Alış ləğvi → kassa/borc/anbar geri; sərf olunmuş partiya → blok.
- **Anbar dəyəri invariantı** (#189) — hər partiya üçün əl ilə hesabla.
- Minimum qalıq → Xəbərdarlıq.

### F. Sahə işləri
- Səhər planı: tək / çox kvartal (ardıcıl sənəd №, haqq qəpik-dəqiq bölünür R-05/R-11).
- **Bir qeyd — bir neçə sort** (R-61): əmək və material canlı ağac sayı ilə bölünür, payların cəmi = ilkin (qəpik-dəqiq).
- Sort həmin cərgədə yoxdursa → blok. Briqada kişi/qadın → qiymət avto; əl düzəlişi qalır.
- Aylıq işçilər adbaad; sürücü ikiqat seçilmir; traktor + aqreqat (aqreqat tək → blok).
- **Davamiyyət**: gündəlik, boş gün, keçmiş günə yazı (təsdiq), davamiyyətdən çox işçi → blok.
- **Tamamla**: fakt · sərf (partiya, qalıqdan çox → blok) · materialsız + səbəb · norma (median, səbəb) · doza (işçi məhlulu ilə/onsuz) · motor-saat · yanacaq · haqq (verildi / veriləcək / bağ salınması → sərmayə) · cərgə faktı > hədəf → saxlanmır (#196) · «Bütün kvartal · N cərgə» düyməsi.
- **Suvarma**: Tamamlamada su bloku (göl seçimi, həcm); **fertiqasiya** = Suvarma + «suya material qatılıb» → çən sahələri gizli, doza L/ha.
- **PHI və gözləmələr** (08.10 — canlı yoxlanmayıb, ÖNCƏLİK):
  a) yağış tipli kvartalda dərmandan sonra eyni gün Suvarma Tamamla → «SUVARMA XƏBƏRDARLIĞI» + səbəb məcburi;
  b) texnika seçilmiş iş dərmandan sonra → «maşınla işlər» müddəti (`reiM`); texnikasız → «əl işləri» (`reiH`);
  c) PHI pəncərəsində yığım → amber + səbəb.
- Yığım: sort bölgüsü məcburi, cəm = fakt; ən erkən əkmədən əvvəl → blok; **sort yığım pəncərəsindən kənar** → amber (#174).
- Müşahidə işi: kəmiyyətsiz, nəticə məcburi. «Davam et» → prefill, mənbə dəyişmir. Ləğv → səbəb, təsirlər geri.
- **Bağlı sezona gec qeyd** → amber + qeyd məcburi (#170). **Dövr kilidi** tarixinə düşən yazı → sərt blok (R-52).

### G. Maliyyə (bütün tablar)
- **Gəlir**: nağd · nisyə (tarix məcburi) · retro · beh · xidmət/digər; Kanal Yerli/İxrac; yığımdan çox satış → amber (D4 məxrəc xəbərdarlığı).
- **Lotlar**: yığımdan lot · **alış lotu** (#177) · əkilməyən sortun satışı (#178) · əkilən sort + açıq alış lotu «Öz yığımı / Lotdan» (#179) · sərbəst qalıq (#180) · başqa bağın lotu → blok (#175).
- **Göndərmələr**: Açıq/Sonlandırılmış/Hamısı + sezon filtri, xatırlatma günü, sonlandır (yalnız Sahib), bağlı göndərməyə xərc → blok (kodda yoxlanıb, **canlı yoxla**).
- **Məsrəf**: hədəf 3 səviyyə; sort/cərgə hədəfi; uyğunsuz sort → blok; lot bağlama.
- **Sərmayə**; **Kassa**: köçürmə (hər iki istiqamət, yalnız sistem istifadəçisi) · mədaxil · məxaric (səbəb) · sahibkar çıxışı · **«Bu gün» bölməsi** (Verəcəyik / Alacağıq) · **kassa icazəsi**: icazəsiz şəxs verə/qəbul edə bilmirmi.
- Hər pul çıxışında: kassa çatmır → blok; iki şəxs məcburi (R-26).
- **Ödənişlər**: hədəfli · ümumi · qismən · artıq (avans) · ləğv → borc açılır; ödənişli qeydi birbaşa ləğv → blok.
- **Maaş hesabla**: tam · qismən · veriləcək · təkrar ay → dublikat qoruması · ödəniş günləri siqnala düşürmü.
- **Maya**: sort seçilməyəndə orta maya yoxdur; izahat footing (#191); hektar açarı əl yoxlaması (#171); cavan kvartal xərci sort mayasına girmir.
- **Sezonlar**: bağla (yalnız Sahib, son < başlanğıc və gələcək → sərt blok) · yenidən aç · yığımsız sezon → avto Ziyan, açanda silinir · bir məhsulun bağlanması digərinə toxunmur (#168–172).
- **Ziyan**: ağac itkisi avto; köçürmə düşmür; material ziyanı real anbar əməliyyatı; mayaya və mənfəətə girmir.

### H. Digər modullar
- **Göllər v1** (★ tamamlanma şərti): göl kartı · doldurma · səviyyə · itki · kvartal üzrə su (Sahə işlərindən) · hədd xəbərdarlığı · arxiv. Qeyd: «tam forma» hələ razılaşdırılmayıb — boşluqları `sual` kimi yaz, `bug` kimi yox.
- **Aqronomluq v1** (★ tamamlanma şərti): strukturlu tövsiyə (hədəf, sort(lar), preparat+doza, üsul, son tarix) → AQ-№ → «İş qeydinə çevir» (bir sətir + sorts) → avto «icra olunub» → gecikmə → plan↔fakt → nəticə/təkrar; tövsiyəsiz dərmanlama + PHI səbəbi.
- **Texnika**: Özügedən / Aqreqat tabları, motor-saat sayğacı, baxım həddi, saatlıq sürücü borcu (#112).
- **Tara**: bağ-bağ növ · ilkin qalıq + amortizasiya · bütün qəbz növləri · sayım · depozit · satışla çıxış · bağlararası köçürmə (netto, #185) · «qayıtmır» siqnalı · gün sayı.
- **Xəbərdarlıqlar**: hər siqnalı ayrıca tetiklə — gecikmiş borc · **bu gün ödəniş günü** · norma altı (dövr çipləri) · tarixi keçmiş plan · PHI · sahəyə çıxış · suvarma gözləməsi · doza kənarı · texnika baxımı · icarə · sortsuz cərgə · natamam maya · min qalıq · tara qayıtmır · təsdiq gözləyən davamiyyət · göl həddi · aqronom gecikməsi · lot/göndərmə xatırlatması. Klik → düzgün yerə aparır?
- **Audit**: hər yazı +1 sətir; sahə-sahə fərq; sessiya hadisələri; səhifələnir (donmur).
- **Axtarış**: kvartal · əkmə · material · sənəd № · tərəf · AQ-№; tərs tarix aralığı → «Aralıq tərsdir».
- **İxrac**: hər hesabat CSV; sətir sayı filtrə uyğun.

### I. Rollar və icazələr
- Operator: yalnız icazəli modullar; alış/sayım gizli; Tamamla-da haqq yoxdur.
- Aqronom: nav yalnız Aqronomluq, maliyyə görünmür.
- «Baxır» rejimi: yazı cəhdi → rədd **və** auditə düşür.
- Bağ əhatəsi: kənar bağa keçid yoxdur.
- Deaktiv hesab → giriş blok. Dövr kilidi həvaləsi: yalnız irəli; geri = Sahib + səbəb.
- Arxiv/sezon/göndərmə «yalnız Sahib» qapıları qeyri-Sahib rolu ilə **canlı** (01.10-da yoxlanmayıb).

### J. Performans
- Hər ekranda `document.querySelectorAll('*').length` — hədəf ≤ ~1 500. Aşan ekranı `risk` kimi yaz (21.09: 8 887 element = donma). Böyük siyahılar səhifələnirmi?
- 50+ qeydli siyahıda klaviş → ekran gecikməsi.

## 1.2. VARİANT MATRİSİ (hər siyahı və forma)

| Ölçü | Variantlar |
|---|---|
| Həcm | 0 · 1 · 50+ (səhifələmə, DOM sayı) |
| Rəqəm | 0 · mənfi · onluq (nöqtə/vergül) · mininlik ayırıcı · çox böyük · boş · hərf |
| Mətn | boş · 1 simvol · limit · limitdən çox · xüsusi simvol |
| Tarix | keçmiş · bugün · gələcək · tərs aralıq · **kilidli dövr** · **bağlı sezon** |
| Kassa | kifayət · çatmır · tam bərabər · icazəsiz şəxs |
| Bağ | tək · çox · «Bütün bağlar» |
| Kataloq | aktiv · deaktiv · adı dəyişmiş · başqa bağın eyni adlısı |
| Həyat dövrü | yarat → redaktə → ləğv → (geri al) · arxiv → geri |
| Davamlılıq | hər addımdan sonra reload |
| Ekran | masaüstü · **≤480px** (toxunma ≥44px, üfüqi daşma 0) |
| Rol | Sahib · Operator · Aqronom · «Baxır» |

## 1.3. MƏLUM BUG SİNİFLƏRİ — məqsədli axtar

1. **Saxlanmayan yeni məlumat** — yeni açar 3 yerdə olmalıdır (ilkin vəziyyət, yükləmə validatoru `_A`/`_O`, yazma). Yarat → reload → var? (#193; 06.10-da 5 açar itirdi)
2. **persistUser açarı ƏVƏZ edir** — obyekt/massiv açarlarında spread unudulub? Audit sayı azalırmı? (#194, #198)
3. **Forma doldurulanda çökmə** — hər formanı **tam** doldur.
4. **Saxlanmış status** — status/qalıq/balans törəmə olmalıdır; ləğvdən sonra özü düzəlir?
5. **Qəpik itkisi** — bölgü cəmi = ilkin (çox kvartal, çox sort, hektar, lot çəkisi).
6. **Pul çıxan yolda unudulmuş blok** (R-01).
7. **Ləğv zəncirinin yarımçıqlığı** — kassa, borc, anbar, maya, siqnal, tara, lot.
8. **Deaktiv/başqa bağın qeydinin sızması.**
9. **Düymənin görünməməsi** — yeni tabda «əlavə et» UI-dan işləyir?
10. **Mobil render fərqi** — hər siyahını ≤480px-də aç; cədvəl kart və ya scroll-wrapper.
11. **Dar ekranda grid daşması** (#201) — 2 sütunlu formalar.
12. **Tarix formatı** — yeni yazılan tarix ISO (#195).
13. **Şərti blokda dinamik ikon** (#192) — aç → bağla → başqasını aç.
14. **Sətir-ortası `//` şərhi** runtime xətası — «Bütün bağlar» + 1 bağ × reyestr/materiallar/dashboard açılırmı (#190).
15. **Görünən say ≠ canlı say** (#199).
16. **İzah gizli yerdə** (#202) — «necə hesablanır» klikləmədən görünür?
17. **Boş hal mətnləri** və **statik rəqəm** — hər rəqəm canlı qeyddən.
18. **Modal futer düymələri mobil-də <44px** və xəta mətni futerin arxasında (14.10 tapıntısı — bütün modallarda yoxla).

## 1.4. Mərhələ 1 hesabatı
0. **Reqressiya nəticəsi** (#1–#202): icra / keçdi / keçmədi / icra olunmadı. Keçməyənlər ən yuxarıda.
1. İcra xülasəsi: ekran, ssenari, variant sayı.
2. Tapıntılar — ciddiliyə görə (bug → risk → nit → sual).
3. Təmiz sahələr.
4. JS xətaları jurnalı.
5. DOM ölçüləri cədvəli (ekran → element sayı).
6. Yaradılmış `QA-` data siyahısı + bərpa sübutu (bayt-dəqiq, audit sayı, snapshot açarı qalmadı).
7. **Checklist üçün yeni sətir təklifləri** (#203+).
8. Hansı ekranlarda indi məlumat var (Mərhələ 2-nin giriş şərti).

---

# MƏRHƏLƏ 2 — DİZAYNER: EKRAN-EKRAN UX ANALİZİ

> **Başlama şərti:** Mərhələ 1 bitib, hər ekranda real məlumat var. Boş ekranı qiymətləndirmə — əvvəl doldur.
> Bu mərhələdə funksional bug axtarma (tapsan ayrıca qeyd et).

## 2.1. Hər ekran üçün suallar
1. **İlk 5 saniyə** — bağ sahibi nə başa düşür? Ən vacib rəqəm ilk görünür?
2. **İyerarxiya** — vacib olan ən böyük və yuxarıda? Nə boş yer tutur?
3. **Düymələr** — lazım olanda əlin altında? Primary bir dənə?
4. **Siyahı formatı** — cədvəl yoxsa kart? Sütun sırası? Artıq/çatışmayan sütun?
5. **Forma axını** — sahə sırası real işə uyğun? Xəta mesajı problemi **və həlli** deyir? Xəta görünən yerdə?
6. **Vəziyyətlər** — boş · yüklənmə · xəta · uğur.
7. **Mobil** — briqadir telefonda, sahədə, əlcəkli əllə: ≥44px, üfüqi sürüşmə yox, futer düymələri.
8. **Ardıcıllıq** — status nişanı, göz ikonu, tarix formatı, amber/qırmızı dili hər yerdə eyni?
9. **Dil** — real bağ dili, yoxsa jarqon? İzah lazımdır?

## 2.2. Hər təklif ƏSASLANDIRILIR (ən azı bir mənbə)
**(a) Veb prinsipi** — Nielsen Norman Group, Material Design, Apple HIG, WCAG, forma tədqiqatları; prinsipin adı + niyə tətbiq olunur.
**(b) Agromanager** — yalnız **ekran həlləri** nümunədir, sənəd modeli yox (onlar xidmət satan tərəfdir; bizim istifadəçi müştəridir). Sezon və kq-maya bizdə fərqləndiricidir — orada əks nümunədir. Əvvəlki çıxarışlar: `hesabat/Agromanager çıxarış N7…`, `wiki/Rəqib - Agromanager N8 …`.
**(c) Sahə reallığı** — hansı profilə xidmət edir (2.4-dəki profillər).
Əsaslandıra bilmirsənsə təklifi yazma.

## 2.3. SƏRT MƏHDUDİYYƏTLƏR
1. **MVP sadəliyi** — yeni UI elementi gətirmə; mövcud addımı yüngülləşdir. Yeni element = hansı mövcudu **əvəz edir**.
2. **«detal» sözü qadağandır** → «Ətraflı bax» / «Bax».
3. **Uydurma rəqəm yoxdur** — proqnoz, nümunə, «gözəl görünsün» rəqəmi yox.
4. **Sərt blok yox — amber + məcburi səbəb.** Sərt blok yalnız pul/məntiq bütövlüyündə: R-01 kassa, mənfi qalıq, seqment konflikti, dövr kilidi.
5. **Mobil birinci.**
6. **Kağız-dəftər prinsipi** — gündəlik qeydlər dəyişməz; «redaktə et» təklif etmə.
7. Dizayn sistemi: yaşıl `#16a34a`/`#15803d`, slate, Inter, tabular-nums, lucide, yaratma formaları sağdan açılan panel. Yeni palitra yox. (Brend «Shoomla» kanonikə hələ qoşulmayıb — loqo təklifi vermə.)
8. **Decisions.md-də rədd edilənləri təkrarlama** (sahibkar çıxışı kartı, «Fərq» sütunu, meyvə ikonları, sezon zolağı UI-ı, sürətli təkrar çipləri …). Təkrarlayırsansa — niyə indi fərqlidir.

## 2.4. Mərhələ 2 hesabatı
```
### <Ekran adı>
Cari vəziyyət:
Yaxşı işləyən: (toxunulmamalı)
Problemlər:
  [ciddilik] <problem> — <niyə>
  Əsaslandırma: <veb / Agromanager / sahə>
  Təklif: <konkret dəyişiklik>
  Nəyi əvəz edir:
```
Sonda: 1) ən təsirli 10 dəyişiklik · 2) ardıcıllıq problemləri · 3) toxunulmamalı olanlar · 4) rədd etdiyin öz fikirlərin (və səbəbi).

---

# MƏRHƏLƏ 3 — İSTİFADƏÇİ: ROL-ROL REAL İŞ GÜNÜ

> **Başlama şərti:** Mərhələ 2 təsdiqlənib. Burada sən tester deyilsən — **həmin adamsan**. Kodu, wiki-ni, düymə adlarını «bilmirsən»; yalnız ekranda gördüyünə əsaslanırsan.

## 3.1. Profillər və tapşırıqlar (hər birini real kliklə, öz girişi ilə)

**Bağ sahibi** — Bakıda, həftə sonu bağda; telefonda və noutbukda.
1. Səhər: «Bu həftə nə qədər pul getdi, kimə borcluyam, bu gün kimə ödəməliyəm?»
2. «Almanın kiloqramı mənə neçəyə başa gəlir və niyə?» — maya izahına qədər get.
3. Sezonu bağla; aqronomun gecikmiş tövsiyəsini tap.

**Briqadir (Operator)** — sahədə, telefonla, əlcəkli, günəşdə.
1. Səhər planı: 2 kvartal, 8 nəfərlik briqada, 2 sort.
2. Axşam Tamamla: fakt, material sərfi, yağış səbəbi ilə norma altı.
3. Dərmandan sonra suvarma — xəbərdarlığı görüb başa düşürmü?

**Aqronom**
1. Tövsiyə yaz (hədəf, sort, preparat, doza, son tarix) → icra olunubmu yoxla → nəticə yaz.
2. PHI pəncərəsini və sahəyə çıxış müddətini tap.

**Mühasib**
1. Ay sonu: maaş hesabla, nisyələri yoxla, kassanı uzlaşdır, dövrü kilidlə.
2. CSV ixrac et və rəqəmi ekranla tutuşdur.

## 3.2. Hər tapşırıq üçün ölç
- Klik sayı və təxmini vaxt (ölçdüyünü «ölçdüm», təxmin etdiyini «təxmin» yaz).
- Harada **dayandın / tərəddüd etdin / geri qayıtdın** — dəqiq ekran və element.
- Hansı söz/ikon başa düşülmədi.
- Səhv etdin? Sistem səni necə düzəltdi (amber + səbəb, yoxsa susqun)?
- Tapşırıq bitdi: **bəli / çətinliklə / yox**.

## 3.3. Mərhələ 3 hesabatı
```
### <Profil> · <Tapşırıq>
Nəticə: bəli / çətinliklə / yox
Yol: ekran → ekran → … (N klik, ~M dəq)
Dayandığım yerlər: <yer> — <niyə>
Başa düşmədiyim: <söz/ikon>
Təklif: (Mərhələ 2 məhdudiyyətləri qüvvədədir) + əsaslandırma
```
Sonda: profil üzrə **«bu gün işlədə bilərəmmi?»** hökmü + səbəbi; Mərhələ 2 təklifləri ilə üst-üstə düşən və ziddiyyət təşkil edən nöqtələr.

---

# YEKUN QAYDA
- Mərhələləri **qarışdırma**. Mərhələ 1-də dizayn fikri yox; 2–3-də əsas iş bug deyil (tapsan ayrıca qeyd et).
- Hər mərhələ sonunda dayan, təsdiq gözlə.
- Sonda: bayt-dəqiq bərpa sübutu + reload + snapshot açarı qalmadığının sübutu + audit sayı.
- **«Layihə bitdi» demə** — Göllər və Aqronom «tam forma» qəbul meyarları sahiblə razılaşdırılmayıb (★ tamamlanma şərti).
