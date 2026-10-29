---
type: index
updated: 2026-09-22
tags: [moc]
---
# agri — Wiki Index

> **22.09 STATUS (gün yekunu):** ★ **TƏMİZ BAŞLANĞIC** — demo maliyyə qatı açarla söndü (`demoFinOn=false`): marja **−2,3 mln → −161 600 ₼**, Olacaq pul 179 713 → 42 353 ₼, kassa dəyişmədi. ★ **SEZON MODELİ ARAŞDIRILDI** (Agromanager canlı + web: 10 sual · 106 URL · 51 ekran → `hesabat/Agromanager çıxarış N7…`) → **8 dizayn qərarı** ([[Decisions]] 22.09). Əsas nəticə: Agromanager ƏKS nümunədir (sezonu yoxdur, kq-maya hesablamır) — **kq-başına maya + sezon bizim fərqləndiricimizdir**. ★ **Mərhələ A İCRA OLUNDU:** `userSeasons{'bağ|məhsul':[{start,end,status}]}` + miqrasiya (f1 → Alma + Şaftalı) + auditə düşmə (21.09 qüsuru bağlandı); **yoxlama qapısı PASS — maya 27,1087 dəyişmədi**. ★ D4 məxrəc xəbərdarlığı («satış yığımı 41× üstələyir»). ⚠ **AUDİT İNSİDENTİ:** miqrasiya kodu jurnalı sildi (726→1), `uploads/test.json`-dan **tam bərpa** (63 açar bayt-dəqiq) — yeni qayda CLAUDE.md-də. ⛔ **Sezon zolağının UI-ı sahib tərəfindən RƏDD → Mərhələ B dayandırıldı**, redizayn 23.09. Plan: `hesabat/Sezon modeli - icra planı - 2026-09-22.md`, sabah: [[log]] 22.09·5.

> **21.09 (arxiv):** Mərhələ 0–1 BİTDİ: donmanın kök səbəbi = DOM ölçüsü (8 887 element × ~0,7 ms), renderVals günahsız (41 ms) → izahat cədvəli səhifələndi (5 532→1 023 ms); MOBİL ×4 yığıldı. Sahib datası yükləndi (agriUserData.v1 — 23 iş qeydi · 125 maliyyə · 726 audit). Layihə bu mühitə köçdü — kök = kanonik quruluş (kopya YOX).

> **29.08 (arxiv):** Sahib turu 7/7 həll · 7a BAĞLI · böyük reqressiya PASS (bayt-dəqiq bərpa) · 7d–7f qərarlı · ★ **S6 İMPORT icra olundu** (6 reyestr + Sahə işləri jurnalı «köhnə qeyd» semantikası) · İmport/İxrac toolbar (file-input/file-output) 4 bölmədə · 7 nümunə CSV sahibdə. Hamısı: [[log]] 29.08·1–·10. MOBİL ×4 sinxron. SABAH: import/ixrac boşluqları (Reyestr ixracı) · anbar ilkin qalığı · sahib turu → [[Backlog]]. Canonical fayl: KÖKdəki `agri FMS.dc.html`.

Knowledge base for the **agri** orchard-management prototype. Start here.

## Overview
- [[Product Overview]] — what the app is, module list, design system, tech notes

## Concepts (cross-cutting)
- [[Land Hierarchy]] — Bağ → Kvartal → Seksiya → Cərgə → Ağac
- [[Terminology Config]] — level names renamable: presets (Kvartal/Parsel · Seksiya/Blok) **or free-text custom name** (14.07)
- [[Finance Model]] — Sərmayə (capex) vs Məsrəf (recurring)
- [[Cash Position]] — Gəlir/Xərc/Alacaq/Verəcək/Nisyə → Əldə olan pul & Olacaq pul
- [[Cost Price]] — maya dəyəri per kg + per-sort allocation
- [[Sales Channels]] — sezon / sezon sonu / ixrac
- [[Materials and Stock]] — 3-state inventory (sahədə / anbarda / yararsız) + anbarlararası transfer (14.07)
- [[Field Work and Brigadier]] — worker types + morning-plan / evening-actual
- [[Water Management]] — göl (reservoir) + irrigation types

