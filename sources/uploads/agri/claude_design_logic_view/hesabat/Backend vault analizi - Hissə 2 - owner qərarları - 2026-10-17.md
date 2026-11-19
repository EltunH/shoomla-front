# Backend vault analizi — Hissə 2: owner qərarları (backend-ə verilən, 26.09–14.10) ↔ prototip

17.10.2026 · Kontekst (sahib 17.10): **prototip + bizim wiki kanondur.** Layihə bitəndən sonra backend developer bizim wiki-ni götürüb backend-i ona uyğunlaşdıracaq. Ona görə bu hesabatda məqsəd backend-i düzəltmək yox, iki şeydir:
- **(A)** sahibin backend-ə verdiyi və bizim wiki-də OLMAYAN qərarları tapmaq: ya prototipə gətirmək, ya da wiki-də «rədd edildi, prototip qaydası qalır» kimi yazmaq;
- **(B)** backend-in tapdığı, bizim nəzərdən qaçırdığımız kənar halları (edge case) götürmək.

Mənbələr: `code-sessions/OWNER-QERARLAR-2.md` §30–§44, `texniki-hesabat/03-modullar/3.06-field-work.md`. Prototip yoxlaması kodda grep ilə aparılıb: «yoxlandı» qeydi olan bəndlər yoxlanıb, qalanlar [Ehtimal]-dır.

## A. Sahibin backend-ə verdiyi qərarlar — prototiplə müqayisə

| # | Qərar (backend, tarix) | Prototip indi | Status |
|---|---|---|---|
| A1 | **Dövr kilidi hər bağın özündədir**, «hamısına eyni» düyməsi ilə (§41, 10.10) | `cfgLockDate` təkdir, bütün bağlara birdən tətbiq olunur (yoxlandı) | **ZİDD** — sahib qərarı lazımdır |
| A2 | Kilid qoyulanda açıq işlərin sayı göstərilir: gözləyən plan, təsdiqsiz davamiyyət, qiymətsiz partiya (§41) | yoxdur [Ehtimal] | prototipə əlavə |
| A3 | Kilidli tarixli **gözləyən** (PENDING) iş qeydinin ləğvi icazəlidir, çünki pula toxunmur (§41) | ləğv də kilidlə bloklanır [Ehtimal] | yoxlanmalı |
| A4 | Kilidli ayda istifadə olunmuş materiala gec qiymət yazmaq olmur: əvvəl kilidi aç, sonra yaz, sonra yenidən bağla (§41) | toplu qiymət kilidi yoxlayırmı — yoxlanmalı | yoxlanmalı |
| A5 | **Yığımsız sezon: maya «—», «Ziyan» adı yoxdur** (§34 Q5 c, 06.10); sahib Ziyan jurnalını sonra quracaq | 23.09 C-3: Ziyan jurnalına «yığımsız sezon» yazılır | **ZİDD** — sahib qərarı lazımdır |
| A6 | Maaş xərci **ayın son günü** ilə yazılır, kassa çıxışı ödəniş günü (§34 Q2) | MS bu günün tarixi ilə yazılır (17.10 testində MS-079 = 17.10) (yoxlandı) | **ZİDD** — maya ayına təsir edir |
| A7 | **Avans maaşdan avtomatik çıxılır** (§34 Q6) | yoxdur (yoxlandı) | prototipə əlavə |
| A8 | Maaş məbləği kartdakı maaşdır; fərqli məbləğ yazılsa qeyd məcburidir (§34 Q3) | məbləğ dəyişir, qeyd məcburi deyil [Ehtimal] | yoxlanmalı |
| A9 | İşdən çıxan işçi (`left_on`) həmin ay maaş siyahısında qalır (§34 Q8) | işdən çıxma tarixi yoxdur, yalnız deaktiv (yoxlandı) | prototipə əlavə |
| A10 | Bağlı sezonun köhnə məhsulunun satışı öz sezonuna düşür: default sortun qalığı olan ən köhnə sezon (§34 Q4) | yoxlanmalı | yoxlanmalı |
| A11 | **«Cavan kvartal» məhsul ili ilə yoxlanır:** sezon iyul–dekabrda başlayırsa məhsul ili = başlanğıc ili + 1 (§34 R-07e) | R-07e hərfi: ən erkən əkmə ili + N−1 [Ehtimal] | fərq — yoxlanmalı |
| A12 | Sezon tarixlərini yalnız Sahib dəyişir (§34 Q13) | eyni (R-07a) | uyğun |
| A13 | **Operator günəmuzd tarifini dəyişə bilmir**, server 422 verir (§31 M17) | Operatorun formasında tarif xanası açıqdır [Ehtimal] | yoxlanmalı |
| A14 | Bağlararası köçürməni ləğv etmək üçün hər iki bağ istifadəçinin scope-unda olmalıdır (§31 M4) | yoxlanmalı | yoxlanmalı |
| A15 | Ölçülən işin faktı 0 ola bilər (§30 Q5 b) | eyni: «heç nə görülməyibsə 0» (yoxlandı) | uyğun |
| A16 | Gələcək tarixli plan da tamamlana bilər; anbar və haqq planın gününü daşıyır (§30 Q6 b) | yoxlanmalı | yoxlanmalı |
| A17 | Silinmiş işçinin və ya tərəfin balansını dəyişən sənədin ləğvi qadağandır (§35, §38) | yoxlanmalı | yoxlanmalı |
| A18 | Bağlı yanacağı olan gözləyən iş qeydi ləğv olunmur, tamamlanmalıdır (§37) | yoxlanmalı | yoxlanmalı |
| A19 | Səhv yanacaq alışını yalnız Sahib ləğv edir və yalnız partiyadan verilmə yoxdursa; sayımdan sonra ləğv olarsa çən «yenidən sayılmalıdır» siqnalı alır (§36, §37) | yoxlanmalı | yoxlanmalı |
| A20 | Çəndən çənə köçürmə v1-də yoxdur (§36) | yoxdur | uyğun |
| A21 | Sürücünün saatlıq haqqı ayrıca dalğadır (§36) | prototipdə var (R-39, 17.07) | prototip qabaqdadır — wiki qeydi |
| A22 | Təchizatçı borcunun gecikmə xəbərdarlığı: MA- və YN- nisyə alışları üçün (§40) | yoxlanmalı | yoxlanmalı |
| A23 | Xəbərdarlıqlarda «gördüm / gizlət» yoxdur (§40) | yoxlanmalı | yoxlanmalı |
| A24 | Doza kənarlaşması xəbərdarlıqda norma-altı ilə eyni dövrdə görünür (default 7 gün) (§40) | yoxlanmalı | yoxlanmalı |
| A25 | Baxış rolu «Davamiyyət — cari ay» kartını görmür (§43) | yoxlanmalı | yoxlanmalı |
| A26 | «Bu gün» hər bağın öz saat qurşağına görədir; norma və doza faizləri bağ-bağdır (`farm_settings`) (§30) | `cfgNormPct`, `cfgDozaPct` qlobaldır [Ehtimal] | fərq — sahib qərarı |
| A27 | Nağd satışda müştəri ixtiyaridir (§30) | yoxlanmalı | yoxlanmalı |
| A28 | Alacağın yaşı qeydin öz tarixindən hesablanır; `due_date` ayrıca «gecikib N gün» çipi verir (§30) | yoxlanmalı | yoxlanmalı |
| A29 | Audit-də təşkilat səviyyəli sətirləri yalnız «Bütün bağlar» scope-u olan istifadəçi görür; PLATFORM sətirlərində müştəri yalnız «Platforma» yazısını görür (§30, §32) | prototipdə superadmin yoxdur | wiki qeydi |
| A30 | **Brend: Shoomla — qəti** (§39). Komanda 2 nəfərdir; ilk müştəri Şamaxıda ödənişsiz pilotdur. Məhsulda AI olacaq: aqronom köməkçisi, təbii dildə hesabat, qaimədən data çıxarma | bizim wiki-də «loqo 1c qoşulsunmu» hələ açıqdır; AI scope-dan kənar yazılıb | wiki yenilənməli |

