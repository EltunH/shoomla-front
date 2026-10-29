---
type: research
updated: 2026-09-25
tags: [agromanager, aqronom, phi, suvarma, göllər]
---
# Rəqib — Agromanager N9 (Aqronom · PHI · Suvarma) — analiz 2026-09-25

Mənbə: `uploads/aqronom-suvarma/` (N7 tapşırığının nəticəsi, nömrə N9; 13/13 sual, 2 raund, 29 ekran).

## Onların faktları (qısa)
- `Adviseur` rolu var, **tövsiyə obyekti yoxdur** (yalnız `Aanleiding: Advies` etiketi).
- Plan → icra: plan **silinir**, plan↔fakt izi qalmır.
- PHI: EMOD = müalicə + PHI + 1 gün hesablanır, amma yığım yazılanda **xəbərdarlıq yoxdur**; yalnız əl ilə yoxlamada «Veiligheidstermijn incorrect».
- Suvarma / su mənbəyi uçotu **yoxdur**; yalnız GlobalG.A.P. CB05 (12 bənd, Ja/Nee + fayl) + Fruitconsult kağız forması (həftəlik: yağış, suvarma, fertiqasiya, L/ha).
- Hava: gündə 1 dəfə 12:00, risk modeli yoxdur.

## Bizim kodla müqayisə (yoxlanıb 25.09)
- **Yığımda PHI amber artıq VAR** (R-30, 08.07: `cPhiWarn` + Xəbərdarlıqlar «PHI pəncərəsi aktivdir»). N9-un «növbəti addım» təklifi bizdə görülüb.
- **Boşluq [ehtimal]:** PHI yalnız `status==='tamamlandı'` işləri sayır — «yarımçıq» (son status, fakt yazılır, 23.09 qaydası) sərfi PHI-yə düşmür.
- **Gün sayımı fərqi:** bizdə yığım T+PHI günündə icazəlidir, Agromanager-də T+PHI+1-dən. Qərar lazımdır.
- **«agri irəlidədir» iddiası qismən:** tövsiyəmiz sərbəst mətndir (preparat/doza/hədəf/son tarix yox), iş qeydinə ID bağlantısı yoxdur, «Görülüb» əl ilədir → plan↔fakt bizdə də mümkün deyil.

## Nəticə
- Aqronom «tam forma»nın nüvəsi: strukturlu tövsiyə + iş qeydinə ID bağlantısı + plan↔fakt fərqi.
- Göllər: CB05 = uyğunluq qatı (GlobalGAP varsa, B6); sahibkar sualları A1–A11 = əməliyyat qatı (səviyyə, nasos, həcm, maya). İkisi birlikdə qəbul meyarı qaralamasının əsasıdır.
- Açıq qalan 2 bənd (Adviseur girişi, Controleren axını) — dəyəri aşağıdır, təqib olunmur.
