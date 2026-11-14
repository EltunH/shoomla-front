# Sahibə suallar: qrup FW-19 + 2026-11-14 cavabları (Q104 b, Q105 c, Q96 b)

Yazılıb: 2026-11-14 («Group run order», repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Cavablar (sahib 2026-11-14): Q119 a «Ağac (tutum)» / «Trees (capacity)» (sahib bir neçə variant istədi; variantlar
app-də ölçüldü, `scripts/parity/s3-fw19/out/kpi-label-candidates.txt`, sahib a-nı seçdi); Q120 a, Q121 a, Q122 a
(boş sətir = default). Qeyd: `MORNING_QUESTIONS.md` «Owner answers 2026-11-14 (FW-19 group)».

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla:
`scripts/parity/s3-fw19/out/`.

Qrupun işi (6 slice, hər birinin inventarı `docs/inventory/drafts/`-dadır):

1. FW-19a: Aqronom «Sahə işləri»ni yalnız baxış kimi görür (menyu, jurnal, detal).
2. FW-19b: Operator gözləyən səhər planını ləğv edə bilir (✕ və ləğv pəncərəsi).
3. FW-19c: Baxış və Aqronom «Davamiyyət tabeli» tabını görür (yalnız baxış).
4. Q104 b: torpaq cədvəli ~1127 px-dən dar ekranda öz panelinin içində yana sürüşür.
5. Q105 c: KPI kartının qısa etiketi.
6. Q96 b: tara növü formu «Ad» xanasına fokusu yalnız siçan / trackpad ilə verir.

Əvvəlki sessiyalardan açıq sual yoxdur: 2026-11-14 faylındakı (`docs/questions/land-b14d-b15.md`) hamısı cavablanıb,
Q118 də (a).

Bölmələr:

- A. Qurmağa başlamazdan əvvəl lazım olan suallar (Q119 .. Q122).
- D. Soruşulmur, çünki mənbə artıq cavab verir (məlumat üçün).

---

## A. Bu qrupun sualları

### Q119 - KPI kartının qısa etiketi (Q105 c-nin təsdiqi)

- Kontekst: Q105-də «c) daha qısa etiket» seçdiniz, amma mətn yazmadınız. İndi kart «Ümumi ağac (tutum)» yazır; 961-1027
  px və 820-855 px enində 3 sətirə bükülür, KPI sırası prototipdən 8 / 4 px hündür olur (1000 px-də app 102, prototip 94;
  `out/kpi-app-before-1000.txt`, `out/kpi-proto-1000.txt`).
- Prototip: «Ümumi ağac» (P:10861).
- Variantlar:
  - a) «Ağac (tutum)» (cədvəl sütununun adı ilə eyni), ingiliscə «Trees (capacity)»; «tutum» izahı kartın ipucunda
    qalır;
  - b) öz mətniniz (Cavab sətrinə yazın).
- Default: a.
- Cavab: Sen mentiqli qisaltma eliye bilirsense mene bir nece variant gosder secim. Eger butov soz problem yaradirsa qisaldaq deirem -> seçim (2026-11-14, sual pəncərəsində): a «Ağac (tutum)».

### Q120 - Aqronom «Sahə işləri»ndə iş haqqı məbləğlərini görürmü

- Kontekst: FW-19 ilə Aqronom jurnalı və detalı görəcək. App-də pul hüququ olmayan rollara (Operator, Aqronom) backend
  qaydası ilə (PF F-12) işçi haqqı və qiymət göndərilmir; Operator bu gün jurnalda məbləği görmür, sürücü haqqında yalnız
  məbləği görür (sizin Q27 b cavabınız).
- Prototip: Aqronom jurnalda və detalda bütün məbləğləri görür («315 ₼ · 0,3 ₼/ağac · 1050 ağac», P:11051; canlı
  `out/journal-proto-aqronom-1280.txt`, `out/detail-proto-aqronom-1280.txt`). Operator da görür.
