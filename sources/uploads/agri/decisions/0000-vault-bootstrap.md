---
title: "ADR-0000 — Vault bootstrap: llm-wiki desen, domain = agriculture"
type: decision
status: active
created: 2026-05-19
updated: 2026-05-19
decided: 2026-05-18
sources:
  - "[[sources/2026-05-18-session-vault-bootstrap]]"
tags: [vault, llm-wiki, schema, agriculture]
---

# ADR-0000 — Vault bootstrap

> Tək cümlə: **agri layihəsi `~/Documents/Obsidian/agri/` altında `llm-wiki` desen ilə qurulur; domain = kənd təsərrüfatı.**

## Kontekst

İstifadəçi LLM-wiki konseptini paylaşdı (https://github.com/ — desen sənədi). Standart RAG-dan fərqli: LLM hər sorğuda bilgini yenidən kəşf etmir, **persistent wiki** inşa edir. Üç qat: raw / wiki / schema. Üç əməliyyat: INGEST / QUERY / LINT.

## Qərar

1. **Vault yeri**: `~/Documents/Obsidian/agri/`.
2. **Desen mənbəyi**: `~/.claude/skills/llm-wiki/SKILL.md`.
3. **Anayasa**: [[CLAUDE]] (vault root).
4. **Qovluqlar**: `raw/{articles,papers,transcripts,assets}/` (toxunulmaz), `sources/`, `entities/`, `concepts/`, `decisions/`, `syntheses/`, `archive/`.
5. **Naviqasiya**: [[index]] (content), [[log]] (chronological).
6. **Domain**: kənd təsərrüfatı (agriculture). Alt-qruplar (lazım olduqca): `entities/{crops,regions,inputs,people,orgs}`, `concepts/{practices,diseases,metrics,policy}`.
7. **Memory pointer**: `~/.claude/projects/-home-patriot-Documents-Projects-agri/memory/agri_vault.md`.
8. **Davranış**: pushback + evidence (`feedback_pushback_and_evidence.md` memory-də).

## Niyə

- llm-wiki desen LLM tokenları qənaət edir — hər sessiyada bilgi yenidən qurulmur, yığılmış wiki-dən oxunur.
- Obsidian məkanca bağımsızdır, sadə markdown — tool-lock yox.
- agri layihə kodundan ayrı vault — qərarlar/biliklər kod tarixinə qarışmır.

## Nəticələr

- Bütün yeni sessiya sənədləşmələri, qərarlar, kavramlar burada cəmlənir.
- Söhbət transkriptləri `raw/transcripts/`-də xammal kimi saxlanılır; sources/-də özetlənir.
- INGEST: yeni raw → sources özeti + entity/concept güncəlləməsi + index/log.
- QUERY: əvvəl index → uyğun səhifələr → cavab + citation.

## Mənbə

- [[sources/2026-05-18-session-vault-bootstrap]]
- Desen: `~/.claude/skills/llm-wiki/SKILL.md`
