---
title: "Söhbət — vault bootstrap (2026-05-18 ~06:35 UTC)"
type: source
status: active
created: 2026-05-19
updated: 2026-05-19
source_date: 2026-05-18
source_kind: chat-transcript
raw: "[[raw/transcripts/2026-05-18-session-f5713cfb]]"
session_id: f5713cfb-6838-44fc-9269-979157b5b440
tags: [process, vault, llm-wiki, bootstrap]
---

# Söhbət — vault bootstrap

> agri layihəsinin ilk sessiyası. İstifadəçi `llm-wiki` desen sənədini paylaşdı, Obsidian vault qurmağı istədi. Domain "agriculture" təsbit edildi. Pushback prinsipi qəbul olundu.

## Mənbə

- Raw transcript: [[raw/transcripts/2026-05-18-session-f5713cfb]]
- Session ID: `f5713cfb-6838-44fc-9269-979157b5b440`
- Tarix: 2026-05-18 (06:35 – 09:57 UTC)
- Yer: `~/.claude/projects/-home-patriot-Documents-Projects-agri/f5713cfb-6838-44fc-9269-979157b5b440.jsonl`

## Müzakirə olunan əsas məsələlər

### 1. llm-wiki desen paylaşıldı
İstifadəçi tam mətn paylaşdı (https://github.com/.../llm-wiki konsepti). Əsas fərq RAG-dan: LLM hər sorğuda bilgini yenidən kəşf etmir, **persistent wiki** inşa edir.

Üç qat: **raw sources** (toxunulmaz), **wiki** (LLM-in özünün yazdığı), **schema** (CLAUDE.md/AGENTS.md).

Üç əməliyyat: **INGEST**, **QUERY**, **LINT**.

İki xüsusi fayl: **index.md** (content-oriented kataloq) və **log.md** (chronological).

### 2. Vault qurulması
`~/Documents/Obsidian/agri/` üzərində quruldu:
- `CLAUDE.md` (anayasa/şema)
- `index.md` (kataloq)
- `log.md` (chronological)
- `raw/{articles,papers,transcripts,assets}/`
- `sources/`, `entities/`, `concepts/`, `decisions/`, `syntheses/`, `archive/`

### 3. Domain təsbiti
İstifadəçi: domain = **kənd təsərrüfatı (agriculture)**. Bütün mənbə növləri (web, PDF, transcript, şəkil/sxem) istifadə olunacaq.

CLAUDE.md §1 agriculture üçün özelləşdirildi (alt-qrupları: `entities/{crops,regions,inputs,people,orgs}`, `concepts/{practices,diseases,metrics,policy}`).

### 4. Claude Code memory pointer
`~/.claude/projects/-home-patriot-Documents-Projects-agri/memory/`-də:
- `MEMORY.md` (index)
- `agri_vault.md` (vault-a pointer)

### 5. Pushback prinsipi qəbul olundu
İstifadəçi: *"her zaman yadinda saxla: men deyenle her zaman razilasma. arasdir faktlarla cavab ver. sehv ediremre sehv etdiyimi yaz. duzgun hal necedirse onu islet her zaman. referans gostererek esaslandir."*

Qeyd edilən memory faylı: `feedback_pushback_and_evidence.md`.

Bax: [[decisions/0000-vault-bootstrap]]

## Sessiyanın faktiki çıxışları

- 5 sənəd: CLAUDE.md, index.md, log.md (vault), agri_vault.md, MEMORY.md (Claude memory)
- 1 qərar: domain = agriculture
- 1 davranış qaydası: pushback + evidence
