---
project: agri-api
updated: 2026-10-14 13:09
status: davam-edir
branch: "main = origin/main = 62ba099 (W6a + W6b merge); açıq branch yoxdur"
tags: [session-state]
---

# agri-api — Session State

> **Bu qeyd `[[resume]]`-i əvəz etmir.** `resume.md` = layihə fazası/dizayn qərarları.
> Bu fayl = **kod sessiyasının** vəziyyəti. Ziddiyyətdə sıra: **repo > bu qeyd > resume.md**.
> Qısa vəziyyət hər sessiyada avtomatik yüklənir → [[NOW]]. Qısaldılmadan əvvəlki tam mətn (451 sətir): [[Sessions/2026-09-24-1225]] · kod qərarları: [[KOD-QERARLARI]].

## Məqsəd

MVP-2-ni [[PLAN-mvp2]] sırası ilə qurmaq (owner 2026-10-05 §33: flake → W3a → `/me` bağları → M0.4b → W3 tenure → W4). Review düzəlişləri (Dalğa 1–3, RF-36…38) bitib → [[PLAN-review-fixes]].

## Cari status

**2026-10-14 13:09 — W6 bağlandı: `main` = `origin/main` = `62ba099`, açıq branch yoxdur, iş ağacı təmiz.**
- **W6a alerts** merge `6811724` (2026-10-13): 31 commit; review-lar (code xhigh + security high, sonra delta high/medium) crit/high/med yox, low/nit-lər düzəldi. Owner §42 (yüklü hostda K-19 ehtiyat tavanı keçmir — qəbul).
- **W6b dashboard** merge `62ba099` (2026-10-14): 20 commit (`6811724..62ba099`) — W6b.1–.7 + review M1 (il kəsimi testi), M2 (zolaq yalnız 3 kodu oxuyur, SQL hissələrə bölündü: `signals.all` p95 247–308 → 112–143 ms), L2 (il pəncərəsi + capex partial index 12.5 → 0.39 ms), N1/N2 + delta LOW (tək an) + kod siyahısı spec-i. Review-lar: code xhigh + security high → delta code high + security medium: crit/high/med yox. Owner §43 (Db3 müşahidəçi davamiyyət kartını görmür; Db1 `all` bir tarix).
- **Son yoxlama:** worker tam `yarn test` unit 470/470 + integration 4299/4299 (yük 2.64 → 1.81); koordinator merge-dən əvvəl typecheck 0 + unit 470/470. `dashboard-cost` yük 1–3-də yaşıl. **`alerts-cost` yüklü hostda qırmızı** (yük 2.1→3.0: `list.all` p95 363, `summary.all` 318 ms — büdcə özü keçildi; yük ~1.8-də 201/180) → owner §44: serverə (A2) qədər gözlə, sakit hostda büdcə ödənir.
- MVP-2 dalğaları (W0–W6) [[PLAN-mvp2]] üzrə bitdi. Plan-da növbəti dalğa yoxdur.

**Köhnə handoff-lar:** W6a/W6b ara qeydləri → [[Sessions/2026-10-14-1309]] · R-52 → [[Sessions/2026-10-12-1814]].

**2026-10-10 14:11 — w5-followups ✅ merge + push: `main` = `origin/main` = `0c0eb6c`** (4b3e266..0c0eb6c, 17 commit). Bağlandı: ① RLS enum filtrləri ölçüldü — yanacaq sorğuları ≤ 3.4 ms, dəyişiklik yox · ② `IDX_work_entries_org_id_parcel_id` (pendingOnParcel p95 15.7 → 6.9 ms) · ③ `null` → 500: 74 sahə `OptionalNotNull` (ortaq dekorator), nullable sahələr siyahısı spec 3.0.9-da · ④ MA-/YN- təchizatçı `FOR SHARE` · ⑤ tərəf silinməsi ↔ balans yazıları (owner §38: silinmiş tərəfin balansını dəyişən ləğv 422), ləğv xəta sırası 409 → 423 → 422. Review: code xhigh + security high → 4 low → delta high (2 low + 4 nit) → main sessiyada son diff oxundu. Son tam `yarn test` unit 446 + integration 4066; `test:cost` 11/11 (main sessiya, load 2.0–2.2). `git fsck` təmiz. OWNER-QERARLAR-2-də iki §38 var idi → Startups bölməsi §39 oldu (NOW istinadı düzəldi).
**Hələ açıq:** ⑥ biznes məbləğ tavanları ⏳ owner · ⑦ illərlə açıq sezon maya izahatı 263 ms ⏳ · `?partyId=` / `?machineId=` yanacaq jurnalı seq scan (~3 % büdcə, jurnal böyüdükcə artır).
**Növbəti: W6 alerts + dashboard** — əvvəl plan (spec 3.13/3.14 + PLAN-mvp2 W6; `machinery_signals` K-19 orada).

**Köhnə status blokları** (W5 spec/plan 10-07, W4a merge `55e641b`, W5a/W5b ara mərhələləri və review-ları): [[Sessions/2026-10-07-1814]] · [[Sessions/2026-10-08-1948]] · [[Sessions/2026-10-10--1036]]. Daimi qaydalar:
- **Git:** 7 köhnə lokal + 2 remote branch silindi (owner). **Daimi icazə (§33):** review + tam test yaşıl → ff-merge + push + branch sil, sonra hesabat; remote branch silmə/force-push istisna.
- **İş üsulu:** qeyri-trivial kod `worker-deep`-ə, review `reviewer-high/medium`-a (main sessiyadan; agent içindən başlanan review agent qayıdanda itir — ALINMADI №94).

