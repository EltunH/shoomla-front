---
title: Tara (qayıdan qablaşdırma)
type: concept
status: active
created: 2026-11-03
updated: 2026-11-08
sources:
  - "[[texniki-hesabat/03-modullar/3.07-materials]]"
  - "[[claude_design_logic_view/wiki/concepts/Tara]]"
tags: [tara, anbar, sermaye, maya]
---

# Tara (qayıdan qablaşdırma)

> Yeşik və qutu kimi təkrar istifadə olunan qablaşdırma. Prototipdə «Anbar | Tara» seqmentində uçotu aparılır (N1, 12.08). ~~**Backend-də hələ yoxdur.**~~ → **Backend W6-da** (branch `design-sync`, 2026-11-08) — [[code-sessions/PLAN-dizayn-sync]] «W6 icra planı».

- **Vault kanonu:** [[texniki-hesabat/03-modullar/3.07-materials]] «Tara uçotu (N1)». Burada qeydə alınanlar: növlər, **TA-№** qəbzləri (8 növ: alış · göndər · qayıt · satış · qaldı · itki · köçür · sayım), yer×növ balansı (mənfi yazı bloklanır), «qayıtmır» siqnalı (`cfgTaraDays`, default 30). **Tara alışı Sərmayədir.** Satışla gedib qayıtmayan tara → Məsrəf «Qablaşdırma»; itki və sayım əskiyi → Ziyan.
- **Backend:** ~~tara endpoint-i yoxdur~~ → növlər, TA- qəbzləri (alış · göndər · qaytar · satış · itki · sayım · köçür · ilkin qalıq), yer × növ balansı, FIFO dəyər partiyaları; hər yazı dövr kilidinə tabedir ([[concepts/dovr-kilidi]]).
- **Səhv alış (OQ2 §49 W6-1, 2026-11-08; P:16312–16315):** yalnız pul ləğv olunur — TA- alışının Sərmayə qeydi maliyyənin adi ləğvi ilə; qəbz, dəyər partiyası və say toxunulmur, amortizasiya say düzələnə qədər davam edir; say sayımla düzəldilir, əskiyin qalığı Ziyana.
- **Z-07 = b (OQ2:299):** alış Sərmayədir; dəyəri aylıq amortizasiya ilə (15-də, partiya dəyəri × saxlanan say ÷ ömür ay) mayaya düşür; qırılan / əskik çıxan taranın **qalıq dəyəri** Ziyandır; məhsulla gedən tara qalıqla mayaya; pay sortlara **yığılan kq** ilə (D8).
- **Dizayn fərqləri:** tara növü bağa məxsusdur və köçürmədə qəbul edən bağın eyni adlı növü götürülür (dizayn Decisions.md:98). Tara amortizasiyası mayaya girir (01.10) → [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] **Z-07** (owner: b).
- Əlaqəli: [[concepts/maya]] · [[concepts/stock-and-intake]] · [[concepts/gonderme-ve-saxlama-lotu]].
