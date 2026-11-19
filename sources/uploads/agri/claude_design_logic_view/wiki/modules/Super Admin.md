---
type: module
updated: 2026-10-29
tags: [module, platform, admin]
---
# Super Admin (Platforma paneli)

Ayrıca fayl: `Super Admin.dc.html` (kanonik faylın kopyası deyil — CLAUDE.md istisna 2). Platforma operatorunun (Shoomla) bütün müştərilərə (tenant) baxış və idarə paneli. Plan: `hesabat/Super Admin planı - 2026-10-28.md`. Qərarlar: [[Decisions]] 28.10. Server spec: [[Backend Handoff]] «PLATFORMA / SUPER ADMIN» (P-01…P-10).

## Data
- Öz yaddaşı `saPlatform.v1`: `admins[]`, `current`, `tov{tenantId:{status,statusReason,plan,expiry,limit}}`, `notes{}`, `session`, `audit[]` (prepend, silinmir).
- Real müştəri (AgroŞəfa) `agriUserData.v1`-dən **yalnız oxunur**; 6 DEMO müştəri kodda (alma, armud, fındıq, üzüm, nar, şaftalı, gilas). «DEMO daxil» açarı.
- Hesab: sahə = Σ cərgə × uzunluq × cərgə arası (yaddaşdakı kvartallar; koddakı ilkin kvartallar daxil deyil) · əkilmiş = əkmə cərgələri · yığım = tamamlanmış yığım `sortSplit` · satış = ləğvsiz gəlir.

## Bölmələr
- **İcmal** — 7 KPI (müştəri, sahə, əkilmiş, yığım, satış, aylıq gəlir, lisenziya) · «Diqqət tələb edir» (bitib / ≤30 gün / ≥14 gün aktivlik yox / limit dolub / dondurulub) · məhsul sahə barları · məhsul cədvəli.
- **Müştərilər** — axtarış, status + «risk» çipləri, məhsul süzgəci, 6 sıralama, 10-luq səhifələnmə, CSV.
- **Profil** — 7 tab: Xülasə · Bağlar · İstifadəçilər · Aktivlik (real: müştəri auditindən son 40) · Lisenziya (+tarixçə) · Daxili qeydlər · Platforma tarixçəsi. Düymələr: Profilə daxil ol · Lisenziya · Dondur/Aktivləşdir.
- **Lisenziya & tarif** — Başlanğıc 49 ₼/1 bağ · Standart 119/3 · Pro 249/5 · +30 ₼ hər artıq bağ (təxmin; sahib: «hələlik qalsın»). R-51 SƏRT BLOK; səbəb ≥5. Real müştərinin limiti read-only.
- **Sessiyalar** — aktiv sessiya + tarixçə (Dəstək yalnız özününkünü görür).
- **Super adminlər** — əlavə et, rol dəyiş, deaktiv; son aktiv Owner və özünü deaktiv BLOK; icazə matrisi.
- **Platforma auditi** — süzgəc (admin, əməliyyat, «yalnız səssiz», «səssiz dəyişikliklər»), axtarış, 25-lik səhifələnmə, CSV (ixracın özü auditə düşür).

## Rollar
Owner — hər şey · Dəstək — siyahı, profil, A/B giriş, qeyd · Analitik — yalnız İcmal, müştəri adları maskalı («Müştəri A»). Prototipdə admin başlıqdakı seçicidən dəyişdirilir (giriş auditə düşür, aktiv sessiya bağlanır).

## Profilə giriş (impersonation)
- **A · Auditli** — səbəb ≥10 məcburi; müştəri auditinə «Shoomla dəstək (admin)» girişi + sessiya ərzində hər yazı `who='Shoomla dəstək (admin)'`, `rol='Shoomla dəstək'`, `saImp`.
- **B · Səssiz** — səbəb yoxdur; müştəri auditinə heç nə; hər yazı platforma auditinə `imp_change`. ⚠ qeydlərin «yazan»ı müştəri sahibi görünür.
- 30 dəq, bir anda bir sessiya. «Müştəri panelini aç» → `agri FMS.dc.html#saImp=<id>` → kanonik fayl özü Sahib kimi daxil olur, narıncı çərçivə + «Sessiyanı bitir». Bitəndə/vaxt dolanda giriş ekranına qayıdır. Yalnız eyni brauzerdə işləyir (server token — v2).

## Fixlər (28.10)
- Sessiya taymeri ayrıca kiçik element (`Component.cd()`) — səhifə hər saniyə yenidən çəkilmir. Kanonikdə sessiya yoxlaması yalnız vəziyyət dəyişəndə render edir; banner «bitir HH:MM».
- «Müştəri panelinə keç» EYNİ tabda, `location.search` (preview token) saxlanılır — yeni tab «preview token required» verirdi. Kanonikdə «Sessiyanı bitir» → Super Admin-ə qayıdış.
- Demo müştəri sessiyasında keçid yoxdur — banner izah edir.

## Dondurma
Kanonik faylda giriş TAM bağlanır: giriş ekranında «Hesabınız dondurulub — lisenziya tələb olunur» kartı + səbəb; cəhd müştəri auditinə «⛔ giriş cəhdi»; açıq sessiya 15 s-də çıxışa. Dəstək sessiyası keçir. Data silinmir.

## QA (28.10, real UI klikləri, bayt-dəqiq bərpa)
B giriş/çıxış/data yazısı · A səbəb bloku/giriş/çıxış · sessiyanı bitirmə · dondurma bloku — hamısı PASS. → [[Regression Checklist]] #255–260.

Bağlantılar: [[Users and Roles]] · [[Audit Log]] · [[Product Overview]] · [[Backend Handoff]]
