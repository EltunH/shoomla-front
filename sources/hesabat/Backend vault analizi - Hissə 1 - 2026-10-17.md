# Backend vault (Obsidian «agri») analizi — Hissə 1: ümumi mənzərə

17.10.2026 · Mənbə: `uploads/agri/` (backend developerin vault-u). Bu hissədə oxunanlar: CLAUDE.md, NOW.md, index.md, ACIQ-SUALLAR.md, syntheses/project-overview, mvp-roadmap, lint-2026-09-23-design-view, code-sessions/SESSION-STATE, PLAN-mvp2 (başlıqlar), texniki-hesabat 3.03 və 3.11.

## 1. Vault nədir

- Bu vault backend layihəsinin (`agri-api`: NestJS, TypeORM, PostgreSQL 16, PostGIS) bilik bazasıdır, «LLM-wiki» qaydası ilə yığılıb: raw → sources → concepts/decisions → syntheses.
- Fayl sayı çox görünür, amma əksəriyyəti dublikatdır: demək olar hər `.md` faylın `-xxxxxxxx` hash-suffiksli ikinci nüsxəsi var. Real həcm təxminən yarısı qədərdir. Bu dublikatlar Obsidian/sync artefaktıdır. [Ehtimal]
- `claude_design_logic_view/` bizim prototip qovluğumuzun **23.09.2026** tarixli surətidir. Onun son log yazısı `2026-09-23 · 8`-dir.
- Kanon iyerarxiyası belədir: **repo > SESSION-STATE > NOW > resume**. Spec üçün kanon `texniki-hesabat/`-dır, `srs/` köhnəlib.

## 2. Backend harada dayanır (14.10 vəziyyəti)

- MVP-1-in 7 modulu və MVP-2-nin W0–W6 dalğaları kodda, `main`-dədir (`62ba099`). Testlər: unit 470, integration 4 299, hamısı yaşıl.
- Açıq qalanlar: frontend yoxdur (owner-in dostu yazacaq), hosting yoxdur (owner), Brevo e-poçtu real şəraitdə sınanmayıb, CI nəticəsi heç vaxt görülməyib.
- Hər addım üçün gate qaydası işləyir: test, mutasiya testi, code review, security review. Mühəndislik intizamı yüksəkdir. [Əminəm]

## 3. Əsas tapıntı: backend prototipin 23.09 vəziyyətinə bağlıdır

Backend dizayn mənbəyini sonuncu dəfə **23.09**-da sinxron edib. Bizim prototipdə isə 24.09 ilə 17.10 arasında çoxlu biznes qaydası dəyişib və ya yeni yaranıb. Backend bunların əksəriyyətini bilmir. [Əminəm]

| Mövzu | Backend (kodda / spec-də) | Prototip (indi) | Nəticə |
|---|---|---|---|
| Aqronomluq | `agro_tasks`: yalnız mətn, prioritet, OPEN/DONE (W3a, 05.10) | 06.10-dan strukturlu tövsiyə: hədəf, sort(lar), preparat+doza, üsul, son tarix, AQ-№, iş qeydinə ID ilə bağ, «icra olunub», nəticə (təsirli / təkrar), PHI/REI sətri (17.10) | Backend sxemi bizim formanı saxlaya bilmir |
| Göllər | `lakes`: ad, tutum (sərbəst mətn), mənbə; status PLANNED / UNDER_CONSTRUCTION / ACTIVE (25.09) | 02.10: B1–B8 (su faktı, hədd, «suvarır» faktiki və s.) | Backend köhnə modeldədir; tamamlanma şərti də buna bağlıdır |
| Yığımsız sezon | Q5 c: «Ziyan» adı və bayrağı yoxdur, maya «—» | C-3 (23.09): Ziyan jurnalına «yığımsız sezon»; 17.10: xərc 0 olanda Ziyan yazılmır | Ziddiyyət: owner iki fərqli cavab verib |
| Sahəyə çıxış (REI) | `rei_saat` (saat) | 08.10: gün ilə, əl / maşın ayrı (`reiH`, `reiM`) + suvarma (`wash`, saat) | Vahid və struktur fərqlidir |
| İş qeydi sortu | tək sort | 08.10: bir qeyddə bir neçə sort, əmək sort ölçüsünə görə bölünür | Backend-də yoxdur |
| Fertiqasiya | ayrıca iş növü «Fertiqasiya (suvarma+dərman)» | 08.10 Task 18: ayrıca növ deyil, Suvarma + «suya material qatılıb» açarı | Model dəyişib |
| Maaş ödəniş günü | ? (W4a-da ödəniş günü yoxdur) [Ehtimal] | 11.10: «ödəniş günləri» 1–31 / aralıq; 16.10: ay maaşı növbəti ayda ödənir | Gecikmə siqnalları backend-də fərqli çıxacaq |
| Rollar | 6 sabit rol, kodda default (Dəq 5 = a) | Sahib matrisi dəyişir, yeni rol yaradır (U2) | Bilərəkdən v2-yə saxlanıb, ziddiyyət deyil |
| CSV ixracı | 3.16: bağ-bağ, vergül onluq | 17.10: ixrac aktiv bağa tabe, canlı ödəniş statusu, ÖD + anbar alışı daxil | Prototip indi spec-ə yaxınlaşıb, yoxlanmalıdır |

