---
type: roadmap
updated: 2026-07-05
tags: [roadmap, meta]
---
# Roadmap — təsdiqlənmiş fazalar (2026-07-05)

> **28.10 əlavə:** Platforma / Super Admin v1 prototipdə ([[Super Admin]]). Server mərhələsində: tenant izolyasiyası, ayrı admin auth + MFA, impersonation token, platform_audit (P-01…P-10, [[Backend Handoff]]). Müştərilərə benchmark (≥3 tenant) — v2.

> **Trayektoriya (istifadəçi cavabları ilə təsdiqlənib):** prototip bitəndən sonra MƏNTİQ backend
> developer-ə verilir, o yazmağa başlayır — hədəf **ən gec 2-3 ay**. Prototipin son məhsulu = işlək demo +
> backend üçün qayda/məntiq sənədi. Prototipdə reala yaxın TEST datası yazılacaq; real istifadə
> backend-dən sonra. **Mobil rahatlıq sərt tələbdir** (briqadir sahə işlərini telefonda özü yazacaq;
> kassa/köçürmə — müdür/sahib). İxrac formatı: **Excel (.xlsx) + CSV**. İxrac bazarı: əvvəl AZ, sonra
> xarici (PHI data modeli spec-ə indidən).
> Mənbə işarələri: [B]=[[Backlog]] · [R1]=kənar QA audit · [R2]=kənar domen audit · [C]=istifadəçi cavabı.

## Faza 0 — Stabillik (2026-07-05: TAM icra olundu ✅)
- ☑ Məsrəf/Sərmayə TDZ crash düzəlişi [R1] · ☑ overdraft boşluqları (avto-haqq, gəlir ləğvi) [R1] ·
  ☑ paste-mənfi [R1] · ☑ wiki sinxronu (bu sənəd + Backlog/Land Hierarchy/Users&Roles düzəlişləri)
- ☑ mini reqressiya siyahısı — [[Regression Checklist]] (16 axın; 2026-07-05 tam icra: 34 yoxlama,
  30 PASS, 4 fail hamısı harness səhvi — app bugu 0) · ☑ tərs tarix aralığı xəbərdarlığı (iş + audit jurnalı)

## Faza 1 — Maliyyə bütövlüyü + Mobil rahatlıq
1. ☑ Aylıq maaş avto axını — 2026-07-05 İCRA OLUNDU: Məsrəf → «Maaş hesabla» toplu ekranı (canlı test keçdi) [B][R2]
2. ☑ Canlı mayaya tam keçid — 2026-07-05 İCRA OLUNDU: Gəlir xülasəsi + mövsüm marjaları canlı mayadan; maya yoxdursa dürüst «—»; CUR_YEAR dinamik [B][R1][R2]
3. Mobil axın qısaltma — İSTİQAMƏT DƏYİŞDİ (istifadəçi qərarı 07-05, bax [[Decisions]] MVP sadəlik prinsipi):
   çiplər yığışdırıldı; yalnız mövcud addımların yüngülləşdirilməsi (ölçü/sıra/default), yeni UI elementi
   əlavə etmədən; istifadəçi ilə telefonda sürtünmə raundu qalır [C][B][R2]
4. ☑ C12 + partiya (FIFO) qiymət uçotu — 2026-07-05: sərf mənbə-sətir qiyməti ilə; götürmə seçimində qiymət/«qiymətsiz»; qiymətsiz sərf → Maya panelində «NATAMAM» amber xəbərdarlığı [B]
5. ☑ Çoxkvartallı işdə material bölgüsü — 2026-07-05: götürülən miqdar kvartal sətirlərinə bərabər (qəpik-dəqiq) bölünür, sərf öz kvartalının mayasına düşür; canlı test: 100 → 50+50, kvId-lər düzgün [R2]
6. ☑ Alış qeydinin ləğvi — 2026-07-05: Məsrəf/Sərmayə siyahılarındakı alış sətirlərində × → səbəblə ləğv (kassa/borc/anbar təsiri avtomatik geri); toxunulmuş partiya bloklanır. DÜZƏLİŞ yolu qəsdən yoxdur: ləğv + yenidən yaz (kağız-dəftər prinsipi, [[Decisions]]) [B]
7. ☑ Retro («köhnə qeyd») yolu gəlir/məsrəfə — 2026-07-05: üçüncü ödəniş seqmenti; qeyd siyahıya/mayaya düşür, kassaya/borca TOXUNMUR (anbar alışındakı pattern); overdraft bloku retro-da tətbiq olunmur; ləğvi də kassa yoxlamasız [R2]

