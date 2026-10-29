# ROL 1 — QA TESTER hesabatı
**Obyekt:** `uploads/Master prompta əsasən prototip/agri FMS.dc.html` (5 545 sətir, tək fayl). Bütün `fayl:sətir` istinadları bu fayladır.
**Tarix:** 2026-07-05 · Metod: tam kod oxunuşu + canlı repro (brauzerdə)

---

## 0) Layihə xəritəsi (qısa)

- **Arxitektura:** backend YOXDUR. Bütün sistem tək Design Component: template (sətir 9–2513) + `Component` logic class (2515–5545). "API" əvəzinə `localStorage` açarı `agriUserData.v1` (yükləmə: 3158, yazma: `persistUser` 2815).
- **Data modeli (in-memory):** `baseFarms` 2542 · `baseKvartals` 2762 (həndəsə: rows/rowLen/rowGroups/seksiyalar/rowSorts) · `baseEkmeler` 2879 · `baseMaterials` 2936 · `fieldWork` 3005 · maliyyə: `income` 2563 / `expenses` 2576 / `sermaye` 2971 / `userFin`+`userPays` (canlı ledger: `finLedger` 3093).
- **İstifadəçi qatı:** user* massivləri demo data ilə oxu zamanı birləşir; silinmə tombstone ilə (`kvartals` getter 2787, `ekmeler` 2792).
- **UI səhifələri:** 12 view (`nav` 2548): Dashboard, Bağlar & Torpaq, Əkmələr, Sahə işləri, Materiallar, Gəlir, Sərmayə, Məsrəf, Kassa & Balanslar, Reyestr, İstifadəçilər, Audit. CRUD drawer-ləri: kvartal wizard (`kvSave` 4347), əkmə (`plantSave` 4642), iş qeydi (`opSave` 4903), anbar alışı (`matSave` 4939), gəlir/məsrəf/sərmayə/kassa (`giSave`/`xcSave`/`srSave`/`ksSave` 5140–5260 zonası), tamamlama (`confirmFinalize` 5040 zonası).
- **Giriş:** login ekranı (template 60–110), rol matrisi `rolePerms` 2617 — yalnız görüntü.

---

## 1) Tapıntılar

Format: **fayl:sətir | Ciddilik | problem | repro | həll**

### KRİTİK

**K1. 5155 (`xcOk`) ↔ 5175 (`xcKassaOver`) | Kritik | Məsrəf forması doldurulanda bütün app çökür (ağ ekran)**
`const xcOk = !!(… && !xcKassaOver && …)` sətri `xcKassaOver`-dən 20 sətir ƏVVƏL icra olunur → TDZ (temporal dead zone) `ReferenceError`. Şərtin əvvəlki hissələri boş formada short-circuit etdiyi üçün app normal görünür; sahələr dolan kimi partlayır.
**Repro (canlı təsdiqlədim):** Login → Məsrəf → «Yeni məsrəf» → təchizatçı seç → məbləğ yaz → **bütün səhifə ağ ekran**, yalnız reload qaytarır. Yazılmamış bütün form datası itir.
**Həll:** `xcKassaOver`/`xcKassaWarn` (5174–5177) bloklarını `xcOk`-dan (5155) yuxarı köçür. **[Əminəm — repro edilib]**

**K2. 5202 (`srOk`) ↔ 5204 (`srKassaOver`) | Kritik | Eyni TDZ crash — Sərmayə forması**
Eyni pattern: `srOk` `srKassaOver`-i elan olunmamış oxuyur.
**Repro:** Sərmayə → «Sərmayə əlavə et» → kateqoriya seç + məbləğ yaz → crash. **[Əminəm — kod K1 ilə eynidir; canlı yoxlamadım]**
**Həll:** 5203–5205 sətirlərini 5202-dən yuxarı köçür.
*Qeyd: bu iki bug 2026-07-03/04 overdraft-blok dəyişikliyində yaranıb — log-da «mobil test raundu qalıb» yazılıb; deməli son dəyişikliklərdən sonra Məsrəf/Sərmayə formaları ümumiyyətlə test olunmayıb.*

### YÜKSƏK

**Y1. 5017–5024 (`_wagePatch`) | Yüksək | Avto əmək haqqı kassa overdraft qaydasını keçir**
İş tamamlanarkən «haqq verildi» seçimi kassadan çıxan avto-Məsrəf yaradır, amma qalıq yoxlanmır. Manual Məsrəf drawer-i bloklayır (5175), avto yol yox — «kassa mənfiyə düşə bilməz» qaydası (sahib qərarı) pozulur.
**Repro:** kassada 100 ₼ ikən 5 000 ₼-lik briqada işi tamamla → «verildi» → kassa −4 900 ₼.
**Həll:** `_wagePatch`-də `cWagePaid && cWageN > kassa qalığı` halında «veriləcək»-ə məcbur keç və ya təsdiq blokla. **[Əminəm]**

