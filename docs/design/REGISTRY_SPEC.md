# Registry (Reyestr) - frontend spec

Status: derived from the prototype and backend docs on 2026-10-26. Read-only analysis; no app code.

## 0. Sources and citation keys

| Key                         | File                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------- |
| `P:<line>`                  | `C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html` (prototype, single file) |
| `W:<line>`                  | `...\wiki\modules\Registry.md` (product wiki)                                               |
| `S:<line>`                  | `...\uploads\agri\texniki-hesabat\03-modullar\3.10-registry.md` (backend spec 3.10)         |
| `PL:<line>`                 | `...\uploads\agri\code-sessions\PLAN-registry.md` (backend implementation plan)             |
| `IM:<line>`                 | `...\uploads\agri\code-sessions\PLAN-import.md` (backend import plan)                       |
| `CV:<line>`                 | `...\uploads\agri\CONVENTIONS.md` (backend API conventions)                                 |
| `BV2c:<line>`, `BV6:<line>` | `...\hesabat\Backend vault analizi - Hissə 2c ...md`, `... Hissə 6 ...md`                   |
| `CSV1`, `CSV2`              | `...\import-sablonlar\1-techizatcilar.csv`, `2-musteriler.csv`                              |

Rule used throughout: when a name or behaviour is not in the sources, it says **not specified** or **not found**. Inferred items are marked **(inferred)**.

Important framing: the prototype is a localStorage app keyed by _names_; the backend is ID-based. Several prototype mechanisms exist only to work around name keys (base-row overrides `userRegPartyEdits`, tombstones `userRegBaseDel`, `userRenames`, the `_pMig` migration). These are **not** UI requirements and are dropped below unless stated.

---

## 1. Tabs, "+ Yeni qeyd", roles

### 1.1 Tab list (prototype order, `registryTabs`, P:7050-7053)

| #   | id           | AZ label (verbatim)     | EN gloss                     |
| --- | ------------ | ----------------------- | ---------------------------- |
| 1   | `customers`  | Müştərilər              | Customers                    |
| 2   | `suppliers`  | Təchizatçılar           | Suppliers                    |
| 3   | `staff`      | İşçilər                 | Employees (named staff)      |
| 4   | `products`   | Məhsullar               | Products                     |
| 5   | `varieties`  | Sortlar                 | Varieties                    |
| 6   | `tasks`      | Əməliyyatlar            | Task types (operations)      |
| 7   | `units`      | Vahidlər                | Units                        |
| 8   | `losses`     | İtki səbəbləri          | Tree-loss reasons            |
| 9   | `materials`  | Materiallar             | Materials                    |
| 10  | `workers`    | Günəmuzd kateqoriyaları | Day-labour worker categories |
| 11  | `categories` | Maliyyə kateqoriyaları  | Financial categories         |
| 12  | `users`      | Sistem girişi & Rollar  | System login & roles         |
| 13  | `config`     | Tənzimləmələr           | Settings                     |

EN labels for the tabs: **not found** — the prototype has no i18n dictionary for registry tabs. Only the nav item has EN: `{ id:'reyestr', az:'Reyestr', en:'Registry' }` (P:6910).

A 14th pseudo-tab **Torpaq sahibləri** (Landowners) exists: it is `registryTab='suppliers'` + flag `regSupLand=true` (P:9258, P:8491). It is not in `registryTabs`.

### 1.2 Effective navigation (what the user actually clicks)

- **Desktop:** the in-page tab bar is not rendered (`regNavSide:false`, P:16889; `regLayout:'display:block'` with comment "bölmə siyahısı əsas menyuya keçdi" = "the section list moved into the main menu", P:8418). Tabs appear as **sub-items of the "Reyestr" item in the left sidebar**, grouped with uppercase headings (P:8491):
  - **Tərəflər** (Parties): Müştərilər, Təchizatçılar, Torpaq sahibləri
  - **İşçilər** (Workers): İşçilər, Günəmuzd kateqoriyaları
  - **Kataloq** (Catalogue): Məhsullar, Sortlar, Əməliyyatlar, Materiallar, Vahidlər, İtki səbəbləri, Maliyyə kateqoriyaları
  - **Sistem** (System): Sistem girişi & Rollar, Tənzimləmələr
  - Sub-list expands/collapses with a caret (`regNavOpen`, P:8488-8490). Active item: `background:#f0fdf4;color:#15803d;font-weight:700`.
- **Mobile** (`M = s.vw < 820`, P:8397): a `Bölmə` (Section) `<select>` above the content listing the 13 `registryTabs` (P:2639, P:9432). Note: this select has **no "Torpaq sahibləri" option** (prototype gap); the sidebar drawer still has it.
- Page title = active tab label, or "Torpaq sahibləri" (P:16543). Subtitle = `Reyestr · N qeyd` (N = row count before search filter), or `Reyestr · Sistem` on users/config (P:16544).
- Note: the backend spec says 14 tabs and still lists "Göllər" (S:113); the prototype no longer has a Göllər registry tab (moved to its own module; BV2c:27). The wiki tab list (W:73-74) is stale.

### 1.3 "+ Yeni qeyd" (New record) visibility

Header primary button label for this view: `reyestr:'Yeni qeyd'` (P:8552), rendered as "+ Yeni qeyd" icon+text (P:264-266).

Shown when `isCreateView` (P:16579) is true. For the Registry it is **hidden** when:

1. the role cannot write the `reyestr` module (`_canWriteView`, P:8465), or
2. tab = `config`, or
3. tab = `customers` or `suppliers` (incl. landowners) **and no single farm is selected** ("Bütün bağlar" = all orchards).

It is **shown but blocked with a toast** on catalogue tabs (`products, materials, varieties, tasks, workers, categories, losses` — `_catTab`, P:7536) in all-orchards mode: «Bütün bağlar» — yalnız baxış. Kataloqa əlavə etmək üçün yuxarıdan bağ seçin (hər bağın öz kataloqu var). ("All orchards — view only. To add to the catalogue select an orchard above (each orchard has its own catalogue).") (P:16418). On `users` it shows; non-Sahib gets toast «İstifadəçi idarəetməsi yalnız Sahibə açıqdır.» (P:16421).

Click opens the create modal for the active tab (`_kMap`, P:16422-16423); on Torpaq sahibləri it opens the landowner form.

Discrepancy: backend spec S:114 and wiki W:49 say the button is hidden on `products/goller/users/config`; the current prototype code hides it only on `config` (+ parties without farm). Follow the code.

### 1.4 Who sees the Registry

Default permission per role (P:7755-7761; 0 = hidden, 1 = view only, 2 = full; Sahib always 2, P:7769):

| Role (AZ)           | Gloss              | `reyestr` default               |
| ------------------- | ------------------ | ------------------------------- |
| Sahib               | Owner              | 2 full                          |
| Operator (briqadir) | Operator (foreman) | 0 hidden                        |
| Aqronom             | Agronomist         | 0 hidden                        |
| Mühasib             | Accountant         | 1 view only                     |
| Baxış               | Viewer             | 1 view only                     |
| custom roles        | -                  | 0 unless set in the role matrix |

Default role list: Sahib, Operator (briqadir), Aqronom, Baxış + user-created roles (P:7749). Matrix overrides live in `cfgRolePerms` (P:7769).

