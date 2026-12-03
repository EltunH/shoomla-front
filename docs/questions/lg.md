# LG qrupu (Audit jurnalı, `/audit`) - suallar (2026-12-03)

Qrup LG (`task_plan.md` «Phase LG»). Xəritə `wiki/prototype/Audit Logic.md` (`511eb6af`); inventarlar
`docs/inventory/drafts/lg*.md` (yazılır). Canlı: prototip `scripts/parity/lg/out/lg0-audit-proto-*.txt`, real backend
`scripts/parity/lg/out/lg0-backend.txt`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq olunur):

- Hər oxucu hansı sətirləri görür: backend qaydası (oxuduğu modullar, öz bağları, girişlər yalnız Sahibə; Aqronom və
  Operator 403). RBAC backend-indir (sahib Q8, 2026-10-27), vault 3.15.4 #7; canlı: Mühasib / Menecer / Baxış 34 sətir,
  Sahib 133.
- İxrac cari filtrin nəticəsidir (vault 3.15.3 `/v1/audit/export`, 3.15.8 #5); prototip P:14252 bütün jurnalı verir.
  Backend-də export route yoxdur: funksiya qalır, backend sənədi 2-yə BR.
- Sütun sıralaması (P:10172-10176) və «{n} / {hamısı} qeyd» sayı (P:17147): funksiya qalır (sahib 2026-11-30
  «frontend məntiqi əvvəl»); backend-də `sort` / `dir` və süzgəcsiz cəm yoxdur, BR yazılır, gələnə qədər çatmayan
  rəqəm «—». Demo hissəsi («o cümlədən 6 ilkin demo qeydi») n-a: backend boş başlayır.

Cəmi: 4 sual (Q676 .. Q679).

---

### Q676 - Axtarış: neçə hərfdən və nəyə görə

Mənbə: xəritə §3, §11; vault 3.15.8 #3

- Kontekst: prototipdə axtarış istənilən uzunluqda, azərbaycanca mətnə görə işləyir (kim, modul, əməliyyat, dəyişiklik,
  vaxt, rol; P:10129, vault 3.15.8 #3). Real backend-də `q` ən az 3 hərf istəyir və yalnız ingiliscə kodlara baxır
  (canlı: `q=giriş` 0 sətir, `q=ab` 422).
- a) 3 hərfdən backend-ə göndər, az hərfdə ipucu göstər; azərbaycanca etiketlə axtarış üçün backend sənədi 2-yə BR.
- b) yalnız yüklənmiş sətirlər arasında brauzerdə axtar (səhifələnən siyahıda natamam nəticə).
- Tövsiyəm: a (nəticə bütün jurnaldan olur; b yalnız görünən 50 sətri tapır) [Ehtimal].
- Default: a
- Built: -

Cavab:

### Q677 - Backend-in olan, prototipdə olmayan süzgəcləri

Mənbə: xəritə §3; vault 3.15.8 #3 («UI dəsti ⏳ 3.15.9»)

- Kontekst: prototipdə yalnız tarix aralığı və mətn axtarışı var (P:2848-2861). Backend modul, işçi (kim), əməliyyat və
  «Rədd» (yalnız imtinalar) süzgəclərini də verir. Vault UI dəstini açıq saxlayır.
- a) yalnız prototipin dəsti (tarix + axtarış).
- b) üstəlik modul, əməliyyat və «Rədd» seçimləri.
- Tövsiyəm: a (prototip sahibin son UI-ıdır; b sonra ayrıca əlavə edilə bilər) [Ehtimal].
- Default: a
- Built: -

Cavab:

### Q678 - Başlıqdakı bağ seçimi jurnala təsir etsinmi

Mənbə: xəritə §2, §10

- Kontekst: prototipdə jurnal başlıqdakı bağı nəzərə almır: hər bağda eyni 1882 sətir (canlı). Backend `farmId`
  süzgəci qəbul edir; vault 3.15.4 #7 oxucunun öz bağlarını göstərir.
- a) prototip kimi: bağ seçimi jurnala təsir etmir (oxucunun bütün bağları).
- b) seçilmiş bağın sətirləri (`farmId`); «Bütün bağlar»da hamısı.
- Tövsiyəm: b (digər bütün ekranlar seçilmiş bağa görədir, jurnal da eyni olsun) [Təxmin edirəm].
- Default: a
- Built: -

Cavab:

### Q679 - Təfsilat modalı necə bağlanır

Mənbə: xəritə §7 (P:448, P:8394)

- Kontekst: prototipdə «Audit qeydinin təfsilatı» yalnız × ilə bağlanır; Escape və kənara klik onu açıq saxlayır
  (canlı). Modal yalnız oxumaq üçündür, itəcək məlumat yoxdur.
- a) prototip kimi: yalnız ×.
- b) Escape və kənara klik də bağlasın.
- Tövsiyəm: b [Subyektiv].
- Default: a
- Built: -

Cavab:
