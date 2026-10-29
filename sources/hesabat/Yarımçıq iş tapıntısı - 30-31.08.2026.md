# Yarımçıq qalan sessiya — tapıntı hesabatı (30–31.08.2026)

**Tarix:** 21.09.2026 · **Metod:** kökdəki `agri FMS.dc.html` ↔ `mobil/agri-mobil.html` (29.08-də sinxronlanmış, 1 823 185 bayt — log 29.08·9 ilə birəbir) fərq analizi.
Mobil skelet logic-i **hərfi-hərfinə** JS-string kimi daşıyır, ona görə logic fərqi etibarlıdır (şablon fərqi etibarsızdır — kök fayl redaktorda yenidən serializasiya olunub, atribut dırnaqları fərqlənir).

**Nəticə (rəqəmlə):** 3 191 `const` identifikatorundan yalnız **1-i** mobil buildə yoxdur; logic-də cəmi **38 sətir** fərq; **yeni istifadəçi mətni 0** (923 görünən sətrin hamısı 29.08-də də var idi).

---

## A) BİTMİŞ, amma wiki-yə yazılmamış: Reyestr CSV İXRACI (30.08 planı, Backlog №1)

**Yer:** logic ~11601–11640 (`_regExGo`) + `exHdrOn` / `exHdrTitle` / `exHdrGo` (~13757–13759).

Kodda nə var:
- Toolbar «İxrac» düyməsi Reyestr-də **drawer açmır — birbaşa CSV yükləyir** (tab özü seçimdir); şərt: `impTabOn && impTab!=='fwj'`.
- 6 reyestr üçün sütun dəstləri **import şablonu ilə eyni** (round-trip: ixrac → Excel-də düzəlt → geri import):
  - müştəri/təchizatçı: Ad · Növ · Telefon · Ünvan · VÖEN · Qeyd
  - günəmuzd kateqoriyaları: Kateqoriya adı · Kişi ₼/gün · Qadın ₼/gün
  - materiallar: Ad · Vahid · Min qalıq · PHI (gün) · Doza norması · Doza vahidi
  - sortlar: Sort adı · Məhsul · Yetişmə · Saxlama
  - əməliyyat növləri: Ad · Vahid · Norma (adambaşı/gün — aktiv bağdan)
- Hər sətirdə əlavə **«Mənbə»** (baza / əlavə / əkmədən) + **«Status»** (aktiv / deaktiv) info-sütunları — import sinonimlərində yoxdur, ona görə geri-importda uyğunlaşdırmaya girmir.
- Baza tombstone-ları (`_regBaseDel`) süzülür; baza override-ları (`userRegPartyEdits`, `userRegSortEdits`) tətbiq olunur; sortlarda **kataloqda olmayan, yalnız əkmədə işlənən adlar** «əkmədən» mənbəsi ilə çıxır.
- Fayl adı `agri-reyestr-<tab>-<tarix>.csv`, UTF-8 BOM + `;`; audit sətri: `module:'Reyestr', action:'ixrac'`.
- **Balans qəsdən yoxdur** (kod şərhi): törəmə rəqəmdir, maliyyə ixracında var.

**Status:** kod tam görünür və bağlıdır. **Sınanmayıb** (test izi yoxdur), **mobil ×4-ə keçməyib**, **wiki-yə yazılmayıb**.

---

## B) YARIMÇIQ QALAN ƏSL İŞ: performans / donma araşdırması (debug qoşqusu kodda qalıb)

29.08-də olmayan, sonradan əlavə olunmuş 3 diaqnostika:

1. **RV-WATCHDOG** — `renderVals()` başında (sətir 6907): hər probe-da
   `localStorage.setItem('__rvLast', {son 3 mərhələ, mdC, vaxt})` yazılır və render **4000 ms-i keçsə `throw new Error('RV-WATCHDOG'…)`**.
2. **4 yeni ölçü nöqtəsi** — `__rvT('m-kvharv')` · `__rvT('m-kvblocks')` · `__rvT('m-ship')` (+1) — hamısı **maya/göndərmə hesab zəncirində** (29.08-də 17 probe var idi, indi 21).
3. **MDBUILD-LOOP sayğacı** — `_mdBuild` (sətir 10111): `window.__mdC` artır, **8000-i keçəndə `throw`**. Sayğac **heç yerdə sıfırlanmır** — render-dən render-ə yığılır.

**Oxunuşu:** son sessiyada **maya cədvəlinin (`_mdBuild` / maya izahatı) qurulmasında donma və ya sonsuz-döngə şübhəsi** araşdırılırdı; konsol oxunmadığı üçün localStorage-a «qara qutu» yazan qoşqu quruldu. Kök səbəb tapılmayıb — çünki nə düzəliş kodu, nə sənəd izi var. **[Ehtimal — yüksək əminliklə; alternativ oxunuş: qoşqu profilləşdirmə üçün qurulmuşdu və problem yox idi, sadəcə təmizlənməyib]**

### ⚠ Bunlar canlı risk daşıyır — təmizlənməlidir
- `__mdC` sıfırlanmadığı üçün **uzun sessiyada app ağ ekrana düşür** (8000 çağırış yığılan kimi `throw`). Maya tabı açıq işləyən sahib üçün real ssenaridir.
- 4 saniyəlik watchdog **istifadəçi tərəfində də işləyir** — zəif telefonda ləng render app-ı çökdürə bilər (xəta mesajı istifadəçi dilində deyil).
- `__rvT` hər çağırışda `JSON.stringify` + `localStorage.setItem` edir — render başına ~21 yazı. Bu, **ölçdüyü şeyi özü yavaşladır**.