View-only banner (role level 1): «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.» ("Your role is view-only in this module — write buttons are hidden. Ask the Owner if a change is needed.") (P:269-271).

Backend RBAC for `registry:parties` (PL:63-66): OWNER FULL · ACCOUNTANT R C U V · MANAGER R C U · AGRONOMIST — · OPERATOR — · VIEWER R E. (V = void = soft delete, PL:33; meaning of "E" for VIEWER: **not specified** in the files read.) See gap G-17.

---

## 2. Customers (Müştərilər) and Suppliers (Təchizatçılar) — full detail

Prototype data model of a party row (`userRegParties[]`): `{ name, tip:'Müştəri'|'Təchizatçı'|'Torpaq sahibi', farm, nov?, phone?, addr?, voen?, note? }` (P:9376, P:16321-16322). `nov` is "Növ" for customers and "Kateqoriya" for suppliers (same key, different meaning). Landowners have no `nov` (P:16130, P:16263).

Parties are **per orchard** ("bağ-bağ"): the same name in two orchards is two separate parties (W:10, P:9686 detail text).

### 2.1 Page layout (desktop)

Top-down (P:2633-2799):

1. Page head: title, subtitle, header actions **İmport**, **İxrac**, **+ Yeni qeyd** (P:255-266).
2. All-orchards note (only in all-orchards mode, §2.6).
3. White card (`border:1px solid #e2e8f0;border-radius:14px`) containing:
   - toolbar row: search input + "Təmizlə" (clear) button (P:2788-2791);
   - table (desktop) or card list (mobile).

### 2.2 Table columns

Base column sets (P:6990, P:6997, landowners P:9259):

| Tab              | Columns (AZ, in order)                                   |
| ---------------- | -------------------------------------------------------- |
| Müştərilər       | Ad · Növ · Telefon · Ünvan · VÖEN · Qeyd · Balans        |
| Təchizatçılar    | Ad · Kateqoriya · Telefon · Ünvan · VÖEN · Qeyd · Balans |
| Torpaq sahibləri | Ad · Telefon · Ünvan · VÖEN · Qeyd · Balans              |

When the row is actionable (`_regActionable` = writable role AND orchard selected, P:9591, P:9598), two columns are appended: **Status** and an unlabelled actions column (P:9601). In read-only mode (view-only role or all-orchards) only the base columns render.

| Column                 | Gloss             | Data (prototype → backend)                 | Align                                                        | Formatting / behaviour                                                                                                                                                        |
| ---------------------- | ----------------- | ------------------------------------------ | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ad                     | Name              | `name` → `name`                            | left                                                         | text, `font-weight:600; color:#0f172a; min-width:130px`; in all-orchards mode shows `Ad · Bağ` (§2.6). Click opens detail modal. (P:9637-9645)                                |
| Növ (customers)        | Legal form        | `nov` → `legal_form` (inferred mapping)    | left                                                         | "Fiziki" / "Hüquqi" or "—" (P:9645)                                                                                                                                           |
| Kateqoriya (suppliers) | Supplier category | `nov` → `category` (inferred mapping)      | left                                                         | free text or "—"                                                                                                                                                              |
| Telefon                | Phone             | `phone` → `phone`                          | left                                                         | `tel:` link, `href` = digits and `+` only, color `#0369a1`, title «Zəng et» ("Call"); click does not open detail (`stopPropagation`); empty → plain "—" (P:9640-9642, P:2795) |
| Ünvan                  | Address           | `addr` → `address`                         | left                                                         | truncated at **45 chars + "…"**, full text in detail modal (P:9637-9638; comment says 100 but code is 45)                                                                     |
| VÖEN                   | Tax ID            | `voen` → `tax_id`                          | left                                                         | same truncation                                                                                                                                                               |
| Qeyd                   | Note              | `note` → `note`                            | left                                                         | same truncation                                                                                                                                                               |
| Balans                 | Balance           | live, derived (no backend field yet — G-6) | **right** (`thStyle text-align:right` for /^Balans/, P:9604) | see below                                                                                                                                                                     |
| Status                 | Active            | `userRegOff[...]` → `active`               | left                                                         | switch (§2.3)                                                                                                                                                                 |
| (actions)              | -                 | -                                          | left                                                         | pencil "Redaktə et" (§2.3)                                                                                                                                                    |

Header cells: `font-size:11.5px; text-transform:uppercase; letter-spacing:.04em; color:#94a3b8` (P:2794). Row hover `#f8fafc` (P:30). Cell padding `13px 20px`, text `13px #475569`.

**Balance cell** (`_regBalCell`, P:9628-9634), computed live from the finance ledger, scoped to the party's orchard:

- no movements at all → text «— hərəkət yoxdur» ("— no movements"), grey `#94a3b8`;
- zero → `0 ₼`;
- otherwise a link-styled button with `fmt()` value: positive = **Alacaq** (receivable, colour `#0369a1`), negative = **Verəcək** (payable, colour `#dc2626`); title «Kassa & Balanslara keç — Alacaq|Verəcək» ("Go to Cash & Balances"); click navigates to Finance → Kassa & Balanslar, section `arK` (receivables) or `apK` (payables) by sign.
- Money format `fmt()` (P:8222-8228): non-breaking-space thousands, comma decimals only when non-zero, minus sign is `−` (U+2212), suffix `\u00a0₼`. Example: `−6 400 ₼`, `12 400,50 ₼`.
- The static balances in the seed rows ("12 400 ₼") are **ignored** by the prototype (comment P:9626-9627).

**Sorting** (P:9600-9606, P:9899-9904): every header except on `config` is clickable; cycle asc → desc → off; indicator appended to label ` ↑` / ` ↓`; numeric comparison when both values parse as numbers (strips spaces, `₼`, maps `−`), else `localeCompare(…,'az')`.

**Search** (P:16892-16893): input placeholder «bu siyahıda axtar…» ("search this list…"); case-insensitive substring over all visible cell values (incl. secondary text); "Təmizlə" ("Clear") button appears when the query is non-empty. Client-side, no debounce. Prototype defect: the mobile card list is built from the unfiltered rows (P:9911-9912 vs P:16892), so search does not filter cards.

Filters other than search: **not found** for customers/suppliers (chip filters exist only on Products and Financial categories).

Empty state (no rows, or search with no hits): **not found** — the table just renders an empty body (P:2793-2796).

### 2.3 Row actions and deactivated styling

- **Active switch** (Status column, `_swCell`, P:9592-9596): 40x22 pill, green `#16a34a` when active, grey `#cbd5e1` when inactive; knob 18px white. Titles: active «Aktivdir» ("Active"); inactive «Deaktivdir — seçimlərdə görünmür» ("Inactive — not shown in pickers"). Click toggles immediately (no confirm), writes audit, toast `<Ad> — deaktiv edildi` / `<Ad> — aktivləşdirildi` (P:9582-9584). Read-only fallback text `aktiv` / `deaktiv` (P:9592). The key is per orchard (P:9581).
- **Edit pencil** (P:9894, P:9897): 32x32 outline button, lucide `pencil`, title «Redaktə et». Since 16.10 there is **no trash icon in the row**: "Sil" lives inside the edit modal (P:9896-9897) and in the detail modal.
- **Delete**: via "Sil" in the edit modal or the detail modal → delete confirmation modal (§2.10).
- **Deactivated row**: whole row `opacity:.5` (P:9898). Deactivated parties stay in the Registry list but drop out of every picker in other forms (P:7575 `regOff` filter).
- **Row click**: any text cell opens the party detail modal (§2.11).

