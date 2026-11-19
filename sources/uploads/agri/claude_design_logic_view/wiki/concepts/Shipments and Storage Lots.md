---
type: concept
updated: 2026-10-11
tags: [concept, maliyyə, lot, göndərmə]
---
# Göndərmələr və saxlama lotları

İki Maliyyə alt-tabı; ikisi də satış sonrası xərclərin maya dəyərinə düzgün yığılması üçündür.

## Saxlama lotu (N8, 14.08)
Məhsul **satışsız** soyuducuya (adətən 3-cü tərəf — məs. Quba) göndərilə bilir. Logistika, soyuducu haqqı, çeşidləmə və tara xərcləri gəlir yazılmadan lota yığılır və sonrakı satışa keçir («4 ay saxlanıb baha satılacaq» halı). Data: `userLots`.
- **R-40:** hər göndəriş ayrı lotdur, çox-sortlu ola bilər; gələcək tarix blok, >30 gün köhnə tarix amber.
- **R-41:** xərc bir neçə lota bağlana bilər, bölgü çəkiyə görədir. **R-41a:** `lotLinks` və `gsLinks` eyni xərcdə olmur (ikiqat sayma); lot xərci sort-maya hovuzuna girmir.
- **R-42:** «Yekunlaşdır» yalnız Sahibdir; bağlı lota xərc/satış blokdur; satılmamış qalıq avtomatik [[Damage Journal]]-a düşür.
- **R-43:** satışda lotdan götürmək opsionaldır; qarışıq satış olar (Σ lotTake ≤ miqdar).

**Scope qeydi (sahib təsdiqi 11.10):** bu, soyuducu **idarəetmə** modulu deyil (yer, kamera, temperatur yoxdur) — yalnız saxlama xərcinin maya dəyərinə yığılmasıdır. «Soyuducu kənardadır» qaydası ilə ziddiyyət təşkil etmir.

## Göndərmə (Task 27, 01.10)
- Yeni obyekt yoxdur: **1 satış = 1 göndərmə** (`_shipSales`).
- Status: Açıq / Sonlandırılmış (`userShipClosed`). Sonlandırma yalnız Sahibdir, rəqəmlər donur, yeni xərc bağlanmır; açmada səbəb məcburidir.
- Avto-bağlama yoxdur (nəqliyyat fakturası gec gəlir); hər gəlirdə öz xatırlatma günü (defolt 30).
- Ətraflı: [[Gondermeler - arasdirma 2026-10-01]].

## Satış növü
06.10-dan Yerli / İxrac (`isExport`); İxracda təyinat məcburidir (R-44). Köhnə «kanal» çıxıb — [[Sales Channels]].

Bağlantılar: [[Income]] · [[Cost Price]] · [[Tara]] · [[Backend Handoff]] §5b
