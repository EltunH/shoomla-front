# QA MASTER — Mərhələ 3: sıfırdan quruluş + variant matrisi · 2026-08-16

## 3.1. Sıfırdan quruluş — İCRA OLUNDU (M1 gedişində)
QA-Bağ tam sıfırdan quruldu və bütün əsas axınlar üzərindən keçildi: bağ (⚠ bug №1 bypass ilə — «Yeni bağ» sınıq qalır, düzəliş təsdiq gözləyir) → 8 konfiq + sərbəst terminologiya («QA-Zona») → 13 kataloq tabı (CRUD tam dövrə) → kvartal (2 fərqli cərgə qrupu 15×150+5×180, icarəli, R-29 blok) → əkmələr (retro · konflikt-blok · çoxsort · itki −5/−10 · replant +10) → texnika (traktor+aqreqat+sürücü, BAXIM siqnalı) → anbar (nağd/nisyə/2-ci partiya/sayım əskiyi→ziyan/ləğv-kilidi) → davamiyyət (qapılar ×3) → iş planı+Tamamla (sərf FIFO · norma-altı · doza · materialsız-keç · motor-saat · haqq-veriləcək) → maliyyə (gəlir 5 variant: nağd/nisyə-due/retro/beh/lotlu-ixrac · məsrəf/sərmayə/kassa-köçürmə · ödəniş dövrəsi R-24+FIFO R-03 · maaş tam+qismən+dedup) → tara (alis/gonder/qayit+siqnal) → lot (yarat→xərc→satış→close→reopen) → axtarış/filtrlər. Hər mərhələdə reload-persist yoxlanıldı (2 tam reload + storage müqayisəsi). **JS-ERR: 0.**

Qalan quruluş bəndləri: 2-ci kvartal + fan-out №36 · aqro-tövsiyə axını · seksiya-hədəfli əkmə/carve-out — icra olunmadı (context-büdcə; №36 üçün G2 sübutu qüvvədə). İxrac CSV drawer: əl yoxlaması.

## 3.2. Variant matrisi — limit halları (bu raund)

| Hal | Nəticə |
|---|---|
| HTML-teq ad («QA-\<b\>XSS\</b\>») | keçdi — React text-render, inyeksiya YOX (sonra təmizləndi) |
| 527-simvol ad | [nit] limit YOXDUR — qəbul edilir; cədvəldə 45-simvol kəsmə var (R1), amma yazı-qapısı yoxdur |
| Mənfi rəqəm (handler-səviyyə '-50') | [sual/server-qeyd] state '-50' qəbul edir — UI keydown/paste guard (R-22) + nn() hesab-kəsməsi (#39 PASS) qoruyur, hesablara girmir; SERVER təkrarı vacibdir |
| 1e10 qiymət | [müşahidə] state-də qalır; nn() hesabı idarə edir — görünüş formatı yoxlanmadı |
| 1900-01-01 əkmə tarixi | [sual] R-17 yalnız GƏLƏCƏYİ bloklayır — 126 il əvvəlki tarix xəbərdarlıqsız keçir (lotda 30-gün amber analoqu var, əkmədə yoxdur) |
| 0 qeyd / boş hallar | keçdi (boş bağ onboarding · boş siyahı mətnləri M1-də müşahidə) |
| Kassa tam-bərabər | icra olunmadı |
| 100+ qeyd | qismən — 90+ fin qeydi ilə perf 33 ms (#151); 100+ sətirli SİYAHI render/scroll ayrıca yoxlanmadı |
| Mobil | qismən — 3 ekran render (M1 #51b); tam gəzinti M5-ə |
| Rollar | Sahib/Operator/Aqronom keçdi; Mühasib [bug — rol-körpüsü]; Menecer yoxlanmadı |

## 3.3. Məlum bug sinifləri — yekun
1. Saxlanmayan məlumat: bütün yeni qeydlər reload-persist keçdi ✅
2. TDZ çökmə: bütün formalar TAM dolduruldu — çökmə YOX ✅
3. Törəmə status: ləğv→borc-geri (ÖD-056) · FIFO canlı ✅
4. Qəpik: 40+60=100 çəki bölgüsü ✅
5. Kassa bloku: alış+overdraft yolları bağlı ✅ (v2-də «Baxır»-körpü bugu istisna)
6. Ləğv zənciri: ÖD→borc geri · alış→üstüxətli · sərfli-partiya kilidi ✅
7. Deaktiv sızma: sort/işçi süzülmələri ✅
8. Görünməyən düymə: «Yeni qeyd» 13 tabda işlək ✅ (users/goller artıq CRUD-lu — köhnəlmiş istisna)
9. Mobil render: reyestr/lot/gəlir OK ✅
10-11. İkon-sürüşmə/statik rəqəm: xüsusi tapıntı yox (M5 vizual qatında təkrar baxılacaq)

**M3 yeni tapıntıları:** 527-limit [nit] · 1900-tarix [sual] · mənfi-handler [server-qeyd] — heç biri istifadəçi-yolu bugu deyil.