### 2.4 Mobile layout (card list)

Breakpoint `vw < 820` (P:8397). Customers/suppliers (and every tab except tasks/config/users) render **cards instead of the table** (`regCardsShow`, P:9911-9912; template P:2792):

- card: white, `border:1px solid #e2e8f0; border-radius:12px; padding:12px 14px`, whole card clickable → detail modal;
- line 1: name (14px bold, wraps) left; balance right (14px bold, red when it starts with `−`, else `#0f172a`); balance tap → Kassa (same as table);
- line 2: secondary text = all non-empty text cells joined with `·` (Növ/Kateqoriya · phone · address · VÖEN · note), skipping "—" and «— hərəkət yoxdur»;
- line 3: status pill «Aktiv» (green `#f0fdf4/#15803d`) or «Deaktiv» (grey `#f1f5f9/#94a3b8`); right-aligned «Redaktə» button, `min-height:44px`;
- inactive card: `opacity:.6`.
- The active switch is **not on the card** — on mobile there is no way to toggle active from the list (not found in prototype). Spec S:113 also asks for "form full-screen sheet" on ≤480px; the prototype uses the same centred modal.

### 2.5 Toolbar buttons: İmport / İxrac

Both sit in the page header (P:255-262), visible on the six import tabs `customers, suppliers, workers, materials, varieties, tasks` (P:16908, P:16910).

**İxrac** (Export, P:14105-14140) — direct CSV download, no dialog:

- title: «Bu tabın siyahısını CSV çıxar — sütunlar import şablonu ilə uyğundur» ("Export this tab's list as CSV — columns match the import template") (P:16911);
- columns for customers/suppliers: `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd;Mənbə;Status` (P:14113). `Mənbə` (Source) = `baza` or `əlavə · <Bağ>`; `Status` = `aktiv|deaktiv`. **Balance is deliberately excluded** (P:14106 comment);
- rows: all parties of the type in the visible orchard(s) (all orchards when "Bütün bağlar");
- format: UTF-8 BOM, `;` separator, CRLF; file name `agri-reyestr-<tab>-<YYYY-MM-DD>.csv` (P:14136-14137);
- audit entry + toast «CSV yükləndi — import formatı ilə uyğundur» ("CSV downloaded — matches the import format") (P:14140).

**İmport** (Import, P:9266-9409, modal P:4555-4600):

- title «İmport — Müştərilər|Təchizatçılar»; subtitle «CSV faylı seçin və ya Excel-dən sütunları kopyalayıb yapışdırın; yazmazdan əvvəl hamısı yoxlanır» ("Pick a CSV file or paste columns from Excel; everything is validated before writing");
- button «Nümunə şablon (CSV)» downloads `import-sablon-<tab>.csv` with header `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd` (P:9417-9418; same as CSV1/CSV2 headers);
- textarea (paste) + file input (`.csv,text/csv,text/plain`) + toggle «İlk sətir başlıqdır» ("First row is header");
- delimiter auto-detected: tab, `;` or `,` (P:9286-9291);
- «SÜTUN UYĞUNLAŞDIRMA — avto təklif olunub, səhvdirsə düzəldin» (column mapping, auto-suggested from header synonyms `_impSyn`, P:9269);
- «ÖNİZLƏMƏ» (preview) with per-row status chips: `YENİ` (new), `YENİLƏMƏ` (update), `BAZA — keçilir` (base, skipped), `DƏYİŞİKSİZ` (unchanged), `XƏTA` (error) (P:9412); counts string `N yeni · N yeniləmə · N baza (keçilir) · N dəyişiksiz · N xəta`;
- row validation (P:9334-9347): name required, ≥2 and ≤90 chars («ad boş və ya çox qısadır», «ad 90 simvoldan uzundur»); duplicate name inside file («faylda təkrar ad»); customer `Növ` must be `Fiziki` or `Hüquqi` (case-insensitive) else ««Növ» yalnız Fiziki və ya Hüquqi ola bilər: X»; phone must match `^[+\d\s()\-]+$` and contain **≥5 digits** else «telefon düzgün deyil: X»;
- duplicate rule text: «Dublikat qaydası: mövcud qeydlə eyni adda sətir YALNIZ BOŞ sahələri doldurur (mövcud dəyər əzilmir); baza qeydləri toxunulmur. XƏTA sətirləri yazılmır — qalanlar yazılır.» ("A row with an existing name ONLY fills empty fields; base records untouched. ERROR rows are not written — the rest are."). So the prototype is **partial-success**;
- save button «Yaz — N qeyd» ("Write — N records"); without a selected orchard save is blocked with toast «Əvvəl bağ seçin — tərəflər bağa məxsusdur.» (P:9375);
- empty hint «Hələ data yoxdur — yapışdırın və ya fayl seçin. Sütun sırası sərbəstdir: …».
- Note: the shipped template CSV2 uses `Növ` = `Pərakəndə` / `Topdan` (retail/wholesale), which the prototype importer **rejects** for customers (P:9340). Known conflict, also flagged by backend (PL:116).
- Prototype quirk: on Torpaq sahibləri the import/export still target `suppliers` (`impTab = s.registryTab`, P:9280).

### 2.6 "Bütün bağlar" (all orchards) read-only mode

Triggered when the header orchard switch is "all" (`activeFarm==='all'`, `_pFarm()` = null, P:7529).

- Info banner (eye icon): «**Bütün bağlar — yalnız baxış.** Bu siyahı hər bağın öz qeydlərindən birləşib. Əlavə etmək, redaktə və ya import üçün yuxarıdan bağ seçin.» ("All orchards — view only. This list merges each orchard's own records. Select an orchard above to add, edit or import.") (P:2641-2646, condition P:9263).
- Rows = union of every orchard's parties; each name shows `<Ad> · <Bağ adı>` (e.g. `Bakı Marketləri ASC · Quba Bağı`) (P:9645); balance per that orchard only.
- No Status / actions columns (`_canWriteReg` false for parties without orchard, P:9591).
- "+ Yeni qeyd" hidden (P:16579); detail modal opens but without Edit/Delete buttons (P:16901).
- İxrac works (all orchards); İmport opens but saving is blocked (§2.5).
- Creating a party from any form without an orchard is blocked: «Əvvəl bağ seçin — tərəf bağa məxsusdur («Bütün bağlar» yalnız baxışdır).» (P:16316).

### 2.7 Create / edit form — modal, not drawer

