> ⚠️ **STALE — original build prompt; superseded.** This master prompt describes the **initial** scope
> (cold storage, çeşidləmə, 3 farms, "Məhsul qəbulu" / "Anbar & Soyuducu", ~13 screens). The product has
> since narrowed to **orchard/planting only, 12 modules, 2 bağ**, hierarchy **Bağ → Meyvə → Kvartal →
> Seksiya → Cərgə → Ağac**. **Current source of truth: the `wiki/` vault + `agri FMS.dc.html`.** Kept for history.

# agri — Claude (Artifacts) üçün prototip promptu + domain konteksti

Bu fayl **tək-fayl paketdir**: aşağıdakı **MASTER PROMPT**-u Claude-a yapışdır (və ya bu faylı bütöv əlavə et). Faylın sonundakı **DOMAIN KONTEKSTİ** prompta daxil olan hər şeyi izah edir — Claude onu da oxuyacaq.

---

## Məlumatı Claude-a necə daşıyım? (3 yol)

Claude.ai sənin lokal fayllarını **görmür**. Konteksti belə ötür:

1. **Ən sadə (tövsiyə):** Sadəcə aşağıdakı **MASTER PROMPT** blokunu kopyala-yapışdır. Özü-yetərlidir — dizayn sistemi, 12 ekran, rollar, AZ sample data daxildir. Yaxşı demo üçün bu kifayətdir.
2. **Daha dolğun:** Bu **faylı bütöv** (`agri-claude-prompt.md`) Claude söhbətinə əlavə et (📎). Master prompt + domain konteksti birlikdə gedir.
3. **Ən dərin (lazımsa):** Bu fayla əlavə olaraq vault-dan **yalnız 3 faylı** əlavə et — çoxunu yox, dilutə edər:
   - `syntheses/project-overview.md` (layihə kimliyi + tech stack)
   - `syntheses/mvp-roadmap.md` (10 modul)
   - `syntheses/softfarm-competitor-analysis.md` (fərqləndiricilər)
   > 75 mənbənin hamısını ATMA — Claude konteksti dağılar. 3-4 cilalanmış fayl kifayət.

---

## MASTER PROMPT (kopyala → Claude-a yapışdır)