> **🔔 Owner-in yoxlama siyahısı: [[OWNER-YOXLAMA]]** — sessiyanın əvvəlində və sonunda açıq bəndləri istifadəçiyə xatırlat.

**Əvvəlki handoff-lar:** 2026-10-01 20:22 (Dalğa 1–2, `8096114`, ölçmələr və «Düzəldilmədi» siyahısı) → [[Sessions/2026-10-01-2023]] · 2026-09-30 20:32 (MVP-1 audit + W0/W1/W2, `d2359f8`) → [[Sessions/2026-09-30-2032]] · 19:52 → [[Sessions/2026-09-30-1952]] · 2026-09-26 və əvvəl → həmin arxivlərin «Cari status»u.

## Bitmiş və təsdiqlənmiş

- [x] **2026-10-05 sessiyası (hamısı `main` = `origin/main` = `2edddde`):** `8dee72e` cost spec-lər ayrıca · W3a agronomy (`agro_tasks`, 3 endpoint, `AgronomySubject.EXECUTION`, Aqronoma `PARCEL_LIST` READ, bağ → kvartal kilidi; yarış testi köhnə kodda 2 qırmızı) · `/me` `farms: {id, name, status}[]` (1000 bağ 0.55–0.75 ms) · M0.4b kassa `description` + `q` (45 mutasiya; 22 000 sətirdə servis p95 ≤ 49 %, 110 000-də sözlə 222–314 ms — həcm owner-ə görə < 5 000/il). Təsdiq: hər birində code + security review, tam `yarn test` yaşıl; detallar [[PLAN-mvp2]] W3a / M0.4b, spec 3.01 / 3.09 / 3.11 «Kodda».
- [x] **Code review düzəlişləri Dalğa 1 + 2 (2026-10-01, `review-fixes`, push yox)** — RF-01…RF-28; hər birində rədd testi əvvəl qırmızı, mutasiya qırmızı; son tam `yarn test` 363 + 2830 → [[PLAN-review-fixes]] «İcra qeydləri», qərarlar [[KOD-QERARLARI]] «Review düzəlişləri».
- [x] **MVP-1 + accounts + satış + W0–W2 (2026-08-16…09-30, hamısı `main` = `d2359f8`-də):** Həftə 1–2 infra/tenancy/auth · superadmin/D16/farms · Həftə 4 land · 5 plantings · 6 materials · sahə işləri + N2 · maliyyə · Faza R · P6 — hər task-da mutasiya qırmızı, cədvəllər planların «Nəticə» bölmələrində; bənd-bənd siyahı: [[Sessions/2026-09-30-2032]] «Bitmiş və təsdiqlənmiş».

## Bitmiş, təsdiqlənməyib

- [ ] **`yarn test:cost` flake-i qismən** — `8dee72e` cost spec-ləri tam run-dan ayırdı, amma load ~6/8 nüvədə `audit-list-cost` tək də bir dəfə 79.58 ms (tavan 75) verdi; sonra 2/2 keçdi. Owner §33: kod dəyişmir, CI-yə bax — CI nəticəsi görülməyib. **2026-10-06:** M0.4b-nin `cashbook-cost` spec-i də load ~4-də bir dəfə yıxıldı (axtarış p95 84–96 %, tavan 75 %), dərhal təkrarda 7/7.
- [ ] **Dev bazasındakı köhnə bağlarda kataloq yoxdur** — seed yalnız yeni `POST /v1/farms`-da işləyir, backfill qəsdən yoxdur (R-d, prod data yoxdur). Dev-də sınamaq üçün yeni bağ yarat.
- [ ] **Köhnə ölçmələr və bir dəfəlik taymaut** (Faza R yüklü hostda, Həftə 4 sintetik data, `last-owner.spec` seed taymautu 2026-09-24): rəqəmlər real data ilə ölçülməyib — tam mətn [[Sessions/2026-09-30-2032]] «Bitmiş, təsdiqlənməyib».
- [ ] **CI nəticəsi hələ də məlum deyil** — `gh` yoxdur (owner 2026-10-01: lazım deyil). RF-04 CI-ni dəyişdi (migration dövrü bir prosesdə, test bcrypt 4, SHA pin, `permissions`, sirlər `openssl rand`) — hesabla 20 dəq-ə sığır, **real run görülməyib**.
- [ ] **Prod JSON log, access log, shutdown, `migration:run:dist`** yalnız lokal `dist/main` / scratch bazada sınanıb (RF-23/24/28), real hostinqdə yox.
- [ ] **`PARCEL_LIMIT` tavanları ⏳ provisional** (`create-parcel-request.dto.ts`: 100 qrup/seksiya, 10 000 cərgə, 10 km uzunluq, 100 m ara) — biznes limiti deyil, tam ədəd daşmasına qarşı; mənbə yoxdur.
- [ ] **Brevo göndərişi real şəraitdə sınanmayıb** (`verify()` = `true`, məktub yox). Platforma axını e-poçt göndərmir.
- [ ] **Redis app tərəfi hələ yoxdur** — konteynerlər işləyir, kod yoxdur; throttle (B.19) in-memory store ilə işləyir (tək instance üçün kifayətdir, çox instance-da yox).

## Yarımçıq iş

