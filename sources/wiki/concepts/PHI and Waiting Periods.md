---
type: concept
updated: 2026-10-11
tags: [concept, aqronom, phi, dərman]
---
# PHI və gözləmə müddətləri

Dərmanlamadan sonra 3 gözləmə var (Task 20, 08.10):
- **PHI (gün)** — yığıma qədər gözləmə. Preparat kataloqunda saxlanır.
- **Sahəyə çıxış (gün)** — əl işi və maşınla iş üçün ayrıca. Texnika seçilmiş iş «maşınla», texnikasız iş «əl işi» müddətini götürür.
- **Suvarma (saat)** — dərmandan sonra suvarmaya qədər gözləmə.

## Qayda
- **R-30:** kvartal üzrə təhlükəsiz yığım tarixi = max(çiləmə tarixi + PHI). Yığım bundan əvvəldirsə — **amber + məcburi səbəb**, blok yox ([[Decisions]] 08.10). Səbəb: sərt blok yalnız pul/məntiq bütövlüyündədir; retro qeydlər əzilməsin.
- Backend: `phi_mode: warn | block` konfiqi (default warn) — [[Backend Handoff]] R-30.
- Pozuntu Xəbərdarlıqlar tabında «PHI pəncərəsi aktivdir» kimi görünür.
- Tövsiyəsiz dərmanlamada PHI səbəbi məcburidir — [[Aqronomluq]].

## Açıq
- Gün sayımı: bizdə yığım T+PHI günü icazəlidir, Agromanager-də T+PHI+1 — qərar gözlənilir ([[Rəqib - Agromanager N9 Aqronom və suvarma - analiz 2026-09-25]]).
- Etiketdə sahəyə çıxış gün, yoxsa saatla yazılır — sahib yoxlayır ([[Backlog]]).
- «Yarımçıq» statuslu işlərin sərfi PHI-yə düşürmü — N9 analizində boşluq kimi qeyd olunub.

Bağlantılar: [[Field Work]] · [[Water Management]] (suvarma gözləməsi) · [[Glossary]]