## 4. İradlar (tənqidi)

1. **Sinxronizasiya prosesi yoxdur.** Backend prototipdən «snapshot» götürür, sonra 3–4 həftə ayrı yaşayır. Prototipdə spec-dondurma yoxdur (owner 21.09), ona görə fərq hər həftə böyüyür. Bu, ən böyük layihə riskidir: frontend yazılanda prototipə baxıb backend-də olmayan sahə istəyəcək. [Əminəm]
2. **Eyni sual iki dəfə, fərqli cavabla.** Yığımsız sezonda prototip «Ziyan» deyir, backend «Ziyan yoxdur» deyir (Q5 c). Owner bu sualları iki ayrı söhbətdə cavablayır və cavablar bir-birini görmür. [Əminəm]
3. **Tamamlanma şərti backend-ə ötürülməyib.** Bizim CLAUDE.md-də «Göllər + Aqronom tam forma olmadan layihə bitmir» yazılıb. Backend isə bu iki modulu ən minimal formada bağlayıb («W3a ✅»). [Əminəm]
4. **Vault-un özü ağırdır.** NOW, SESSION-STATE və index çox uzundur. Qısa olmalı olan NOW 3 KB limitə yaxındır, SESSION-STATE isə 227 sətirdir. Dublikat fayllar axtarışda səs-küy yaradır. Bu, sizin layihə üçün yox, onların öz işi üçün nit-dir.
5. **Müsbət tərəf:** spec-də hər qayda mənbə + tarix ilə yazılıb (⚡SRS-v3, R-№). Prototipdəki R-№ sistemi (Backend Handoff) ilə birbaşa üst-üstə düşür, ona görə fərqi sətir-sətir tapmaq mümkündür.

## 5. Təkliflər

1. **«Backend Handoff delta 24.09 → 17.10» sənədi.** Prototipin log-undan bütün biznes qaydası dəyişikliklərini R-№ ilə bir cədvələ yığmaq: nə dəyişdi, köhnə qayda, yeni qayda, səbəb. Bunu backend developerə tək fayl kimi vermək lazımdır. Prioritet: ən yüksək.
2. **Ziddiyyət reyestri.** Owner-in iki tərəfə verdiyi fərqli cavabları (yığımsız sezon, «təsdiqlənmiş» statusu, REI vahidi və s.) bir siyahıda toplamaq, hər biri üçün bir cavab almaq.
3. **Sinxron ritmi.** Hər mərhələnin sonunda (mobil ×4 rebuild ilə eyni anda) prototipin `Backend Handoff.md` faylı yenilənsin və backend-ə «delta» kimi ötürülsün.
4. **Göllər və Aqronom üçün qəbul meyarlarını bir sənəddə yazmaq.** Həm prototip, həm backend eyni sənədə baxsın. Bu sənəd həm də layihənin tamamlanma şərtidir.

## 6. Növbəti hissələr (plan)

- **Hissə 2:** `texniki-hesabat/03-modullar` (18 modul faylı) ↔ prototip, modul-modul: hansı qayda üst-üstə düşür, hansı fərqlidir. Bu ən uzun hissədir, 2–3 sessiyaya bölünə bilər.
- **Hissə 3:** `code-sessions/OWNER-QERARLAR` (1 və 2), `W4-SUALLAR`, `KOD-QERARLARI` ↔ bizim `wiki/Decisions.md`: owner ziddiyyətləri.
- **Hissə 4:** `decisions/` (ADR 0000–0016) və `CONVENTIONS` — arxitekturanın prototipə təsiri (RLS, bağ-bağ reyestr, qəpik/qram tipləri, dövr kilidi).
- **Hissə 5:** rəqib mənbələri (SoftFarm ~55, LiteFarm ~20 transkript) → prototipdə olmayan, dəyərli funksiyalar.
- **Hissə 6:** `syntheses/` (code review, MVP-1 audit, «oyun kimi bağ xəritəsi» planı) və `concepts/` — nə götürmək olar.