Yoxdur — W6a/W6b merge olundu (ara qeydlər [[Sessions/2026-10-14-1309]]-də).

- **W5b yanacaq — kod bitdi `w5b-fuel` = `ab01afe` (2026-10-09), review gözləyir** — yuxarıda «Cari status»; detallar [[PLAN-mvp2]] «W5b — icra nəticəsi» və commit mətnləri. Açıq: review; `machinery_signals` K-19 ölçməsi W6-da; uzun açıq sezonda maya izahatının dəyəri ⏳.
- **W4a aylıq maaş ✅ `main` = `55e641b` (2026-10-07)** — tam qeyd (W4a.9/.10, review düzəlişləri, ölçmələr): [[Sessions/2026-10-07-1552]] «Yarımçıq iş» + yuxarıda «Cari status».
- **W4b maya + sezon ✅ `43ab4d2` və W3b tenure ✅ `a71c98b`** (2026-10-06, `main`-də) — tam qeyd: [[Sessions/2026-10-06-2027]] «Yarımçıq iş».

## Sınandı və ALINMADI (təkrar etmə)

- **106 (2026-10-12)** `yarn -s typecheck` — Yarn 4: `Unknown Syntax Error: Unsupported option name ("-s")` → exit 1; `;` ilə zəncirlənmiş merge yenə getdi (kod əslində yaşıl idi). Yarn 4-də `-s` yoxdur; gate-ləri `&&` ilə zəncirlə.

> **1–19 (Həftə 1) — tam mətn [[Sessions/2026-08-18-1740]]:** TS pin · jest types · `--runInBand` (№3: «serial 6 s» ölçməsi köhnəlib — 2026-10-01 891 → 301 s; serial qalmasının səbəbi indi paylaşılan baza + sabit org UUID-ləridir, review H2, `jest.config.ts`) · `incremental:false` · `orIgnore` · `returning('*')` · RLS `NULLIF` · `timestamptz(3)` · timestamp regex · **kompilyasiya olunmayan mutasiya sübut deyil** · effektsiz mutasiya · TypeORM alt-yol import · `baseUrl`/`paths` · initdb qovluq mount · **AsyncLocalStorage — geri gətirmə** · swagger alt-yol import · `SchemaObject|ReferenceObject` · dekorator adlandırma · **gate-i boruya salma (exit kodu itir)**.

**20–45 — tam mətn (xəta mətni ilə): [[Sessions/2026-09-24-1225]] «Sınandı və ALINMADI». Dərslər:**

- **Mutasiya kompilyasiya olunmalıdır (№10 · 20 · 23 · 24 · 28 · 33 · 34):** kodu silmək, şərhə almaq, `&& false` → `TS6133` / `never` daralması və ya etibarsız SQL → suite/migration ümumiyyətlə yüklənmir, bu sübut deyil. **Dəyəri poz:** `maxLimit 100 → 100000`, `page/limit` yerdəyişməsi, etibarlı SQL (`GRANT UPDATE`).
- **Test sayını yoxla (№39 · 40):** zsh-də `$P="a b"` sözlərə bölünmür → spec-lər səssizcə işləmir («No tests found» qırmızı görünür). Faylları açıq yaz və ya massiv işlət; `^Tests:` sətri yoxdursa nəticə **sayılmır**.
- **Test nəyi sübut edir (№21 · 25 · 30 · 31 · 32 · 43):** eyni saniyədə access token eyni baytdır (`jti` yox, 3.01 §32) · törəmə sahə filtrində hər predikata müsbət + sərhəd halı · test adı = sübut etdiyi şey · sənədləşdirilən davranışın testi olmalıdır · `meta.requestId` hər sorğuda fərqlidir → `data` + status müqayisə et · `LIMIT` yalnız xərcə təsir edir, onu cost ölçməsi sübut edir.
- **Konkurentlik (№26 · 27):** `SELECT pg_sleep(0.25)`-siz iki `tx.run` ardıcıl işləyir; son-Sahib yarışını yalnız `SELECT … FOR UPDATE` tutur, `updatedAt` kilidi yox.
- **Adlar və tiplər (№22 · 29):** rol həmişə enum-dan (`ACCOUNTANT`, `'MUHASIB'` yox) · reset cavabı `PasswordSetResponseDTO`-dur, `LogoutResponseDTO` yox.
- **DB və ölçmə (№35 · 36 · 42):** `migration:revert` o bazanın SON migration-ını geri alır — əvvəl `migrations` cədvəlinə bax · cross-org sorğunu böyük ölçüdə ölç (`LEFT JOIN` 100k-da 40.4 ms → `CROSS JOIN LATERAL` 3.1 ms) · «əvvəl» ölçməsi `git stash` ilə yox (izlənməyən migration qalır), `git worktree` ilə.
- **Shell və gate (№37 · 38 · 41 · 44 · 45):** build-siz OpenAPI eksportu `TS_NODE_PROJECT=tsconfig.build.json` ilə (yoxsa `TS5011`) · `git checkout -p … </dev/null` heç nə etmir → ehtiyat nüsxə + `cp` + `git diff` · fayl yolunu `[ -f "$f" ] &&` ilə qoru · kontrakt diff-ini commit-dən ƏVVƏL oxu · commit-i gate-lərə `[ $l -eq 0 ] && [ $t -eq 0 ] &&` ilə bağla (`;` yox).

