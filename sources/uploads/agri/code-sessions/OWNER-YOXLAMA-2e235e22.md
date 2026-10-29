---
project: agri-api
created: 2026-09-22
updated: 2026-09-25
tags: [owner, yoxlama, xatirlatma]
---

# Owner yoxlama siyahısı — agri-api

> **Sənin üstünə düşən işlər** — kod hazırdır, amma yalnız sən yoxlaya/qərar verə bilərsən.
> Claude hər sessiyanın **əvvəlində və sonunda** açıq bəndləri xatırladır.
> **Yalnız həqiqi owner işi** (qərar, hüquq, pul, deploy, push icazəsi). Claude-un özü sınaya/tapa biləcəyi şey buraya yazılmır (owner, 2026-09-24).
> Bitəni `[x]` et və tarix yaz — silmə (tarixçə qalsın).
> Mənbələr: [[SESSION-STATE]] · [[ACIQ-SUALLAR]] · [[PLAN-superadmin]] · [[PLAN-B21]].

## A. Baxıb test ediləcək

- [x] **A20 (2026-09-26, bu sessiyanın git icazəsi ilə): sahə işləri Hissə A `main`-də — ff `0747659..cb5f454` + push.** 16 commit: plan/jurnal/ləğv/tamamla, yığım, anbar sərfi, norma, doza, tabel, Operator kataloq oxuları, golden. `yarn test` 0 (289 + 2267), 58/58 reversibility. **Bil:** [[PLAN-field-work]] «Owner-ə deyilməli» 7 sapma + §16 default-lar koda getdi.
- [x] **A21 (2026-09-26, bu sessiyanın git icazəsi ilə): sahə işləri Hissə B (N2 gündəlik davamiyyət) `main`-də — ff `cb5f454..fcc260b` + push.** `PUT/GET /v1/attendance-days`, Sahib təsdiqi, plan qapısı. `yarn test` 0 (289 + 2316), 59/59 reversibility.
- [x] **A22 (2026-09-26, bu sessiyanın git icazəsi ilə): maliyyə (3.08/3.09 MVP-1) `main`-də — ff `fcc260b..87a1cae` + push.** Məsrəf/Sərmayə (MS-/SR-), KS- kassa əməliyyatları, törəmə kassa balansı, R-01 bütün nağd çıxışlarda (alış və «verildi» haqq daxil), kassa kitabı. `yarn test` 0 (289 + 2464), 61/61 reversibility. **Bil:** §17 default-ları — ÖD-/gəlir/maya MVP-2-yə qaldı; alışın «köçürmə»-si də kassadan çıxır (prototipdə bank yoxdur).
- [x] **A32 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — kod üslubu pilotuna bax (2026-09-26):** [[CAVAB-GOZLEYIR]] «1a» (= [[OWNER-QERARLAR-2]] §27, §28). `land` ILoyal üslubunda yenidən yazılıb (branch `style-constants`, commit yoxdur); bəyənsən, qalan 10 modula yayılır, sonra satış SL-4.
- [x] **A31 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — BÜTÜN açıq suallar bir səhifədə (2026-09-26):** [[CAVAB-GOZLEYIR]] — §16–§25, hər birinin kodda işləyən default-u və mənim texniki qərarlarım. Cavabı orada «Cavabın:» sətrinə yaz; yeni sessiya oradan oxuyur.
- [x] **A30 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — accounts-dan sonra, 1 sual (2026-09-26):** [[OWNER-QERARLAR]] §25 (default: satış minimumu GS-; alternativ MW- maaş). Frontend (A4/§23 Q1) yenə əsas bloklayıcıdır.
- [x] **A29 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — accounts minimumu, 4 sual (2026-09-26):** [[OWNER-QERARLAR]] §24 (Q1 haqq borcunun ödəyicisi · Q2 bir ÖD çox hədəf · Q3 FIFO ilə örtülən borcun ləğvi · Q4 Menecer). Default-larla davam edirəm ([[PLAN-accounts]]).
- [x] **A28 — (Q2 ✅ = a, 2026-09-26; **Q1 ✅ 2026-10-05: Claude yazacaq, dizayn bitəndən sonra — [[OWNER-QERARLAR-2]] §33**) — MVP-1-dən sonra, 2 sual (2026-09-26):** [[OWNER-QERARLAR]] §23 (Q1 frontend-i kim yazır — A4 · Q2 backend-də növbəti: default `accounts` minimumu). **Frontend və hosting olmadan heç bir bağ keçə bilməz.**
- [x] **A27 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — silinmiş ting materialı, 1 sual (2026-09-26):** [[OWNER-QERARLAR]] §22 (canlı əkmədə tingi olan material silinsinmi?). Default (a — silinmir, 422) kodda.
- [x] **A26 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — köçürmənin ləğvi, 1 sual (2026-09-26):** [[OWNER-QERARLAR]] §21 (spec «ləğv olunmur» deyir, kod ləğv edir — hansı qalsın?). Default (kodun davranışı) qüvvədə.
- [x] **A25 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — açılış borcu, 2 sual (2026-09-26):** [[OWNER-QERARLAR]] §20 (Q1 səhv açılış borcunu düzəltmə yolu · Q2 açılış borcu olan tərəfin silinməsi). Default-lar (MVP-2-yə qədər) kodda.
- [x] **A24 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — 100 KB-dan böyük sorğu, 1 sual (2026-09-26):** [[OWNER-QERARLAR]] §19 (400 BAD_REQUEST qalsın, yoxsa registrə 413 `PAYLOAD_TOO_LARGE`?). Default (400) kodda.
- [x] **A23 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — MVP-1 idxalı (B4), 4 sual (2026-09-26):** [[OWNER-QERARLAR]] §18 (Q1 sinxron CSV vs BullMQ · Q2 dublikat · Q3 işçi şablonu · Q4 açılış borcu şablonu və mənası). Default-larla davam edirəm.
- [x] **A19 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — maliyyə (3.08) MVP-1 sərhədi, 3 sual (2026-09-26):** [[OWNER-QERARLAR]] §17 (Q1 kassaya hansı yollar · Q2 açılış qalığı · Q3 maya MVP-1-də?). Default-larla davam edəcəm; fərqli istəyirsənsə «✍️ CAVAB»-a yaz.
- [x] **A18 — ✅ 2026-09-26 cavablandı (default-lar qəbul, [[OWNER-QERARLAR-2]] §29) — sahə işləri (3.06) planı və 6 sual (2026-09-25):** [[PLAN-field-work]] + [[OWNER-QERARLAR]] §16 (Q1 N2 davamiyyət · Q2 Operatora haqq rəqəmləri · Q3 norma baş sayı · Q4 Operatorun kvartal oxusu · Q5 fakt 0 · Q6 gələcək tarixli tamamla). İş default-larla davam edir — cavabın fərqlidirsə §16 «✍️ CAVAB»-a yaz.
- [x] **A17 (2026-09-25, owner icazəsi çatda: «git əmrlərinə icazə verirəm bu səfərlik»): `main` ff `fa9b15a..0747659` + push; lokal `materials` silindi (`-d`). Gate-lər: `yarn test` 0 (268 + 1995) eyni SHA `0747659`-də əvvəlki sessiyada; secret + arxiv şəxsi-data skanı push-dan SONRA edildi — təmiz (arxivdəki 3 telefon diff-də yox; «Məmmədov» köhnə OpenAPI nümunəsidir).** ~~**A17 — `materials` branch-ı hazırdır (2026-09-25): merge + push üçün icazən lazımdır** (push YOX). `main`-in (`fa9b15a`) üstündə 16 commit ([[PLAN-materials]] «Nəticə»): material kataloqu (+ 7 sistem materialı və litr), alış `MA-` + ləğv, partiya/stok, toplu qiymət, yararsız, sayım, «yeni əkin»də ting çıxımı. `yarn test` 0 (268 + 1995), 53/53 migration geri alınır. **Bil:** 7 sapma [[PLAN-materials]] «Owner-ə deyilməli» · nağd alışın kassa limiti (R-01), beh, nisyə borcu maliyyə modulu ilə gəlir. Cavab yeri: [[OWNER-QERARLAR]] §15.~~
- [x] **A16 (2026-09-25, çat: «sualın yoxdursa davam et» — plan qəbul): ~~anbar planına bax (2026-09-25): [[PLAN-materials]] «Owner-ə deyilməli» 7 bənd** — etirazın varsa [[OWNER-QERARLAR]] §14 «✍️ CAVAB»-a yaz, yoxsa «ok». Cavabdan sonra kod başlayır (branch `materials`, M-1).~~
- [x] **A15 (2026-09-25, owner icazəsi ilə §13): `main` ff `59b9f77..fa9b15a` + push; gate-lər: `yarn test` 0 (262 + 1629), OpenAPI = kod, secret skanı təmiz; lokal `plantings`/`land`/`registry`/`p6` silindi (`-d`).** ~~`plantings` branch-ı hazırdır: merge + push üçün icazən lazımdır~~ `main`-in (`59b9f77`) üstündə 18 commit ([[PLAN-plantings]] «Nəticə»): əkmələr (qeyd, redaktə, silmə; eyni sort eyni cərgəyə ikinci dəfə yazılmır, başqa sort yalnız ağac sayı ilə), bütöv cərgənin seksiyasını başqa sorta vermək (avtomatik bölünmə), ağac itkisi (cərgə-cərgə bölgü, səhv itkinin silinməsi), yenidən əkin və «yeri doldurulub», kvartal redaktəsi əkmələrə dəyəndə 423 (təsdiqlə kəsmə), kvartal silinəndə əkmələr də gedir, məhsulun standart ömrü, sezonlar (kvartalla açılır). `yarn test` 0 (262 + 1629). **Bil:** bir yerdə prototipdən ayrıldım — tozlayıcı kimi SAYLA yazılan seksiya qeydi bütöv cərgənin yanına əlavə olunur, prototip isə onu bölüb həmin seksiyanın ağaclarını silirdi (sənin B3 qaydan). Siyahı: [[PLAN-plantings]] «Owner-ə deyilməli». Cavab yeri: [[OWNER-QERARLAR]] §13 (A15 + növbəti modul sualı Q4).
- [x] **A1 (2026-09-24, owner icazəsi ilə): hamısı `main`-də, push edildi `b2aeb04..551823c`; lokal branch-lar silindi.** ~~`platform-admin` branch-ını nəzərdən keçir → main-ə merge → push.**
      10 commit (superadmin, ADR-0016). Push-dan sonra CI ilk dəfə 13 migration + 860 testi görəcək — nəticəyə bax.
      `git log --oneline main..platform-admin`
      ⚠️ Yerli `main` da `origin/main`-dən **2 commit öndədir** (`9dfe242`, `aa2e3f1` — relay xətası + auth IP limiti), onlar da
      push olunmayıb. `main`-i push edəndə bunlar da gedəcək: `git log --oneline origin/main..main`.