## Modules (screens — nav 11, Xəbərdarlıqlar tabı 2026-07-09)
- [[Dashboard]] · [[Orchards and Land]] · [[Plantings and Seasons]] · [[Field Work]] · [[Materials and Stock Module]]
- **Maliyyə** (tək nav, 6 alt-tab): [[Income]] · [[Operating Cost]] · [[Investment Capex]] · [[Cash and Balances]] · **Maya dəyəri** ([[Cost Price]] canlı səhifəsi: panel + filtrli qeyd-qeyd xərc-izahat + satış/marja)
- **Ziyan** — [[Damage Journal]] (6-cı Maliyyə alt-tabı, D-23 03.08: itki=ziyan; maya hovuzuna girmir; əl qeydi + tag + dəyər)
- [[Aqronomluq]] · [[Texnika]] · [[Registry]] (+ [[Users and Roles]] tabı) · **Xəbərdarlıqlar** (bütün aktiv siqnallar bir tabda; header 🔔 canlı say) · [[Audit Log]]

## Meta
- [[Aylıq plan 2026-07]] — **YAŞAYAN 4 həftəlik plan** (10.07→6.08): həftə məqsədləri + cari həftə gün-gün + sahib qərar nöqtələri + yenilənmə qaydası
- [[Backlog]] — **görüləsi işlər** (P1–P8 + deferred) — "nə qalıb?" sualının cavabı
- [[Roadmap]] — **təsdiqlənmiş fazalar** (2026-07-05): Faza 0 ✅ · Faza 1-2 (kod) ✅ · backend handoff hədəfi ≤2-3 ay
- [[Regression Checklist]] — fill-save-verify list; run after every build session (G2 full run 2026-07-10: **48/48 PASS, 0 app bugs**; +#49–51 — 5-ci sessiya: Sortlar yekunu · silinmə-surət · F-4/mobil; **+#52–53 — 13.07: №15 yığım-fakt · davamiyyət KPI kartı**; **+#64–65 — 14.07: anbarlararası transfer (scripted run PASS) · kassa/mat/audit axtarışı + Gəlir/Sərmayə cədvəl formatı** · **+#66–67 — 14.07: bağ-scoped balanslar + NET bağlararası (köhnə qlobal invariantları əvəz edir) · kassa/şəxs paketi**; **+#68–71 — 14.07 axşam: başlanğıc nöqtəsi · Tənzimləmələr işlək · jurnal Məsrəf-format (Fərq ləğv) · kassa kitabı sırası**; **+#72 — 15.07: doza modeli R-36 (əl testi iPhone raundunda)**; **+#74–76 — 16.07: Audit Məsrəf-format · sahibkar kapital kartı + yerində registr · dashboard→Balanslar bölmə keçidləri (G3 canlı raund №1)**; yalnız R-19 apply-həlləri əl testi)
- [[WIKI-SCHEMA]] — wiki sxemi/konvensiyaları (köhnə adı `CLAUDE.md` idi — 21.09-da dəyişdirildi; kök `CLAUDE.md` layihə qaydalarıdır)
- [[Backend Handoff]] — **Faza 4 logic package v2+ (2026-07-15)**: data model + sahə cədvəlləri (PHI/doza + sort-reyestr daxil) + **R-01…R-36** + R-30 sərt-rejim konfiqi + 5 detallı axın + API eskizi + qayda→test xəritəsi (G2 48/48) + məhsul-stok eskizi + CSV spec (AZ)
- [[Decisions]] — why the product evolved the way it did
- [[Field Discovery Mapping]] — discovery interview → features
- [[Glossary]] — Azerbaijani ⇄ English terms
