# QA v2 — MƏRHƏLƏ 2/3: DİZAYNER — ekran-ekran UX (Claude Design üçün prompt)

> 15.10.2026. Tam paket: `hesabat/QA promptu v2 - QA Dizayner Istifadeci - 2026-10-15.md`. Bu fayl müstəqil verilir: ümumi bölmə 0 + yalnız Mərhələ 2.
> Başlama şərti: Mərhələ 1 hesabatı təsdiqlənib, ekranlarda real məlumat var.
> Mərhələ sonunda dayan, hesabatı ver, təsdiq gözlə.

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

# YEKUN QAYDA
- Mərhələləri **qarışdırma**. Mərhələ 1-də dizayn fikri yox; 2–3-də əsas iş bug deyil (tapsan ayrıca qeyd et).
- Hər mərhələ sonunda dayan, təsdiq gözlə.
- Sonda: bayt-dəqiq bərpa sübutu + reload + snapshot açarı qalmadığının sübutu + audit sayı.
- **«Layihə bitdi» demə** — Göllər və Aqronom «tam forma» qəbul meyarları sahiblə razılaşdırılmayıb (★ tamamlanma şərti).