```
Build a clickable, FRONT-END-ONLY prototype of "agri" — a Farm Management System (FMS)
for an Azerbaijani agriculture company running multiple orchard/vineyard farms plus a
cold-storage complex. This is a SALES DEMO to show entrepreneurs and business owners.

GOAL: It must FEEL like a real working app, not a mockup. There is NO backend — all data
is in-memory mock data — but interactions must actually work:
- clicking the left sidebar switches the visible view,
- the top-bar farm switcher filters the data shown,
- the land tree-view expands/collapses and selecting a node updates the detail panel,
- tables sort, forms open in a drawer/modal (they don't need to persist),
- KPI cards and charts are COMPUTED from the mock data so numbers are consistent.

TECH: React + TypeScript, Tailwind, shadcn/ui components, lucide-react icons, recharts for
charts. Client-side state only (useState/context). ONE cohesive single-page app with its own
in-app navigation — NOT separate disconnected pages. Light mode. Desktop-first, responsive.

LANGUAGE: ALL interface text in Azerbaijani. Put an AZ/EN toggle in the top bar (it may switch
just the main nav labels — enough to show bilingual capability).

DESIGN SYSTEM (shadcn/Tailwind aesthetic — clean, lots of whitespace, card-based):
- Primary green #16a34a / #15803d. Neutral bg #f8fafc. White cards, subtle borders, rounded-lg.
- Text slate #0f172a. Status colors: təsdiqlənmiş=green, qaralama=gray, ləğv=red, gözləmə=orange.
- Font Inter. Tabular numbers for money/quantities. Money in AZN, weights in kq/ton.

APP SHELL:
- Left collapsible sidebar (icon + Azerbaijani label):
  İdarə paneli · Fermalar & Torpaq · Əkmələr & Mövsümlər · Əməliyyatlar · Məhsul qəbulu ·
  Anbar & Soyuducu · Gəlir · Xərc · Ödənişlər & Balanslar · Reyestr · İstifadəçilər & Rollar · Audit jurnalı
- Top bar: "agri" logo · active-farm switcher dropdown ("Quba Alma Bağı ▾") · global search ·
  AZ/EN toggle · notifications bell · user avatar (rol: Sahib).

REALISTIC AZERBAIJANI SAMPLE DATA (use everywhere, keep it internally consistent):
- Org: "AgroŞəfa MMC".
- Farms: "Quba Alma Bağı", "Şamaxı Üzüm Bağı", "Quba Soyuducu Kompleksi".
- Land tree: Quba Alma Bağı → Parsel A → Kvartal A1 (Golden alma, əkim 2018, 1,240 ağac, 4.2 ha),
  A2 (Fuji, 2020, 980 ağac, 3.1 ha), A3 (Gala, 2021, 1,050 ağac, 3.4 ha).
  Şamaxı Üzüm Bağı → Mədrəsə üzümü, Bayanşirə.
- Roles: Sahib, Mühasib, Menecer, Operator, Baxış.
- Operations: dərmanlama, gübrələmə, budama, suvarma, scouting, məhsul yığımı.
- Cold storage: Soyuducu otaq №1–4 + çeşidləmə sexi, with capacity/filled %.
- Status flow: qaralama / təsdiqlənmiş / ləğv.

SCREENS (each an in-app view reachable from the sidebar):

1. Giriş (Login): branded, e-poçt + parol, AZ/EN toggle, AgroŞəfa logo, soft agricultural bg.

2. İdarə paneli (Dashboard): KPI cards (Ümumi gəlir, Ümumi xərc, Mənfəət, Debitor borc,
   Soyuducu doluluğu %); a monthly gəlir/xərc bar chart (recharts); cold-storage occupancy bars;
   "Son əməliyyatlar" table; product-quantity summary. Everything filters by the active farm.

3. Fermalar & Torpaq — THE HERO SCREEN. Left: hierarchical tree-view
   (Təşkilat → Ferma → Parsel → Kvartal) that expands and is selectable. Right: detail panel for
   the selected unit — a map/area placeholder, attributes (sahə ha, məhsul, sort, əkim ili, ağac
   sayı, suvarma növü), an "İcarə" card (landlord, müqavilə №, başlama/bitmə, müqavilə tipi), and a
   "Blok üzrə xərc/mənfəət" mini-table with PLANNED vs ACTUAL columns (plan gəlir/xərc/mənfəət vs
   faktiki, + rentabellik %). Breadcrumb nav. Make this screen visually impressive — it is the demo
   centerpiece showing multi-farm → land drill-down → per-block profitability.

4. Əkmələr & Mövsümlər (DIFFERENTIATOR): show PERENNIAL plantings → multi-year seasons. A planting
   ("Golden alma, əkim 2018, məhsuldar ömür 25 il") expands into yearly crop seasons
   (2023, 2024, 2025, 2026) each with yield (kq) and a status. This highlights orchard/vineyard
   perennial nature — a key edge over generic annual-crop FMS.

5. Əməliyyatlar: work-orders table (tarix, tip, kvartal, işçi, status badge) + "Yeni əməliyyat"
   side-drawer form; plus an operation-log timeline view.

6. Məhsul qəbulu: intake table (tarix, məhsul, miqdar, mənbə [yığım/satınalma], anbar) + intake form.

7. Anbar & Soyuducu: cold-room occupancy cards (room → capacity/filled %), lot/batch table,
   stock-movement journal (qəbul/satış/transfer/itki/zay/düzəliş).

8. Gəlir: income table (kateqoriya: anbar icarəsi/məhsul satışı/xidmət, müştəri, məbləğ AZN, ödəniş
   statusu badge) + "Yeni gəlir" form.

9. Xərc: expense table (kateqoriya: əməliyyat/kommunal/əmək/təmir/nəqliyyat/qablaşdırma, təchizatçı,
   məbləğ) grouped by category + form.

10. Ödənişlər & Balanslar: customer/supplier balance table (qalıq, son ödəniş), a payment-history
    panel with partial payments, an aged-receivable summary.

11. Reyestr (Core Registry): tabbed view — Müştərilər, Təchizatçılar, Məhsullar, Sortlar, Vahidlər,
    Anbarlar, Kateqoriyalar — each a data table with an add form.

12. İstifadəçilər & Rollar: user table (ad, rol, ferma əhatəsi, status) + a role-permission MATRIX
    (rows = modules, columns = roles Sahib/Mühasib/Menecer/Operator/Baxış, checkmarks).

13. Audit jurnalı: immutable log table (kim, nə, nə vaxt, köhnə→yeni dəyər) with module/action filters.

CONSISTENCY: all tables sortable with a filter row, pagination, status badges; all forms have
labeled fields, validation hints, a primary green submit button. Keep one cohesive look across views.

Start by building the app shell + Dashboard + the Fermalar & Torpaq hero screen fully working,
then fill the remaining views. Ask me nothing — make reasonable choices and produce the prototype.
```