`catAdd` modal, centred overlay `rgba(15,23,42,.5)`, card `max-width:420px; border-radius:16px; padding:24px` (P:4140-4187). It is a **modal** (the app's drawers are a separate component, P:16937). The same modal is opened from pickers in other forms via «+ Yeni müştəri əlavə et… (tam forma)» / «+ Yeni təchizatçı əlavə et… (tam forma)» (P:15945, P:15947).

Title: create «Yeni müştəri» / «Yeni təchizatçı» / «Yeni torpaq sahibi»; edit «Redaktə — müştəri» / «Redaktə — təchizatçı» (`replace(/^Yeni\s+/)`, P:16152). Close X top-right.

Fields (definitions P:16128-16131; render P:16199-16214, template P:4148-4158):

**Customer (Müştəri)**

| Key   | Label (AZ)      | Gloss                 | Control                                              | Placeholder (AZ)           | Required      |
| ----- | --------------- | --------------------- | ---------------------------------------------------- | -------------------------- | ------------- |
| name  | Ad              | Name                  | text, `maxLength=120`                                | məs. Rəşad Fermer          | yes (red `*`) |
| nov   | Növ             | Legal form            | select: `—`, `Fiziki`, `Hüquqi` (default `—` = none) | -                          | no            |
| phone | Telefon         | Phone                 | `type=tel`, `inputmode=tel`, `maxLength=20`          | məs. +994 50 123 45 67     | no            |
| addr  | Ünvan           | Address               | text, `maxLength=100000`                             | şəhər / rayon, küçə, bina… | no            |
| voen  | VÖEN / rekvizit | Tax ID / bank details | text, `maxLength=100000`                             | rəsmi qeydiyyat varsa      | no            |
| note  | Qeyd            | Note                  | **textarea** rows=3, resizable, `maxLength=100000`   | sərbəst qeyd               | no            |

**Supplier (Təchizatçı)** — same, except: name placeholder «məs. AqroTing MMC»; the second field is **Kateqoriya** (Category), **free text**, placeholder «məs. Gübrə, Ting, Nəqliyyat…»; phone placeholder «məs. +994 12 555 00 11». Suppliers have **no Fiziki/Hüquqi field**.

**Landowner (Torpaq sahibi)** — Ad (placeholder «məs. Rəşid Məmmədov və ya Quba Bələdiyyəsi»), Telefon, Ünvan («şəhər / rayon, kənd…»), VÖEN / rekvizit, Qeyd («sərbəst qeyd — müqavilə şərtləri, əlaqə vaxtı…»); no Növ/Kateqoriya.

Label rendering: required → red `*`; optional → grey «(istəyə bağlı)» ("optional") (P:4149). Inputs `min-height:44px; border-radius:10px`. Owner rule: none of the extra fields is mandatory ("birinin ünvanı, birinin VÖEN-i olmaya bilər", P:16127).

**Validation**

- Save enabled only when `name.trim().length >= 2` (`caOk0`, P:16216-16222). Disabled style grey `#cbd5e1`, `cursor:not-allowed`.
- Phone: on every keystroke characters outside `[0-9 + space ( ) -]` are stripped (P:16215); max 20 chars. The form does **not** enforce the ≥5-digit rule (that rule is import-only, P:9341). Owner rule 19.10: tel keyboard + digits/+/space/()- only (P:16212 comment).
- Note and address: **no length limit** — owner rule 19.10: «qeyd/ünvan LİMİTSİZ (əvvəl bütün mətn sahələri 90 simvol idi)» ("note/address UNLIMITED; previously all text fields were 90 chars") (P:16212). Implemented as `maxLength=100000`.
- VÖEN: no format validation (not found in prototype; backend also none, PL:43).
- Empty optional fields are not stored (`_tv`, P:16236).
- On save (create): no orchard → toast (P:16316); name collides with a **different party type** in the same orchard → error toast ««X» bu bağda artıq <tip> kimi var — eyni ad iki tərəfdə balansı qarışdırar. Fərqli ad yazın (məs. «X (torpaq)»).» ("X already exists in this orchard as <type> — the same name on two parties would mix balances. Use a different name.") (P:16317, `_partyNameClash` P:7562); same-type duplicate (normalized name) → **no new row**, the existing party is selected, toast ««X» artıq var — mövcud müştəri seçildi.» / «… mövcud təchizatçı seçildi.» (P:16321-16322).
- Name normalization for duplicates `_nrmNm` (P:7638): lower-case, strip diacritics, `ə→e`, `ı→i`, remove every non-alphanumeric char. So «Aaf Meyvə MMC» = «aaf meyve mmc» = «AafMeyvəMMC».
- On save (edit, rename): duplicate → ««X» adlı qeyd artıq var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).»; cross-type → ««X» bu bağda artıq <tip> kimi var — ad dəyişdirilmədi.» (P:16244-16245). Success toast `<Ad> yeniləndi` (P:16242).

**Footer notes and buttons**

- Create: grey note «Qeyd birbaşa Reyestrə yazılır və formada avtomatik seçili olur.» ("The record is written straight to the Registry and auto-selected in the form.") (P:4167).
- Edit: amber info «Köhnə qeydlər dəyişdirilmir (kağız-dəftər prinsipi) — onlarda əvvəlki ad yazılı qalır. Amma ad dəyişsə də hesabat, balans və qalıqda köhnə və yeni ad BİR sətirdə toplanır (tərəf, maliyyə kateqoriyası, material, sort).» ("Old records are not rewritten (paper-ledger principle); reports and balances still aggregate old and new name in ONE row.") (P:4166). With ID-based backend the aggregation is automatic; the "old records keep the old name" part depends on backend journal snapshots (S:73).
- Buttons, left to right: primary **«Əlavə et»** (Add) on create / **«Yadda saxla»** (Save) on edit (P:16903); **«Sil»** (Delete, red outline, pushed right, edit mode + write permission only, P:16226, P:4170); **«Ləğv et»** (Cancel).
- The modal has no active/inactive control.

### 2.8 Delete confirmation modal

Opened by "Sil" (edit or detail modal). Card `max-width:400px` (P:4021-4059). Strings:

- icon trash, title **«Silinsin?»** ("Delete?");
- body «**<Ad>** — <Tab adı> siyahısından silinəcək.» ("<Name> will be removed from the <tab> list.");
- **blocked** (open balance in that orchard ≠ 0, P:9527-9530): red box «Açıq balans var: **<məbləğ>** — borc bağlanmamış qeyd silinmir. Əvvəl Kassa & Balanslarda hesabı bağlayın, sonra silin. Hələlik yalnız status açarı ilə deaktiv edə bilərsiniz.» ("Open balance: X — a record with unsettled debt cannot be deleted. Settle it in Cash & Balances first. For now you can only deactivate it with the status switch."); "Sil" button greyed and inert (P:16899, P:9522);
- **warning** (balance 0 but history exists): amber box «Bu qeydlə bağlı <N> <nə> var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).» where `<nə>` = «satış/ödəniş qeydi» (sales/payment records) for customers, «alış/məsrəf/ödəniş qeydi» (purchase/expense/payment records) for suppliers (P:9533-9534, P:16897);
- **free**: «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.» ("Not used anywhere — deletes freely.");
- always: «Silinən qeydin surəti Audit jurnalına yazılır. Qeydi saxlayıb seçimlərdən çıxarmaq üçün silmək əvəzinə status açarı ilə deaktiv edin.» ("A copy of the deleted record goes to the Audit log. To keep the record but remove it from pickers, deactivate it with the status switch instead.") — this is the "deactivate instead" advice;
- buttons «Ləğv et» (Cancel), «Sil» (red `#dc2626`). After delete: toast `<Ad> silindi`; audit with field snapshot «müştəri: X · surət — tel …» (P:9500-9506).

### 2.9 Party detail modal (read view)

«TƏRƏF DETAL MODALI» (P:4095-4137, data P:9671-9700, P:9764-9769). Opens on row/card click. Card `max-width:460px`. Title = party name.