**46–49 — tam mətn: [[Sessions/2026-09-24-1806]] «Sınandı və ALINMADI». Dərslər:** zsh-də `$files` sözlərə bölünmür → `grep -rlZ … | xargs -0` (46) · `enumName` mutasiyası yaşıl qaldı → drift testi enum tipini də müqayisə edir (47) · **mutasiya istifadəsiz import/sabit qoyarsa TS6133 → «Tests: 0» — sübut deyil** (48) · **saat `date`-lə, say `git rev-list --count`-la** (49).

**50–53 — tam mətn: [[Sessions/2026-09-25-1313]]. Dərslər:** RLS-siz mutasiyada yalnız batareyanın app-qat testindən **əvvəlki** qırmızılar sübutdur (`cannot modify/delete`), işləyən mutasiya `void enableTenantRls;` (50) · mutasiyanın dəyəri həqiqətən dəyişdiyini yoxla (`[].length ? …` effektsiz idi) (51) · test datası mutasiyanı ayırd etməlidir — fərqləndirən sətir əlavə et (52) · mutasiyanı `grep -c` ilə yox, `python3 assert count==1` ilə tətbiq et, qırmızı testin **adını** oxu (53).

**55–61 — tam mətn: [[Sessions/2026-09-25-1340]]. Dərslər:** mutasiya skripti migration-u əvvəl və sonra `migration:run` edir; alətlər vault-da saxlanır, `/tmp`-də yox (55) · kompilyasiya olunmayan mutasiya sayılmır (56 = №48) · filtr mutasiyası yaşıl qalırsa fərqləndirən sətir əlavə et (57 = №52) · `jest -t` alt-sətir axtarışıdır — sıraya bağlı spec-i bütöv işlət (58) · **ölçülməmiş rəqəm commit mesajına yazılmır** (59) · TypeORM `insert()` jsonb `unknown` → `Parameters<…>[0]` cast (60) · referans cədvəl → registry-də `TRUNCATE … CASCADE`; `farmId`-siz sorğu **403** (guard əvvəl işləyir); zsh-də `--include=*.ts` dırnaqla (61).

- **62–66 (Həftə 5–6):** yeni FK-dan sonra `two-org-isolation.spec` işlət (62; RF-01-dən sonra `truncateCascade` CASCADE-i özü tapır) · mutasiya mətnini uzun kontekstlə ver, etibarlı SQL yaz (63) · kompilyasiya olunmayan/effektsiz mutasiya sayılmır (64) · qruplu view-a `LATERAL` join GROUP BY-a itələnmir → `ANY (ARRAY(SELECT …))` (65) · fixture səhvində əvvəl kodu yoxla (66) — tam mətn [[Sessions/2026-09-30-2032]].

**85–92 — tam mətn [[Sessions/2026-10-02-1925]]. Dərslər:** `docker exec -i` (85) · prosesi PID ilə öldür (86) · append-only cədvəldə REVOKE batareyanı qırdı, trigger kifayətdir (87) · logger instance CLI override-ını almır (88) · `migration:revert` faylın hazırkı `down()`-unu işlədir (89) · migration-u özünü mutasiya et, revert sübut deyil (90) · `jest.spyOn(nodemailer)` → `Cannot redefine property` (91) · agentin rəqəmini/«Confirmed» tapıntısını yoxlamadan yazma (92).

**93–99 (2026-10-05):**
- **93** Cost spec-ləri ayrıca script-ə çıxarmaq flake-i tam həll etmədi: load ~6-da `audit-list-cost` tək də 79.58 ms (75 tavan). Yüksüz maşın və ya CI tələb edir.
- **94** Subagent öz içində başlatdığı review agentlərinin nəticəsi o qayıdanda itir («reviews running» deyib qaytardı) → review-u həmişə **main sessiyadan** başlat.
- **95** `/security-review` skill-i cwd git deyilsə (vault) işləmir → reviewer-ə «skill çağırma, `git -C <repo>` işlət» de.
- **96** `pg_locks WHERE NOT granted AND database = <oid>` sətir gözləməsini tutmur — `transactionid` kilidində `database` NULL-dur (3 test «deadlock detected» ilə yıxıldı). Düzgün: `JOIN pg_stat_activity USING (pid) WHERE datname = current_database()`.
- **97** Review agentinin iddiasını sxemlə yoxla: «parties-də farm_id yoxdur» yanlış (FK `(org_id, farm_id, party_id)`); «receiver de-dup yoxdur → Ali · Ali» yanlış (`CHK_payments_persons` IN-də tapşıran/icraçını qadağan edir).
- **98** Kassa `q`: `IN (subquery)` paralel scan-ı söndürdü (110k: ~300 → 400 ms) → hash join; işçiləri bir massivdə `&&` ilə qatlamaq 3 join-dan yavaş (110k: 275–306 vs 177–226 ms).
- **99** Agent commit-dən əvvəl yalnız integration spec-lərini işlətdi → iki commit unit `module-ownership.spec`-də qırmızı qaldı. Hər commit-də unit suite də işlədilsin (3 s).

**100–101 (2026-10-07):**
- **100** Yarımçıq qalmış yarış testi yaşıl idi, amma sübut etmirdi: «201 + 409» kilidsiz kodda da alınırdı (möhür unikal indeksi + catch 409 verir); ləğv əl ilə SQL ilə saxtalaşdırılmışdı. Yaşıl yarış testi = sübut deyil — kilidi silən mutasiyada qırmızı olmalıdır.
- **101** İşləyən review agentini dayandırmaq (TaskStop) nəticəni tam itirir — yarımçıq review yoxdur, sıfırdan yenidən işlədilir.

