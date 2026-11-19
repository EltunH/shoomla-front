---
title: W9 review düzəlişləri (T-9.3, T-9.2) — worker-ə T-9.1-dən sonra
type: synthesis
status: active
updated: 2026-11-19
---
Opus high review 2026-11-19. HIGH yox. Hamısı düzəlməlidir (LOW daxil).

**T-9.3 (5ac0502..06635c1):**
- L1 `module-ownership.spec.ts:104` — `lease_area_differs: 'tenure'` əlavə et.
- L2 `lease_area_m2`, `lease_annual`, `lease_area_differs` — `PARALLEL SAFE` (yeni miqrasiya ilə `ALTER FUNCTION … PARALLEL SAFE`, down geri).
- L3 `tenure.service.ts:167` — 422 `3.4.5-amount` details.field: sahəni dəyişən hansıdırsa (`contractAreaM2` yalnız sahə dəyişəndə), test `lease-contract-area.spec.ts:210`.

**T-9.2 (06635c1..77d6711):**
- M1 deaktivasiya (`user.service.ts:604`) və OWNER-ə yüksəltmə (`:557`) `period_lock_delegate=false` yazsın + jurnal (kassa presedenti); OWNER-də `{enabled:false}` 422 yox, eyni-dəyər yolu (yoxlama sırası). Test: deaktiv→aktiv→forward 403; owner→manager → bayraq false.
- L1 `holdDelegate` kilid altında scope-u da (all_farms + user_farm_scopes) qaytarsın, `farm-settings.service.ts:271` onu işlətsin; deterministik test.
- L2 `AND active` üçün deterministik test (kilid tutulmuşkən deaktivasiya → 403), `[401,403]` yox.
- L3 koordinator qərarı: görülməmiş bildiriş varsa `lock_notice_old` saxlanılır (COALESCE, Sahib A→C görür); test.
