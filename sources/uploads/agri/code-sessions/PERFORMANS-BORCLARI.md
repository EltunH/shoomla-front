---
title: Performans borcları (K-19)
type: synthesis
status: active
updated: 2026-11-16
tags: [performance, k-19, debt, optimization]
---

# Performans borcları

> Büdcəni (srs/09 §7.2: p95 300 ms; alerts siyahısı p50 150 ms) keçən və ya tarixçə ilə xətti böyüyən oxuların bir yerdə siyahısı.
> Owner 2026-11-16: «belə qalsın, amma qeydiyyatını wikidə apar; optimizasiya soruşulanda bunu da cavablandır».
> Hər bənd: nə · ölçü (tarix, şərait) · səbəb · həll yolu · status. Rəqəmlər test bazasındadır (lokal, yük ~1–2), real server deyil (§44).

| # | Oxu | Ölçü (p50/p95 ms) | Səbəb | Həll yolu | Status |
|---|---|---|---|---|---|
| P-1 | `GET /v1/finance/payroll-today` (bütün bağlar), işçi maaş borcları hissəsi | 600 işçi × 34 ay, hər ay ödənib son 2 ay borc: **352.8/379.1**; ödənişsiz: 191.5/230.9 (2026-11-14, T-8.3g g5) | MW- borcu heç vaxt `paid` olmur; R-24 bölgüsü (§31) bütün borc növbəsini + onu adlayan bütün ödənişləri tələb edir → `datedDebts` ~128 ms + `paymentsNaming` ~131 ms; tarixlə xətti | Ekip haqqının `wage_covers` proyeksiyası kimi işçi borcu örtüyü (yazı anında yenidən hesablanır; ADR-0009 düzəlişi, §31-ə toxunur) | **Owner W8-51 = b (2026-11-16): belə qalsın**, deploy-dan əvvəl real serverdə ölç (§44); lazım olsa həll yolu hazırdır |
| P-2 | Alerts `list.all` / `summary.all` | 160.6/185.0; steady 176.7/186.4 (2026-11-14) — hədəf p50 150, T-8.3f üçün ≤ 140 | Ən böyük pay machinery ailəsi. **g6 ölçüsü (2026-11-16, növbəli 40 cüt, app rolu + RLS, yük 0.9–1.3):** `machinery.all` SQL 38.5/41.9 (14.0 % büdcə) = tank siqnalları ~24.9 (hər çağırış 3 bağın 120 000 `fuel_takes`-ini toplayır) + kart siqnalları 14.8 (56 400 `work_entries` saatı); vaxt çağırış yükü deyil, **tarixlə xətti məlumat həcmidir** — planın formaları (bağ massivi ilə bir çağırış, set-based) ən çox ~6 ms verir (kartlar −1.9, tank qalığı −4.3) | Proyeksiya (partiya/tank qalığı və maşın saatı yazı anında, `wage_covers` kimi; K-19.4 ②) — yeni plan lazımdır; fieldWork (~33 ms) eyni sualdır | **Owner 2026-11-16: borc kimi qalsın**, deploy-dan əvvəl real serverdə ölç (§44); T-8.3f (haqq siqnalları) bu optimizasiyanı gözləyir (W8-50 a) |
| P-3 | `open_wage_dues` ən pis hal (5 008 açıq haqq/bağ, 3 bağ) | 159.6/165.7 (g4-dən sonra; əvvəl 495/535) | Günün hesabı açıq haqq sayı ilə xətti | Qəbul edilib (Risk ③); açıq haqq çox olanda | Açıq, aşağı prioritet |
| P-4 | Maya tara (`taraSteadyExplainVariety`) | p50 ~150–157 | — | — | Köhnə borc (W7-dən) |
| P-5 | `EmployeeRepo.switchHeld` (rejim keçidi) | 1.65 ms @ 3 650 sətir (0.55 %) | Sürücünün sətir tarixçəsi ilə xətti | Lazım olsa qollara böl | Qəbul edilib (T-8.4) |
| P-6 | Test bazası şişməsi | `audit_entries` 121 MB, `financial_events` 50 MB canlı sətirsiz; `sale-phi-cost` main-də də qırmızı (2026-11-14) | Ehtimal bloat (ölçülməyib) | `VACUUM FULL` / test DB-ni yenidən yaratmaq | Açıq — test mühiti |
| P-7 | Dashboard `payable.wages` | 168.8 → 5.0 (g4) | `open_wages` tarixçəni oxuyurdu | `wage_covers` (T-8.3g g3/g4) | ✅ Həll olunub (~~branch, merge gözləyir~~ → `main` `b3298af`, 2026-11-16) |
| P-8 | `wage_covers_sync` — haqq yazan hər yolun əlavəsi (Tamamla, haqq ödənişi, ləğv) | 1 haqq 1.57/1.78 (yeni sətir), 2.01/2.33 (dəyişməz); ödənişin 19–22 hədəfi 2.32/2.51 (0.8 %); 50 haqq 3.44/3.60 (1.2 %; planner həddi 3 ms-dən 0.6 ms çox) (2026-11-14, g3, yük 1.6–2.0) | Proyeksiyanı həqiqətdən yenidən hesablayır (delta yox) — adı çəkilən haqq başına bir açar oxusu | Lazım olsa delta yazı (idempotentlik itir) — tövsiyə olunmur | Qəbul edilib (T-8.3g g3; review 2026-11-16 fix 4: ödənilmiş və sürücü haqqı üçün çağırılmır) |

**Mənbələr:** [[code-sessions/PLAN-dizayn-sync]] «Vəziyyət — W8 T-8.3g», «Vəziyyət — W8 T-8.4…» · [[code-sessions/CAVAB-GOZLEYIR]] W8-51 · [[code-sessions/OWNER-QERARLAR-2]] §50 · repo `CONVENTIONS.md` K-19.
