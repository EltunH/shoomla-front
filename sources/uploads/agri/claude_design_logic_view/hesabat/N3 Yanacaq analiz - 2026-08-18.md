# N3 Yanacaq — analiz + dizayn sualları · 2026-08-18

**Mənbə tələb (sahib, 11.08 müsahibə №5):** «Bağa gələn yanacaq hara/necə işlənir — nəzarət istəyir.» Backlog N3: partiya + texnikaya/işə sərfiyyat bağlantısı, qalıq nəzarəti.

## 1. Kodda hazırkı vəziyyət [Əminəm]

**Var (A7, 07.07):**
- Texnika reyestri (özügedən/aqreqat) + motor-saat (Sİ `machineHours`) + amortizasiya + baxım qeydləri.
- Xərc formunda `machineId` bağlantısı → kartda «Yanacaq» cəmi `cat` adında «yanacaq» axtarışı ilə yığılır (sətir ~8232) — **₼ cəmi, litr yox**.
- Sürücü təhkimatı (traktor seçiləndə avto), saatlıq sürücü borcu.

**Yox:**
- Litr uçotu — heç yerdə. Partiya/qalıq/çən anlayışı yox.
- «Yanacaq verildi» qeydi (kimə, hansı maşına, nə qədər) — sahibin əsas şikayəti məhz budur.
- Sərf-normasi (l/motor-saat) müqayisəsi.
- Sİ-də yanacaq sahəsi yox.

**Hazır presedentlər (təkrar istifadə):** material partiya-FIFO (qiymət partiya ilə daşınır, sayım, transfer) · Tara modulu (ayrıca varlıq, TA-qəbzlər, partiya-ageing, sayım→avto-ziyan) · N8 lot («xərci varlığa yığ, sonra bağla»).

## 2. Kritik uçot məsələsi — maya vaxtı [Əminəm]

İndiki kodda yanacaq **alışı** xərc yazılan GÜNDƏ maya hovuzuna düşür. Düzgün uçotda alış = çənə mədaxil (aktiv), maya-ya **sərf** düşməlidir (material patterni ilə eyni). 1 ton alıb 3 ay yandıran bağda indiki model ayın mayasını şişirdir. Bu dəyişiklik maya qaydalarına + Backend Handoff-a təsir edir — **sahib qərarı tələb olunur** (aşağıda S5).

## 3. Model variantları

- **A. Yüngül:** Sİ-yə «yanacaq (litr)» sahəsi, qalıq yox. — [Əminəm] Rədd: «qalıq nəzarəti» tələbini ödəmir.
- **B. Material kimi:** yanacaq adi material-FIFO-ya girir. — Zəiflik: material sərfi kvartala bağlanır, yanacaq axını texnika-mərkəzlidir; «verilmə» (kimə/hansı maşına) modeli yox.
- **C. Ayrıca Yanacaq modulu (Tara patterni) — tövsiyəm [Ehtimal]:** Texnika səhifəsində «Yanacaq» tabı; YN-qəbzlər:
  1. **Alış** — partiya (tarix, litr × qiymət, təchizatçı; nağd/nisyə) → çən qalığına mədaxil; pul tərəfi mövcud xərc mexanizmi ilə (kassa-blok, R-01).
  2. **Verilmə** — tarix, litr, texnika (+avto sürücü), istəyə görə Sİ-№ bağlantısı; FIFO ilə partiya qiyməti daşınır; çəndən çıxış.
  3. **Sayım** — çənin faktiki qalığı; fərq → avto-ziyan + Xəbərdarlıq siqnalı (tara sayım patterni).
  4. **Törəmə:** texnika kartında litr + ₼ (indiki ad-axtarışlı cəm əvəzinə dəqiq bağlantı) · l/motor-saat norması · sapma amber.

## 4. Mobil axın [Təxmin edirəm]

Verilmə qeydi sahədə olur — traktorçu/briqadir telefondan yazmalıdır (44px hədəf, 3-4 toxunuş). Amma RBAC: indiki modeldə briqadir maliyyəyə girmir; «verilmə» pul-hərəkətsiz qeyddir → briqadir icazəsinə düşə bilər. Sahib təsdiqi lazım.

## 5. Agromanager müqayisəsi [Əminəm — 18.08 web-təsdiqli]

Agromanager-də YANACAQ MODULU YOXDUR: 14.08 çıxarışının 9 modulunda yox; web-yoxlama (18.08) təsdiqlədi — maşın tərəfi GPS-telemetriya (task parametrləri: təzyiq/axın/sürət) + baxım xatırlatmasıdır, çən/litr uçotu yoxdur. İstinad mənbəyi fleet-fuel praktikasıdır (FuelerPlus/link2pump modeli): alış→bulk çən mədaxili · verilmə jurnalı (maşın-başına, mobil) · texnika-başına sərf hesabatı · oğurluq-nəzarət əsas motiv.