- **103 (2026-10-09)** Sistem qəfil söndü (13:57, `last`: crash) — agent commit yazarkən: son commit + tree + blob **boş obyekt faylları**, reflog sonu `\0` baytlar → `fatal: loose object … is corrupt`. Disk/RAM normal idi. Bərpa: `.git` ehtiyatı → boş obyektləri **karantinə köçür** (`rm` auto-mode-da bloklanır, düzgündür) → `git update-ref` sağlam valideynə → `git hash-object -w` (indeks köhnə hash saxlayır, `git add` obyekti yenidən yazmır) → `git reset` + `add` (cache-tree itən tree-yə baxırdı) → `git fsck --no-dangling` təmiz. **Çökmədən sonra ilk iş: `git fsck`.**

- **104 (2026-10-10, R-52)** Yüklü hostda (masaüstü, load 4–6) tam `yarn test` hər run-da başqa suite-in `beforeAll`-unda 5 s taymaut verdi (authentication, attendance, agro-tasks-list, parties-import 8 000 sətir…) — hamısı tək işlədəndə yaşıl. Yük ölçmədən «qırmızı = regress» demə: əvvəl tək işlət, sonra `main` worktree ilə müqayisə et (maya-rows-invariant belə yoxlandı: hər ikisi 2.7 s). `tools/mutate.sh` `-t` qəbul etmir — kilid mutasiyası üçün əlavə jest arqumentli variant lazımdır.

- **105 (2026-10-11, R-52 review)** ① Jest 30.4 layihə səviyyəsində `testTimeout`-u oxumur (jest-circus yalnız kök config-in dəyərini götürür; 6 s `beforeAll` yenə 5 s-də yıxıldı) → `setupFilesAfterEnv` + `jest.setTimeout`. ② `OTHER_FARM` (`3333…`) hərfsizdir — `.toUpperCase()` no-op, böyük hərf testi toxumlanmış bağla aparılır və hərf olduğunu yoxlayır. ③ Dinləməyən serverə supertest ilə 20 paralel sorğu → `ECONNRESET` + teardown-da «deadlock detected»; `httpServer.listen(0)` və yazıçıları `finally`-də dayandır. ④ `lock_timeout` hər kilid gözləməsinə aiddir: multixact sahiblərini növbə ilə gözləyən setter `statement_timeout`-a qədər gedir (Postgres log: «canceling statement due to statement timeout … while locking tuple»). → **düzəldi (2026-10-11, `de9c2c5`):** dövr kilidi indi bağın advisory kilididir (heavyweight kilid meneceri FIFO — yeni shared gözləyən exclusive-in arxasına düşür); yazı `lock_date`-i **ayrıca ifadə** ilə oxuyur (eyni ifadədə READ COMMITTED snapshot-u gözləmədən əvvəl alınır — köhnə tarix). Advisory gözləmə `pg_locks.locktype = 'advisory'`-dir.

### İki qat haqqında təkrarlanan tapıntı

App-səviyyə `WHERE org_id` filtrini söndürən mutasiya çox vaxt heç nəyi qırmır, çünki RLS örtür — bu, **iki qatın nəticəsidir**, testin zəifliyi yox. App qatını sübut etmək üçün test RLS-i müvəqqəti söndürür (`two-org-isolation.spec.ts`, `idempotent-insert.spec.ts`).

**102 (2026-10-08):** `mutate.sh` yalnız sonuncu migration-u mutasiya edir → `tools/mutate-mig.sh` (target-dən sonuncuya qədər N revert). Kilidi adi oxu ilə əvəzləyən mutasiya başqa yarış testini (eyni açar, iki kart) kilid dövrünə salıb timeout + afterAll «deadlock detected» verdi — mutasiya sübutunu `-t` ilə tək testdə götür.

## Qərarlar

Bütün kod qərarları (qərar · səbəb · rədd edilən alternativ) → **[[KOD-QERARLARI]]**. Koda toxunmazdan əvvəl aid sətrə bax.
Yeni qərar əvvəl bura yazılır; qeyd 200 sətri keçəndə [[KOD-QERARLARI]]-na köçürülür.

## Mühit və komandalar

```bash
cd ~/Documents/Projects/agri/agri-api
nvm use 24                    # MƏCBURİ — sistem default-u fərqli ola bilər
corepack enable               # yarn 4.14.1
docker compose up -d --wait   # postgres :5432 · redis-cache :6379 · redis-queue :6380
yarn install --immutable
yarn typecheck && yarn lint && yarn build && yarn test
yarn test:cost                # K-19 cost spec-ləri, yüksüz maşında tək (yarn test-ə daxil deyil)
node dist/main.js             # API :3000 · GET /health · /docs · /openapi.json
yarn openapi:export           # openapi.json-u yenidən yazır (build tələb edir)
yarn openapi:check            # kontrakt sürüşməsi: fərq varsa exit 1
yarn migration:run/revert/show # migrator rolu ilə; test bazası globalSetup-da avtomatik migrasiya olunur
```

