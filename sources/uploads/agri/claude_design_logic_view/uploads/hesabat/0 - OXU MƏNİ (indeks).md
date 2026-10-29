---
type: indeks
updated: 2026-08-14
tags: [n8, indeks, agromanager]
---
# 0 — OXU MƏNİ · bu qovluqda nə var

Bu qovluq **N8 (satışsız saxlama lotu) + close/lock + N9 (ixrac təyinatı)** işinin tam sənəd paketidir.
Tarix: **2026-08-14**. Mənbə: Agromanager demo çıxarışı + istifadəçi qərar raundları.

## Oxu sırası

| # | Fayl | Nədir | Kimə |
|---|---|---|---|
| 1 | **`N8 Saxlama lotu dizayn - 2026-08-14.md`** | Bizim həllin speci — varlıq, qaydalar (R-40…R-45), axınlar, UI, icra sırası | **KOD YAZACAQ ADAMA — əsas sənəd budur** |
| 2 | `Backend Handoff (surət 14.08).md` | Mövcud sistemin TAM məntiq paketi — data modeli + **R-01…R-39** + axınlar + API eskizi | Kod yazana — spec bu qaydalara söykənir |
| 3 | `Agromanager çıxarış — nəticələr.md` | Rəqibin canlı çıxarışı — 13 sual üzrə (A1–A5 · B6–B8 · C9–C10 · D11–D13) ekran-ekran cavablar | «Niyə belə qərar verildi» lazım olana |
| 4 | `Agromanager rəqib analizi - 2026-08-12.md` | Əvvəlki analiz — sayt (5 modul) + 5 video-transkript, sahib qərarları A1–A4 | Rəqibin ümumi mənzərəsi |
| 5 | `agromanager-screens/` | 14 ekran görüntüsü, adları sual kodları ilə (A1-…, B6-…) | Sənəddəki iddiaların sübutu |

Tələsirsənsə: **№1-i oxu**, qaydalar üçün №2-yə bax. №3 və №4 arxa plandır.

> ⚠ **№2 SURƏTDİR** (14.08 vəziyyəti). Kanonik nüsxə layihə wiki-sindədir (`wiki/Backend Handoff.md`) — sonrakı dəyişikliklər ora yazılır, bu surətə yox.

## Ekran görüntüləri — hansı sualın sübutudur

| Fayl | Nəyi göstərir |
|---|---|
| `A1-01-harvest-create-step1` | Yığım qeydi forması, 1-ci addım (meyvə məlumatları) |
| `A1-02-sortinglot-create` | Lot yaratma forması (sahib/paker/giriş filtrləri) |
| `A1-03-sortinglot-details-SOL2026-0001` | Lot kartı — kod formatı `SOL/2026/0001` |
| `A1-04-harvest-codes-inactive` | 10 kod, hamısı «Qeyri-aktiv» — çap ≠ mövcudluq |
| `A1-05-activate-how-many-dialog` | **«Neçəsini aktivləşdirmək istərdiniz?»** dialoqu |
| `A2-01-coldstore-intake-grid` | Soyuducuya giriş — xana şəbəkəsi (A–D × 1–4) |
| `A3-01-coolingorder-create` | **Soyuducu sifarişi** — xərc növləri + bölgü açarı + dövr (Gün/Həftə/Ay) |
| `A5-01-orders-analyse` | Analiz ekranı — sütun konstruktoru (Qiymət/KG daxil) |
| `B6-01-settings-delivery-completion` | Tənzimləmələr — «Tamamlanma mərhələsi» açarı (Bəli/Xeyr) |
| `B6-02-lot-status-busy-after-import` | Lot statusu idxaldan sonra: **Gözləmək → Məşğul** |
| `B6-03-closelot-403-forbidden` | **`CloseLot` → 403** — bağlama ayrıca səlahiyyətdir |
| `B8-01-delivery-invoice-status` | Sifariş statusu + Faktura statusu — iki müstəqil ox |
| `C9-01-export-note-details` | İxrac qəbzi — «Çatdırılma yeri» + CMR düyməsi |
| `D12-01-coldstore-overview` | Soyuducu icmalı — tutum və doluluq |

---

# QƏRARLARIN TAM SİYAHISI (bu qovluq üçün müstəqil surət)

> Kanonik nüsxə layihə wiki-sindədir (`wiki/Decisions.md`, 2026-08-14 bloku). Qovluq tək götürüləndə itməsin deyə burada təkrarlanır.

## A. 4 memarlıq qərarı (istifadəçi raundu 1)

**1. Lot = AYRICA VARLIQ («saxlama lotu»).**
Zəncir: `yığım → LOT → [xərclər] → satış(lar)`; satış lota İSTİNAD edir.
*Səbəb:* N5-in `gsLinks→saleId` modeli xərci SATIŞA bağlayır — satış yoxdursa yapışacaq yer yoxdur. N8-in kök problemi məhz bu idi.

**2. HƏR GÖNDƏRİŞ = AYRICA LOT — mal QARIŞMIR.**
01.08 → Lot-1 (5 t), 15.08 → Lot-2 (3 t) ayrı qalır; hər lotun öz tarixi, yaşı, xərc hovuzu. Satışda lot siyahıdan seçilir; bir satış iki lotdan götürürsə hər lota **çəki payı** düşür.
*Rədd edilənlər:* tək-lot + FIFO (görünməz məntiq); «hamısı qarışır» (nə vaxt nə qədər gəldiyi itir).

