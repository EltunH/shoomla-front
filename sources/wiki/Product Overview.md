---
type: overview
updated: 2026-10-28
tags: [overview]
---
# Product Overview

> **28.10:** ikinci məhsul səthi — **[[Super Admin]]** (`Super Admin.dc.html`, platforma operatoru üçün): bütün müştərilərin statistikası, lisenziya/tarif, A/B dəstək girişi, dondurma, platforma auditi. Müştəri tətbiqi (`agri FMS.dc.html`) dəstək sessiyasını tanıyır və dondurulmuş hesabda girişi bağlayır.

> **11.10 aktuallaşdırma (lint):** nav artıq **12** bəndədir — **Göllər** ayrıca bölmədir (02.10, [[Water Management]]). Maliyyə **8** alt-tabdır: Gəlir · Məsrəf · Sərmayə · Kassa & Balanslar · Maya dəyəri · Göndərmələr · Saxlama lotları · Ziyan ([[Damage Journal]]). Aqronom rolu yalnız Aqronomluq deyil — nav-ı [[Aqronomluq]] səhifəsindədir. Aşağıdakı «Two orchards» demo datadır; 22.09-dan təmiz başlanğıc (demo maliyyə qatı söndürülüb, [[Decisions]] 22.09). Satış kanalı 06.10-da çıxıb ([[Sales Channels]]).

**agri** is a multi-orchard, single-organization **farm-management** web app for **AgroŞəfa MMC**
(Azerbaijan, AZN ₼). Built as a single Design Component (`agri FMS.dc.html`). Primary language
Azerbaijani, with an AZ/EN toggle. Mobile-first (JS-driven `isMobile`; off-canvas nav drawer).

## Scope
MVP covers the **orchard / planting (bağ/əkin)** side only. Cold storage, sorting and post-harvest
logistics are deferred — see [[Decisions]].

> **Scope dəqiqləşməsi (sahib təsdiqi 11.10):** Maliyyədəki «Saxlama lotları» (N8) və tara uçotu soyuducu/çeşidləmə **idarəetmə** modulu deyil — yalnız saxlama, çeşidləmə və tara xərclərinin maya dəyərinə yığılmasıdır və scope daxilindədir. Soyuducu yer/kamera/temperatur idarəsi kənarda qalır. → [[Shipments and Storage Lots]]

## Two orchards (demo)
- **Quba Bağı** — a **multi-fruit** bağ: **alma** (Golden, Fuji, Gala, Rozblov — 3 kvartal) + **şaftalı**
  (Cresthaven, Redhaven — 1 kvartal); ~11.1 ha, ~15 600 trees.
- **Şamaxı Bağı** — **üzüm** (Mədrəsə, Bayanşirə — 2 kvartal); ~7.5 ha, ~25 100 vines.
A top-bar switcher filters all modules by orchard ("Bütün bağlar" = all). A bağ is **not single-fruit** —
Quba already carries alma + şaftalı; within a bağ, quarters are grouped and numbered **per fruit**
(*"Şaftalı bağı · 1-ci kvartal"*, not "4-cü kvartal"). → [[Land Hierarchy]]

## Modules (nav = 11, since 2026-07-09)
[[Dashboard]], [[Orchards and Land]], [[Plantings and Seasons]], [[Field Work]],
[[Materials and Stock Module]], **Maliyyə** (one nav item, five sub-tabs: [[Income]] ·
[[Operating Cost]] · [[Investment Capex]] · [[Cash and Balances]] · **Maya dəyəri** — live [[Cost Price]]
page: panel + filterable record-level cost breakdown + sale/margin), [[Aqronomluq]], [[Texnika]],
[[Registry]] (incl. the [[Users and Roles]] tab), **Xəbərdarlıqlar** (Alerts — 2026-07-09: all active signals
in one tab: overdue debts/nisyə, norma-altı works, past-due pending plans, active PHI windows, machinery
service due, lease expiry/expiring, sortless rows, incomplete maya; every row deep-links; header 🔔 bell is
now LIVE with the alert count and opens the tab — hidden for Operator/Aqronom), [[Audit Log]].
Roles: Sahib/Mühasib (full), Operator (Sahə işləri + Anbar), Aqronom (yalnız Aqronomluq).

## Design system
Brand green `#16a34a` / `#15803d`, slate neutrals, Inter font, tabular-nums for figures,
lucide icons, status badges, right-side drawer for create forms, login + password-reset flow,
device-preview toggle (🖥/📱).

## Cross-cutting concepts
[[Land Hierarchy]] · [[Finance Model]] · [[Cash Position]] · [[Cost Price]] ·
[[Materials and Stock]] · [[Field Work and Brigadier]] · [[Water Management]] · [[Sales Channels]].
