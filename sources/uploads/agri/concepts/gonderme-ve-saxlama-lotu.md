---
title: Göndərmə və saxlama lotu
type: concept
status: active
created: 2026-11-03
updated: 2026-11-03
sources:
  - "[[texniki-hesabat/03-modullar/3.08-finance]]"
  - "[[claude_design_logic_view/wiki/concepts/Shipments and Storage Lots]]"
tags: [lot, shipment, sales, maya]
---

# Göndərmə və saxlama lotu

> **Saxlama lotu (LT-№)** — satılmadan soyuducuya göndərilən məhsul partiyası. Satış lotdan götürülür, saxlama xərci lota bağlanır. **Göndərmə** — satışın daşınma vahididir (1 satış = 1 göndərmə).

- **Vault kanonu:** [[texniki-hesabat/03-modullar/3.08-finance]] «N8 saxlama lotu (14.08)». Qaydalar R-40…R-45: xərc lot çəkisinə görə bölünür (R-41); `gsLinks` və `lotLinks` birlikdə ola bilməz → 422 (R-41a). Saxlama xərci mayaya gedir. Bu, soyuducu kirayəsi modulu deyil — o modul MVP-dən çıxarılıb ([[concepts/asset-rental]]).
- **Backend:** lot cədvəli hələ yoxdur (migration-larda tapılmadı, 2026-11-03).
- **Dizayn fərqləri və yeniliklər:** göndərmə «sonlandırılır» → **Y-09**; alınmış məhsul lotu (Mənbə: Alış) → **Y-10**; lotdan satışın sezonu → **Z-04** ([[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]]).
- Əlaqəli: [[concepts/maya]] · [[concepts/crop-season]] · [[concepts/tara]].
