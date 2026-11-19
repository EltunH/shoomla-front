---
type: module
updated: 2026-10-28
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


## 30.09 — Kassa icazəsi + dövr kilidi həvaləsi (Task 5, 25)
- **Kassa icazəsi:** şəxs × bağ × istiqamət («Pul verir» / «Pul qəbul edir»), default YOX, Sahib həmişə. İcazəsiz şəxs Ödəyən/Qəbul edən siyahısında görünmür. Bağlararası köçürmədə göndərən yalnız sistem istifadəçisi. Yer: Reyestr → Sistem girişi & Rollar / İşçilər → «Kassa icazəsi» (modal). Açar `userRegOff['kperm|out|in|Ad|fid']`. → [[Decisions]] 30.09, [[Backend Handoff]] R-53.
- **Dövr kilidi həvaləsi:** eyni modalda «Dövr kilidini idarə edir» (yalnız sistem istifadəçisi). Həvalə alan yalnız irəli çəkir; geri/götürmə = Sahib + məcburi səbəb; həvalə alanın dəyişikliyi Sahibə Xəbərdarlıq + «Gördüm». → R-54.

## 28.10 — Platforma səviyyəsi ([[Super Admin]])
- Müştəri rollarından AYRI **super admin rolları**: Owner · Dəstək · Analitik (`saPlatform.v1.admins`). Real sistemdə ayrı auth + MFA.
- Dəstək sessiyasında müştəri tətbiqi **Sahib** kimi açılır (A-da audit «Shoomla dəstək» möhürlü, B-də müştəri auditinə yazılmır).
- Hesab **dondurulubsa** müştərinin bütün istifadəçiləri üçün giriş bağlıdır (sahib 28.10).