**Y2. 5282 (`fcConfirm`) | Yüksək | Ləğv retroaktiv mənfi kassa yaradır**
Gəlir qeydinin ləğvi kassa təsirini geri alır, amma pul artıq xərclənibsə qalıq yoxlanmır.
**Repro:** 10 000 ₼ nağd gəlir yaz → 9 000 ₼ nağd xərc yaz → gəliri ləğv et → kassa −8 000 ₼ göstərir (bütün overdraft bloklarına baxmayaraq).
**Həll:** ləğv təsdiqində proqnoz qalıq hesabla; mənfiyə düşürsə xəbərdarlıq + səbəb/kompensasiya axını. **[Əminəm — kod üzrə; hesab yolunu izlədim]**

**Y3. 5387 (`login`) + 2523 (default parol) | Yüksək | Autentifikasiya yoxdur**
`login: () => set({ loggedIn:true })` — istənilən e-poçt/parol qəbul olunur; `demo1234` state-də hardcode; «Məni xatırla» dekorativdir. Prototip üçün şüurlu sadələşdirmə ola bilər, amma auth modeli heç yerdə layihələnməyib (wiki-də də yalnız rol siyahısı var).
**Həll:** prototipdə demo hesab siyahısı ilə yoxlama; istehsal üçün auth dizaynını backloqa sal. **[Əminəm]**

**Y4. 2617 (`rolePerms`) + 2855 (`currentUserRole`) | Yüksək | RBAC icra olunmur — IDOR analoqu**
İcazə matrisi yalnız İstifadəçilər səhifəsində vitrin cədvəlidir; heç bir əməliyyat rol/scope yoxlamır. «Baxış» rolu kvartal silə, gəlir ləğv edə bilər; scope-u «Quba Bağı» olan Operator bağ menyusundan Şamaxıya keçib onun kassa əməliyyatını edə bilir.
**Repro:** resad@agroshefa.az ilə gir (Operator/Quba) → bağ seçicidən Şamaxı → istənilən silmə/ləğv işləyir.
**Həll:** minimal enforcement qatı: `currentUserRole()` + `rolePerms` → destruktiv və maliyyə əməliyyatlarında guard; bağ scope-u `farmOptions`-da filtrlə. **[Əminəm]**

### ORTA

**O1. 3385 (`MAYA = 0.37`, `CUR_YEAR = 2026`) + 3746 (`*0.37`) | Orta | Hardcode maya və il**
Gəlir xülasəsi və mövsüm marjaları statik 0.37 ₼/kq ilə hesablanır — halbuki 5100+ zonasında canlı maya paneli var; iki ekran fərqli rəqəm göstərir (backloqda etiraf olunub). `CUR_YEAR=2026`: 2027-də «cari mövsüm» KPI-ları və plCur sıfırlanır.
**Həll:** canlı maya funksiyasını tək mənbə et; `CUR_YEAR = new Date().getFullYear()`. **[Əminəm]**

**O2. 3472 (`harvested`) | Orta | Yığım faktı saxtadır — proqnozdan kopyalanır**
Şərh «fakt yığım qeydlərindən toplanır» deyir, kod isə `cur.actual`-ı (proqnozu) «yığılan» kimi göstərir: sentyabr gələn kimi yığım barı avtomatik 100% olur — real `Məhsul yığımı` qeydləri ilə əlaqəsiz.
**Həll:** `fwList`-dən `type='Məhsul yığımı' && status='tamamlandı'` faktlarını topla (maya paneli artıq bunu edir — `_kvHarv`). **[Əminəm]**

**O3. 4903 (`opSave`) / 4642 (`plantSave`) | Orta | Domen tarix yoxlamaları yoxdur**
- Yığım işi əkmə tarixindən ƏVVƏLKİ tarixlə yazıla bilir (heç bir cross-check).
- `plantDate` gələcəkdə ola bilər (2030 retro əkmə) — yaş/mövsüm hesabları absurd olur.
- İş qeydi tarixi sərbəst gələcək ola bilər, sonra «Tamamla» ilə gələcək tarixli fakt yaranır.
**Repro:** Əkmə: tarix 2030-01-01 → qəbul olunur. Sahə işi: dünənki kvartalda əkmə 2026-07-01, iş tarixi 2026-01-01 «Məhsul yığımı» → qəbul olunur, maya hesabına düşür.
**Həll:** saxlama önü qayda dəsti: `iş.tarix ≥ əkmə.tarix` (yığım üçün), `plantDate ≤ bu gün` (retro), gələcək tarixə xəbərdarlıq. **[Əminəm]**