## B. Backend-in kənar halları — prototipə götürülməyə dəyər (3.06-dan)

1. **İş növünün vahidi**, həmin növlə tamamlanmış iş varsa dəyişmir (`3.10.5-unit`). Səbəb: köhnə faktlar başqa vahidlə oxunardı, norma medianı pozulardı. Prototipdə bu qadağa yoxdur [Ehtimal].
2. **REI plan zamanı:** tamamlanmış çiləmədən sonra REI müddəti keçməmiş kvartala yeni iş planı yazılanda amber verilir. Prototip REI-ni yalnız Tamamla zamanı yoxlayır [Ehtimal]. Planda xəbərdarlıq daha faydalıdır, çünki briqadir adamları sahəyə göndərməzdən əvvəl görür.
3. **`phi_mode=block` yalnız ixrac kanalı üçün:** daxili satışda xəbərdarlıq, ixracda blok (owner 17.07). Prototipdə `phi_mode` yoxdur (yoxlandı). İxrac üçün MRL riski realdır.
4. **Tamamlanmış iş qeydinin ləğv yolu** hər iki tərəfdə açıqdır. Bu, Aqronom «tam forma» meyarları üçün də lazımdır, çünki «icra olunub» səhv iş qeydinə bağlana bilər.
5. **Yarışma halları:** eyni anda iki tamamlama, kassa kilidi. Prototipdə (bir brauzer) bu problem yoxdur, amma wiki-də R-№ kimi qeyd etmək lazımdır ki, backend öz həllini saxlasın.

## C. İradlar

1. **Ziddiyyətlər (A1, A5, A6, A26)** səhv deyil, sahibin iki ayrı söhbətdə verdiyi iki fərqli cavabdır. Bizim wiki kanon olacaqsa, hər birinə bir dəfə sahib qərarı lazımdır. Əks halda backend developer bizim wiki-ni götürəndə öz qərarını «sahib belə demişdi» deyə saxlayacaq. [Əminəm]
2. Backend sahibə suallarını bir-bir və variantlarla (a/b/c) verir. Bizim tərəfdə bəzi qaydalar sahibin bir cümləsindən çıxarılıb, variantsız. Backend-in üsulu daha etibarlıdır. Təklif: ziddiyyətləri eyni formatda (variant + default) soruşmaq.

## D. Təklif — növbəti addımlar

1. **4 ziddiyyət (A1, A5, A6, A26)** üçün sahibdən cavab almaq (forma ilə).
2. **«Yoxlanmalı» bəndlərini (14 ədəd)** real kliklə yoxlamaq: hansı prototipdə var, hansı yox. Bu, bir test sessiyasıdır.
3. Uyğun gələnləri prototipə əlavə etmək (A2, A7, A9, B1, B2, B3), qalanlarını wiki-də «prototip qaydası qalır» kimi qeyd etmək.
4. Davam: Hissə 2b — 3.07 materials, 3.08 finance, 3.09 accounts ↔ prototip (eyni üsulla).