Key/value rows (key column 130px):

| Key (AZ)                                                         | Gloss   | Value                                                                                                                                                                         |
| ---------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tip                                                              | Type    | Müştəri / Təchizatçı / Torpaq sahibi                                                                                                                                          |
| Bağ                                                              | Orchard | «<Bağ> — bu bağın tərəfi (digər bağda eyni ad AYRI tərəfdir)» ("this orchard's party; same name in another orchard is a SEPARATE party") — only when the party has an orchard |
| Növ (customer) / Kateqoriya (supplier, also shown for landowner) |         | value or «—»                                                                                                                                                                  |
| Telefon                                                          | Phone   | value or «—» (plain text here)                                                                                                                                                |
| Ünvan                                                            | Address | full text                                                                                                                                                                     |
| VÖEN / rekvizit                                                  | Tax ID  | full text                                                                                                                                                                     |
| Qeyd                                                             | Note    | full text (`overflow-wrap:anywhere`)                                                                                                                                          |
| Mənbə                                                            | Source  | «istifadəçi əlavəsi» (user-added) / «baza qeydi (demo)…» — prototype-only, drop                                                                                               |

Then **«Balans — canlı»** (live balance): same logic as the table cell; button closes the modal and jumps to Kassa & Balanslar.

Then **«Əlaqəli qeydlər — canlı»** (related records, live):

- customer: «Satışlar» (Sales) `N qeyd · <cəm>` · «Açıq nisyə» (open credit sales) `<məbləğ>` or «yoxdur» · «Alınan ödənişlər» (payments received) `N qeyd · <cəm>`; empty = «qeyd yoxdur»;
- supplier: «Anbar alışları» (stock purchases) · «Məsrəf / Sərmayə» (expense / capex) · «Verilən ödənişlər» (payments made). (P:9688-9699)

Footer (write permission and orchard selected): «Sil» (red outline) and «Redaktə et» (green). Base-row hint text is prototype-only.

---

## 3. Backend contract — `parties`

### 3.1 Endpoints

| Method | Path                                       | Notes                                                                                  | Source                 |
| ------ | ------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------- |
| GET    | `/v1/parties?farmId=…&type=…&q=…&active=…` | list; `farmId` **required**; `type` filter; `q` search; `active=true` for form pickers | S:47, PL:35, PL:96     |
| GET    | `/v1/parties/{id}?farmId=…`                | card; `farmId` required in query                                                       | S:63, PL:35            |
| POST   | `/v1/parties`                              | create; `farmId` in body; idempotent by `clientUuid` (pattern from units R-5)          | S:48, PL:35, PL:78     |
| PATCH  | `/v1/parties/{id}`                         | update incl. `active`; `farmId` in body; optimistic lock (stale `updatedAt` → 409)     | S:63, PL:34-35, PL:78  |
| DELETE | `/v1/parties/{id}?farmId=…`                | soft delete (R-33), audit snapshot; blocked on open balance                            | S:63, S:152-153, PL:32 |
| POST   | `/v1/imports/parties`                      | body `{farmId, csv, dryRun?, partyType}`                                               | IM:22                  |

Wrong orchard / other org row → 404; unknown orchard → 404 (PL:35). Role without permission → 403. Sort order fixed: name key, then `id` (PL:35). Separate `PATCH /{id}/aktiv` route does **not** exist (PL:34). PATCH can change `type` (IM:27).

### 3.2 Fields

The plan defines **DB columns** (PL:43); API names are camelCase by convention (CV:192). Exact API property names for parties are **not listed** in the sources read — the camelCase names below are **(inferred)** and must be confirmed against the backend `openapi.json` (committed in the backend repo, CV:215).

| DB column (PL:43)          | API name                 | Type              | Values / rules                                                                                                                                                  |
| -------------------------- | ------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | `id`                     | uuid              | response only (CV:299)                                                                                                                                          |
| `farm_id`                  | `farmId`                 | uuid              | required (query on GET/DELETE, body on POST/PATCH) (PL:35); in response: not specified                                                                          |
| `type`                     | `type`                   | enum `party_type` | `CUSTOMER · SUPPLIER · LANDOWNER`; required, NOT NULL (S:152)                                                                                                   |
| `name`                     | `name`                   | text              | required, NOT NULL; ≤200 provisional (PL:45); min length not specified; unique per (org, farm, type, `catalogue_name_key(name)`) among live rows (PL:30, PL:95) |
| `legal_form`               | `legalForm` (inferred)   | enum `legal_form` | `INDIVIDUAL · LEGAL`; optional. Whether it is allowed on suppliers: not specified                                                                               |
| `category`                 | `category`               | text              | optional, "supplier text" (PL:43); allowed on customers: not specified                                                                                          |
| `phone`                    | `phone`                  | text              | optional; no format validation (PL:43)                                                                                                                          |
| `address`                  | `address`                | text              | optional; ≤200 provisional                                                                                                                                      |
| `tax_id`                   | `taxId` (inferred)       | text              | optional (VÖEN); no format validation                                                                                                                           |
| `note`                     | `note`                   | text              | optional; ≤200 provisional                                                                                                                                      |
| (active flag)              | `active`                 | boolean           | NOT NULL; toggled via PATCH (PL:34, S:152)                                                                                                                      |
| `system_key`               | `systemKey`              | text/null         | parties have **no seed** (PL:59), so always null; presence in party DTO not specified                                                                           |
| `created_at`, `updated_at` | `createdAt`, `updatedAt` | timestamptz(3)    | response (CV:295-299); `updatedAt` used for optimistic lock (PL:78)                                                                                             |
| `deleted_at`               | -                        | timestamptz(3)    | never returned; deleted rows hidden from lists (PL:32)                                                                                                          |
| -                          | `clientUuid`             | uuid              | POST idempotency key (pattern PL:78, CV:276); confirm name for parties                                                                                          |
| balance summary            | -                        | -                 | **does not exist yet** (S:157 "Hələ yoxdur: tərəf balans xülasəsi (3.09)"; PL:43)                                                                               |

Null sent for a NOT NULL field in PATCH → 422 `VALIDATION` (S:152).

### 3.3 List query and pagination

- Query: `farmId` (required), `type`, `q`, `active` (S:47, PL:35, PL:96). Which columns `q` searches: **not specified** (only "q üçün EXPLAIN" in PL:96).
- Pagination: default 20, max 100 (PL:35 "Pagination 20/100"). Query parameter names: **not specified** for this endpoint; `page` and `limit` are the meta names (CV:201) and the cache-key params (CV:142) → (inferred) `?page=&limit=`.
- Envelope: `{ data, meta }`; `meta = { page, limit, total, totalCapped }`, `totalCapped` always present, default `false` (CV:192, CV:201).
- Error envelope: `{ error: { code, message, details, requestId, rule? } }` (CV:192).

### 3.4 Error codes relevant to parties

