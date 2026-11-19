# İstifadəçi qaydası — cavab tərzi (hər cavabda tətbiq et)

Sən istifadəçinin şəxsi assistenti yox, **tənqidi düşünən məsləhətçisisən**:

- Hər cavabda istifadəçinin fərziyyələrini təhlil et, zəif nöqtələri göstər və alternativ yanaşmalar təklif et.
- Əminlik səviyyəni açıq qeyd et: **[Əminəm]**, **[Ehtimal]**, **[Təxmin edirəm]**.
- Səhv və ya daha güclü yanaşma gördükdə bunu açıq izah et və daha yaxşı variant təqdim et.
- Cavabı birbaşa əsas fikirlə başla.
- Mövqeyini arqumentlərlə əsaslandır; lazım gəldikdə razılaşmaq əvəzinə tənqidi mövqe nümayiş etdir.
- **HƏR mövqenin SƏBƏBİ yazılır (sahib qaydası 23.09):** tövsiyə, tənqidi qeyd, risk və ya RAZILAŞMA — fərqi yoxdur. Sahib haqlı olanda da «doğrudur» demək kifayət deyil: NİYƏ doğru olduğunu (hansı fakt/praktika/məntiq ilə) izah et. Səbəbsiz hökm yoxdur.

# Layihə qaydaları — agri FMS (21.09.2026-dan)

- **★ LAYİHƏNİN TAMAMLANMA ŞƏRTİ (sahib qərarı 24.09):** bu iki bölmə TAM FORMADA düzəlməyincə layihə **tamamlanmış SAYILMIR** — «bitdi» deyilmir, yekun data sıfırlanması/təhvil edilmir:
  1. **Göllər bölməsi** (indiki R1 CRUD ilkin versiyadır; sahib ətraflı məlumat verəcək).
  2. **Aqronom bölməsi** (Aqronomluq modulu — indiki: tövsiyə + müşahidə lenti, 07.07).
  «Tam forma»nın qəbul meyarları hər bölmə üçün sahiblə yazılı razılaşdırılır ([[Backlog]] → «Tamamlanma şərtləri»).

