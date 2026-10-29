---
type: hesabat
updated: 2026-08-18
tags: [agromanager, demo, claude-code, çıxarış, n3, yanacaq]
---
# Agromanager DEMO — Claude Code çıxarış tapşırığı №2 (N3 Yanacaq) · 2026-08-18

> Giriş: sahibdə (demo access — `https://tests.agromanager.eu`, SSO e-poçt kodu). Bu sənəd Claude Code sessiyasına verilir — məqsəd EKRAN ÇIXARIŞI + MODEL CAVABLARI, kod deyil.
> Kontekst: `uploads/hesabat/Agromanager çıxarış - nəticələr.md` (14.08 №1 çıxarış — lot/close/ixrac; TƏKRAR ETMƏ). Tenant demək olar boşdur; «AZ-» prefiksli test qeydləri artıq var.
> **İş fərziyyəmiz [Ehtimal]: Agromanager-də yanacaq/çən uçotu YOXDUR** (web-yoxlama 18.08: maşın tərəfi GPS-telemetriya + baxım xatırlatması). Bu çıxarışın məqsədi fərziyyəni SÜBUTLA təsdiq/təkzib etmək + maşın-reyestr dizaynını N3 üçün istinada götürmək.
> Bizim həll ediləcək dizayn: **N3 Yanacaq** — çən + alış/verilmə/sayım + FIFO + l/motor-saat norması (spec: `hesabat/N3 Yanacaq analiz - 2026-08-18.md` §9).

## Çıxarış qaydası (14.08 ilə eyni)
- Hər bənd üçün: ekran görüntüsü (tam səhifə) + sahə-sahə qeyd (sahə adı · tip · məcburi? · default) + axının addım sırası.
- Demo datası ilə REAL axın icra et (qeyd yarat-bax), yalnız baxmaqla kifayətlənmə — icazə verirsə. Yaratdığını «AZ-N3-» prefiksi ilə adlandır.
- Tapılmayan/olmayan şeyi «YOXDUR» kimi açıq yaz — sükut «baxılmadı» sayılır. AZ interfeysi maşın tərcüməsidir — dəqiq semantika üçün URL-dəki holland adına söykən.

## A. YANACAQ MÖVCUDLUĞU (fərziyyə yoxlaması — ən vacib)
1. **Qlobal axtarış:** üst menyular + Tənzimləmələr içində «brandstof / fuel / diesel / mazout / tank» axtar (menyu adları, settings siyahıları, kataloqlar). Hər tapıntı: URL + ekran. Tapılmasa — «YOXDUR» + baxdığın yerlərin siyahısı.
2. **Stok/Voorraad kataloqu:** yanacaq MƏHSUL/material kimi əlavə oluna bilirmi (sərbəst material kataloqu varmı, vahidi litr ola bilirmi)? Yoxsa stok yalnız meyvə/qablaşdırmadır?
3. **Maşın xərcləri:** hər hansı yerdə maşına xərc bağlamaq olurmu (təmir, yanacaq, saat tarifi)? Invoicing → tarif siyahılarında (`FacturatiePrijsLijst`) maşın-saat/yanacaq sətri növü varmı?

## B. MAŞIN REYESTRİ (N3 istinad dizaynı)
4. **MyCompany → Machines/Materieel:** reyestr ekranı — sahə-sahə (ad, növ, il, saat sayğacı? norma sahəsi? sürücü təhkimatı?). Yeni maşın yaratma formu.
5. **Baxım/inspection xatırlatması:** maşın kartında baxım tarixi/interval sahələri — necə qurulub (bizim nextServiceH ilə müqayisə).
6. **TimeRegistration:** iş qeydində maşın seçimi varmı? Seçiləndə nə yazılır (saat? operator?) — iş qeydi → maşın hesabat kəsimi varmı?
7. **Spraybook task:** dərmanlama taskında traktor/çiləyici seçimi + task-ın XƏRC hesabı (varsa): xərcə maşın komponenti girirmi (saat tarifi? yanacaq?), yoxsa yalnız preparat dəyəri?
8. **GPS modulu:** machine controller parametrlərində yanacaq sərfi/axını (fuel flow) çıxışı varmı, yoxsa yalnız təzyiq/sürət/axın (çiləmə mayesi)?

## C. İKİNCİ DƏRƏCƏLİ (vaxt qalsa)
9. Maşın üzrə hesabat/kəsim ekranı (saat, task sayı) — hər hansı «machine utilization» görünüşü.
10. TimeRegistration-da işçiyə texnika-saat ödənişi ayrıca tariflənirmi (bizim saatlıq-sürücü modeli ilə müqayisə).

## Nəticə formatı
`hesabat/Agromanager çıxarış N3 - nəticələr.md`: bənd-bənd cavab (VAR/YOXDUR + sübut) + screenshot qovluğu `hesabat/agromanager-screens-n3/`. Sonra bizdə: nəticə N3 spec-ə 1 abzas «rəqib təsdiqi» kimi düşür; spec dəyişməzsə kod başlayır (spec onsuz da tamdır — çıxarış blokedici DEYİL).
