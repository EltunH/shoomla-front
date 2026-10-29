# Sistem girişi & Rollar — istifadəçi idarəetməsi planı — 2026-08-05

Sahib istəyi: «istifadəçiləri necə düzəldirik / əlavə edirik + rol-permission planı». **Kod yazılmayıb — plan təsdiq gözləyir.**

## Hazırkı vəziyyət
- 3 real login (Sahib · Operator/briqadir · Aqronom), statik siyahı — add/edit YOXDUR.
- Rol matrisi artıq real nav-dan törəyir, amma OXUNUŞDUR (dəyişilmir).
- Giriş nəzarəti e-poçta bağlıdır (sahib@/resad@/aqronom@); real auth backend işidir (R-21).
- «Kassadan ödəyər» açarı işləyir (D-10).

## Dünya praktikası (əvvəlki araşdırmadan)
- RBAC: istifadəçiyə ROL verilir, icazələr rola bağlıdır — istifadəçi yalnız roluna lazım olan ekranları görür (minimal icazə prinsipi).
- Hesab SİLİNMİR — deaktiv edilir (Oracle ERP: inactivate; bərpa mümkün).
- İcazə dəyişiklikləri audit izinə düşür.
- Admin (bizdə Sahib) özünü kilidləyə bilməməlidir — admin rolu həmişə tam səlahiyyətli qalır.

## Plan — 4 mərhələ (U1–U4)

**U1 — İstifadəçi CRUD (prototip səviyyəsində real işləyən):**
- «+ Yeni istifadəçi» modalı: Ad Soyad* · E-poçt* · Rol (3 realdan seçim) · Bağ əhatəsi (Bütün bağlar / konkret bağ) · Qeyd.
- userSysUsers persist qatı (baza 3 hesab + istifadəçi əlavələri); edit modalı (e-poçt kilidli — hesabın açarıdır); SİLMƏ YOX — yalnız deaktiv switch (praktika).
- Login ekranı yeni e-poçtu TANIYIR: currentUserName/currentUserRole artıq state-dən oxuyur → yaradılan Operator ilə girəndə yalnız icazəli tablar görünür (canlı sübut).
- Parol: MVP-də demo (istənilən parol keçir) — formada dürüst qeyd; real parol/auth backend (R-21).
- Deaktiv istifadəçi ilə giriş bloklanır («hesab deaktivdir» mesajı).
- Hər əməliyyat auditə: «İstifadəçilər» modulu (yaradıldı/redaktə/deaktiv).

**U2 — Rol icazələri CANLI (matris redaktə olunur):**
- Matris xanaları Sahib üçün klik-toggle olur → cfgRolePerms[rol][modul] persist (default = indiki qaydalar).
- Nav gating (_navAllowed) matrisdən törəyir — icazəni söndürəndə həmin rolun görünüşü DƏRHAL dəyişir.
- Sahib sütunu KİLİDLİ (lockout qorunması — admin həmişə tam).
- Dənəlik: yalnız TAB GÖRÜNÜRLÜYÜ (MVP); «yaza bilər / silə bilər» səviyyəsi backend işi — matris altında dürüst qeyd.

**U3 — Bağ əhatəsi TƏTBİQ olunur:**
- İstifadəçinin əhatəsi konkret bağdırsa: bağ seçici yalnız o bağı göstərir, «Bütün bağlar» rejimi bağlıdır. (İndiki «scope» sadəcə mətn idi — yalan; ya tətbiq, ya çıxarılmalıdır.)

**U4 — Sənədləşmə:**
- Backend Handoff R-21 genişlənməsi: user cədvəli sxemi, rol enum, icazə matrisi, deaktiv semantikası, parol/auth tələbləri.
- Wiki modul səhifəsi yenilənməsi.

## Sahibə suallar
1. **Parol:** MVP-də parolsuz demo qəbuldur? (real parol backend-də)
2. **Rollar:** yalnız 3 hazır rol + icazələrinin konfiqi (təklifim), yoxsa YENİ rol yaratmaq da olsun? (custom rol = backend-ə yaxın böyük iş)
3. **Dənəlik:** tab görünürlüyü kifayətdir (təklifim), yoxsa əməliyyat səviyyəsi də (əlavə et/sil icazələri)?
4. **Kim idarə edir:** yalnız Sahib rol/istifadəçi dəyişə bilər (təklifim)?
5. **Sıra:** U1→U2 bu paketdə, U3 ayrıca? Yoxsa hamısı birdən?