- Variantlar:
  - a) Aqronom Operator kimi: iş haqqı məbləğləri gizli, sürücü haqqı yalnız məbləğ (Q27 b qaydası);
  - b) Aqronom prototip kimi bütün məbləğləri görür (backend-dən Aqronom üçün pul sahələrini açmaq tələb olunur, API
    ehtiyacı).
- Default: a.
- Cavab: (boş, default a)

### Q121 - Operator aylıq davamiyyət tabelini görürmü

- Kontekst: bu gün app-də Operator «Davamiyyət tabeli» tabında yalnız günlük kartı və «Davamiyyət yaz»-ı görür; aylıq
  tabel (işçi sətirləri, günəmuzd cəmləri, gün sətirləri) gizlidir, çünki backend tabeli yalnız Sahib, Mühasib,
  Menecer-ə verir (PF F-11). Bu FW-19-da yoxdur; canlı yoxlamada tapdım (`out/roles-app-before-1280.txt`, operator@).
- Prototip: tabın heç bir rol yoxlaması yoxdur, Operator bütün tabı görür (P:1201-1204, P:1207-1217, P:1285-1360; xəritə «Field Work Attendance
  Logic» §9).
- Variantlar:
  - a) Operator aylıq tabeli görür, ₼ cəmləri onun üçün gizli (Q120 a qaydası ilə eyni); bu qrupa 7-ci slice kimi əlavə
    olunur;
  - b) Operator tabeli prototip kimi ₼ cəmləri ilə görür;
  - c) indiki kimi qalır: tabel yoxdur.
- Default: a.
- Cavab: (boş, default a)

### Q122 - baxış rolu üçün «Bu gün hələ yazılmayıb» sətri

- Kontekst: FW-19c ilə Baxış və Aqronom davamiyyət tabını görəcək. Yazı düymələri baxış rollarına göstərilmir (OQ-25 a),
  yəni «Davamiyyət yaz» olmayacaq. Günlük kartın sətri isə prototipdə «Bu gün hələ yazılmayıb — «Davamiyyət yaz» ilə
  başla» yazır (P:1211, mətn P:16889) və görünməyən düyməni göstərir.
- Prototip: Aqronom və Baxış düyməni görür, saxlayanda «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» çıxır
  (canlı `out/attendance-proto-roles-1280.txt`).
- Variantlar:
  - a) baxış rolu üçün sətrin ilk hissəsi: «Bu gün hələ yazılmayıb»;
  - b) prototip mətni dəyişmədən (görünməyən düyməni adlandırsa da).
- Default: a.
- Cavab: (boş, default a)

---

## D. Soruşulmur: mənbə artıq cavab verir

- Aqronom davamiyyət tabını da görür: FW-19 Aqronoma modulu baxış kimi verir, prototipdə tabın rol yoxlaması yoxdur
  (xəritə §9; canlı qa-aqronom tabı görür).
- Baxış və Aqronom üçün «Davamiyyət yaz», «Tamamla», ✕, «Yeni iş qeydi» göstərilmir: OQ-25 a (prototip göstərib
  saxlamada rədd edir).
- Operator yalnız öz bağının gözləyən planını ləğv edir (Operator bir bağa bağlıdır, «Bütün bağlar» yoxdur); dövr
  kilidi və yanacaq verilməsi qaydası Sahibdəki kimi işləyir (P:14817-14824).
- Mühasib «Sahə işləri»ni görmür: prototip (P:7867, QS-065).
- Q96 b: toxunma ekranında fokus pəncərənin özündə qalır, heç bir xana fokuslanmır, ona görə klaviatura açılmır.
- Q104 b qeydi [Subyektiv]: uzun siyahıda yana sürüşmə zolağı panelin ən altındadır (1024 px-də panel 1773 px
  hündürdür); trackpad və Shift + təkər ilə istənilən yerdə sürüşür. Sizin seçiminizdir, olduğu kimi qurulur.
- B14c (detal halqası) B16-dan asılıdır, B16 isə planda ayrıca yoxdur: hesabatda ayrıca qeyd edəcəyəm.
