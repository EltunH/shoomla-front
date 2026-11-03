# SUPER ADMIN paneli — plan (QARALAMA, sahib təsdiqi gözlənilir)
28.10.2026 · Mənbə: [[Backlog]] «SUPER ADMIN» · Təsdiqsiz kod yazılmır.

## 0. Əsas fikir
Super admin = platforma operatorunun (Shoomla) paneli; müştəri (tenant) panelindən AYRI səth. Prototip localStorage-dadır → real müştərilər arası data yoxdur. Həll: **1 real tenant (indiki yaddaş, canlı hesab) + 5–7 DEMO tenant (sintetik, «DEMO» etiketli)**. Əsl icra (tenant izolyasiyası, giriş, MFA) — server, v2.

## 1. Araşdırma nəticələri (qısa)
- **Impersonation (müştəri profilinə giriş):** sənaye praktikası — default yalnız-oxu, vaxt məhdud (15–30 dəq), məcburi səbəb, ekranda daimi «impersonation» çərçivəsi, «Çıx» düyməsi; hər addım audit-də «adminX müştəri adından» kimi yazılır.
- **Audit:** impersonation jurnalı dəyişməz (append-only), ümumi logdan ayrı, girişi yalnız Owner roluna; müştəri soruşanda «kim nə vaxt baxıb» cavabı verilə bilməlidir.
- **Razılıq (AZ qanunu, 2010 «Fərdi məlumatlar»):** məxfi fərdi məlumatın emalı yazılı razılıqla; operator razılığı sübut edə bilməlidir. → İstifadə şərtlərində bənd + tenant səviyyəsində «Dəstək girişinə icazə» bayrağı.
- **Aqro-data prinsipləri (Ag Data Transparent):** data fermerindir; aqreqat/anonim istifadə izah olunmalı, tək təsərrüfat tanınmamalıdır. → Statistika daxili istifadə üçün; müştərilərə benchmark göstəriləcəksə — min. 3 tenant həddi (v2).

## 2. Modullar (v1 — prototip)
| # | Ekran | Məzmun |
|---|---|---|
| P1 | **İcmal** | müştəri sayı (aktiv/DEMO) · cəmi ha · əkilmiş ha (məhsul üzrə) · yığım t · satış ₼ · son aktivlik · lisenziya doluluğu |
| P2 | **Müştərilər** | siyahı (mobil: kart), axtarış, süzgəc (məhsul/region/status), səhifələnmə (DOM ≤1 500) |
| P3 | **Müştəri profili** | xülasə (bağlar, ha, məhsul, yığım, satış, maya) · istifadəçilər · lisenziya · «Profilə daxil ol» |
| P4 | **Lisenziya** | farmLimit dəyiş (səbəb məcburi) · R-51: limit < aktiv bağ → SƏRT BLOK · tarixçə |
| P5 | **Super adminlər & rollar** | rollar: Owner (hər şey) · Dəstək (profilə giriş, lisenziya yox) · Analitik (yalnız İcmal, ad-sız) · əlavə/deaktiv |
| P6 | **Giriş auditi** | append-only: kim · hansı tenant · səbəb · başlama/bitmə · rejim (oxu/yazı) · edilən dəyişikliklər |

**Impersonation axını:** «Daxil ol» → səbəb* (≥10 simvol) → rejim (default «yalnız baxış») → tenant paneli narıncı çərçivə + banner «Siz X adından baxırsınız · 30:00 · Çıx» → çıxışda audit sətri bağlanır. Yazı rejimi yalnız tenantda «icazə» bayrağı varsa.