**Agromanager-dən çıxarış — İCRA OLUNDU (18.08, №2 çıxarış; nəticə: `uploads/Agromanager çıxarış N3 - nəticələr.md` + 6 ekran).** Fərziyyə SÜBUTLA TƏSDİQ: 25 səhifə xam-HTML taraması + 9 modul naviqasiyası + 4 sifariş növünün xərc siyahısı = sıfır yanacaq uyğunluğu. Üstəlik texnika reyestri də yoxdur — onların «Maşın»ı çiləyicinin qanuni yoxlama qeydidir (tarix-əsaslı, motor-saatsız, qiymətsiz). Stokları kataloq-bağlı preparatlardır (yanacaq sığmır), mənfi qalıq icazəli + snapshot (bizim canlı-törəmə + blok seçimi düzdür). Vaxt qeydiyyatında maşın ölçüsü yox. **Nəticə: N3 spec-i dəyişmir; N3 bizim üçün FƏRQLƏNDİRİCİ xüsusiyyətdir.** Rəqibdən 2 xırda backlog-namizəd: baraban-tutumu→su-həcmi törəməsi (R-36 doza) · tarix-əsaslı texniki-müayinə sahəsi texnika kartına.

## 5b. Web-araşdırma yekunu (18.08)

- **Barışdırma düsturu:** gözlənilən qalıq = açılış + mədaxil − verilmə; dövri fiziki ölçü (dip) ilə müqayisə; tolerans üstü fərq araşdırılır.
- **Siqnal hədləri (sənaye norması, uyğunlaşdırılıb):** aylıq izahsız itki > 0.5% dövriyyədən VƏ YA ardıcıl itki nümunəsi (5+ gün) → ciddi siqnal (oğurluq/sızma/kalibr). Bizdə: sayım fərqi > cfgFuelTol → amber+ziyan; 2+ ardıcıl mənfi sayım → qırmızı.
- **Verilmə jurnalı standartı:** tarix + maşın + litr + operator; mobil giriş; iş-order-ə bağlanma (bizdə Sİ-№); stok min-həddi siqnalı.
- **Regional (post-sovet QSM uçotu — AZ mühasibatlığına ən yaxın, 18.08):** yanacaq uçotda EHTİYATDIR — anbara mədaxil, istifadə olunduqca silinir (= R-46 təsdiqi) · sərfin sübutu yol vərəqi/motosaat hesabatıdır (= Sİ-№ bağlantısı təsdiqi) · sayım aktı əsasında faktiki əskik daxilində silinmə (= R-47) · norma kitabları İŞ NÖVÜ üzrədir (bağlarda mexanikləşdirilmiş işlər ayrıca) · normadan qənaətə mükafat / artıq sərfə tutulma praktikası mövcuddur.
- **V2 naməzdləri (spec-ə GİRMİR, backlog):** norma iş-növü səviyyəsində (v1 texnika-səviyyəli l/saat) · sürücü-səviyyəli qənaət/artıq-sərf kəsimi.

## 6. Sahibə dizayn sualları

S1. Yanacaq harada saxlanır — bağda çən/depo var, yoxsa birbaşa maşına alınır? (çən yoxdursa «qalıq nəzarəti» = alış−verilmə fərqi yox, sayım mənasızlaşır)
S2. Verilməni kim yazacaq — anbardar/sahib, briqadir, traktorçu özü?
S3. Verilmə nəyə bağlanmalıdır — yalnız texnika, yoxsa iş qeydi (Sİ-№) də? (Sİ bağlansa maya kvartal-payına düşə bilər)
S4. Qiymət — partiya FIFO (dəqiq), yoxsa orta qiymət (sadə)?
S5. Maya nə vaxt — alışda (indiki kimi, sadə) yoxsa sərfdə (düzgün, tövsiyə)?
S6. Nəzarət siqnalları — sayım fərqi · l/saat sapması · minimum qalıq həddi — hansılar lazımdır?
S7. Texnikasız sərflər (generator, nasos, qonşuya borc) — olurmu?

## 8. QƏRARLAR (18.08 forması) — spec bunlara bağlanır

S1 çən/depo bağda VAR · S2 yazan: sahib/anbardar · S3 bağlantı: texnika + Sİ-№ + kvartal payı (hamısı) · S4 partiya FIFO · S5 maya SƏRFDƏ · S6 hər 3 siqnal · S7 texnikasız sərflər real (generator, qonşuya vermə).

## 9. YEKUN SPEC — YN-modul v1

**Yer:** Texnika səhifəsi → «Yanacaq» tabı: çən kart(lar)ı (qalıq L + ₼ dəyəri + min-hədd çubuğu) + YN-jurnal + partiya-bölgüsü (material patterni).