- [x] **A2 (2026-09-24): owner əl ilə sınadı — işləyir; Claude test bazasında birdəfəlik hesabla 22 addımı curl ilə təkrarladı — hamısı gözlənilən kimi** (CLI pty → platform login → org+Sahib → link → parol → login → dayandır/aktivləşdir). ~~Öz superadmin hesabını yarat və axını əl ilə sına** (heç vaxt real hesabla sınanmayıb):
      1. `cd ~/Documents/Projects/agri/agri-api && docker compose up -d --wait`
      2. `yarn build` — burada build **lazımdır**: CLI `dist/`-dən işləyir.
      3. `yarn bootstrap:superadmin --email <ünvan> --ad "<ad>"` — parol gizli soruşulur (Claude bilməməlidir).
      4. `node dist/main.js` (təkrar kompilyasiya yoxdur) → `http://localhost:3000/docs`
      5. `POST /v1/platform/auth/login` `{email, password}` → token → Swagger-də `platformBearerAuth`.
      6. `POST /v1/platform/organizations` `{clientUuid, name: "AgroŞəfa", owner: {ad, email}}` → cavabda link.
      7. Linkdəki `token` ilə `POST /v1/auth/reset-password` `{token, password}` → `POST /v1/auth/login` (Sahib).
- [x] **A3** — A1 ilə birlikdə `main`-də. ~~`guard-denial-audit` branch-ı (B.21, hazırdır)** — 2 commit (`74b4c0d`, `3977f37`), `platform-admin`-in üstündədir,
      ondan **sonra** merge et. Dəyişiklik: guard-ın hər rəddi audit-ə `rule` (`4.3`/`4.4`) + `reason` ilə düşür; bağsız
      sorğunun rəddi də artıq jurnala yazılır. HTTP cavabı dəyişməyib. Detal: [[PLAN-B21]].
      Əl ilə baxmaq istəsən: Operator tokeni ilə `GET /v1/users` → 403, sonra superadmin ilə
      `GET /v1/platform/organizations/<orgId>/audit-entries` → sətirdə `rule: "4.3"`, `reason` dolu.
