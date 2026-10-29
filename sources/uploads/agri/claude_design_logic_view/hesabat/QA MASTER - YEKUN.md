# QA MASTER — YEKUN HESABAT · 2026-08-16

**Prompt:** `uploads/QA MASTER promptu - tam yoxlama (2026-08-16).md` · 5 mərhələ, hamısı icra olunub/bağlanıb.
**Keçid meyarı:** bütün run boyu (M1–M5, 2 reload + 1 corrupt-reload daxil) **JS xətası: 0.**

## 1. İcra xülasəsi
- **M1 — 133 yoxlama:** `QA MASTER M1 cedveli.md` — **89 keçdi · 34 qismən · 16 icra olunmadı (hamısı səbəbli: 9 KÖHNƏLDİ-əvəzlənmə · fixture-ön-şərt · CSV-əl) · KEÇMƏYƏN (reqressiya): 0**
- **M2 — avqust işi:** `QA MASTER M2 - avqust yoxlamalari.md` — **#134–153 (20 yeni yoxlama)**, hamısı canlı icra sübutlu; checklist-ə köçürülməyə hazır
- **M3 — quruluş+matris:** `QA MASTER M3 - quruluş və matris.md` — QA-Bağ sıfırdan tam; limit halları (XSS-yox · 527-limit-yox · 1900-tarix · mənfi-handler)
- **M4 — dağıdıcı:** `QA MASTER M4 - dağıdıcı.md` — K1 corrupt-reload 6/6 (№23 bağlandı) + **YENİ BUG: ikiqat-klik dublikatı**
- **M5 — vizual:** `QA MASTER M5 - vizual qat.md` — ölçülmüş: sub-mətn 2.56:1 · ikonlar 26×26 · mobil font 12.5px (+ səhərki dizayn hesabatı qüvvədə)
- **Yedəklər:** `QA-backup-20260816` (156 299 — bütün QA-dan ƏVVƏL) · `QAMASTER-20260816` (181 928) · `QAMASTER-M4-20260816` (198 956) — üçü də toxunulmaz

## 2. BÜTÜN TAPINTILAR — birləşmiş prioritet siyahısı

1. **[bug · kritik] «Yeni bağ yarat» tam sınıq** — U3 şərhi `const id/who/when`-i udub → ReferenceError (sətir ~6424; 1-sətirlik düzəliş). *Səhər M1-dən, təsdiq gözləyir*
2. **[bug · orta-yüksək] Baza istifadəçidə rol-körpüsü qırıq** — gunel@ → rol '' → «Baxır» yazı-qapısı TƏSİRSİZ (öz yaratdığın istifadəçidə işləyir) — matris təhlükəsizlik təəssüratı yaradır
3. **[bug · orta] İkiqat sürətli klik → DUBLİKAT qeyd** (M4 yeni tapıntı) — gəlir drawer-ində sübutlu; ehtimal bütün drawer-lərdə (tək-nöqtə drawerSave kilidi həll edər)
4. **[risk] Anbar alışında kassa-blok SƏSSİZ** — Məsrəfdəki qırmızı «BLOKLANIB» pattern-i köçürülməli
5. **[risk] Sub-mətn #94a3b8 kontrastı 2.56:1** (WCAG-altı) → mövcud #64748b tonuna keçirmək
6. **[risk] Sətir ikonları 26×26** — mobil 44px minimumu (əlcəkli əl, yanlış-ləğv riski)
7. **[nit] tt-unit tip-yoxlaması yox** («[object Object]» sızması) · **[nit] toast-qalığı blokda** · **[nit] seksiya-cəm uğur-tonu** · **[nit] mobil input 12.5px** · **[nit] 527-simvol ad limiti yox**
8. **[sual] 1900-cü il əkmə tarixi xəbərdarlıqsız** · **[sual] boş cərgəyə ilk əkmədə tutum-amber yoxdur** · **[sual] işçi formasında bağ görünmür** · **[sual] N2 Sahib-retro pending-siz** (öz-təsdiq?) · **[server-qeyd] handler-səviyyə mənfi state-ə düşür (UI+nn qoruyur)**
9. **[əl yoxlaması — 5 dəq]** İxrac CSV drawer · kvartal-sil xəbərdarlığı · impact-gate clip-modalı · nisyə-sətir «Ödəniş al» · Verəcək-kart dərin-keçidi

## 3. Reqressiya vəziyyəti
Avqust kodu (N1/N2/N5/N8/N9/close-lock/tarix-sync/perf/RBAC) üçün örtük quruldu və İŞLƏKDİR: #134–153. 10.08 perf düzəlişi qorunur (33 ms). 16.08 tarix-sync 37 inputda problemsiz. **Köhnə 133-dən keçməyən: 0.**

## 4. Təmizləmə siyahısı (QA-Bağ + f1-ə düşənlər)
QA-Bağ bütövlükdə (kvartal+əkmələr+itki/replant) · kataloq: QA-Müştəri/Təchizatçı/Fındıq/Aport/Qutu/Sığorta/Yerli Kanal/Göl/Rol/İstifadəçi/Fəhlə/Boru/Dərman/Tor çəkmə/Baxış işi/Bim(zibil-unit) · işçilər: QA-Nərmin(**f1-də!**)/Samir/Aygün · texnika: QA-Traktor/Kotan · sənədlər: Sİ-046..049 · MS-056..067 (**MS-062 999 999 ₼ retro — ləğv olunmalı!**, MS-060 dublikat) · GS-017..023 (+1₼ dublikat cütü) · ÖD-056..059 · MA-007..010 · TA-017..019 · LT-002(bağlı)/005/006 · KS-016 · davamiyyət 14.08+16.08 · konfiq dəyişiklikləri (startPoint/rowSpace/doza25/norma30/icarə200/tara25/lot45/terminologiya «QA-Zona»).

## 5. Bərpa təsdiqi
Bərpa BU RUN-da icra olunmayıb — **sahib seçiminə buraxılıb** (data baxış üçün saxlanılıb). 1 addımda mümkündür:
- Bütün QA-nı silmək: `QA-backup-20260816` açarını `agriUserData.v1` üstünə köçür + reload (bayt-dəqiq, M4-də üsul sübutlandı).
- Yalnız MASTER-i geri almaq: `QAMASTER-20260816` ilə eyni əməliyyat.
