---
vault: agri
created: 2026-05-18
purpose: "Bu vault `agri` layihəsi üçün kalıcı bilgi arşividir. LLM-wiki desenini izləyir (~/.claude/skills/llm-wiki/SKILL.md)."
---

# agri vault — şema (anayasa)

Bu fayl `agri` Obsidian vault-unun **anayasasıdır**. Hər yeni Claude Code sessiyasında bu fayl oxunur və burada təsvir edilən qaydalara əməl olunur.

> **Mənbə deseni**: `~/.claude/skills/llm-wiki/SKILL.md`
> **Layihə kökü**: `/home/patriot/Documents/Projects/agri/`
> **Vault kökü**: `/home/patriot/Documents/Obsidian/agri/`

---

## 1. Amaç

Bu vault **kənd təsərrüfatı** (agriculture) sahəsində bilgi yığır. Mənbə növləri: web məqalələr, PDF/akademik papers, söhbət və iclas transkriptləri, şəkil/sxem/diagram.

Vault aşağıdakı tipli sualları cavablamaq üçündür:
- Hansı bitki/torpaq/iqlim/texnologiya nə kimi nəticə verir? (kross-mənbə sintez)
- Müəyyən bir məhsul, ferma, region, alət haqqında nə bilirik? (entity səhifələri)
- Hansı agronomik qərar hansı səbəbə əsaslanıb? (decisions)
- Mənbələr arasında hansı çəlişkilər var? (lint output)

**Tipik varlıq kateqoriyaları** (`entities/` altında alt-qruplar):
- `entities/crops/` — bitkilər (buğda, pambıq, üzüm, ...)
- `entities/regions/` — bölgələr, torpaq tipləri, mikro-iqlimlər
- `entities/inputs/` — gübrə, pestisid, toxum, alət, texnika
- `entities/people/` — agronomlar, fermerlər, tədqiqatçılar
- `entities/orgs/` — şirkətlər, kooperativlər, dövlət qurumları

**Tipik kavram kateqoriyaları** (`concepts/` altında):
- `concepts/practices/` — əkin texnikaları, suvarma rejimləri, rotasiya
- `concepts/diseases/` — xəstəliklər, zərərvericilər, simptomlar
- `concepts/metrics/` — verim, NDVI, torpaq parametrləri, iqlim göstəriciləri
- `concepts/policy/` — qaydalar, subsidiyalar, sertifikatlar

> Alt-qovluqlar **lazım olduqca** yaradılır — boş `entities/crops/` qovluğu qabaqcadan açma. İlk müvafiq səhifə yazılanda yaradılır.

---

## 2. Klasör quruluşu

```
agri/
├── CLAUDE.md           # bu fayl — şema / anayasa
├── index.md            # bütün səhifələrin kataloqu (hər ingest-də güncəllənir)
├── log.md              # zaman damğalı olay qeydi (append-only)
│
├── raw/                # ❌ DOKUNULMAZ — yalnız istifadəçi əlavə edir
│   ├── articles/       # web-clipper və ya manual məqalələr (markdown)
│   ├── papers/         # PDF-lər, akademik məqalələr
│   ├── transcripts/    # söhbət/podcast/iclas transkriptləri
│   └── assets/         # şəkillər, sxemlər, binary qoşmalar
│
├── sources/            # hər raw kaynak üçün bir özet səhifəsi
├── entities/           # konkret varlıqlar (insanlar, məhsullar, yerlər, təşkilatlar)
├── concepts/           # mücərrəd kavramlar, terminlər, fikirlər
├── decisions/          # qərarlar və əsaslandırmaları (ADR tərzində)
├── syntheses/          # üst səviyyə sentez səhifələri (çoxlu səhifəni birləşdirir)
└── archive/            # silinmir — köhnəlmiş səhifələr buraya köçürülür
```

---

## 3. Səhifə formatı

Hər wiki səhifəsi YAML frontmatter ilə başlayır:

```markdown
---
title: Səhifə Adı
type: source | entity | concept | decision | synthesis
status: draft | active | stale | archived
created: 2026-05-18
updated: 2026-05-18
sources:
  - "[[sources/article-slug]]"
tags: [tag1, tag2]
---

# Səhifə Adı

> Tək cümlədə nə olduğu (TL;DR).

## ...
```

**Konvansiyalar**:
- Fayl adı: `kebab-case.md` (məsələn: `data-pipeline.md`).
- Wikilink: `[[entities/şirkət-adı]]` — yolu daxil et ki Obsidian-da unikal olsun.
- Hər iddianın yanında qaynaq referansı: `... ([[sources/foo]])`.
- Sitat: `> ... ([[sources/foo]])` formatında.

---

## 4. Adlandırma qaydaları

- **Bütün fayl adları**: `kebab-case.md` (Türk/Azərbaycan hərfləri ASCII-yə çevrilir: `ç→c, ş→s, ğ→g, ı→i, ö→o, ü→u, ə→e`).
- **Varlıq kanonikləşdirməsi**: Eyni varlıq fərqli adlarla görünərsə (məs. "GPT-4" vs "gpt4"), kanonik ad seçilir, digərləri redirect ilə işarələnir:
  ```markdown
  ---
  redirect: [[entities/gpt-4]]
  ---
  Bu səhifə [[entities/gpt-4]]-ə yönləndirilir.
  ```