**Varlıqlar:**
- `userFuelTanks` — {id, ad, farm, tutum L, minL}. İlk açılışda «Əsas çən» yaratma təklifi.
- `userFuelMoves` — YN-№ ardıcıl; kind:
  1. **alis** — tarix, çən, litr, ₼/L (cəm avto), təchizatçı, nağd/nisyə. Pul: MÖVCUD xərc mexanizmi (MS-№ avto; R-01 kassa-blok; nisyə→verəcək) — amma **maya hovuzuna GİRMİR** (aşağıda R-46). Partiya yaranır {date, L, ₼/L}.
  2. **verilme** — tarix, çən, litr; hədəf: (a) texnika → avto-sürücü (b) texnikasız obyekt (generator/nasos — sərbəst ad) (c) kənar şəxs/qonşu → tərəf seçilir, litr tərəf-balansına borc düşür (tara-depozit patterni; qaytarılma eyni ₼/L ilə mədaxil [Ehtimal — sadəlik üçün]). Opsional: Sİ-№ + kvartal. FIFO ₼ dəyəri → **maya sərf qeydi** (kvartal seçilibsə lines payı, yoxsa ümumi bağ xərci); pul hərəkətsiz.
  3. **sayim** — faktiki L; fərq=gözlənilən−fakt → avto-ziyan (FIFO ₼) + siqnal; tolerans cfgFuelTol.
- Ləğv/audit: mövcud pattern (üstüxətt + audit surəti).

**Törəmələr:** çən qalığı canlı · texnika kartında «Yanacaq» = dəqiq YN-cəm (litr+₼) — indiki `cat` ad-axtarışlı cəm ƏVƏZLƏNİR (köhnə MS-qeydlər fallback qalır) · **l/motor-saat** = Sİ-bağlantılı verilmələr ÷ machineHours → texnika kartında norma sahəsi (opsional) + sapma amber · min-qalıq → Xəbərdarlıqlar çipi · 2+ ardıcıl mənfi sayım → qırmızı siqnal.

**Konfiq (Tənzimləmələr → Xəbərdarlıq hədləri):** cfgFuelTol (default 2%), çən minL (çən formunda), texnika norma L/saat (texnika formunda, boş=yoxlamasız).

**Uçot qaydaları (Handoff §N3):** R-46 alış=stok mədaxili, maya SƏRFDƏ FIFO ilə düşür (S5 sahib qərarı — indiki «alış günü mayaya» davranışı yanacaq üçün LƏĞV) · R-47 sayım fərqi=ziyan, pul-hərəkətsiz · R-48 qonşu-borc litr tərəf-balansında, qaytarılma eyni ₼/L · R-49 verilmə pul-hərəkətsizdir (pul alışda çıxıb).

**RBAC:** v1 yazan sahib/anbardar (S2) — briqadir icazəsi açılmır; «Baxır» rolu oxuyur.

**Mobil:** verilmə formu 44px hədəflərlə; MOBİL ×4 batch koddan sonra.

## 11. Klik-tur 27.08 — qərar mövzuları (sahiblə müzakirəyə)

**Sİ-tamamlamada yanacaq qeydi (#5) [Əminəm — praktika]:** real təsərrüfatda İKİ qeyd növü yanaşı yaşayır: ① verilmə/doldurma jurnalı (çən nəzarətinin mənbəyi — kim, hansı maşına, nə qədər) ② işə-bağlı sərf (iş tamamlananda operator hesabatı). Doldurma işlə 1:1 üst-üşmür (çən dolur bir dəfə, iş 3 gün çəkir) — ona görə HƏR İKİSİ qalmalıdır, amma TƏK MƏNBƏ YN-jurnaldır. V2 təklifi: Sİ Tamamlama formuna opsional «yanacaq (L)» sahəsi — doldurulanda avto-YN-verilmə yaranır (Sİ+kvartal avto-bağlı); ikiqat yazılma yoxdur, sadəcə ikinci giriş qapısı.

**FIFO vs orta çəkili (#8) [Əminəm — standart]:** mühasibat standartları (IAS 2) hər ikisinə icazə verir; kiçik təsərrüfatlar çox vaxt ORTA ÇƏKİLİ işlədir (sadə), FIFO qiymət artanda mayanı köhnə ucuz partiyadan sayır. Bizim ssenaridə fərq: FIFO 680 ₼ vs orta 705 ₼ (940₼÷800L=1.175×600). Bu, təkcə yanacağa yox, MATERİALLARA da aiddir (onlar da FIFO-dadır). Qərar mövzusu: Tənzimləmələrdə global «qiymətləndirmə metodu: FIFO / orta çəkili» konfiqi (v2) — mövcud qeydlər dəyişmir, hesablanma dəyişir.

**Jurnal sətir-sətir qalır (#14):** hər YN-qəbz ayrı sənəddir (audit izi) — 30 qayıdış = 30 sətir DÜZGÜNDÜR (bank çıxarışı prinsipi); yığcam görünüş üçün borc bölməsi onsuz da NETTO göstərir. V2 vizual seçimi: jurnalda gün/tərəf üzrə qruplaşdırma.
