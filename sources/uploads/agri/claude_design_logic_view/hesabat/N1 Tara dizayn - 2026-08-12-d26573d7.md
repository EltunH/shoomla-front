# N1 — Tara/qablaşdırma uçotu — DİZAYN (sahib form-cavabları ilə) · 2026-08-12

## Sahib qərarları (form, 12.08 — hamısı təsdiqləndi)
1. **İki sinif:** QAYIDAN tara (bim·yeşik·palet — ədəd + yer + qəbzlə hərəkət) / BİRDƏFƏLİK sərf (bant·klips·künclük·karton — mövcud material anbarı kimi, sərfi mayaya). Qayıdanlar üçün YENİ varlıq — material FIFO-suna sıxışdırılmır (11.08 risk qeydi).
2. **Yer modeli (sadə):** öz bağlar + tərəflər reyestrdən — «bizdə f1 / Qubada / alıcı X-də». Anbar-anbar detal YOX.
3. **Sahiblik v1-də YOX** — yalnız yer. «Per-bag sahiblik» ayrıca böyük dizayn söhbətində (eigenaar-change modeli research faylında hazır durur).
4. **Export tarası → maya:** satış/göndərmə qeydində tara sayı + kataloq qiyməti → AVTO məsrəf sətri (mövcud məsrəf modeli, hədəf satış qeydinin bağ/sortundan).
5. **Qəbz yaradan 8 hadisə (hamısı seçildi):** yeni alış · satışla çıxış · çeşidləməyə göndərmə (Quba) · geri qayıtma · onlarda qaldı/satıldı (netting) · itki/zədə (→ziyan) · bağlararası köçürmə · sərbəst düzəliş (cəm-sayımla).
6. **Sayım «istəyəndə»:** briqadir yalnız CARİ CƏMİ yazır, fərqi sistem törədir; fərq → avto-ziyan təklifi (D-23 sayım-əskiyi pattern-i).
7. **UI:** Anbar bölməsində «Tara» tabı.

## Netting qaydası (sahib sualından, 12.08)
Mənfi faktura-sətri AVTOMATİK YARANMIR — tara qəbzindəki seçimdən törəyir:
①qaytarıldı → pul təsiri 0, yalnız yer dəyişir ②onlarda qaldı/satıldı → xərc qeydində mənfi sətir, reyestrdən çıxır ③itdi → ziyan jurnalı.

## Web-praktika əlavələri (sahib tapşırığı: «dünyada nələr olmalıdır», 12.08)
- **İtki miqyası:** izlənməyən qayıdan taranın illik itkisi 10–15% (Reusable Packaging Association); itki ən çox 3-cü tərəf əl-dəyişmələrində böyüyür — N1-in dəyər əsaslandırması, sahibin 40-bim halı tipikdir.
- **✚ Tərəf-balans görünüşü:** «kimdə nə var» cədvəli — hər tərəf/bağ × tara növü cari say (qəbzlərdən törəmə): «Quba: 160 bim · alıcı X: 40 yeşik». Dünya praktikasında əsas ekran («which ones stop coming back»).
- **✚ «Qayıtmır» siqnalı:** kənarda qalma müddəti > konfiq həddi (cfgTaraDays, default 30 gün) → Xəbərdarlıqlar tabına amber siqnal (icarə-siqnalı pattern-inin eynisi).
- **⚑ Depozit (SAHİB TƏSDİQİ GÖZLƏYİR):** çıxış qəbzində opsional depozit ₼ → tərəfin borc-balansına düşür, qaytarmada əks-yazı (retail praktikasında standart «deposit management»).
- **⚑ İcarə tarası (SAHİB TƏSDİQİ GÖZLƏYİR):** mövsümdə icarəyə götürülən yeşik — qəbz mənbəyi «icarə»: öz aktivinə düşmür, qaytarma öhdəliyi ayrıca sayılır (mövsümi «rental» praktikası).
- **Rədd (miqyas/hardware):** RFID/barkod, GRAI seriya nömrələri, yuma-təmir dövrləri (HACCP), pool-platformalar — kağız-birinci qərarımıza uyğun deyil.

## Varlıq eskizi (kod üçün)
- `userTaraTypes` (kataloq, TAM CRUD — seed yox): {id, ad, vahid, qiymət, birdəfəlik?, deaktiv} — birdəfəliklər material kataloquna etiketlə də düşə bilər (kod mərhələsində qərar).
- `userTaraMoves` (qəbzlər): {id: TA-###, tarix, növ(8), typeId, say|yeniCəm, haradan{farm|tərəf}, hara{farm|tərəf}, bağlıQeyd(satış/xərc id), depozit? (OPSİONAL ₼ — tərəf borc-balansına, qaytarmada əks-yazı), qeyd, kim, nəvaxt}. Persist ÜÇLÜYÜ tam (K1 + yükləmə + persistUser xəritəsi + _kl audit adı).
- Balanslar törəmə (memo): yer × növ cari say; mənfi balans BLOK (izahlı).
- Seed tara növləri: YOXDUR — reyestr-CRUD (sahib 12.08: «reyestrdən əlavə olunmalıdır»).

## Açıq suallar — CAVABLANDI (sahib, 12.08 axşam)
1. **Depozit v1: HƏ, OPSİONAL** — çıxış qəbzində depozit sahəsi istəyə bağlıdır, depozitsiz çıxış normaldır («ola bilər kimsə depozit qoymasın»).
2. **İcarə tarası: ⏸ TƏXİRƏ** — gələcəkdə lazım olsa yazılır.
3. **Seed YOX — tara növləri REYESTR-CRUD:** bim/yeşik/palet sabit seed kimi qoyulmur — istifadəçi «+ Yeni tara növü» ilə reyestrdən özü əlavə edir (Məhsullar 2.0 pattern-i); ilk açılışda boş-hal izahı + əlavə yolu.

## İcra sırası (razılaşdırılmış)
① MOBİL ×4 rebuild (10–12.08 yığını) ② N1 kodu bu spec üzrə ③ N3 Yanacaq.