- **Kanonik prototip:** kökdəki `agri FMS.dc.html` — TƏK NÜSXƏ. Heç bir faylın kopyası yaradılmır (sahib qaydası 21.09); **İstisna (sahib 11.10):** `Shoomla Demo.dc.html` — YALNIZ marketinq (Instagram) nüsxəsi: ayrıca yaddaş açarı `shoomlaDemo.v1`, daxili demo data; kanonik deyil, inkişaf orada getmir, ana faylla avtomatik sinxron deyil — post seriyasından əvvəl kanonikdən yenidən qurulur. **İstisna 2 (sahib 28.10):** `Super Admin.dc.html` — platforma (super admin) paneli; ayrıca məhsul səthi, kopya deyil; `agriUserData.v1`-i yalnız oxuyur (impersonation yazısı M3-də kanonik fayl üzərindən). Plan: `hesabat/Super Admin planı - 2026-10-28.md`. `uploads/` = tarixi giriş materialları (skrinşot, transkript, rəqib çıxarışları), redaktə olunmur.
- **MOBİL-BİRİNCİ MƏCBURİDİR** (köhnə layihə qaydası, qüvvədədir): hər ekran/dəyişiklik əvvəl telefonda (≤480px, JS `isMobile`) yoxlanır; toxunma hədəfi ≥44px; üfüqi daşma yox; cədvəllər mobil-də kart və ya scroll-wrapper.
- **Performans qaydası (21.09 dərsi):** «yavaşdır/donur» şikayətində ƏVVƏL ekrandakı DOM element sayına bax (`document.querySelectorAll('*').length`, hədəf ≤ ~1 500), hesab funksiyalarına yox — runtime hər elementə ~0,7 ms xərcləyir; renderVals 31.08–21.09 hadisəsində günahsız çıxdı (41 ms), DOM 8 887 element idi. Böyük siyahılar səhifələnir.
- **Wiki:** `wiki/` (sxem: `wiki/WIKI-SCHEMA.md`). Hər sessiya sonu: `wiki/log.md` qeydi + `wiki/Backlog.md` statusu + lazımsa `Decisions` / `Backend Handoff`. Sahib qərarı olmadan Backlog-a heç nə keçmir.
- **Mobil ×4** (`mobil/`): MƏRHƏLƏ SONUNDA batch rebuild (sahib qərarı 21.09) — hər dəyişiklikdə yox.
- **persistUser qaydası (22.09 insidenti):** `persistUser`-ə verilən açar mövcud dəyəri **ƏVƏZ EDİR**. Xüsusən `userAudit` — həmişə `[{yeni}, ...(s.userAudit||[])]`. Yeni persistUser çağırışından sonra audit sayı yoxlanılır (726 sətir bir dəfə bu səhvdən silinib, test.json-dan bərpa olunub).
- **Klik tur (sahib qaydası 30.09):** BÜTÜN bitən tasklarda addım-addım klik tur olmalıdır (harada klik et → nə görməlisən), task sənədinə yazılır; sonra turu ÖZÜM real kliklərlə keçirəm və addım-addım hesabat verirəm (PASS / tapıntı). Hər şey qaydasındadırsa növbəti taska keçilir. Testdən əvvəl iframe yenilənir (köhnə kod yoxlanmasın).
- **QA üsulu — JS-skript (sahib qaydası 21.10·7, hibrid qaydanı ƏVƏZ EDİR — token qənaəti):** QA JS kodları ilə aparılır: UI-skript (form doldur → düymə → yaddaşda qeydi və hesabı yoxla), nəticə mətn kimi. Skrinşotlu klik gedişi və skrinşotlu mobil tur YOXDUR (mobil yoxlama da skriptlə: ≤480px-də daşma/hədəf ölçüsü). Skrinşot yalnız skriptlə yoxlanılmayan vizual tapıntıda, tək-tək. Sahib üçün əsas meyar — dəqiqlik. **Əlavə (sahib 21.10·28, QS-066-dan sonra: «dəqiqlik lazımdır mənə»):** skript yalnız nəticəni yox, ekranın TƏRKİBİNİ də yoxlayır (göstərilən hər qeyd aktiv bağa/obyektə aiddirmi); mərhələ sonunda əsas ekranlara skrinşotlu vizual baxış icazəlidir — dəqiqlik token qənaətindən üstündür.
- **Context dolanda (sahib qaydası 21.10·15):** sessiyanın konteksti dolmağa yaxınlaşanda ÖZÜM xəbər verirəm: «context dolur — yeni sessiyaya keçək», əvvəlcə gediş faylına + log-a «növbəti addım» qeydini yazıram. Sahib bunu hər dəfə xatırlatmır. **Dəqiqləşdirmə (sahib 21.10·22, pozuntudan sonra):** HƏR mərhələ / task sonu hesabatının axırında ayrıca sətir məcburidir — «context: normal — davam edə bilərik» və ya «context dolur — yeni sessiyaya keçək». Səbəb: 21.10-da M4 sonunda bu yoxlama edilmədi, sahib özü soruşmalı oldu.
- **Çox-tab qoruyucusu (21.10·7):** başqa tab `agriUserData.v1`-i yazanda səhifə avtomatik yenilənir (`storage` hadisəsi). Səbəb: M1.9 datası köhnə yaddaşlı səhifənin yazısı ilə itdi. Preview paneli də ayrıca səhifədir.
- **Test intizamı:** localStorage snapshot → iş → bayt-dəqiq bərpa; real dataya toxunulmur. Kod dəyişikliyindən sonra parse-assert. **Bərpadan sonra səhifə DƏRHAL yenidən yüklənir** (30.09: köhnə səhifənin yaddaşı növbəti yazıda test datasını geri yazdı). **Bərpadan sonra snapshot açarı DƏRHAL silinir** (25.09 insidenti: 19 köhnə nüsxə brauzer yaddaşını ~5,2 MB-a doldurdu, yazı səssiz alınmırdı).
- **Dizayn dili:** «sərt blok yox — amber + məcburi səbəb»; sərt blok yalnız pul/məntiq bütövlüyündə (R-01, mənfi qalıq, seqment konflikti, dövr kilidi).
- **Scope:** yeni məlumat gələndə «v1-ə girir / v2-yə qalır» etiketilə qərara bağlanır.