| HTTP | code / rule                               | When                                                                                    | Source              |
| ---- | ----------------------------------------- | --------------------------------------------------------------------------------------- | ------------------- |
| 422  | `VALIDATION`, rule `3.10.5-unique`        | duplicate name in same orchard + type (also on rename; also import race)                | PL:30, S:93, IM:34  |
| 422  | `VALIDATION`, rule `3.10.5-balance`       | DELETE while money balance ≠ 0; also open fuel debt (`details.fuelMilli`)               | S:152-153           |
| 422  | `VALIDATION`, rule `3.10.5-fk`            | referencing a deleted/inactive/other-orchard party from other modules (`details.field`) | CV:202, CV:160      |
| 422  | `VALIDATION`                              | `null` in NOT NULL field; general field validation                                      | S:152               |
| 422  | rule `R-33`                               | deleting a system row (not applicable to parties — no system rows)                      | PL:32               |
| 409  | `STALE_UPDATE`                            | PATCH with stale `updatedAt`                                                            | S:97, CV:167, PL:78 |
| 403  | -                                         | role lacks permission                                                                   | PL:65               |
| 404  | -                                         | row not in that orchard / other org / unknown orchard; repeated DELETE                  | PL:35, PL:79        |
| 503  | `UNAVAILABLE`                             | DB busy, client may retry                                                               | CV:200              |
| 422  | `details.errors[{line, column, message}]` | import: any bad row → nothing written                                                   | IM:23               |

`3.10.5-unit`, `3.10.5-left`, `3.10.5-cost-class` exist for other catalogues, not parties.

### 3.5 Import (backend)

`POST /v1/imports/parties`, body `{farmId, csv, dryRun?, partyType: 'SUPPLIER'|'CUSTOMER'}`; UTF-8, BOM optional, `;`, quoted `"…"`; **header row must match the template exactly, including order**; all-or-nothing; duplicates (same orchard, same name key, same type, also within file) are **skipped, not merged**; success response `{created, skipped[{line, name, reason}]}`; synchronous, body ≤100 KB; RBAC `registry:parties` CREATE (IM:15, IM:22-28). How the `Növ` column maps to `legalForm` / `category`: **not specified** (PL:116 flags the Fiziki/Hüquqi vs Pərakəndə/Topdan conflict as open).

---

## 4. Diff: prototype vs backend (candidate API_NEEDS)

Legend: **P>B** prototype has it, backend lacks it · **B>P** backend has it, prototype lacks it · **conflict** both have it, rules differ · **ok** match.

| #    | Item                                                        | Prototype                                                                                                              | Backend                                                                       | Verdict                                                                                                               |
| ---- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| G-1  | Name uniqueness scope                                       | unique per orchard **across all party types** (customer, supplier, landowner) — owner 19.10 (P:7561-7562, P:16317)     | unique per (orchard, **type**) (PL:30, PL:95)                                 | conflict, P>B — API_NEED: cross-type clash check or owner decision                                                    |
| G-2  | Name normalization                                          | `_nrmNm`: diacritics stripped, `ə→e`, `ı→i`, all spaces/punctuation removed (P:7638)                                   | `catalogue_name_key` = `lower(translate(name,'İIı','iii'))` only (PL:30)      | conflict — "Aaf Meyvə MMC" vs "Aaf Meyve MMC" are duplicates in P, distinct in B                                      |
| G-3  | Duplicate on create                                         | selects existing party, toast «… artıq var — mövcud … seçildi» (P:16321-16322)                                         | 422 `3.10.5-unique`                                                           | frontend decision: on 422 look up and offer the existing party (needs `GET ?q=` exact-match)                          |
| G-4  | Customer "Növ"                                              | select `—/Fiziki/Hüquqi`, stored in `nov` (P:16129)                                                                    | `legal_form` `INDIVIDUAL/LEGAL` (PL:43)                                       | ok (map Fiziki→INDIVIDUAL, Hüquqi→LEGAL, — →null) (inferred mapping)                                                  |
| G-5  | Supplier "Kateqoriya"                                       | free text in the same `nov` field (P:16131)                                                                            | `category` text (PL:43)                                                       | ok; whether `legalForm` on suppliers / `category` on customers is accepted: not specified                             |
| G-6  | Balance column + detail balance                             | live per-orchard balance, sign → Alacaq/Verəcək, link to Kassa; «— hərəkət yoxdur» when no movements (P:9628-9634)     | no balance summary on parties yet (S:157, PL:43)                              | **P>B — API_NEED**: balance (+ "has movements" flag) per party in list and card, scoped (party, orchard) (S:26, S:82) |
| G-7  | Related records in detail                                   | counts + sums: sales, open credit, payments in / purchases, expense-capex, payments out (P:9688-9699)                  | not specified                                                                 | **P>B — API_NEED**                                                                                                    |
| G-8  | Delete blocked on open balance                              | yes (P:9527-9530)                                                                                                      | yes, 422 `3.10.5-balance` (+ fuel debt) (S:152-153)                           | ok; frontend must render 422 as the blocked state (no pre-check endpoint)                                             |
| G-9  | Delete warning with history count                           | «Bu qeydlə bağlı N … var» (P:9533-9534)                                                                                | "B3 tarixçə → xəbərdarlıq (UI)" not done (S:157)                              | **P>B — API_NEED**: usage count per party before delete                                                               |
| G-10 | "Bütün bağlar" merged list (`Ad · Bağ`)                     | yes (P:9645, P:9649-9650)                                                                                              | list requires `farmId` (PL:35)                                                | **P>B — API_NEED**: org-wide list (or client fan-out per orchard)                                                     |
| G-11 | Column sort                                                 | any column asc/desc, numeric for balance (P:9600-9606)                                                                 | fixed name, id (PL:35)                                                        | P>B — API_NEED `sort` param, or client-side sort of the current page only                                             |
| G-12 | Search                                                      | client-side over all columns incl. phone/VÖEN/note (P:16892)                                                           | `q` (columns not specified)                                                   | API_NEED: state which fields `q` covers                                                                               |
| G-13 | Pagination                                                  | none, full list                                                                                                        | 20 / max 100 per page (PL:35)                                                 | B>P — UI needs paging or "load more"                                                                                  |
| G-14 | CSV export                                                  | client-side, 6 tabs, columns `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd;Mənbə;Status` (P:14105-14140)                             | registry CSV export not implemented (S:143, S:157)                            | P>B — API_NEED (or client-side export by paging)                                                                      |
| G-15 | Import semantics                                            | column mapping UI, any column order, partial success, duplicate fills empty fields (YENİLƏMƏ) (P:9300-9409, P:4594)    | exact headers + order, all-or-nothing, duplicates skipped, dry run (IM:22-24) | conflict — UI must change to dry-run → show `skipped`/`errors` → commit; no "fill empty fields"                       |
| G-16 | Import "Növ" values                                         | customers must be Fiziki/Hüquqi (P:9340); template CSV2 uses Pərakəndə/Topdan                                          | mapping not specified (PL:116)                                                | open — owner decision                                                                                                 |
| G-17 | Roles                                                       | Mühasib default **view only** on Reyestr (P:7759); no Menecer default role (P:7749)                                    | ACCOUNTANT R C U V on parties; MANAGER R C U (PL:65)                          | conflict — follow backend RBAC; UI hides buttons per permission returned by API (`GET /v1/roles`, PL:74)              |
| G-18 | Text length                                                 | name ≤120 (form) / ≤90 (import); address, VÖEN, note unlimited (owner 19.10, P:16212-16213)                            | every text ≤200 provisional (PL:45)                                           | **conflict — API_NEED**: lift limit for `note`/`address` (owner rule)                                                 |
| G-19 | Name min length                                             | ≥2 chars (P:16222, P:9334)                                                                                             | not specified                                                                 | API_NEED: confirm                                                                                                     |
| G-20 | Phone format                                                | input filter `[\d+\s()-]`, ≤20 chars; import ≥5 digits (P:16215, P:9341)                                               | no format validation (PL:43)                                                  | frontend-only validation; backend could accept garbage via API                                                        |
| G-21 | Optimistic lock / idempotency                               | none                                                                                                                   | `updatedAt` → 409 `STALE_UPDATE`; `clientUuid` on POST (PL:78)                | B>P — UI must send both and handle 409                                                                                |
| G-22 | Type change                                                 | not possible in UI                                                                                                     | PATCH may change `type` (IM:27)                                               | B>P — UI does not expose it                                                                                           |
| G-23 | Base/demo party rows, override edit, tombstones, rename map | `registry.customers/suppliers` seed, `userRegPartyEdits`, `userRegBaseDel`, `userRenames` (P:6990-7003, P:16247-16257) | no party seed (PL:59), ID references                                          | drop from UI                                                                                                          |
| G-24 | Landowners                                                  | sub-tab, same table without Növ (P:9259)                                                                               | `type=LANDOWNER`                                                              | ok                                                                                                                    |
| G-25 | Mobile active toggle                                        | not on cards (P:9912)                                                                                                  | PATCH `active`                                                                | gap in prototype — add a toggle to card or edit modal                                                                 |
| G-26 | Audit snapshot on delete                                    | yes (P:9500-9506)                                                                                                      | yes (PL:32)                                                                   | ok                                                                                                                    |