**O4. 4245 (`kvPnum`) + kvSave 4360 zonası (leaseFee) | Orta | Mənfi dəyərlər paste ilə keçir**
Klaviatura guard-ı (3152 `_numGuard`) yalnız keydown-da '-' bloklayır; paste yolu açıqdır. `kvPnum` mənfini qaytarır → `leaseFee:-120` saxlanır («−120 ₼/ha/il» görünür); cərgə qrupunda `tpr`-ə mənfi paste → mənfi ağac sayı hesablara girir.
**Repro:** wizard addım 1-də icarə haqqı xanasına «-120» paste et → saxla.
**Həll:** bütün ədədi parse-larda `nn()` kimi mənfi-kəsici istifadə et (kvPnum-a `Math.max(0,…)`). **[Əminəm]**

**O5. 2781 (`kvTreesOf`) + 2823 (`plantedRowsOf`) | Orta | Böyük input → UI donması (cap yoxdur)**
Cərgə sayı/uzunluğuna yuxarı hədd yoxdur; bu funksiyalar O(rows) və hər renderdə dəfələrlə çağırılır.
**Repro:** wizard-da «999999 cərgə × 300 m» yaz → interfeys saniyələrlə donur.
**Həll:** ağlabatan hədlər (məs. rows ≤ 2000, len ≤ 2000 m) + form validasiyası. **[Əminəm — kompleksiya kod üzrə; donmanı canlı ölçmədim]**

**O6. 3158 (`componentDidMount` load) | Orta | localStorage sxem validasiyası yoxdur**
`JSON.parse` try/catch-dədir, amma daxili struktur yoxlanmır: əl ilə pozulmuş `userKvartals` qeydi (məs. `rows` string, `treeGap: 0`) render zamanı NaN/Infinity və ya crash verə bilər. Versiya migration yolu da yoxdur (`v1` sabit).
**Həll:** yükləmədə minimal sanitizasiya (ədədi sahələri `nn()`-dən keçir, mütləq sahələri yoxla, xarab qeydi at). **[Ehtimal — konkret crash ssenarisini test etmədim]**

### AŞAĞI

**A1. 4490 (`kvDelConfirm`) | Aşağı | Kvartal silinəndə `extraMatRows` yetim qalır**
Silmə `userMaterials`-ı təmizləyir, amma iş qeydləri ilə sahəyə çıxarılan materiallar (`extraMatRows`) silinmiş kvartalın adı ilə anbar siyahısında qalır.
**Həll:** `extraMatRows.filter(r=>r.kvId!==kvDelId)` əlavə et (və ya bilərəkdən saxlanırsa, «silinmiş kvartal» etiketi).

**A2. 3093 (`finLedger`) | Aşağı | Artıq ödəniş halı izahsız**
Müştəri ödənişi nisyə cəmindən çox olsa, qalıq müştəri balansını mənfiyə salır — UI-da «artıq ödəniş / avans» kimi işarələnmir, «Ödəniş al» düyməsi max-ı düzgün hesablasa da tarixçədən gələn kənar hallar qarışıqlıq yaradır.

**A3. titleMap «Dəyişməz əməliyyat izi» | Aşağı | Audit əslində dəyişməz deyil**
`userAudit` localStorage-dədir — DevTools ilə silinə/redaktə oluna bilər. Prototip üçün normaldır, amma UI iddiası çaşdırıcıdır; istehsalda server-side append-only log lazımdır.

**A4. Login köməkçi axınları | Aşağı**
«Parolu unutmusunuz» axını simulyasiyadır (`sendReset` yalnız `authMode:'sent'`); «Məni xatırla» heç nəyi persist etmir. Demo üçün qəbul edilir — sadəcə sənədləşdirilsin.

### Kontrakt qeydi (frontend ↔ backend)
Backend olmadığından kontrakt uyğunsuzluğu anlayışı hələ tətbiq olunmur. **Risk:** bütün yuxarıdakı client-side yoxlamalar yeganə müdafiə xəttidir — gələcək API bu qaydaları (overdraft, tarix, RBAC) server tərəfdə TƏKRAR etməlidir, əks halda prototipdəki boşluqlar birbaşa istehsala köçəcək.

---

## 2) İlk 3 addım

1. **K1+K2-ni dərhal düzəlt** — `xcKassaOver`/`srKassaOver` bloklarını `xcOk`/`srOk`-dan yuxarı köçür (4 sətirlik yerdəyişmə). Hazırda Məsrəf və Sərmayə formaları istifadə edilə bilməz — app-ı çökdürür.
2. **Overdraft siyasətini VAHİD tətbiq et** — avto əmək haqqı (Y1) və ləğv (Y2) yollarına eyni kassa-qalıq qaydasını əlavə et; «kassa mənfiyə düşə bilməz» qaydası hazırda yalnız 4 formada işləyir, 2 yolda keçilir.
3. **Tarix qaydaları qatı** — yığım ≥ əkmə tarixi, plantDate ≤ bu gün, gələcək tarixli fakta xəbərdarlıq (O3); eyni PR-da paste-mənfi bağla (O4).
