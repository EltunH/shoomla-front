# QA MASTER — Mərhələ 4: dağıdıcı, legacy və sərhəd · 2026-08-16

**Yedəklər:** `QAMASTER-M4-20260816` (198 956 bayt, mərhələ-öncəsi) + `QAMASTER-20260816` + `QA-backup-20260816` (QA-dan əvvəlki təmiz). Hamısı toxunulmaz saxlanılır.

## 4.3. Storage — K1 corrupt-reload (№23 BAĞLANDI)
5 zədəli açar yazıldı (`fwList:"x"` · `matDeltas:5` · `userLots:"zədəli"` · `terminology:{l2:5}` · `userRegMats:{a:1}`) → reload:
- app AÇILDI, ağ ekran YOX · zədəli açarlar atıldı (fwList→demo, userLots→[]) · sağlam açarlar yaşadı (userFin 110 qeyd) · terminologiya default-a düşdü · **JS-ERR: 0** · M4-yedəkdən bərpa **bayt-dəqiq (198 956)** + reload. **KEÇDİ 6/6.**

## 4.4. İstismar
### bug · Gəlir drawer · İKİQAT SÜRƏTLİ KLİK → DUBLİKAT QEYD (YENİ TAPINTI)
- **Addımlar:** 1) Yeni gəlir formunu tam doldur 2) «Gəliri qeyd et» düyməsinə iki dəfə sürətlə bas (double-click).
- **Gözlənilən:** tək qeyd (ikinci klik no-op — düymə kilidlənməli və ya drawer bağlanması yarışı udmalı).
- **Faktiki:** **2 eyni qeyd yazıldı** (Δ=+2; QA-Müştəri 1 kq × 1 ₼ — hər ikisi ayrı GS-№ ilə).
- **Təsir:** yanlış rəqəm — kassa/borc/maya ikiqat; telefonda (toxunuş gecikmələri) real risk.
- **Sübut:** canlı repro; dublikat cüt təmizləmə siyahısındadır.
- **Ehtimal olunan əhatə [sual]:** eyni save-yarışı digər drawer-lərdə də mümkündür (məsrəf/sərmayə/alış/ödəniş) — düzəliş bir nöqtədə (drawerSave giriş-kilidi) həll edə bilər. Düzəliş təsdiq gözləyir.

## 4.1. Silmə zəncirləri
- Lot close→reopen→close ziyan tək-qeyd davranışı: M1-də sübutlu (silinir + təzədən yazılır, ikiqat YOX) ✅
- Ödənişli qeydin ləğv-kilidi + sərfli-partiya kilidi: M1 ✅
- Əkməli kvartalın silinməsi: sil-düyməsi harness-dən tapılmadı — **əl yoxlaması (1 dəq)**; itki-sil/replant-geri: itki-sil düyməsi doldurulmuş qeyddə yoxdur ✅ (M1 №131)
- Bağ silmə · ardıcıl 10 ləğv №-təkrarı: icra olunmadı (context-büdcə)

## 4.2. Baza-data qarışığı — İCRA OLUNDU (17.08 ayrıca sessiya, sahib göstərişi)
**Yedək:** `QABAZA-20260817` (209 382 b). **Nəticə: 18/18 PASS · JS-ERR 0 · YENİ BUG YOX.**
- **B1 — baza kvartalına user əkməsi (f1k3):** eyni-sort qaydası BAZA əkməsi ilə də işləyir (Fuji c.30-44 → blok + izah); fərqli sort (Golden c.40-42 ×20, retro) yarandı → detalda baza(2)+user(1) BİRGƏ → persist kvartal-override YARATMADAN.
- **B2 — baza əkməsinin silinməsi:** sil-modalı + təsdiq → tombstone (`deletedEkmeler:["e10"]`) + persist + audit sətri; reload sonrası da silinmiş qalır.
- **B3 — baza sortunun deaktivi (Fuji):** yeni əkmə seçimindən ÇIXIR, köhnə qeydlər görünməkdə davam edir; geri ON təmiz.
- **B4 — legacy farmsız qeydlər:** 23 əkmədə `farm=null` — kvartalId→kvartal.farm körpüsü ilə düzgün süzülür/görünür.
- **B5 — baza kvartal override-ı (f1k1/f1k2):** userKvartals override + baza fallback birgə işlək, tarixçə var, render xətasız.
- **Təmizlik:** e10 (Cresthaven) BƏRPA olundu (tombstone geri), test Golden əkməsi silindi — f1 baza bağı sessiya-öncəsi halına qayıtdı (persist təsdiqli).

## M4 yekunu
- №23 K1 bağlandı (keçdi) — M1 cədvəlinə işlənəcək.
- **1 YENİ BUG:** ikiqat-klik dublikatı (yuxarıda) — düzəliş təsdiqi gözləyir.
- İki tabda paralel dəyişiklik · storage-limit: icra olunmadı.
