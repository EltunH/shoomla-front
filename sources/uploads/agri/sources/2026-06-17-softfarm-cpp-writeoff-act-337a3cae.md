---
title: "SoftFarm — Creating a CPP write-off act (акт списання ЗЗР) (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-cpp-writeoff-act]]"
tags: [competitor, reference-app, softfarm, write-off, act, primary-document, inventory, cpp, audit]
---

# SoftFarm — CPP write-off act (акт списання ЗЗР)

> TL;DR: The concrete primary-document flow behind SoftFarm's Work Execution module: a **CPP write-off act** records **actual** pesticide consumption against a tech map, with a **header + line items**, auto physical-weight & sum, an **approve → lock → download** lifecycle, and 1 UAH billed per generated act. The document feeds **accounting of production inventory (виробничі запаси)**. Only transcript facts.

> ⚠ Single tutorial video (Ukrainian ASR). Don't infer the full model.

## Purpose
- Create **primary documents** to print and hand to accounting; keep records of **labour, production inventory (виробничі запаси)** and other indicators.
- Each generated electronic document costs **1 UAH** (≤ paper-form cost). [SaaS billing — see [[sources/2026-06-17-softfarm-balance-topup-acts]].]

## Location
- Module **Виконання робіт (Work Execution)** → sidebar **Акт списання ЗЗР (CPP write-off act)** → **Add**.

## Act header (шапка)
| Field | Example | Notes |
|---|---|---|
| Act number | 3 | |
| Document date | — | **auto** |
| Application start | 25 May | |
| Application end | 26 May | |
| Technological map | 13 | dropdown → source document |
| Culture | — | **auto** from tech map |
| Application method | "CPP for main treatment, continuous method, applied on lands" | |
| Quantity applied | 60 L | |
| Created date | — | **auto** |
| Author | — | **auto** |
| Status | **not approved** | |
| Payment | **not paid** | |
| Action | approve → enables download | |

Save → header formed.

## Act line items
Open header (folder/open icon) → **Add** line:
| Field | Example | Notes |
|---|---|---|
| Line number | 1 | |
| Preparation/product name | — | **auto** from tech map |
| Field | dropdown | |
| Plot (ділянка) | dropdown | |
| Cost period | main | |
| Date | 25 May | |
| Active substance % | 5% | |
| Application rate | 0.03 t/ha | |
| Unit | t/ha | |
| Price per unit | 670 UAH | |
| Area | 199 ha | |
| Physical weight | — | **auto** (rate × area) |
| Sum | — | **auto** |

Save → **1 UAH deducted from balance**.

## Lifecycle to download
Return to documents → **approve (затвердити)** the act → **Download** link → electronic document for **accounting of production inventory**.

## Relation to agri (comparison, not a decision)
- This is the concrete **source document** for an input consumption / **inventory write-off** — confirms [[sources/2026-06-17-softfarm-balance-topup-acts]]. Header (tech map, dates, method, total) + line items (per field/plot, rate × area → physical weight → sum).
- **Inputs are inventory too**: "виробничі запаси" = production stores (seed/CPP/fertilizer). agri's [[concepts/stock-and-intake]] is product-output-centric; a write-off act implies agri also needs **input/material inventory** with `WASTE`/`LOSS`/consumption movements (the enum already has `WASTE`, `LOSS`).
- **Document lifecycle** = agri's [[concepts/financial-record-model]]: status (not-approved → approved), auto author/date (audit), approve locks + enables export, document ties to a **source (tech map)** (`sourceModule`+`sourceEntityId`).
- ⚠ Note: "physical weight = rate × area" with rate in **t/ha** and area in ha → tonnes; agri must pick weight units carefully (~~open weight-type contradiction~~ → həll: `gram` integer, K-04; [[concepts/stock-and-intake]]).
- Same pattern would apply to **fertilizer write-off act** and **field inspection act** (named in [[sources/2026-06-17-softfarm-balance-topup-acts]]).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/stock-and-intake]]
- [[concepts/operation-log]]
- [[concepts/financial-record-model]]
- [[sources/2026-06-17-softfarm-balance-topup-acts]]
- [[sources/2026-06-17-softfarm-tech-map-operations]]