---

## C) 30.08 planından nə edilməyib

| # | 30.08 planı | Vəziyyət |
|---|---|---|
| 1 | Reyestr 6 tabına CSV ixracı | ✅ kodda (yuxarıda A) — test/mobil/wiki yox |
| 2 | Anbar ilkin qalıq importu | ❌ kodda iz yoxdur |
| 3 | İxrac tab-presetlərinin canlı yoxlanışı + toolbar mobil görünüşü | ❌ |
| 4 | Sahib turu (toolbar + 7 nümunə CSV ilə) | ❌ |
| 5 | Qalan v1: Göllər · S2d · «hər reyestr bağ-bağ» · təmiz başlanğıc | ❌ |

Həmçinin edilməyib: **MOBİL ×4 rebuild** (4 fayl 29.08 vəziyyətindədir — desktop ≡ mobil pariteti pozulub), **Regression Checklist sətri**, **log.md / Backlog / Handoff qeydi**.

---

## D) Wiki-yə yazmaq üçün hazır mətnlər

### `log.md` — ən yuxarıya (29.08·10 girişindən ƏVVƏL)

```markdown
## [2026-08-30 · 1] feat | REYESTR İXRACI (Backlog 30.08 №1) — kod yazıldı, sessiya yarımçıq kəsildi
- **_regExGo:** Reyestr 6 import-tabında toolbar «İxrac» drawer açmadan BİRBAŞA CSV yükləyir (tab özü seçimdir; fwj xaric).
  Sütunlar = import şablonu ilə eyni → ROUND-TRIP (ixrac → Excel-də düzəlt → geri import) + «Mənbə» (baza/əlavə/əkmədən) və
  «Status» (aktiv/deaktiv) info-sütunları (import sinonimlərində yoxdur → uyğunlaşdırmaya girmir). Balans QƏSDƏN yoxdur — törəmə
  rəqəmdir, maliyyə ixracında var. Tombstone süzülür, baza override-ları tətbiq olunur, sortlarda «yalnız əkmədə işlənən ad»
  «əkmədən» mənbəsi ilə çıxır. Fayl: `agri-reyestr-<tab>-<tarix>.csv` (BOM + `;`), audit: Reyestr/ixrac.
- **QALIB (sessiya kəsildi):** canlı E2E test · mobil ×4 rebuild · Regression Checklist sətri · sahib turu.

## [2026-08-31 · 1] araşdırma | MAYA RENDER DONMASI — diaqnostika quruldu, kök səbəb TAPILMADI
- renderVals-a watchdog (>4000 ms → throw + `__rvLast` localStorage qara-qutusu) + maya zəncirinə 4 yeni ölçü nöqtəsi
  (`m-kvharv`, `m-kvblocks`, `m-ship`) + `_mdBuild`-ə çağırış sayğacı (`window.__mdC` > 8000 → throw).
- Nəticə yazılmayıb — sessiya yarımçıq kəsildi. ⚠ Qoşqu kodda QALIB və canlı risqdir: `__mdC` sıfırlanmır (uzun sessiyada
  ağ ekran), watchdog istifadəçidə də işləyir, hər probe localStorage-a yazır (ölçdüyünü yavaşladır).
- NÖVBƏTİ: ya kök səbəb tapılıb düzəlsin, ya qoşqu tam çıxarılsın — aralıq vəziyyət buraxılmamalıdır.
```

### `Backlog.md` — «SABAH — 2026-08-30 planı» bölməsinin yenilənməsi

```markdown
1. ◐ **İmport/İxrac boşluqları** — Reyestr 6 tabının CSV İXRACI 30.08-də KODLANDI (_regExGo, round-trip sütunlar);
   QALIR: canlı test · mobil ×4 · digər tabların import/ixrac siyahısı sahiblə.
2. ☐ Anbar ilkin qalıq importu — başlanmayıb.
...
6. ☐ ⚠ **TEXNİKİ BORC (31.08):** maya render diaqnostikası kodda qalıb (RV-WATCHDOG · MDBUILD-LOOP · __rvLast) —
   kök səbəb tapılmayıb. Qərar lazımdır: araşdırmanı tamamla, yoxsa qoşqunu çıxar.
```

---

## E) Tövsiyəm (sıra ilə)

1. **Əvvəl B-ni bağla, sonra A-nı.** Debug qoşqusu kodda qalarkən yeni iş görmək səhvdir — ağ ekran riski bütün testləri şübhəli edir. İki yol var: (a) donmanı təkrar yarat və kök səbəbi tap (maya tabında böyük data ilə), (b) qoşqunu çıxar və problem təkrarlananda geri qoy. **Mən (a)-nı məsləhət görürəm** — sayğacın 8000 həddi təsadüfi qoyulmayıb, deməli kimsə real olaraq çox sayda çağırış görüb.
2. Sonra Reyestr ixracını **E2E sına** (hər 6 tab → fayl → geri import), mobil ×4 rebuild et, wiki-ni yuxarıdakı mətnlərlə bağla.
3. Yalnız bundan sonra 30.08 planının 2-ci bəndinə (anbar ilkin qalığı) keç — və ondan da əvvəl «təmiz başlanğıc» qərarını ver.
