---
title: PHI və gözləmə müddətləri (PHI · REI)
type: concept
status: active
created: 2026-11-03
updated: 2026-11-03
sources:
  - "[[texniki-hesabat/03-modullar/3.06-field-work]]"
  - "[[texniki-hesabat/03-modullar/3.13-alerts]]"
  - "[[claude_design_logic_view/wiki/concepts/PHI and Waiting Periods]]"
tags: [phi, rei, agronomy, alerts]
---

# PHI və gözləmə müddətləri

> **PHI** (pre-harvest interval) — çiləmədən sonra yığıma qədər gözlənilən gün sayı. **REI** (re-entry interval) — çiləmədən sonra sahəyə yenidən girməyin təhlükəsiz olduğu müddət.

- **Mənbə data:** `materials.phi_days` (≤ 3 650) və `materials.rei_hours` — hər preparatda ([[texniki-hesabat/03-modullar/3.07-materials]], [[texniki-hesabat/03-modullar/3.13-alerts]]).
- **Qayda R-30** ([[texniki-hesabat/03-modullar/3.06-field-work]] q.12): kvartalın təhlükəsiz yığım tarixi = max(çiləmə tarixi + `phi_gün`). Yığım bundan əvvəl tamamlanırsa, amber. `phi_mode` = **warn (default) | block** (owner 07-17). Block rejimində → 423 `LOCKED` `rule: R-30`; scope: kanal(ixrac) > bağ > global.
- **Xəbərdarlıq:** `phi_window` siqnalı (3.13 kataloqu, №8).
- **Dizayn fərqləri:** PHI heç bir kanalda bloklamır, amber + səbəb (10-18) → **Z-11**. REI saatla deyil, gün ilədir, əl işi və maşın işi ayrıca → **Z-26**. PHI «0» ≠ «bilinmir» və satış xəbərdarlığı FIFO partiyasına bağlıdır → **Y-14** ([[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]]).
- Əlaqəli: [[texniki-hesabat/03-modullar/3.11-agronomy]] · [[concepts/glossary]].