- [x] **A5** — A1 ilə birlikdə `main`-də. ~~`user-name-trim` branch-ı (hazırdır)** — 1 commit (`fc68528`), `platform-admin`-in üstündədir, B.21-dən asılı deyil.
      Defekt: yalnız boşluqdan ibarət istifadəçi adı qəbul olunurdu (create 201, update 200) — indi 422; ad trim olunub saxlanılır.
      Detal: [[PLAN-ad-trim]]. **Merge sırası:** `platform-admin` → sonra `guard-denial-audit` və `user-name-trim` (istənilən sıra).
- [x] **A6** — A1 ilə birlikdə `main`-də. ~~`owner-0923` branch-ı (hazırdır, 2026-09-24)** — üç branch-ın yerli birləşməsi + **15 yeni commit** ([[PLAN-owner-0923]] T-1…T-12):
      link statusu, mütləq sessiya, 72 bayt parol, forgot-password gözləmir, org dayandırma + endpoint + siyahıda status,
      `invite_token_hash` silindi, 409 `LAST_OWNER`, audit sayı 10 000+, `TRUST_PROXY`, lockout və D18 sübut testləri, CONVENTIONS.
      Diqqət: T-7 kontraktı qırır (422 → 409). `yarn test` 0 (203 + 695). Dev DB artıq migrasiya olunub.
      ⚠️ **`.env`-də yeni məcburi açar `TRUST_PROXY=0`** — başqa maşında `.env.example`-dan köçür, yoxsa tətbiq başlamır.