---

## DOMAIN KONTEKSTİ (Claude bunu da oxusun — prototipin doğru olması üçün)

**agri nədir:** Azərbaycanda orchard/vineyard (bağ/üzümlük) + soyuducu-anbar idarə edən veb FMS.
Tək təşkilat, çox ferma. Real müştəri var. MVP = **operational** (əməliyyat) + **operational finance**
(xərc/gəlir/mənfəət log-u) — **ikitərəfli mühasibat YOXDUR** (post-MVP).

**Tech stack (real layihə):** Backend Nest.js+Fastify+TypeORM+PostgreSQL; Frontend Vite+React+TS,
TanStack Router/Query, Zustand, Tailwind+**shadcn/ui**, RHF+Zod. Bu prototip məhz bu frontend stack-ə
uyğun olmalıdır ki, bəyənilən ekranlar sonra real koda sürtünməsiz keçsin.

**Torpaq ierarxiyası (konfiqurasiya edilə bilən):**
`Təşkilat → Ferma → Site → Parsel → Kvartal (Block) → Section → Row → Bed → Plant`.
Demo üçün `Təşkilat → Ferma → Parsel → Kvartal` səviyyələri kifayətdir.

**10 modul (MVP məzmunu):** Auth & Users · Core Registry (customers, suppliers, products, varieties,
units, warehouses/cold storage, categories) · Product Intake · Storage Occupancy · Stock Movements ·
Income · Expenses · Payments & Balances · Dashboard · Audit Log. + Operations (əməliyyat-first prinsip).

**5 rol:** Sahib (OWNER), Mühasib (ACCOUNTANT), Menecer (MANAGER), Operator (OPERATOR), Baxış (VIEWER).

**İki əsl fərqləndirici (rəqib SoftFarm/LiteFarm analizindən):**
1. **Perennial plantings** — orchard/vineyard çoxillikdir: bir əkmə (məs. Golden alma 2018) →
   N illik crop season (hər il ayrı yığım). Generic illik-bitki FMS-dən fərq budur.
2. **İcarə/torpaq uçotu** — AZ-də torpaq çox vaxt icarə (pay/паі) ilə tutulur: landlord, müqavilə №,
   başlama/bitmə tarixi, müqavilə tipi (icarə/subicarə/alınmış/mübadilə/mülkiyyət).

**"Wow" məqamı:** çoxlu-ferma açarı → torpaq tree drill-down → **blok üzrə plan vs faktiki
xərc/mənfəət/rentabellik**. Demo bunu önə çıxarmalıdır.

**İŞ AXINI / BİZNES QAYDALARI (UI bunları əks etdirməlidir):**
- **Heç nə həqiqətən silinmir.** Qeydlər status ilə idarə olunur: `qaralama → təsdiqlənmiş → ləğv/void`.
  Cədvəllərdə "Sil" yox, "Ləğv et" var; ləğv olunan sətir qalır (üstüçəkili/boz badge). Audit izi məcburi.
- **Hər maliyyə/əməliyyat qeydi mənbə sənədə bağlıdır** (məs. gəlir → satış sənədi). Audit jurnalı:
  kim / nə / nə vaxt / köhnə→yeni dəyər.
- **Anbar axını:** Məhsul qəbulu → Soyuducu doluluğu → Stok hərəkətləri. Hərəkət tipləri:
  qəbul / satış / transfer / itki / zay / düzəliş. Hər lot/partiya çəki (kq) + keyfiyyət dərəcəsi daşıyır.
- **Müştəri balansı sətir-əsaslıdır** (tək "ödənildi" bayrağı yox): qismən ödənişlər, ödəniş tarixçəsi,
  aged receivable (borc yaşı). Konsiqnasiya mümkündür (biznes müştəri adından satır).
- **Maliyyə = operational** (xərc log + satış log + mənfəət dashboard). İkitərəfli baş kitab YOX.
- **Çox-ferma, tək təşkilat:** aktiv-ferma açarı bütün modulları filtrləyir; bəzi hesabatlar cross-farm.

**Scope-dan KƏNAR (demoya salma):** NDVI/peyk, GPS/telematics, kadastr dövlət API, native mobil app,
ikitərəfli baş kitab, heyvandarlıq. Bunlar post-MVP / scope xaricidir.

**Sample data dəyərləri (sabit saxla):** Org "AgroŞəfa MMC"; fermalar Quba Alma Bağı / Şamaxı Üzüm Bağı /
Quba Soyuducu Kompleksi; valyuta AZN; çəki kq/ton; status qaralama/təsdiqlənmiş/ləğv.
