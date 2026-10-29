---
type: hesabat
updated: 2026-08-27
tags: [agromanager, çıxarış, fertiqasiya, suvarma, dərmanlama]
---
# Agromanager çıxarış tapşırığı №3 — Suvarma + Dərmanlama (fertiqasiya) · 2026-08-27

> Giriş: demo `https://tests.agromanager.eu` (SSO e-poçt kodu). Claude Code sessiyasına verilir — məqsəd EKRAN ÇIXARIŞI, kod deyil. Əvvəlkilər: №1 (14.08, lot/ixrac) və №2 (N3 yanacaq) — TƏKRAR ETMƏ.
> Kontekst: bizdə fertiqasiya YENİ İŞ NÖVÜ kimi həll olunub («Fertiqasiya (suvarma+dərman)» — bir qeyd, iki fakt). Web-təsdiq: sənaye qaydası (chemigation record) BİR qeyddir — kimyəvi + miqdar + tarix + sahə + bitki bir yerdə. Bu çıxarış: Agromanager suvarmanı və suvarma-ilə-dərmanı NECƏ yazır — müqayisə + sahə adları.

## A. SUVARMA (əsas)
1. **İş növü kataloqu:** TimeRegistration-da iş növləri siyahısını aç — «Irrigatie/Beregening/Irrigation» tipli növ VARMI? Ekran + siyahının tam adları.
2. **Suvarma qeydi:** varsa, bir suvarma qeydi yarat (AZ-FERT-1 adı ilə) — hansı sahələr var: su həcmi (m³/L)? müddət? zona/kvartal? sayğac göstərişi? Yoxdursa «YOXDUR» + suvarma harada izlənir (heç yerdə?).
3. **Su mənbəyi/sayğac:** MyCompany və ya Settings-də su quyusu / sayğac / su-icazəsi qeydiyyatı varmı?

## B. DƏRMANLAMA (Spraybook) — su tərəfi
4. **Spraybook task formu:** dərmanlama taskında SU NORMASI sahəsi (L/ha və ya cəmi litr) varmı? (Hollandiya spuitboek standartında adətən olur.) Sahə-sahə ekran.
5. **Tətbiq üsulu:** task formunda üsul seçimi (çiləyici / damcı-fertiqasiya / əl) varmı? Fertiqasiya seçəndə forma dəyişirmi?
6. **Bağlantı:** dərmanlama taskı suvarma qeydi ilə əlaqələnə bilirmi (bir əməliyyat kimi), yoxsa tam ayrı dünyalar?

## C. NƏTİCƏ MÜQAYİSƏSİ (çıxarışdan sonra bizdə)
- Agromanager-də suvarma modulu yox/zəifdirsə → fərqləndirici siyahımıza girir (yanacaq kimi).
- Su-norması sahəsi varsa → bizim doza-blokun «işçi məhlul (L)» sahəsi ilə tutuşdur, ad/vahid götür.

## Format
`hesabat/Agromanager çıxarış N-fert - nəticələr.md` + `agromanager-screens-fert/` qovluğu. Hər bənd: VAR/YOXDUR + sübut-ekran. Tapılmayan yerlərin siyahısı yazılır.