- [x] **A8 — 2026-09-24 merge + push edildi (owner icazəsi), `main` = `origin/main` `b19ebd1`, branch silindi.** ~~`d16-english-names` branch-ı (hazırdır)~~ — `main`-in üstündə 6 commit ([[PLAN-D16]]): DB/API adları ingiliscə, xəta mesajları ingiliscə.
      **Kontrakt qırılır:** `ad→name` · `rol→role` · `aktiv→active` · `sonGirisAt→lastLoginAt` · `?rol=→?role=` (frontend hələ yoxdur). CLI: `--ad` əvəzinə **`--name`**.
      `yarn test` 0 (203 + 701). Merge + push sənin icazənlə; başqa maşında `yarn migration:run` 4 yeni migration tətbiq edir.
- [x] **A9 — owner qərarı 2026-09-24:** `.env` qalır; `yarn bootstrap:superadmin` parametrsiz işləyəndə `SUPER_ADMIN_EMAIL/PASSWORD`-u env-dən oxuyur,
      superadmin yoxdursa yaradır, varsa parola toxunmur (migrator rolu). `SEED_SUPER_ADMIN_GSM` saxlanmır (istifadəsi yoxdur). İcra: [[PLAN-owner-0924]].
- [x] **A10 — 2026-09-24 18:16 merge + push edildi (owner icazəsi), `origin/main` = `37c8033`, branch silindi.** ~~`owner-0924` branch-ı (hazırdır)~~ — `main`-in üstündə 7 commit ([[PLAN-owner-0924]]): superadmin `.env`-dən (A9) · parolda hərf/rəqəm tələbi yox (Dəq 3) ·
      uğurlu login audit-ə (Dəq 8) · `GET /v1/roles` (B.18) · CONVENTIONS `kvartal→parcel`. `yarn test` 0 (218 + 715). Kontrakt: yalnız əlavə (`/v1/roles`). Merge + push sənin icazənlə.
- [x] **A11 — 2026-09-24 18:16 merge + push edildi (A10-dan sonra, fast-forward), `origin/main` = `37c8033`, branch silindi.** ~~`farms` branch-ı (hazırdır)~~ — `owner-0924`-ün üstündə 8 commit ([[PLAN-farms]]; son ikisi CONVENTIONS nümunələri + auth şərhləri): `farms` cədvəli, `GET/POST/PATCH /v1/farms`,
      bağ limiti (default 1, superadmin `PATCH …/farm-limit`, R-51), D30 (scope-da yad bağ → 404). `yarn test` 0 (218 + 797). **Merge sırası: A10, sonra A11.**