## 3. Tənqidi qeydlər / risklər
1. **«Tək-tək data (hamısı)» — hüquqi risk [Ehtimal].** Satış qiyməti, işçi adları, maaş məxfi sayılır; razılıq bəndi olmadan giriş qanunla toqquşa bilər. Kod deyil, müqavilə məsələsidir — v1 UI-da «razılıq bayrağı» göstərilir, mətni hüquqşünas yazır.
2. **Yazı rejimi sərt blokdur (dizayn dilinin istisnası).** Səbəb: təhlükəsizlik bütövlüyü — pul/məntiq bütövlüyü kimi; amber kifayət etmir, çünki səhvən müştərinin pulunu dəyişmək geri qaytarılmaz etimad itkisidir.
3. **Super admin girişi müştəri girişi ilə eyni login ekranında olmamalı [Əminəm].** Real sistemdə ayrı domen/route + MFA. Prototipdə: ayrıca demo login (superadmin@…), lakin sənəddə «server-də ayrı» qeydi.
4. **DEMO tenantlar real statistikanı çirkləndirə bilər.** İcmalda «DEMO daxil et» açarı (default: açıq prototipdə, server-də yoxdur).
5. **Kanonik fayl qaydası:** P1–P6 `agri FMS.dc.html` daxilində ayrı «Platforma» qabığı kimi (yeni fayl yox). Alternativ — ayrıca `Super Admin.dc.html` (daha təmiz, amma «tək nüsxə» qaydasına istisna tələb edir). Tövsiyə: daxildə [Ehtimal — performans ölçüləcək].
6. **Shoomla Demo:** toxunulmur (ayrı açar, sinxron deyil).

## 4. v1 / v2
- **v1 (prototip):** P1–P6 UI, demo tenantlar, client-side rol qapısı, impersonation banner+taymer, audit (yeni açar `platformAudit`, persistUser qaydası: `[{yeni}, ...köhnə]`).
- **v2 (server):** tenant izolyasiyası (R-21 DENY-default + tenant_id scope), ayrıca admin auth + MFA, server-side impersonation token, müştəriyə «kim baxdı» hesabatı, benchmark (≥3 tenant), DB.

## 5. Mərhələlər (hər biri klik-tur + JS-QA ilə)
M1 demo tenant data + P1 İcmal · M2 P2/P3 · M3 impersonation + P6 audit · M4 P4 lisenziya · M5 P5 rollar · M6 mobil yoxlama + Backend Handoff bölməsi.

## 6a. Sahib cavabları (28.10 forma)
- Yer: **ayrıca fayl** `Super Admin.dc.html` → «tək nüsxə» qaydasına 2-ci istisna (Shoomla Demo kimi); eyni origin-dən `agriUserData.v1`-i YALNIZ OXUYUR.
- Yazı rejimi: **həmişə (səbəblə)** · Müştəri auditdə görür: **xeyr** · Rollar: Owner + Dəstək + Analitik.
- Demo: 6 müştəri, məhsullar: alma, armud, fındıq, üzüm, nar, şaftalı, gilas (qarışıq).
- Plan: **düzəliş (sahib 28.10):** profilə giriş üçün **2 düymə**:
  - **A «Auditli giriş»** — girişin özü + edilən HƏR dəyişiklik auditə düşür.
  - **B «Səssiz giriş»** — giriş auditə DÜŞMÜR; amma hər dəyişiklik səbəb (məcburi) istəyir.
  - Açıq sual: B-də dəyişikliklər (səbəbi ilə) müştəri auditinə yazılırmı? Platforma auditi (P6, yalnız Owner görür) B sessiyasını qeyd edirmi?
  - **YEKUN (sahib 28.10):** B — səbəb İSTƏMİR · müştəri auditinə HEÇ NƏ düşmür · giriş + bütün dəyişikliklər PLATFORMA auditinə (P6) düşür.
  - Texniki nəticə: impersonation kanonik `agri FMS.dc.html`-i bayraqla açır (sessionStorage `saImp` = {admin, rejim A|B, başlama}) → banner + taymer; A-da audit `userAudit`-ə «Shoomla dəstək» möhürü ilə, B-də yalnız `platformAudit`-ə. Kanonik faylda kiçik dəyişiklik lazımdır (persistUser audit yönləndirməsi). B-də qeydin «yazan» sahəsi müştəri istifadəçisi kimi görünəcək.
- Mənim etirazım: «həmişə yazı» + «müştəri görmür» birlikdə = müştəri datasında görünməz dəyişiklik. Kompromis təklifi: baxışlar gizli, amma admin YAZISI müştəri auditində «Shoomla dəstək» möhürü ilə görünsün.

## 6. Sahibdən təsdiq lazım olan qərarlar
1. Yer: kanonik fayl daxilində / ayrıca fayl
2. Impersonation yazı rejimi: heç vaxt / tenant icazəsi ilə / həmişə
3. Müştəri öz auditində «Shoomla adminı baxdı» görsünmü
4. Demo tenant sayı və məhsul qarışığı (default: 6, alma/üzüm/fındıq/nar)
5. Planın özü: təsdiq / düzəliş
