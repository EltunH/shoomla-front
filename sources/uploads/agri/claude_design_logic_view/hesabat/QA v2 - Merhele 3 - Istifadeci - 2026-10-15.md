# QA v2 — MƏRHƏLƏ 3/3: İSTİFADƏÇİ — rol-rol real iş günü (Claude Design üçün prompt)

> 15.10.2026. Tam paket: `hesabat/QA promptu v2 - QA Dizayner Istifadeci - 2026-10-15.md`. Bu fayl müstəqil verilir: ümumi bölmə 0 + yalnız Mərhələ 3.
> Başlama şərti: Mərhələ 2 hesabatı təsdiqlənib.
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