- `.env` git-də deyil (`.gitignore:6`). `.env.example` = **38 açar** (2026-09-24 sayıldı): `DATABASE_*` 9 · `REDIS_*` 2 · `AUTH_*` 16 (15 ⏳ PROVISIONAL + `AUTH_PLATFORM_ACCESS_SECRET`) ·
  `BREVO_*` 5 · `NODE_ENV` `PORT` `TZ` `OPENAPI_ENABLED` `TRUST_PROXY` `APP_PUBLIC_URL`. **Dəyərlər burada YAZILMIR.** CI `cp .env.example .env` edir → `validateEnv`-ə əlavə olunan hər açar buraya da düşür.
  Lokal `.env` = 41: + `SUPER_ADMIN_EMAIL/PASSWORD`, `SEED_SUPER_ADMIN_GSM` — **kod oxumur, git-də yoxdur** ([[OWNER-YOXLAMA]] A9). Brevo açarı git tarixçəsində yoxdur (2026-08-19).
- `yarn test` = əvvəl unit, sonra `integration --runInBand` (paralel işlətmə **qadağan**, bax ALINMADI №3).

**Build siyasəti (owner, 2026-09-22):** `yarn build` rutin gate deyil — hər alt-task: typecheck · lint · aid spec · mutasiya; tam `yarn test` planın sonunda. Build yalnız `dist/` lazım olanda (`bootstrap:superadmin`, `node dist/main.js`).
Kontrakt sürüşməsi build-siz (3 s): `TS_NODE_PROJECT=tsconfig.build.json TS_NODE_TRANSPILE_ONLY=1 node -r ts-node/register src/openapi-export.ts <fayl> && diff -u openapi.json <fayl>`. CI yenə `yarn openapi:check` işlədir.

Brevo bağlantısının əl ilə yoxlanması (2026-08-19, `verify()` = `true`): [[Sessions/2026-09-24-1225]] «Mühit».
**Mutasiya:** `~/Documents/Obsidian/agri/code-sessions/tools/mutate.sh <fayl> <integration-spec> '<dəqiq köhnə mətn>' '<yeni>'` — migration üçün də işləyir (yalnız sonuncu). **EXPLAIN:** sintetik datanı `BEGIN … ROLLBACK` içində yarat, `SET LOCAL ROLE <DATABASE_USER>` + `SET LOCAL app.current_org` ilə app rolu və RLS altında ölç.

**Superadmin (ADR-0016):** `yarn build; yarn bootstrap:superadmin` (`.env`-dən `SUPER_ADMIN_EMAIL/PASSWORD`) · `--email <ünvan> --name "<ad>"` (parol TTY-də) · `--reset-password`; sonra `POST /v1/platform/auth/login` → `/v1/platform/*`. Test bazası: `DATABASE_NAME=agri_test yarn bootstrap:superadmin …`.
**Review düzəlişlərindən sonra (2026-10-01):** `.env.example` + 2 məcburi açar (`DATABASE_POOL_SIZE`, `DATABASE_POOL_ACQUIRE_TIMEOUT_MS`), `DATABASE_SSL_CA` ixtiyari (şərhdə); 3 JWT sirri **qəsdən qısa** — şablonla app başlamır, CI sirləri `openssl rand -hex 32` ilə yazır. `DATABASE_MIGRATION_*` API üçün ixtiyari, CLI/test üçün məcburi. `node dist/scripts/migration-roundtrip.js` = bütün migration-lar bir prosesdə geri-irəli (CI) · `yarn migration:run:dist` / `migration:show:dist` = prod build-dən. Test bazasını sıfırlamaq: `test/support/truncate-cascade.ts` (`TRUNCATE … CASCADE` yazma). Scratch ölçmə bazası: `CREATE DATABASE agri_rt_check TEMPLATE template_postgis` → `DATABASE_NAME=agri_rt_check node dist/scripts/migration-roundtrip.js` → sonda `DROP DATABASE`.

## Növbəti addımlar

1. **Owner seçir** (PLAN-mvp2-də növbəti dalğa yoxdur): frontend (§33 — dizayn bitəndən sonra) · hosting A2 (§44 K-19 ölçməsi orada) · Brevo real məktub · açıq texniki borclar: maya izahatı 263 ms (illərlə açıq sezon), yanacaq jurnalı `?partyId=`/`?machineId=` seq scan, biznes məbləğ tavanları ⏳ owner, CI nəticəsi görülməyib.
2. Hosting qurulanda: `alerts-cost` + `dashboard-cost` real serverdə (§44).

### Daimi qayda
Yeni tenant-owned entity → `test/tenancy/tenant-resource.registry.ts`-ə bir sətir. **Yeni cross-org oxunuş → ayrıca ADR/qeyd + ölçmə**
(ADR-0016 «Revisit»: 3-cü funksiyada platforma DB rolu yenidən qiymətləndirilir). **Yeni kataloq/ad müqayisəsi → `catalogue_name_key()`** (`lower()` yox). **Kvartal sahəsi/ağac sayı → yalnız SQL** (`parcel_figures`; `/rows` hissə funksiyaları) — TS-də hesablanmır.

## Toxunulmamalı