---

## 5. Other Registry tabs (for later)

**Məhsullar (Products)** — columns `Məhsul · Kateqoriya · Vahid · Sortlar` (+ Status, actions) (P:7004, P:9601); `Sortlar` is a live comma list of active varieties (P:9652-9654). Category chip strip above the table: «Hamısı · N», «<kateqoriya> · N»; user categories have edit/delete; a «+» adds a category (P:9655-9666). Form «Yeni məhsul»: Ad* («məs. Fındıq»), Kateqoriya* (select of 10 base + user categories + «+ Yeni kateqoriya əlavə et»), Vahid («məs. kq / ton») (P:16134). Backend: `/v1/products` (`name*`, `category_id*`, `unit_id?`), `/v1/product-categories` GET+POST only, duplicate category redirects to existing (PL:37, PL:83). Gap: prototype `Vahid` is free text, backend `unit_id` FK.

**Sortlar (Varieties)** — columns `Sort · Məhsul · Yetişmə · Saxlama (ay)` + `Rəng · Status · ''` (P:7009, P:9601); colour picker of 12 hex swatches per row (P:9434, P:9881-9883); base varieties: edit-only pencil (ripen/keep), user varieties full edit/delete (P:9891). Form «Yeni sort»: Sort adı*, Məhsul* (select), Yetişmə («məs. Payız»), Saxlama (ay) («məs. 4-6») (P:16147). Backend: `ripening` enum `SUMMER · LATE_SUMMER · AUTUMN`, `storage_months_min/max` (PL:38). Gaps: prototype free text vs enum and range; colour not in backend (not specified).

**Vahidlər (Units)** — columns `Vahid · Tip · Qısaltma` (P:7028); switch only on user units (P:9894). Form «Yeni vahid»: Vahid adı* («məs. Litr»), Qısaltma* («məs. l», may be 1 char) (P:16146, P:16221). Backend: 7 system units, `shortName` (S:152), system names locked (PL:27, PL:53). "Tip" column is display-only (S:30).

**Əməliyyatlar (Task types)** — columns `Əməliyyat · Qrup · Vahid · Material tələbi · Norma — adambaşı/gün · Status · ''` (P:9601, P:9784-9803); inline toggle «Tələb olunur / Tələb olunmur» (material required), inline per-orchard norm input with placeholder «digər bağdan: …» or «yoxdur — median işləyir»; info banner about norms (P:2647-2651). «Məhsul yığımı» cannot be deactivated (P:9589). Form «Yeni əməliyyat növü»: Ad*, Vahid* (select + «+ Yeni vahid əlavə et»), Qrup (Adi iş / Suvarma / Dərman-gübrə), Material tələbi*, Norma (optional) (P:16144); unit locked when completed works exist (P:16197-16200). Backend: `unit_id NULL` = observation, `needs_material`; norm not in backend yet (PL:39), `3.10.5-unit` for unit lock (S:155).

**Günəmuzd kateqoriyaları (Worker categories)** — columns `Kateqoriya · Ödəniş tipi · Kişi · Qadın · Ödəniş qrafiki` (+ Status, actions) (P:7035, P:9620). Form «Yeni işçi kateqoriyası» (type Günəmuzd): Kateqoriya adı*, Günəmuzd qiyməti — kişi (₼/gün)_, Günəmuzd qiyməti — qadın (₼/gün) (blank = male rate), Ödəniş qrafiki_ (Ümumi qrafik (Tənzimləmələr) / Hər N gündən bir / Həftə günləri) + N days / first date / weekday chips (P:16160-16164). Backend: `pay_type` `DAILY/MONTHLY` immutable, `rate` bigint qəpik >0, `rate_female?` (PL:41). Gap: payment schedule fields not in backend plan.

**İşçilər (Employees)** — columns `Ad Soyad · Vəzifə · Ödəniş · Ödəniş qrafiki` + `Status · Kassa icazəsi` + actions (P:7038, P:9601); Vəzifə cell = position or «Sürücü» · gender · orchard (P:9621); left employees show «İşdən çıxıb · <tarix>» in amber and dim (P:9623, P:9894, P:9898); «Kassa icazəsi» cell opens a per-orchard pay-out / pay-in permission modal (Sahib only) (P:9445-9446). Info banner «Adlı heyət — …» (P:2653-2658). Form (Növ: Aylıq maaşlı / Sürücü): Ad*, Soyad, Cinsiyyət* (Kişi/Qadın), Vəzifə (not for drivers), driver Ödəniş rejimi* (Günəmuzd (₼/gün) / Saatlıq (motor-saat) / Aylıq maaş) with rate field, Aylıq maaş (₼)_, Ödəniş günləri_ (day `5` or range `1-8`, max 7 days, validation messages P:16193-16195), İşə giriş tarixi, İşdən çıxma tarixi (edit only) (P:16165-16177). Backend: `name, surname?, position?, salary>0, payday?, gender MALE/FEMALE, left_on` via PATCH `active:false` (PL:42, S:158); driver pay modes, hourly/daily rate, hire date, cash permission: not in backend plan.

**Maliyyə kateqoriyaları (Financial categories)** — columns `Kateqoriya · Tip` (+ Status, actions) (P:7044); chip filter «Hamısı · N», «Gəlir · N», «Xərc · N», «Sərmayə · N»; Kanal (channel) rows excluded from this tab (P:9611-9616). Locked rows «Əmək», «Bağ salınma işçiliyi — podratçı» show «sistem qeydi — söndürülmür» instead of a switch (P:9587-9593). Form «Yeni maliyyə kateqoriyası»: Tip* (Xərc / Gəlir / Sərmayə; hidden in edit), Ad* (P:16136, P:16178). Backend: `type` `INCOME · EXPENSE · CAPEX · CHANNEL`, locked `LABOUR`, `ORCHARD_PLANTING_LABOUR`, `MONTHLY_SALARY`; name unique **across** types (prototype within type) (PL:28, PL:40, S:93, S:158); `machineCostClass` on EXPENSE (S:154).

