# S5 icra hesabatı — D-23 Ziyan + Replant + D-12 Proqnoz — 2026-08-03

**Nəticə:** S5-in 3 işi də tam icra olundu; hamısı sahibin REAL datası üstündə YAZISIZ (state-level) simulyasiya ilə yoxlandı, storage bayt-dəqiq qaldı; mobil ×3 tam rebuild + iphone bundle.

## Nə edildi
1. **D-23 Ziyan jurnalı** — Maliyyə 6-cı alt-tab: ağac itkiləri avto (itki=ziyan, 22.07 qərarı), sətirdə «iqtisadi/təbii» tag + opsional ₼ dəyər; əl ziyan qeydi (Məhsul/Material/Texnika/İnfrastruktur/Digər) — kassaya toxunmur; 3 stat kartı + aylıq qruplar; silmə surətlə auditə. Maya hovuzuna GİRMİR.
2. **Replant** — cərgə detalındakı İtki tarixçəsində «Yenidən əkin»: modal (say ≤ çıxarılan, tarix) → yeni əkmə (yaş 1) + itkiyə «yeri doldurulub» möhürü. Kök dəyişiklik: rowSorts törəməsi əkmə-id-aware (eyni sort fərqli əkmələrdən toplanır) — canlı say riyaziyyatı bütün görünüşlərdə uzlaşır (test: canlı 101→102). Eyni-sort blok mesajı yeni axına yönləndirir. Backlog #8 qapandı.
3. **D-12 Proqnoz maya** — Maya tabında bənövşəyi PROQNOZ bloku: kvartala «gözlənilən məhsul (t)» əl inputu → proqnoz maya = sezon xərci ÷ ton; fakt sütunu «N kq · gözlənilənin X%-i». Avto-proqnoz YOX; fakt cədvəlləri toxunulmaz (13.07 dərsi qorunur).

Əlavə (sahib rəyi, şəkillə): **fmt() qlobal qəpik-dəqiq** — «0.20 ₼ hər yerdə» (dislaymer silindi).

## Bilinçli məhdudiyyətlər (tənqid açıq)
- Replant yalnız CƏRGƏLİ itki qeydlərində — cərgəsiz köhnə itkidə düymə yoxdur (xəritə bölgüsü uydurma olardı).
- Ziyan «bilinən dəyər» cəmi yalnız əl ilə yazılan dəyərlərdir — ağac dəyəri avto hesablanmır.
- D-12 kvartal səviyyəsindədir (sort-sort deyil) — sadəlik qərarı.
- Persist yolları (replSave/zySave/proqnoz Saxla) klik-e2e yoxlanmayıb — sahibin ilk real qeydi canlı testdir.

## Sahibə suallar
(i) Ziyan dəyəri üçün default təklif istəyirsən (məs. material partiya qiymətindən)? (ii) Proqnoz sort səviyyəsində lazımdır, yoxsa kvartal bəsdir? (iii) S6 import: v1 = CSV + Excel copy-paste təklifi qüvvədədir — hansı reyestrdən başlayaq?
