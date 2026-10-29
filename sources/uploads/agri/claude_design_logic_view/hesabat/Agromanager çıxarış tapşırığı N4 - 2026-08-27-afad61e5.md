---
type: hesabat
updated: 2026-08-27
tags: [agromanager, çıxarış, tank, doza, yoxlama]
---
# Agromanager çıxarış tapşırığı №4 — Tank qeydiyyatları + doza-yoxlama · 2026-08-27

> Giriş: demo `https://tests.agromanager.eu` (tests 1429). Claude Code sessiyasına — EKRAN ÇIXARIŞI, kod deyil. №1–№3 təkrarlanmır. №3-dən qalan 2 boşluq + 1 yeni tapıntı.

## A. TANK QEYDİYYATLARI (Müalicələr → «Tank qeydiyyatları») — ən vacib
Bizim R-36 doza modelində «çən sayı × baraban tutumu = işçi məhlul» məntiqi var — onların «Tankvulling/Tank qeydiyyatları» bölməsi buna birbaşa paraleldir.
1. Siyahı ekranı: sütunlar nədir? (tarix · maşın · tank həcmi · doldurma sayı?)
2. Yeni tank qeydi formu SAHƏ-SAHƏ (name/tip/default/məcburi): su litri? preparat siyahısı tank-başına? müalicəyə bağlantı (BehandelingID)? maşın/konfiqurasiyaya bağlantı?
3. Tank qeydi ↔ müalicə qeydi əlaqəsi: müalicədən yaranır, yoxsa ayrıca yazılır? Cəm su = tank × doldurma hesablanırmı?
4. Bizimlə tutuşdurma üçün: konfiqurasiyada çiləyici TANK TUTUMU sahəsi varmı (maşın konfiqurasiyası formunda)?

## B. «MÜALİCƏLƏRİ YOXLAYIN» düyməsi — doza-nəzarət analoqu
5. Bas və nəticə ekranını çıxar: NƏYİ yoxlayır? (doza/ha limiti · MRL/gözləmə müddəti · fenoloji uyğunluq · bufer zonası?) Xəta/xəbərdarlıq formatı necədir (qırmızı blok / sarı siyahı)?
6. Doza limitinin MƏNBƏYİ: Resurslar sətrində «Doza /ha» + «Minmək» sütunları var — limit preparat bazasından (Affirm kimi) avtomatik gəlir, yoxsa istifadəçi yazır? Preparat seçəndə limit sahəsi avto-dolurmu? («Stok» / «Məhsul tapılmadı?» düymələrinin arxası)
7. Limit AŞILANDA nə olur: saxlama bloklanır, xəbərdarlıq çıxır, yoxsa səssiz keçir? (Bizdə R-36: amber + səbəb-məcburi — müqayisə üçün)

## C. XIRDA (vaxt qalsa)
8. «Yenidən planlaşdırın» düyməsi nə edir (planlı müalicələrin təkrar-tarixləməsi?).
9. Hesabatlar bölməsində müalicə/su üzrə hazır hesabat varmı (su cəmi, preparat cəmi, ha cəmi)?

## Format
`hesabat/Agromanager çıxarış N4 - nəticələr.md` + `agromanager-screens-n4/`. Hər bənd VAR/YOXDUR + sübut-ekran; tapılmayanların siyahısı. Test qeydi yaranarsa «AZ-N4-» prefiksi + sonda sil (mümkünsə saxlama, yalnız formu oxu).