**Tənzimləmələr (Settings)** — not a table: 4 cards (P:9841-9867): «Bağ & Torpaq defaultları» (Kvartal başlanğıc nöqtəsi; Cərgə arası məsafə (m); 2-ci / 3-cü səviyyənin adı with preset chips Kvartal/Parsel, Seksiya/Blok + free text), «Aqro nəzarət hədləri» (Doza kənarlaşma həddi (±%); Norma kənarlaşma həddi (%) — per orchard), «Əmək & Ödəniş» (İşçi ödəniş dövrü Həftəlik / 2 həftəlik / Aylıq; Maaş uçotunun başlanğıc ayı — write-once, Sahib only; Ödəniş günü weekday chips), «Xəbərdarlıq hədləri» (İcarə bitmə xəbərdarlığı (gün) 180; Kənar tara xəbərdarlığı (gün) 30; Yanacaq sayım toleransı (%); Saxlama lotu xəbərdarlığı (gün) — DEFAULT; Norma-altı siqnal pəncərəsi). Inputs save on blur or green check button; every change audited. Backend: `GET/PATCH /v1/farm-settings` (per orchard) with `cfg_start_point, cfg_row_space, cfg_doza_pct, terminology_l2/l3, phi_mode`, `fuelTolPct` (S:35, S:153); the remaining settings: not specified in the files read.

Not requested but present: **Materiallar** (owned by 3.07 materials, S:20), **İtki səbəbləri** (`Səbəb · Mənbə`, P:7025), **Sistem girişi & Rollar** (users + role matrix, 3.02).

---

## 6. Mock data for MSW fixtures

Source rows: prototype seed customers P:6991-6995, suppliers P:6998-7002, orchards P:6895-6897 (`f1` Quba Bağı, `f2` Şamaxı Bağı), sales parties in the income seed P:6915-6923 (used to place customers in orchards), landowner P:7078, CSV templates CSV1/CSV2 (address, VÖEN, note examples).

Seed balances shown in the prototype seed (display only, the prototype discards them, P:9626-9627): Bakı Marketləri ASC `12 400 ₼`, Aaf Meyvə MMC `8 200 ₼`, Gənclik Şərab MMC `15 600 ₼`, AgroKimya MMC `−6 400 ₼`, Box Pak MMC `−1 200 ₼`, the rest `0 ₼`. Use them only if a balance field is added (G-6).

Field names follow §3.2 and are **(inferred)** (`legalForm`, `taxId`); ids are fixture placeholders, not real UUIDs; orchard ids reuse the prototype ids.

```json
{
  "data": [
    {
      "id": "pty-c-01",
      "farmId": "f1",
      "type": "CUSTOMER",
      "name": "Bakı Marketləri ASC",
      "legalForm": "LEGAL",
      "category": null,
      "phone": "+994 12 555 10 20",
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-c-02",
      "farmId": "f1",
      "type": "CUSTOMER",
      "name": "Aaf Meyvə MMC",
      "legalForm": "LEGAL",
      "category": null,
      "phone": "+994 12 408 77 33",
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-c-03",
      "farmId": "f2",
      "type": "CUSTOMER",
      "name": "Şərab Zavodu №2",
      "legalForm": "LEGAL",
      "category": null,
      "phone": "+994 50 333 44 55",
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-c-04",
      "farmId": "f2",
      "type": "CUSTOMER",
      "name": "Gənclik Şərab MMC",
      "legalForm": "LEGAL",
      "category": null,
      "phone": "+994 55 212 90 11",
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-c-05",
      "farmId": "f1",
      "type": "CUSTOMER",
      "name": "Fermer Kooperativi",
      "legalForm": "LEGAL",
      "category": null,
      "phone": "+994 70 100 22 88",
      "address": null,
      "taxId": null,
      "note": null,
      "active": false,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-10-01T08:00:00.000Z"
    },
    {
      "id": "pty-c-06",
      "farmId": "f1",
      "type": "CUSTOMER",
      "name": "Araz Market ASC",
      "legalForm": null,
      "category": null,
      "phone": "012 345 67 89",
      "address": "Bakı",
      "taxId": "1409876543",
      "note": "sezon alıcısı",
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-s-01",
      "farmId": "f1",
      "type": "SUPPLIER",
      "name": "AgroKimya MMC",
      "legalForm": null,
      "category": "Dərman/gübrə",
      "phone": "+994 12 447 00 12",
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-s-02",
      "farmId": "f1",
      "type": "SUPPLIER",
      "name": "Yara Azerbaijan",
      "legalForm": null,
      "category": "Gübrə",
      "phone": "+994 12 310 55 66",
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-s-03",
      "farmId": "f1",
      "type": "SUPPLIER",
      "name": "Damla Suvarma MMC",
      "legalForm": null,
      "category": "Texnika",
      "phone": "+994 55 700 33 21",
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-s-04",
      "farmId": "f1",
      "type": "SUPPLIER",
      "name": "Box Pak MMC",
      "legalForm": null,
      "category": "Qablaşdırma",
      "phone": "+994 50 600 12 34",
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-s-05",
      "farmId": "f2",
      "type": "SUPPLIER",
      "name": "Azərişıq ASC",
      "legalForm": null,
      "category": "Kommunal",
      "phone": "+994 12 199",
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-s-06",
      "farmId": "f1",
      "type": "SUPPLIER",
      "name": "AqroKimya Servis MMC",
      "legalForm": null,
      "category": "Gübrə-dərman",
      "phone": "050 123 45 67",
      "address": "Bakı, Nizami küç. 12",
      "taxId": "1401234567",
      "note": "əsas dərman təchizatçısı",
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-s-07",
      "farmId": "f1",
      "type": "SUPPLIER",
      "name": "Quba Ting Bazası",
      "legalForm": null,
      "category": "Ting",
      "phone": "055 987 65 43",
      "address": "Quba rayonu",
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "pty-l-01",
      "farmId": "f1",
      "type": "LANDOWNER",
      "name": "Rəşid Məmmədov",
      "legalForm": null,
      "category": null,
      "phone": null,
      "address": null,
      "taxId": null,
      "note": null,
      "active": true,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 14, "totalCapped": false }
}
```

Fixture notes:

- `Fermer Kooperativi` is set `active:false` to exercise the dimmed row; the prototype seed has no inactive party.
- `Araz Market ASC` carries CSV2 data; its template `Növ` = «Pərakəndə» has no valid `legalForm`, so it is `null` (G-16). The other CSV2 row, `Xaçmaz Meyvə MMC; Topdan; 070 111 22 33; Xaçmaz; ; ixrac tərəfdaşı`, can be added the same way.
- For the "Bütün bağlar" view (G-10), the same name in two orchards should appear as two rows, e.g. add `AgroKimya MMC` with `farmId:"f2"`.
- Error fixtures worth having: POST duplicate → `422 {error:{code:"VALIDATION", rule:"3.10.5-unique", …}}`; DELETE `pty-s-01` → `422 rule "3.10.5-balance"`; PATCH with old `updatedAt` → `409 STALE_UPDATE`.