**3. XƏRC LOTA ƏL İLƏ BAĞLANIR** (Məsrəf qeydində «lota bağla»; aylıq soyuducu haqqı = ayda bir qeyd).
*Rədd:* dövri avto-hesablama — tarif kataloqu + dövr mühərriki MVP-dən kənar; yoxlanmamış avto-qeydlər mayaya girər.
*Qeyd:* «avto xərc ödənilmiş görünər» narahatlığı əsassız idi (ödəniş statusu ayrıca sahədir) — qərar yuxarıdakı səbəblərə görə saxlanıldı.

**4. LOTU YALNIZ SAHİB BAĞLAYA BİLƏR** («yekunlaşdır» = bundan sonra xərc yazıla bilməz).
Operator/Mühasib görür, basa bilmir; server tərəfdə də rədd. Agromanager-də də ayrıca səlahiyyətdir — bizə **403** verdi.

## B. 5 detal qərarı (istifadəçi raundu 2)

| # | Qərar |
|---|---|
| 1 | Lot **qalıqla bağlana bilər** — qalıq **avto-ZİYAN** yazılır (maya hovuzuna girmir, kassaya toxunmur) |
| 2 | Lot **soyuducuya bağlı deyil** — «yığıldı, hələ sahədədir» də lotdur |
| 3 | **ÇOX-SORTLU LOT** — bir göndərişdə bir neçə sort (`lines[{sort,qty}]`). *İlkin «bir lot = bir sort» təklifi geri çəkildi* |
| 4 | Xəbərdarlıq həddi **hər lotun öz `warnDays` sahəsi** — lot açılanda yazılır; `cfgLotDays` yalnız default verir |
| 5 | Qalıq 0-da **avto-bağlama YOX** — yalnız siqnal; bağlama şüurlu addım |

### 3-cü bənd barədə (niyə fikir dəyişdi)
İlkin təklif «bir lot = bir sort» idi, əsas «maya bölgüsü mürəkkəbləşir». Yoxlanışda səhv çıxdı:
- Lazım olan qaydalar **onsuz da mövcuddur** — R-09 (yığım faktı = sort sətirlərinin cəmi) və R-07 (ortaq xərc sortlara çəki payı ilə). Çox-sortluluq yeni anlayış yox, mövcud qaydanın bir səviyyə aşağı tətbiqidir.
- **Tək-sortlu lot app-ın öz dilinə zidd olardı** — sistemdə sort həmişə seqment səviyyəsində həll olunur, maya kvartal-sort kəsimindədir.
- Fiziki reallıq: **bir maşın = bir sənəd**; 10 tonu 4 sənədə bölmək kağız-dəftər prinsipinə ziddir.
**Qəbul edilmiş qiymət:** qalıq `lot × sort` səviyyəsində izlənir; maya bölgüsü iki pilləli olur (lotlar arası → lot içində sortlar arası).

## C. Model uyğunsuzluğu — Agromanager KOPYALANMAMALIDIR

Agromanager **xidmət SATAN** tərəfin sistemidir: «Soyutma», «Başlanğıc müavinəti» onların **GƏLİR** sətirləridir (yetişdiricidən saxlama haqqı alırlar).
Bizim sahib həmin xidmətin **MÜŞTƏRİSİDİR**: Qubaya ödəyir, xərc onun **MAYASINA** girməlidir.
→ Onların **bölgü məntiqi** (dövr × istinad × qruplaşdırma) götürülür, **sənəd modeli** yox. İstiqamət tərsdir.

---

# BU QOVLUQDA OLMAYAN (bilməli olduğun)

**Agromanager-dən götürdüyümüz HƏR ŞEY bu qovluqdadır** — çıxarış, əvvəlki rəqib analizi və 14 ekran. Kənarda qalanlar bizim öz sənədlərimizdir:

1. **Bir neçə `[[...]]` wiki-linki hələ də sənədlərin içindədir** — `[[Decisions]]` (qərar jurnalı), `[[Backlog]]` (görüləsi işlər), `[[Cost Price]]` (maya konsepti) və Backend Handoff surətindəki digərləri. Bunlar layihə wiki-sinin səhifələridir. **Qərar jurnalının N8-ə aid hissəsi yuxarıda tam surət kimi var** — yəni linkləri açmadan da bu iş anlaşılır.
2. **Prototipin özü** — `agri FMS.dc.html` (layihə kökündə). Spec ona kod yazmaq üçündür; kod yazılacaqsa fayl da lazımdır.
3. **Reqressiya checklist-i** (`wiki/Regression Checklist.md`) — spec-in 8-ci icra addımı ona yeni yoxlamalar əlavə etməyi tələb edir.
4. **Agromanager-də açıq qalan 2 texniki sual** (çıxarış sənədinin sonunda yazılıb): lot statusu 3+ (403 icazə lazımdır) və soyuducu sifarişinin real rəqəmləri (tenant-da tarif kataloqu boşdur). **Bunlar bizim dizaynı bloklamır** — hər ikisi rədd etdiyimiz yola aiddir.

# TESTDƏ YARADILAN QEYDLƏR (Agromanager demo tenant-ında qalıb)

Hamısı «AZ-» prefikslidir, silinməyib: süjet `AZ-Test Bag` · becərmə `AZ Alma 1` · yığım qeydi `INV/2026/0001` (10 kod, 8 aktiv) · lot `SOL/2026/0001` · giriş qəbzi `AZ-N8-IN-1` · ixrac qəbzi `AZ-N9-EXPORT-1` · soyuducu `AZ Quba Soyuducu`.
Lazım olmasa təmizlənə bilər.
