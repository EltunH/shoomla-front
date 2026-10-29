---
type: hesabat
updated: 2026-08-27
tags: [agromanager, çıxarış, tank-miks, plan]
---
# Agromanager çıxarış tapşırığı №5 — Tank-miks CANLI (müvəqqəti test-datası İCAZƏLİDİR) · 2026-08-27

> Giriş: demo `https://tests.agromanager.eu` (tests 1429). №4-ün «görünmədi» qalan 3 bəndi — hamısı planlı müalicə + maşın OLMADIĞINA görə açılmırdı. **Bu dəfə müvəqqəti test-datası yaratmaq İCAZƏLİDİR** (sahib təsdiqi): «AZ-N5-» prefiksi, sonda MÜTLƏQ silinir (silinmirsə — səbəbini yaz).

## Hazırlıq (test-datası)
1. **Maşın yarat:** Maşınlar → yeni — ad `AZ-N5-cileyici`, tip çiləyici, `Vatinhoud` (baraban) = **2000**. Formu SAHƏ-SAHƏ çıxar (xüsusən konfiqurasiya alt-obyekti: maşın detalında «konfiqurasiya» bölməsi varmı — №4-də açıq qaldı).
2. **Planlı müalicə yarat:** Müalicələr → Planlaşdırma → yeni (Gewas) — Alma, preparat Affirm, sahə/səth doldur, İCRA blokunda quşu AÇ, maşını `AZ-N5-cileyici` seç, `Su/ha` = **500** yaz. Saxla.

## A. TANK-MİKS (əsas məqsəd)
3. `/Spraybook/Behandeling/IndexTankmix` aç: indi siyahı doludur — **sütun başlıqları** + sətir dəyərləri ekranı.
4. Planlı müalicəni seç → irəli get: **tank doldurma hesabı ekranı** — «neçə çən», «çən-başına su», «çən-başına preparat» (DosagePerTank ilə əlaqə?) NECƏ göstərilir? Cəm su = 2000 × N düsturu görünürmü? Hər addımın ekranı + sahə adları.
5. Bu axının SONU nə yaradır: sənəd? çap vərəqi? müalicəyə yazılan atribut? (Bizim «çən sayı × baraban» modeli ilə birbaşa müqayisə üçün.)

## B. MAŞIN + İCRA canlı
6. Maşın seçiləndə müalicə formasında `MachineConfigurationID` siyahısı nə göstərir (konfiqurasiya haradan yaranır)?
7. «Tam müalicələr» (VoltooiGepland) ekranını planlı qeydlə aç: toplu tamamlama sahələri canlı — `Controle` və effektivlik necə yazılır, tamamlanandan sonra «Nəzarət» sütunu nə olur?

## C. Təmizlik
8. Yaradılan planlı müalicəni + maşını SİL. Silinmə mümkün deyilsə (icra olunmuş statusuna keçibsə və s.) — statusunu və səbəbini nəticə faylına yaz.

## Format
`hesabat/Agromanager çıxarış N5 - nəticələr.md` + `agromanager-screens-n5/`. Hər bənd VAR/YOXDUR/GÖRÜNDÜ + ekran; №4-lə ziddiyyət çıxsa ayrıca qeyd et.
