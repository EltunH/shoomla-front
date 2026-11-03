---
type: backlog
updated: 2026-10-30
tags: [backlog, meta]
---
# Backlog — görüləsi işlər

> **27.10 təmizliyi:** 21.07–26.10 arası bütün günlük planlar və «köhnə» bölmələr [[Backlog arxivi]]-nə köçürüldü (heç nə silinməyib, bölmə «## ⤓ 27.10 arxivi»). Səbəb: köhnə ☐ işarələri (məs. 15.10 bug 1–4, 16.10 B1–B3 ilə bağlanıb) növbəti sessiyalarda yanlış iş seçilməsinə səbəb ola bilərdi. Qayda: yeni açıq iş YALNIZ bu faylın aşağıdakı 5 qrupuna yazılır; bağlanan iş [[log]]-a gedir.

## ▶ «SUPER ADMIN» (sahib 28.10) — ☑ v1 İCRA OLUNDU (28.10): `Super Admin.dc.html` + kanonik inteqrasiya (A/B sessiya, dondurma) + mobil ×4 + Handoff «PLATFORMA». Açıq: tarif qiymətləri (sahib: hələlik qalsın) · v2 server (P-01…P-10) · «tab donur» — sahibdən: hansı tab, nə vaxt (log 29.10·1). ☑ #257 A-rejim rol turu PASS (29.10·5) · ☑ mobil ×4 (30.10).
**İstək:** sahib üçün super admin paneli — BÜTÜN müştərilərə (tenant) giriş + statistika: kim, neçə ha yer, hansı məhsul, neçə ha əkib, neçə ton yığıb, neçəyə satıb və s.
**Proses:** ① webdə dərin araşdırma (SaaS super-admin / aqro-FMS platforma analitikası, multi-tenant, məxfilik) ② plan yazılır ③ sahib TƏSDİQ verəndən sonra iş başlayır. Təsdiqsiz kod yox.
**Sahib cavabları (28.10):** ① ümumi statistika + hər müştərinin profilinə giriş + tək-tək data (hamısı) ② bağ-limit lisenziyası paneldən idarə olunur ③ bir neçə super admin yaradıla bilər (rollar/icazələr + giriş auditi lazımdır).
**Planda mütləq cavablanmalı (28.10 qeydlərim):** prototip localStorage-dadır → müştərilər arası panel əslində SERVER tələb edir (v2 Database, R-21 DENY-default/ID-scope ilə toqquşma) — prototipdə demo-tenantlarla maket? · müştəri datasına giriş üçün razılıq (müqavilə/istifadə şərtləri) + giriş auditi · tək-tək müştəri datası ya yalnız aqreqat · lisenziya (farmLimit) idarəsi panelə girirmi · Shoomla Demo ilə əlaqə.

## ▶ YENİ SESSİYA BURADAN (30.10)
**30.10 vəziyyəti:** #257 PASS · dashboard 4a (12 ay) · R-07g (yığımdan sonrakı xərc → gələn sezon) · mobil ×4 30.10 versiyası. Aqronoma 2-ci tur sənədi hazırdır (`hesabat/Aqronoma suallar - 2-ci tur - 2026-10-29.docx`) — sahib göndərir, cavab gözlənilir.
**Vəziyyət:** kodda açıq məcburi iş yoxdur. Növbə: ① sahib Aqronom məlumatı gətiribsə → 02.10 qaralama A (A1–A8 kodda) ilə tutuşdur → düzəliş → yekun ssenari turu (tövsiyə → iş qeydi → fərqli doza + səbəb → plan↔fakt → nəticə → audit, mobil) ② yoxsa — sahibin real istifadəsindən tapıntılar ③ sonda: Task 22 → yekun data sıfırlanması / təhvil.

## 1. ★ Tamamlanma şərti (sahib 24.09) — bunsuz layihə BİTMİR
- ☑ **Suvarma & Göllər** — 26.10·10 sahib təsdiqi (S9 GlobalGAP → v2).
- ⧖ **Aqronom** — A1–A8 kodda (06–08.10). 1-ci tur cavabları (WhatsApp) 29.10 analiz olundu: ~5/15 tam; çatışmayan → **2-ci tur sənədi** `hesabat/Aqronoma suallar - 2-ci tur - 2026-10-29.docx` (★ 15 sətirlik preparat cədvəli ad·aktiv maddə·doza·PHI·maks. say·interval · PHI qaydası/sayma · doza vahidi və % · nəticə qeydi · siyahı/faza · hazırlıq meyarları). Sahib göndərir. Lazım olacaq data (gələndə): 10–20 real preparat (ad · doza · PHI · çıxış), hədəf adları, PHI gün qaydası, şərti A9–A12. Sənəd: `hesabat/Qəbul meyarları QARALAMA - Aqronom və Göllər - 2026-10-02.md` (§A).

## 2. Sona qalan
- ☐ **Task 22 zay məhsul** — ətraflı sual forması (satılır/atılır · sort/kvartal bilinirmi · nə vaxt ayrılır · normal ildə zay %), sonra 2 variant + rəqəmli nümunə.
- ☐ **Yekun data sıfırlanması / təhvil** — yalnız Aqronom ☑-dan sonra. QA/Test bağları o vaxta qədər SİLİNMİR (sahib 24.09).
- ☐ Başlıqdakı 🖥/📱 görünüş düyməsini sil (sahibin əmri ilə).
- ☐ **Shoomla Demo** kanonikdən yenidən qurulması — yalnız sahib post seriyası deyəndə.

## 3. Sahibin əl işləri
- ☐ Real istifadəyə başlayanda: köhnə borclar Kassa & Balanslar → «+ İlkin qalıq» ilə · nağd pul «Kassa sayımı» ilə · anbar Materiallar → İmport (ilkin qalıq).
- ☐ Real bağlara maaş başlanğıc ayı (Reyestr → Tənzimləmələr → Əmək & Ödəniş; bir dəfə, dəyişməz) — yazılmasa maaş avto-hazırlanmır.
- ☐ `mobil/agri-mobil-telefon.html` → telefona (**30.10 versiyası**: 4a qrafik + R-07g daxil).
- ☐ Test qalıqları: QA-Aygün Sentyabr 250 ₼ · «Brauzer yaddaşı» → `__snapB0610`.
- ☐ Mobil REAL CİHAZ testi (iPhone): doza axını uçdan-uca · yanacaq · toolbar · Sezonlar.
- ☐ Sahibin 06.10 axşamkı 7 «Görüldü» qeydi yaddaşda yox idi — lazımsa yenidən.

## 4. Sahib qərarı gözləyən kiçik məsələlər (v1 / v2 etiketi verilməlidir)
- ☑ İmport/ixrac — 27.10 v1 hissə kodda (anbar ilkin qalıq importu · kvartal CSV · tabel CSV); v2 siyahısı [[Decisions]] 27.10.
- ☑ Tərəflərin ilkin borc qalığı — 27.10 kodda ([[log]] 27.10·3). İstəyə görə sonra: CSV importu.
- ☑ MOBİL ×4 — 27.10·4 (sahib telefona köçürür).
- ☑ **Bağ-limit lisenziyası** — 28.10 sahib: «indiki kimi qalsın» (kod 17.08/28.08).
- ☑ **S2d işçi ödəniş qrafiki** — 28.10 sahib: «qaydasındadır» (Task 24 ilə həll).
- ☐ Loqo Shoomla 1c kanonikə (başlıq + giriş + favicon). Domen shoomla.az ALINIB (sahib 28.10); TM: WIPO Global Brand DB + reyestr.copat.az (571 açar söz: Shoomla/Shumla/Şumla) — 28.10 boş. Növbəti: alətin işlədiyini məlum nişanla yoxla → ərizə (9, 42-ci siniflər).
- ☐ Audit: `mxAddNov` əvvəllər auditi 1 sətirlə əvəz edirdi (06.10 fix) — köhnə itki test.json ilə müqayisə [Təxmin].
- ☐ UX: tozlandırıcı ağacın yeri (aqronoma). (köçürülüb + ÷ N sətir — 28.10 kodda.)
- ☐ Tara: tərəfdən BAŞQA bağa qaytarma B-nin növündə görünmür (yol: A-ya qaytar + köçür) — sənədli məhdudiyyət, v2 adayı.

## 5. Real istifadə
- ☐ Sahib 1–2 həftə real data yazır (günəmuzd, satış, sahə jurnalı, maaş) → tapıntılar bura → düzəliş + reqressiya ([[Regression Checklist]]).

## Arayış (qüvvədə qalan siyahılar)
### v2
- ☐ Perf: kvartal səhifəsi ~150 ms (sahib 28.10: ehtiyac yoxdur).
- ☐ Xırda nit-lər (27.08): toast-qalığı · seksiya-cəm tonu · ilk əkmədə tutum paneli · N9 ixrac-bayrağı · N2 operator-retro · «Köçürmə» axını · `xpOver` sıfırlanmır.
- ☐ Database (server) — sahib 26.09 (yuxarı №5).
- ☐ Lot bağlanıb (avto-ziyan yazılıb) SONRA satış ləğv olunsa, qalıq qayıdır, amma ziyan qeydi köhnə qalır [ehtimal, kod izi] — lotu yenidən aç → bağla yolu var.
- ☐ Norma medianı sort/məhsul + mövsüm üzrə ayrılsın (real data 1–2 həftə yığılandan sonra qərar).
- ☐ Qiymətləndirmə metodu FIFO ↔ orta çəkili (keçid tarixi ilə — retro problemi).
- ☐ Dövr kilidi: «ayı bağla» sihirbazı · lot yaratma/bağlama guard-ı.
- ☐ Scouting/müşahidə modulu (7f spec arxivdə).
- ☐ Yanacaq: YN-qəbz ləğvi · jurnalda gün/tərəf qruplaşdırma · norma iş-növü səviyyəsində + sürücü qənaət kəsimi.
- ☐ Doza xırdaları (7c): «L/ha» göstəricisi · fertiqasiya solL konvensiyası · göl su-mühafizə bayrağı.
- ☐ Preparat partiya-girişi (7e, GlobalGAP izi) · «neçə ha örtdüm» düsturu.
- ☐ Əsas vəsait reyestri (alış/amortizasiya/silinmə — Texnika A7 qismən örtür).
- ☐ İşçi-bağ SELECT · «Bütün bağlar»da eyni tərəf iki adla → VÖEN/ad oxşarlıq xəbərdarlığı · «X bağından seçərək gətir».
- ☐ Yığılmış cavan kvartal qoyuluşunun amortizasiyası (C-4, ekmeLifeDef).
- ☐ R-07g: maya-izahat CSV-də «növbəti sezona keçən / keçən sezondan» ayrıca sətir (30.10).
- ☐ Dashboard 4b — kassa qalığı xətti: ilkin qalıqlar daxil ediləndən sonra (sahib 30.10: indi 4a).
- ☐ Eyni torpaqda ildə iki fərqli əkin (tərəvəz) — kvartal→məhsul modeli dəyişməli; yalnız tərəvəz planı olsa (29.10 müzakirə).

### Backend-ə (prototipdə yox)
- ☐ Kapital-qoyuluş inteqrasiyası spec-i · server R-21 (DENY-default/ID-scope) · .xlsx formatları · kassa əməliyyatları importu (tranzaksiyalı).

### Qaydalar (iş deyil — qüvvədədir)
- Median gigiyenası: test qeydini LƏĞV et — ləğvli qeyd norma pəncərəsinə düşmür (prioritet aşağı: median kənar dəyərə davamlıdır; sonda data sıfırlanır).

### Sənədli məhdudiyyətlər (qəsdən — istinad üçün)
- İtki (#15) əkmə səviyyəsindədir — cərgə saylarına paylanmır.
- Terminologiya (P5) dinamik mətnlərə tətbiq olunur; wizard-dakı bir neçə statik cümlə orijinal terminlə qalır.
- Araya salma (#14): tarixi iş qeydləri köhnə kvartal adını saxlayır (kağız-dəftər); user materiallarının loc-u yenilənir, demo materiallarınki yox.
- Köhnə test qeydlərində rowRange möhürü yoxdur — test kvartalları yenidən yaradılmalıdır.
- Kvartal cərgəsi azaldılanda kəsilən cərgəyə istinadlı material qeydi qalır (F-4 nişanı ilə).

