---
title: Dövr kilidi (R-52)
type: concept
status: active
created: 2026-11-03
updated: 2026-11-03
sources:
  - "[[texniki-hesabat/03-modullar/3.16-cross-cutting]]"
  - "[[code-sessions/OWNER-QERARLAR-2]]"
tags: [r-52, lock, finance, audit]
---

# Dövr kilidi (R-52)

> Bağlanmış dövrün rəqəmlərini dondurur. Kilid tarixi və ondan əvvəlki günlərə pula, anbara və mayaya təsir edən yazı, ləğv və tarix dəyişikliyi qəbul olunmur.

- **Backend spec:** [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.10. **Kodda** — merge `f1f6e9a` (2026-10-12). Xəta: 423 `LOCKED` + `rule: R-52` (R52-D8).
- **Data:** `farm_settings.lock_date` — hər bağın öz kilidi + «hamısına eyni» ([[code-sessions/OWNER-QERARLAR-2]] §41). Kilidi qoyan və götürən yalnız Sahibdir (`PUT /v1/farm-settings/lock-date`, [[concepts/glossary]]).
- **Qorunanlar:** alış (MA-) və onun ləğvi, ziyan, sayım (server bu günü yazır), gec qiymət (`POST /v1/price-overrides`) — [[texniki-hesabat/03-modullar/3.07-materials]]. Kilidli tarixdəki **gözləyən** işin ləğvi icazəlidir (§41).
- **Dizayn fərqi:** Sahib kilidi başqasına həvalə edə bilər, həvalə alan yalnız irəli çəkir → [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] **Z-20**.
- Əlaqəli: [[texniki-hesabat/03-modullar/3.15-audit]].
