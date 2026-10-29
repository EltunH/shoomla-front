---
type: module
updated: 2026-07-05
tags: [module, admin]
---
# Users & Roles (İstifadəçilər & Rollar)

- **Users table:** name, role, **Bağ əhatəsi** (orchard scope), status (aktiv/deaktiv).
- **Role–permission matrix:** modules × roles (Sahib, Mühasib, Menecer, Operator, Baxış) with ✓ marks.

> ⚠️ **Prototip reallığı (yeniləndi 2026-07-05 axşam):** rol-əsaslı UI-nin əsas hissəsi artıq İŞLƏYİR —
> **Operator (briqadir)** girişində nav yalnız Sahə işləri + Materiallar (baxış) göstərir, alış düyməsi
> gizli, Tamamla-da haqq avto «veriləcək» (ödənişi sahib-müdür bağlayır), capex seçimi gizli; header
> profili logindəki e-poçtdan gəlir. Matris cədvəli hələ görüntüdür; bağ scope-u və əsl enforcement
> **backend vəzifəsidir** — bütün client qaydaları server tərəfdə təkrar yoxlanmalıdır ([[Roadmap]] Faza 4).
> Login hələ istənilən e-poçt/parolu qəbul edir (demo).