> **Faza 1 STATUSU (2026-07-05 axşam): 1,2,4,5,6,7 ☑ — kod tərəfi BİTDİ.** Qalan yalnız №3 telefon raundu (istifadəçi ilə birgə, MVP-sadəlik prinsipi çərçivəsində).

## Faza 2 — Rol modeli + hesabat
8. ☑ (əsas hissə) Rol-əsaslı UI — 2026-07-05: Operator (briqadir) nav = yalnız Sahə işləri + Anbar (baxış; alış düyməsi gizli), girişdə ilk ekran Sahə işləri; Tamamla-da haqq seçimi gizli — avto «veriləcək», ödənişi sahib-müdür bağlayır; capex seçimi də sahib-müdürdə. Header profili dinamikləşdi. QALAN: bağ scope + əsl enforcement — backend (Faza 4) [C][R1]
9. ☑ İxrac — 2026-07-05: «İxrac» drawer-i REAL oldu (mock idi): 4 hesabat tipi (maliyyə / sahə işləri / maya / audit) → CSV UTF-8 BOM (Excel birbaşa açır), canlı sətir sayı hinti, audit «ixrac» izi. Native .xlsx — backend mərhələsində [C-5][R2]
10. ☑ (əsas) Tarix cross-check — 2026-07-05: əkmə tarixi gələcəkdə ola bilməz (blok+toast); «Məhsul yığımı» işi kvartalın ən erkən əkmə tarixindən əvvəl yazıla bilməz (blok+toast). İnline-izahlı UI xəbərdarlıqları + gələcək-tarixli iş planı qaydası — backend spec-ə [R1][R2]
11. ☑ Axtarış xanası — 2026-07-05: header axtarışı real oldu (dekorativ idi): kvartal / əkmə / material / iş qeydi (sənəd №) / maliyyə / müştəri-təchizatçı üzrə, hitə klik → aid səhifəyə keçid; Operator yalnız öz bölmələrinin hitlərini görür [B]
12. ☑ Anbar sayım/inventarizasiya — 2026-07-05: hər «Anbarda» material sətrində «Sayım» düyməsi; sistem qalığı vs fiziki sayım → fərq (əskik/artıq) canlı göstərilir. Fərq varsa səbəb MƏCBURİ (≥3 hərf, ləğv modalı ilə eyni qayda). Əskik → köhnə partiyadan FIFO silinir; artıq → ilk partiyaya əlavə. Pula TOXUNMUR (alışda onsuz da yazılıb). Fərq+səbəb Audit jurnalına. Yalnız sahib/müdür (operatorda gizli). [B][R2]
13. «Təmiz başlanğıc» — prototipdə aşağı prioritet; backend spec-də seed/demo rejimi kimi [C][R2]

## Faza 3 — Domen dərinliyi (AZ-first [C])
14. Davamiyyət tabeli / işçi adbaad iş bağlantısı [R2]
15. Yığım faizini real yığım faktlarından hesabla (proqnoz-kopyalama düzəlişi) [R2]
16. İş norması kataloqu [R2]
17. Subsidiya izləmə (AKEA) [R2]
18. Preparat reyestri + doza + PHI: UI bu fazada, **data modeli backend spec-inə İNDİDƏN** [C][R2]

## Faza 4 — Backend handoff paketi (hədəf ≤2-3 ay [C])
19. **Məntiq sənədi:** data modeli + qayda kataloqu (overdraft, FIFO nisyə, maya bölgüsü, kassa=bağ,
    tarix qaydaları) + axın təsvirləri — mənbə: bu wiki + prototip. **SKELET HAZIR (2026-07-05):**
    [[Backend Handoff]] — 10 varlıq + R-01…R-22 qayda kataloqu + 5 axın; sahə-sahə cədvəllər və API eskizi qalır
20. **Server-side təkrar:** client-dəki BÜTÜN yoxlamalar API-də məcburi — prototip boşluqları istehsala köçməsin
21. Auth real + RBAC icrası (rol matrisi spec kimi) [R1]
22. Çoxcihaz/çoxistifadəçi sinxron
23. MVP-sonrası: əsas vəsait reyestri + amortizasiya + yanacaq [B][R2]; hava/şaxta, zərərverici izləmə,
    foto qeyd [R2]; soyuducu/çeşidləmə ([[Decisions]] üzrə təxirdə)

Bağlantılar: [[Backlog]] · [[Decisions]] · [[Product Overview]]