- **Mənbə fayl adı**: `YYYY-MM-DD-qisa-baslik.md` (məs. `2026-05-18-llm-wiki-pattern.md`).

---

## 5. INGEST iş axını

İstifadəçi `raw/` qovluğuna yeni kaynak qoyub "ingest et" dedikdə:

1. **Oxu**: Kaynakı tam oxu (lazımdırsa `pages:` parametri ilə hissə-hissə).
2. **Müzakirə**: Açar çıxarımları istifadəçi ilə qısaca müzakirə et (1-3 cümlə).
3. **sources/ səhifəsi yaz**:
   - Frontmatter: `type: source, sources: [[../raw/articles/foo.md]]`.
   - TL;DR + əsas iddialar + sitatlar.
4. **index.md-i güncəllə**: Yeni sourcs/ səhifəsini "Sources" bölməsinə əlavə et.
5. **Çapraz-güncəlləmə**: Mətndə adı keçən hər varlıq/kavram üçün:
   - Mövcuddursa → həmin səhifəyə yeni iddia əlavə et + `sources:` siyahısına əlavə et.
   - Yoxdursa → yeni `entities/` və ya `concepts/` səhifəsi yarat.
6. **Çəlişki yoxla**: Yeni kaynak köhnə iddialarla ziddiyyət təşkil edirsə, hər iki səhifəyə `> ⚠ Çəlişki: ...` qeydi əlavə et.
7. **log.md-ə yaz**: `## [YYYY-MM-DD] ingest | <başlıq> → <toxunulan səhifə sayı> səhifə`.

---

## 6. QUERY iş axını

İstifadəçi sual verdikdə:

1. Əvvəlcə `index.md`-i oxu.
2. Müvafiq səhifələri tap və oxu (sadəcə başlıq deyil, məzmun).
3. Sintez et — cavab forması suala uyğun olsun (cümlə, cədvəl, slayd, qrafik).
4. Hər iddianı `[[sources/foo]]` ilə qaynaqlandır.
5. **Filed-back qaydası**: Cavab dəyərlidirsə (yeni müqayisə, kəşf, sintez), onu `syntheses/` və ya uyğun qovluğa **ayrı atomik səhifə** olaraq yaz. Tək bir "sessiya özeti" deyil — hər biri bir fikir.
6. log.md-ə yaz: `## [YYYY-MM-DD] query | "<sual>" → filed: <yol>`.

---

## 7. LINT iş axını

İstifadəçi "lint et" dediyində:

1. **Çəlişki taraması**: Bütün səhifələri oxu, eyni varlıq haqqında ziddiyyətli iddialar tap.
2. **Stale yoxlanışı**: `status: stale` olan səhifələr və ya 3 aydan köhnə `active` səhifələr.
3. **Orphan**: Heç bir səhifədən link almayan səhifələr (`grep -l "\[\[$page\]\]" *.md` ilə).
4. **Eksik səhifələr**: Wikilink-dən bəhs edilən amma mövcud olmayan səhifələr.
5. **Tək-yönlü çapraz-referanslar**: A → B link var amma B → A yox.
6. **Bilgi boşluqları**: LLM web search ilə doldurula biləcək açıq suallar siyahısı.

Hesabatı `syntheses/lint-YYYY-MM-DD.md` faylına yaz, log.md-ə qeyd əlavə et.

---

## 8. Yasaqlar

| ❌ Asla | Əvəzinə |
|---|---|
| `raw/` qovluğunda dəyişiklik et | Yalnız oxu. Yeni şey istifadəçi əlavə edir. |
| Qaynaqsız iddia yarat | "Mənbə yoxdur" qeydi əlavə et və ya web search istə. |
| Çəlişən səhifələrdən birini sil | Hər iki tərəfdə `⚠ Çəlişki` qeydi at, decisions/-da çöz. |
| Səhifəni sil | `archive/` qovluğuna köçür, index-i güncəllə. |
| index.md-ə əlavə etmədən səhifə yarat | Yeni səhifə = index güncəlləməsi. Atomik əməliyyat. |
| Mövcud linki yoxlamadan yeni link yarat | Önce `entities/` və `concepts/`-i tara, kanonik adı tap. |

---

## 9. Şemanın təkamülü

Bu fayl daşlanmış deyil. Hər hansı qayda işləmirsə:

1. Bu faylı redaktə et (bu səbəbi `decisions/` altında ADR olaraq yaz).
2. Mövcud səhifələri yeni qaydaya **lazım olduqca** uyğunlaşdır (toplu refactor məcburi deyil).
3. log.md-ə dəyişikliyi qeydiyyata al: `## [YYYY-MM-DD] schema | <dəyişiklik>`.

---

## 10. Texniki qeydlər

- **Vault git repo deyil** (hələ). İstifadəçi istəsə `git init` edilə bilər.
- **Obsidian config**: `.obsidian/` qovluğu istifadəçinindir, toxunulmur.
- **Layihə kodu ilə əlaqə**: Bu vault `/home/patriot/Documents/Projects/agri/` layihəsinə xidmət edir. Kod sənədləri orada qalır, ancaq yüksək səviyyə bilgi/qərar burada toplanır.
- **Claude Code memory ilə fərq**: `/home/patriot/.claude/projects/.../memory/` Claude-un öz sessiya yaddaşıdır (qısa qeydlər, istifadəçi tərcihləri). Bu vault isə uzun-müddətli, strukturlu bilgi arşividir.
