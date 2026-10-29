# Qarşılaşdırma: Audit v1 (2026-07-05) × Audit v2 (2026-07-07)

## v1 tapıntılarının bugünkü statusu

### ROL 1 (QA)
| v1 | Status |
|---|---|
| K1/K2 TDZ crash (Məsrəf/Sərmayə) | ✅ 07-05 həll; v2-də təkrarlanmadı (bu gün 1 yeni TDZ yarandı və dərhal tutuldu — sinif riski aktualdır) |
| Y1 avto-haqq overdraft | ✅ 07-05 həll (cWageOver bloku) |
| Y2 ləğv → mənfi kassa | ✅ 07-05 həll (fcOver) |
| Y3 auth yoxdur | ⏳ AÇIQ — v2 K2 ilə eyni (backend Faza 4, qəbul edilmiş) |
| Y4 RBAC icra olunmur | ⏳ QİSMƏN — Operator/Aqronom nav+UI gizlətmələri quruldu; əsl enforcement backend (R-21) |
| O1 statik 0.37 + CUR_YEAR | ✅ 07-05 həll (canlı maya, dinamik il) |
| O2 yığım faktı proqnozdan | ⏳ AÇIQ (Roadmap F3 №15) — v2-də buraxılmışdı, bura qaytarıldı |
| O3 tarix qaydaları | ✅ F2-10 + bu gün genişləndi (ödəniş ≥ borc tarixi; nisyə due keçmiş-blok) |
| O4 paste-mənfi | ✅ 07-05 + bu gün fakt xanası sanitize |
| O5 böyük input cap-sız | ◐ QİSMƏN — wizard >500 m amber; ümumi hədlər yoxdur |
| O6 localStorage sxem validasiyası | ⏳ AÇIQ — v2 K1 ilə EYNİ (hər iki audit razıdır: növbəti qoruyucu bu olmalıdır) |
| A1 extraMatRows yetim | ◐ PASSİVLƏŞDİ — A3 səhər-götürməni ləğv etdi, yeni extraMatRows yaranmır; köhnə qalıqlar üçün kvDel süzgəci hələ yoxdur |
| A2 artıq ödəniş izahsız | ✅ bu gün: sarı avans xəbərdarlığı + «Ödəniş al» geri-alma + intro mətnləri |
| A3 audit «dəyişməz» iddiası | ⏳ AÇIQ (backend append-only) |

### ROL 2 (Domen)
| v1 | Status |
|---|---|
| Aylıq maaş axını yoxdur | ✅ 07-05 (Maaş hesabla + maya hovuzu) |
| Dərmanlama doza modeli / PHI | ⏳ AÇIQ — v2 də təkrar vurğulayır (ixrac riski); Handoff §5-də data modeli var, prototipdə yığım cross-check yoxdur |
| Davamiyyət adbaad | ⏳ AÇIQ (F3 №14) |
| Materiallar ilk kvartala | ✅ 07-05 bərabər bölgü → A3-də daha düzgün: hər sətir ÖZ Tamamlasında öz sərfini yazır |
| İxrac mock | ✅ 07-05 (CSV real) |
| Subsidiya (AKEA) | ⏳ AÇIQ (F3 №17) |
| Texnika/yanacaq izləmə yoxdur | ✅ BU GÜN (A7 — reyestr, motor-saat, yanacaq/təmir, amortizasiya) — v1 «MVP-dən sonra» demişdi, sahib qərarı ilə önə çəkildi |
| Anbar dəyəri (₼ cəmi) yoxdur | ⏳ AÇIQ — v2-də buraxılmışdı, bura qaytarıldı |
| Retro yolu gəlir/məsrəfdə yox | ✅ 07-05 (R-04) |
| «Kassa=bağ süni bürokratiya» fərziyyəsi | ✔ SAHİB TƏSDİQLƏDİ (kassa=bağ qaldı; işçi=bağ, anbar=bağ ilə gücləndi) |
| Təmiz başlanğıc | ⏳ AÇIQ (backend seed rejimi, №13) |
| Fenologiya təqvim-sabit / suvarma həcmsiz / replant tarixi | ⏳ AÇIQ (F3 dərinliyi) |
| İş norması kataloqu | ✅ ƏVƏZLƏNDİ — v1 kataloq istəyirdi; A4 sürüşən MEDIAN qurdu (sahib + araşdırma: kataloqdan üstün). ZİDDİYYƏT HƏLL OLUNUB — kataloq YOX, törəmə norma SAXLANILIR |
| «Plan-fərq nəzarəti» modeli | ✅ ƏVƏZLƏNDİ — v1 plan-fərqi əsas görürdü; sahib qərarı ilə plan kəmiyyətsizdir (A3), nəzarət norma-medianıdır. ZİDDİYYƏT HƏLL OLUNUB — sahib qərarı üstündür |

## Yekun
- **Həll olunmuş:** 14 bənd (K1,K2,Y1,Y2,O1,O3,O4,A2 + maaş, material-bölgü, ixrac, retro, texnika, norma/plan əvəzlənmələri)
- **Hələ açıq (hər iki audit razı):** localStorage sxem validasiyası (O6=K1v2), auth/RBAC (backend), doza/PHI, davamiyyət, subsidiya, yığım faktı (O2), anbar ₼ dəyəri, təmiz başlanğıc, F3 dərinlikləri
- **İki auditin ziddiyyəti:** yalnız norma (kataloq vs median) və plan (fərq vs kəmiyyətsiz) — hər ikisi SAHİB QƏRARI ilə v2 xeyrinə bağlanıb; sahibdən əlavə təsdiq TƏLƏB OLUNMUR.
- **Sahibdən soruşulası qalan:** yoxdur — bütün fərqlər ya həll olunub, ya sənədli açıq bənddir.
