# QA-SEZON — yekun hesabat (21.10.2026)

Tam sezon simulyasiyası M1–M8 bitdi. Bütün iş JS-skriptlə, ayrıca QA-SEZON bağında aparıldı; real dataya toxunulmadı. QA ərzində kodda düzəliş yalnız sahib təsdiqi ilə edilib (QS-033, QS-053, QS-057). Qalan tapıntılar düzəliş mərhələsinə qalır.

Ətraflı: `hesabat/QA-SEZON - gediş.md` (addımlar, ID-lər) · `hesabat/QA-SEZON - tapıntılar.md` (QS-001…065).

## 1. Həcm
- 2 bağ (QA-SEZON, QA-SEZON-2) · 40 kvartal / 3 250 cərgə · 6 məhsul.
- 56 sahə işi qeydi · 184 maliyyə qeydi · alış, transfer, yanacaq, baxım, tara, yığım, lot, satış (daxili + ixrac), sezon bağlanışı, dövr kilidi.
- 5 rol: Sahib, Mühasib, Aqronom, Operator, Baxış.

## 2. Tapıntılar — xülasə
65 başlıq (bəziləri birləşdirilib): **açıq 61 · bağlı 4**.
- **Yüksək — 2:** QS-037 (işə görə ödənişdə defolt vahid «ağac» → haqq 15 200 ₼ şişdi) · QS-066 (kvartal materialları başqa bağın eyni adlı kvartalından qarışır — sahib skrinşotu ilə tapıldı).
- **Orta — 24**, üç qrupa bölünür:
  - **Pul / hesab:** QS-023, QS-025, QS-027, QS-029, QS-040, QS-045, QS-049, QS-054, QS-056, QS-060, QS-061.
  - **Data keyfiyyəti / forma:** QS-001, QS-002, QS-006, QS-018, QS-020, QS-031, QS-039, QS-047, QS-052.
  - **Miqyas (DOM > 1 500):** QS-014, QS-034, QS-062, QS-064.
- **Aşağı — ~23:** mətn, səssiz rədd (izahsız qeyri-aktiv düymə), onluq vergül/nöqtə ardıcıllığı, audit detalları.
- **Sahib sualı — 15:** QS-004, 005, 008, 010, 011, 017, 020, 022, 028, 029, 031, 038, 042, 063, 065. QS-065 QS-022-nin rol turunda təsdiqidir — birlikdə qərar verilə bilər.
- **Bağlı:** QS-012 (yanlış tapıntı) · QS-033 · QS-053 (yüksək — ikiqat tamamlama) · QS-057.

**Prioritet təklifi** [Ehtimal]: 1) QS-037 (pul, səssiz şişmə) + QS-066 (bağlararası data qarışması) → 2) QS-040, QS-045, QS-049 (pul UI-də səhv defolt) → 3) QS-054/056/060 (yığım–lot–satış zənciri) → 4) miqyas qrupu bir paketdə (eyni həll: «ilk N + daha çox»). Səbəb: birinci qrup pulu xəbərsiz dəyişir; miqyas hələ yavaşlıq yaratmır (aşağıda).

## 3. Rol və təhlükəsizlik (M7)
View-qapısı, pul maskası, «baxır» yazı bloku və bağ əhatəsi 4 rolda keçdi. Baxış rolunda satış, ödəniş və birbaşa yazı cəhdləri bloklandı; hər rədd auditə düşür. Açıq: QS-065 / QS-022 (Mühasib Maliyyədə yalnız baxır).

## 4. Performans (M8, Sahib, masaüstü 1586 px, QA-SEZON aktiv)
Klik = setState → iki kadr (render + paint). rv = renderVals.

| Ekran | DOM | Klik | rv |
|---|---|---|---|
| İdarə paneli | 576 | 78 ms | 24 ms |
| Bağlar & Torpaq | **1 584** | 164 ms | 27 ms |
| Əkmələr | 990 | 124 ms | 27 ms |
| Sahə işləri | 506 | 79 ms | 23 ms |
| Materiallar & Anbar | 960 | 121 ms | 24 ms |
| Maliyyə · Gəlir | 864 | 112 ms | 28 ms |
| Maliyyə · Məsrəf | **1 718** | 147 ms | 26 ms |
| Maliyyə · Kassa | 866 | 90 ms | — |
| Maliyyə · Maya | **1 759** | 174 ms | 25 ms |
| Maliyyə · Göndərmə | 551 | 74 ms | 22 ms |
| Aqronom | 435 | 60 ms | 24 ms |
| Göllər | 361 | 63 ms | 26 ms |
| Texnika | 441 | 61 ms | 25 ms |
| Reyestr | 513 | 111 ms | 28 ms |
| Xəbərdarlıqlar | 1 323 | 107 ms | 24 ms |
| Audit | 1 463 | 129 ms | 30 ms |
| Bağlar · «Bütün bağlar» | **2 027** | 203 ms | 38 ms |
| Məsrəf · «Bütün bağlar» | **2 064** | 183 ms | 47 ms |

Hərəkətlər: «Yeni məsrəf» drawer 135 ms (DOM 1 850) · «Yeni əməliyyat» 108 ms · kvartal səhifəsi 189 ms (1 197) · bağ → «Bütün bağlar» 124 ms.

**Yaddaş:** `agriUserData.v1` 536 758 bayt · localStorage cəmi 565 675 (~0,55 MB, brauzer limiti ~5 MB-ın ~11%-i) · audit 1 795 sətir · JS heap 52 MB · JS-ERR 0.

**Qiymətləndirmə:**
- [Əminəm] Heç bir klik 210 ms-i keçmir, renderVals ≤ 47 ms. Bu həcmdə istifadəçi yavaşlıq hiss etməməlidir.
- [Əminəm] 6 ekran/rejim 21.09 hədəfini (~1 500 DOM) keçir. Ən ağırı «Bütün bağlar» rejimidir (+30% DOM). DOM kvartal və qeyd sayı ilə xətti artır (QS-034: ~+28 element/kvartal).
- [Ehtimal] Real təsərrüfatda 2–3 il datası və 3+ bağ olanda bu ekranlar 3 000+ DOM-a çatar; 21.09 hadisəsindəki 8 887 səviyyəsinə hələ uzaqdır. Həll miqyas qrupundadır.
- Mobil (390px) M1–M7 turlarında daşma 0, <44px hədəf 0.

## 5. Yoxlanmayanlar
- Real cihazda (zəif telefon) ölçü yoxdur — rəqəmlər masaüstü brauzerdəndir.
- Çox istifadəçinin eyni anda işi (backend mərhələsi).
- Göllər və Aqronom bölmələrinin «tam forma» meyarları hələ razılaşdırılmayıb (layihənin tamamlanma şərti) — QA cari versiyanı yoxladı.

## 6. Test datası
QA-SEZON və QA-SEZON-2 bağları, QA-S istifadəçiləri, materiallar və bütün qeydlər yaddaşda qalır. Sahib «sil» deyəndə real dataya toxunmadan silinir. Siyahı gediş faylındadır.