- **Kvartal həndəsəsinin iki SQL tətbiqi** (`parcel_figures` ↔ `parcel_segments`/`parcel_land_length`/`parcel_row_trees`) — birini dəyişəndə `parcel-geometry.spec`-in prototip portu testi (300 hal) hər ikisini yoxlayır; sahəni **sütunda saxlama** (3.03 qayda 7).
- **`parcels` sıra constraint-i DEFERRABLE qalsın** və orada **`insertIdempotent` işlətmə** (ALINMADI №54); silinən kvartalın `position`-u `NULL` olur, renumber yoxdur (⚡#10).
- **Kataloqda «eyni ad» yalnız `catalogue_name_key()` ilə** müqayisə olunur — `lower()` azərbaycan `I/ı`-ni səhv qatlayır (`aaaaa73`); indekslər də bu açardadır.
- **Seed tək CTE sorğusudur** (`registry.seed`, `f9d441a`): istinadlar yalnız bu sorğunun `RETURNING`-inə qoşulur — ayrı sorğulara bölmə, cədvəldən axtarma.
- **Kontrakt testindəki R-33 DELETE icazə siyahısı** (`openapi-contract.spec`) — yalnız kataloq route-ları; users-ə DELETE əlavə olunmur.
- **`LOCKED_SYSTEM_KEYS`** (`HARVEST`, `LABOUR`, `ORCHARD_PLANTING_LABOUR`) — avtomatik axınlar yazır; silmə, deaktiv, rename yoxdur.
- **`BIGINT_AS_NUMBER`** pul sütunlarında məcburidir (R-t) — onsuz cavaba `"2500"` string gedir (mutasiya ilə görüldü).
- **`tsconfig.build.json`-da `incremental: false`** — geri açma (ALINMADI №4).
- **`tsconfig.json`-da `"types": ["node","jest"]`** — silmə (ALINMADI №2).
- **`test/setup-env.ts` mühafizələri** — testlərin dev bazasını dağıtmasının qarşısını alır.
- **RLS policy-dəki `NULLIF`** — silmə (ALINMADI №7).
- **`docker-compose.yml`-da init skriptlərinin fayl-fayl mount-u** — qovluq mount-una qaytarma (ALINMADI №14).
- **Golden/gözlənilən dəyəri testi keçirtmək üçün dəyişmək qadağandır** (K-06, K-18 §18.2).
- `AsyncLocalStorage` tenant konteksti — **yenidən gətirmə** (ALINMADI №15).
- `eslint.config.mjs`-dəki dekorator istisnası **`*.decorator.ts`-ə bağlı qalsın** — qlobal PascalCase icazəsi K-14.7-ni söndürər.
- **Guard sırası (`app.module.ts`): AuthN → PlatformAuthN → RolePermission → FarmScope.** Sıra icra sırasıdır: anonim sorğu 401 almalıdır, 403 yox (mutasiya: 6 test). Tenant guard-ları `@PlatformOnly` route-unu, platforma guard-ı qalanını ötürür — skip silinsə testlər qırılır (mutasiya ilə sübutlanıb).
- **`RBAC_MATRIX` xanası boş qalırsa `RBAC_PENDING`-ə yazılmalıdır** — səbəbsiz boş xana «qərar verildi» kimi oxunur.
- **`@Public()` yalnız `test/auth/route-coverage.spec.ts`-in siyahısı ilə birlikdə əlavə olunur** — siyahısız `@Public()` testi qırır, bu qəsdəndir.
- **`AuthenticationGuard` qlobal qalsın** (`APP_GUARD`) — controller-ə köçürmək fail-open modelinə qayıtmaqdır.
- **`@Requires(NavModule.REGISTRY, ...)` istifadəçi route-larında YAZILMIR** — `RegistrySubject.USERS` olmalıdır; əks halda Mühasib və Menecer bütün hesabları görür (mutasiya ilə sübutlanıb: 4 test qırılır).
- **`NODE_ENV=test`-də `BrevoMailer` qurulmamalıdır** (`mail.module.ts` factory) — açmaq testlərin developer açarı ilə canlı məktub göndərməsi deməkdir; bir test bu bağlılığı yoxlayır.
- **Reset/dəvət tokeni HTTP cavabına salınmamalıdır** — yalnız e-poçt mətnində.
- **`lockActiveOwnerIds`-dən `FOR UPDATE` silinməməlidir** (ALINMADI №27).
- **`test/setup-env.ts`-dəki `AUTH_THROTTLE_LIMIT=100000` silinməməlidir** — silinsə suite eyni IP-dən 10 login-dən sonra 429 alır və onlarla spec qırılır. Həqiqi hədd `throttle.spec.ts`-də override ilə yoxlanılır.
- **`ThrottlerModule` qlobal `APP_GUARD` edilməməlidir** — srs §10 §4 ümumi throttle-ı açıq deferral edir.
- **`nullable: true` heç bir DTO-da yazılmır** — sənəd OpenAPI 3.1-dir, `oneOf: [{...},{type:'null'}]` yazılır (`test/openapi/contract.spec.ts` tutur).
- `openapi.json` **əl ilə redaktə edilmir** — koddan generasiya olunur, CI diff gate-i əl düzəlişini qırar.
- **`platform_admins` qrantları** — app roluna INSERT/DELETE və 4 sütundan kənar UPDATE qaytarılmamalıdır.
- **`PLATFORM_ORGANIZATION_NAMESPACE` heç vaxt dəyişmir** — dəyişsə retry fərqli org yaradar.
- **`platform_organization_summaries()`-i yalnız `platform-organization.repo.ts` çağırır**; `:orgId` yalnız `@PlatformOnly` route-larında (hər ikisini test tutur).
- **Org siyahısı funksiyası `LATERAL` formasında qalmalıdır** — `LEFT JOIN users` platformadakı bütün istifadəçiləri skan edir (ALINMADI №36).
- **Tenant endpoint-ləri link qaytarmır**; istisna yalnız platforma onboarding/link təkrarıdır (ADR-0016 §7).
- **Audit aktoru yalnız `principal.actor`-dan** (P6) — `principal.userId`-dən aktor qurma: superadmin girişində `null`-dur, `PLATFORM` sətri itər. `userId`-ni yenidən `string` etmə — kompilyator qoruması odur.
- **Əkmə ağacları və itki bölgüsü yalnız SQL-də** (`planting_tree_count` ↔ `planting_row_trees` ↔ `planting_row_losses`; CONVENTIONS K-04) və **kvartal əkmələrinə toxunan hər yazı kvartal kilidi altındadır** (`lockParcel`; yarış testi tutur). Land əkmələrə yalnız `ParcelImpactService` ilə toxunur (K-08).
- **Org-giriş tokeninin auditoriyası (`agri/platform-org`) platforma auditoriyasından ayrı qalmalıdır** — açar ortaqdır, iki tokeni yalnız auditoriya ayırır (mutasiya: 2 test qırılır).
- **`test/support/truncate-cascade.ts`** `session_replication_role = replica` işlədir → migrator superuser olmalıdır (dev/CI compose). Testlərdə `TRUNCATE … CASCADE` geri gətirmə (hər çağırış ~360 ms idi).
- **`QueryErrorLogger.logSchemaBuild`/`logMigration` boş edilmir** (ALINMADI №88); `logQueryError` parametrləri **heç vaxt** yazmır.
- **Bağ/org qapı kilidləri `FOR NO KEY UPDATE`** (`lockFarms`, `lockFarm`, `lockAllowance`) — `FOR UPDATE`-ə qaytarma (uşaq insert-ləri bloklanır), `FOR KEY SHARE`-ə zəiflətmə (qapılar sıralanmır); `lock-strength.spec` hər ikisini tutur. `lockActiveOwnerIds` `FOR UPDATE … ORDER BY id`.
- **Yeni idempotent create** `replayFor(earlier, body.farmId)` və ya `insertIdempotent` (bağ yoxlaması daxilində) ilə yazılır; `insertIdempotent`-i bükən catch **`isOtherUniqueClash`** işlədir — `error.code === DUPLICATE` yeni 409-u 422-yə çevirir.
- **`.env.example`-ın JWT sirləri 32 simvoldan qısa qalır** (şablon testi tutur); `JWT_MODULE_OPTIONS` HS256-dan başqa alqoritmi qəbul etmir.

## Açıq suallar

Tam mətn və cavab sahibləri: [[ACIQ-SUALLAR]]. Burada yalnız **kod gedişinə təsir edən** hissə.

~~**2026-10-01:** `review-fixes` merge + push icazəsi~~ → ✅ 2026-10-02 verildi, `main` = `c4aa601`. Deadlock qərarı ✅ §32 «düzəlt» → RF-36. Review-un qalan qərarları cavablandı (§31).

**W3b tenure-dan owner-ə (2026-10-05, kodda fail-closed default):**
- **Operator tenure-u görsünmü?** 3.04 cədvəli Operatora O¹ (maliyyə sahələri gizli) verir, 04-rollar-rbac:70 Land-da `—` deyir → kodda **403** (dar variant). #24 qərarı: Operator kartı maliyyəsiz görsün, yoxsa heç görməsin?
- Subicarə tipi (4-cü enum) və «Aylıq» ödəniş qrafiki ⏳ · cədvəl yalnız ilk müqavilə ili · CSV AZ başlıqlar (EN ⏳) · aktiv icarəsi olan torpaq sahibinin silinməsi bloklanmır · `contractNo` ≤ 200 ⏳ — tam siyahı 3.04 «Kodda».

**Bağlanmış köhnə suallar** (Superadmin §P, Həftə 4–5 architect qərarları): [[Sessions/2026-10-02-1925]] və əvvəlki arxivlər.

**Owner qərarı gözləyən, tarixli:** (bağlanmışlar — D26 ①, N1: [[Sessions/2026-09-24-1425]]; D27 (repo qatı, farms + registry), D28, D29, D30 (`f0f3c5e`), C1, N3 və iki «təsdiqlənməyib» bəndi: [[Sessions/2026-09-24-1806]])

| # | Nə | Nə vaxta | Kodda indi nə var |
|---|---|---|---|
| **D31** | `APP_PUBLIC_URL` real dəyəri | **deploy-dan əvvəl** | placeholder `http://localhost:5173` |

**Architect işi (owner qərarı deyil):** **D32** `forgot-password` timing oracle — mövcud ünvan üçün DB yazısı + SMTP gözlənilir, fərq **ölçülməyib**; həll göndərişi növbəyə salmaqdır (Redis queue app tərəfi yoxdur).

**Deploy:** A2 hosting/backup/büdcə · A3 ops · A4 frontend — owner-in işidir, bağlıdır (ACIQ 2026-09-23). **Faz 1-i bloklayanlar:** yoxdur — B3–B10 bağlı (09-23), B2 Dəq 2 = a (09-24) ([[ACIQ-SUALLAR]] arxivi).

**Kod gedişində açılan:** ~~23503 → domen kodu~~ ✅ C10 bağlandı (R-f, CONVENTIONS K-10, `3c929de`). ~~P6~~ ✅ 2026-09-25 (`main`, ADR-0016 «Düzəliş 2026-09-25»). Yeni kod sualı yoxdur.