- [x] **A14 — ✅ 2026-09-25: owner icazəsi ilə `main` fast-forward `4d8efbb..59b9f77` + push** (push-dan əvvəl `yarn test` 0 — 233 + 1416, OpenAPI yalnız əlavə, diff-də secret və `.env` dəyəri yox). ~~`land` branch-ı (hazırdır, 2026-09-25):~~ `main`-in (`4d8efbb`) üstündə 16 commit ([[PLAN-land]] «Nəticə»): **göllər** (Reyestr «Göllər» tabı — sənin statusların: Plan · Tikilir · Aktiv, tutum sərbəst mətn; Menecer silmir; kvartal istifadə edirsə göl silinmir) · **kvartallar** (wizard addım 1–3, uzunluqlar santimetrlə, sahə və ağac sayı avtomatik hesablanır, araya salma ilə nömrələmə, cərgə kartı, tarixçə, silmə) · bağ siyahısında **kvartal sayı, sahə, ağac**. `yarn test` 0 (233 + 1416). **Merge + push üçün icazən lazımdır** (push YOX edilib).
- [x] **A13 — ✅ 2026-09-25: owner icazəsi ilə `main` fast-forward `3c929de..4d8efbb` + push** (push-dan əvvəl `yarn test` 0 — 233 + 1272, typecheck/lint 0, OpenAPI sürüşməsi yox, diff-də secret yox — `Superadmin1`/`parol123` yalnız spec fikstürü, `.env` dəyəri ilə üst-üstə düşmür). ~~`p6` branch-ı (hazırdır, 2026-09-25):~~ `main`-in (`3c929de`) üstündə 7 commit ([[PLAN-p6]] «Nəticə»): superadmin `POST /v1/platform/organizations/:orgId/session` ilə müştəri org-una daxil olur — orada Sahib kimi bütün bağları görür və dəyişir, hər yazı org jurnalına `PLATFORM` kimi düşür; dayandırılmış org-a giriş yoxdur (sənin cavabın). `yarn test` 0 (233 + 1272). **Merge + push üçün icazən lazımdır** (push YOX edilib).
- [x] **A12 — ✅ 2026-09-25: owner icazəsi ilə `main` fast-forward `37c8033..3c929de` + push** (push-dan əvvəl `yarn test` 0 — 227 + 1247, typecheck/lint 0, diff-də secret yox). ~~`registry` branch-ı (hazırdır, 2026-09-24):~~ `main`-in (`37c8033`) üstündə 26 commit ([[PLAN-registry]] «Nəticə»): 9 bağ-bağ kataloq (vahid, məhsul + kateqoriya, sort, iş növü, maliyyə kat., günəmuzd kat., işçi, tərəf) — CRUD, R-33 silmə, yeni bağa sistem sətirlərinin seed-i (63 sətir, tək sorğu, p95 19 ms), 8 RBAC subyekti. `yarn test` 0 (227 + 1247). **Merge + push üçün icazən lazımdır** (push YOX edilib). İstəsən əvvəl `/docs`-da `registry` tag-ına bax.
- [x] ~~**A4. (istəyə bağlı) Brevo ilə real məktub**~~ — owner işi deyil (2026-09-24): Claude-un işidir, Brevo icazəsi var (D32) — indiyə qədər heç bir real məktub göndərilməyib.

## B. Qərar gözləyən → **[[OWNER-QERARLAR]]** (cavab vərəqi, 2026-09-23)

- [x] **B1 — ✅ 2026-09-25 cavablandı** (Q1 prototip kimi + sezon kvartalla açılır · Q2 b · Q3 a · B ok · C ok). ~~[[OWNER-QERARLAR]] §12 doldur — Həftə 5 `plantings` başlamazdan əvvəl.** 3 sual (Q1 əkmə mövsümü, Q2 başqa məhsulun sortu, Q3 standart ömür) + B (9 bənd, etiraz etməsən belə olacaq) + C (Həftə 4-ün koddakı 7 architect qərarı). Plan: [[PLAN-plantings]]. Bitəndə söhbətdə «cavabladım» de.~~
- [x] **B0 (2026-09-24): §8-in 8 dəqiqləşdirməsi owner-in öz cavablarından bağlandı — soruşulacaq sual qalmadı** ([[OWNER-QERARLAR]] §8 cədvəli). ~~[[OWNER-QERARLAR]] faylını doldur~~ — **qismən: 2026-09-23 cavablandı; §8-də 8 dəqiqləşdirmə açıqdır** (Dəq 1–8, `✍️ CAVAB` sətirləri boş). Hər sualın altında `✍️ CAVAB:` sətri var. Əvvəl §1 (F2, F3 təhlükəsizlik)
      və §2 (D26①, B5, N3, D16 — registry-ni bloklayır) cavablansın. Bitəndə söhbətdə «cavabladım» de.
