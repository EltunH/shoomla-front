---
title: "MVP-1 backend audit (2026-09-30)"
type: synthesis
status: active
created: 2026-09-30
updated: 2026-09-30
sources:
  - "[[syntheses/mvp-roadmap]]"
  - "[[code-sessions/SESSION-STATE]]"
  - "[[code-sessions/OWNER-QERARLAR]]"
  - "[[code-sessions/OWNER-QERARLAR-2]]"
  - "[[code-sessions/CAVAB-GOZLEYIR]]"
tags: [mvp, audit, backend, gap]
---

# MVP-1 backend audit (2026-09-30)

> Sual (owner): «MVP-1-in backend-i qutarıb? Hər şey varsa MVP-2-yə keçək.»
> **Cavab: nüvə tamdır, «hər şey» yox.** 7 modulun bütün marşrutları kodda və testdədir; qalan boşluqlar 3 qrupdadır (aşağıda). Bir bənd owner qərarı olmadan bağlanmır (§A).

## Metod və etibarlılıq

- 4 read-only Explore agenti spesifikasiya endpoint cədvəllərini və qaydalarını kodla tutuşdurdu (auth/users/registry/audit · land/plantings/field-work/materials · finance/accounts · MVP-2 dairəsi). Agent hesabatı **sübut deyil** — aşağıda hər bənd «✔» (mən özüm açıb yoxladım) və ya «agent» (yoxlanmayıb) kimi işarələnib.
- Testləri agentlər işlətmədi. Mən tam paketi işlətdim: `yarn test` 0 = 312 unit + 2697 integration, typecheck 0, lint 0, `openapi.json` diff 0 (`main` = `05f93e9`).
- Koddakı əməliyyat sayı: **134** (`openapi.json`).

## Sayılar (agent, spesifikasiya sətirləri ilə)

| Modul | Spesifikasiya sətirləri | Kodda | Qalan (elan olunmuş) |
|---|---|---|---|
| auth 3.01 | 6 | 6 | — |
| users 3.02 | 10 | 10 | — |
| registry 3.10 | bütün CRUD | hamısı | reyestr CSV ixracı |
| land 3.03 | 15 | 15 | — |
| plantings 3.05 | 11 | 9 | `/seasons` POST/PATCH (Q1 ilə ləğv), ixrac |
| field-work 3.06 | 12 | 11 | ixrac |
| materials 3.07 | 18 | 13 | `/stock-transfers` 2 (R-34), 1 ləğv (tək addımlı sayım), 2 (aktiv/deaktiv PATCH-dədir) |
| finance 3.08 | 15 | 4 (hamısı qismən) + `/finance/sales` | 11 (MVP-2: maya, mövsüm, maaş, ixrac…) |
| accounts 3.09 | 14 | 8 | 6 (nisyə, tarixçə, inter-farm, sayım, sahibkar hesabı, ixrac) |

## §A. Owner qərarı gərək (kod ≠ owner cavabı)

1. ✔ **§16 cavabları koda tətbiq olunmayıb.** [[code-sessions/OWNER-QERARLAR]] §16 (2026-09-25, sətir 829-868) «✍️ CAVAB» sətirlərində owner yazıb: **Q2 = b** (Operator haqq rəqəmlərini görsün) · **Q4 = a** (Operator kvartal siyahısını oxusun) · **Q5 = b** (tamamlada fakt 0 ola bilsin) · **Q6 = b** (gələcək tarixli iş tamamlana bilsin). Kod dördündə əksini edir (Operator pul açarı görmür; `GET /v1/parcels` Operatora 403 — `test/land/parcels.spec.ts:487-490`; `@Min(1)`; gələcək tarix 422). Sonrakı sənədlər isə §16-nı «default-lar kodda» kimi qeyd edib: [[code-sessions/CAVAB-GOZLEYIR]] §7, [[code-sessions/OWNER-QERARLAR-2]] sətir 56 («a — kodda işləyən default-lar qalır»; owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»). **Owner bu bəyanatla əvvəlki cavablarını bilərəkdən ləğv edib-etmədiyi sənədlərdən bilinmir** → owner-ə sual.
2. ✔ **Nağd satışda müştəri.** Spesifikasiya ([[texniki-hesabat/03-modullar/3.08-finance]]:103) «kanal + müştəri məcburi» deyir; kod `PAID` satışı müştərisiz qəbul edir (`test/finance/sales.spec.ts` ilk test: `partyId` yoxdur, 201). → owner-ə sual.

## §B. Kod boşluqları MVP-1 daxilində

| Bənd | Spesifikasiya | Yoxlama |
|---|---|---|
| `resend-invite` / owner-`reset-password` mail xətası sorğunu yıxa bilər (`user.service.ts:306`, `await` + catch yox) | 3.01:73 «SMTP xətası sorğunu uğursuz etməməlidir» | agent |
| Kassa jurnalında `id` tiebreak və `q` axtarışı yoxdur (`accounts.repo.ts:59`) | 3.09:43, 3.09:67 (3.0.3 kanonik sıra) | agent |
| Hədəf sətirləri: məbləğləri klient göndərir, server yalnız cəmi yoxlayır | 3.08:108 «largest-remainder SERVERDƏ» | ✔ kod (`fin-event.service.ts` `assertLines`); PLAN-finance-də sapma kimi yazılıbmı — yoxlanmayıb |
| Aylıq tabel `attendance_days` oxumur (`attendance.repo.ts`) | 3.06:83 «gəlib-günlər davamiyyətdən» — amma eyni sətir «backend sxemi/endpoint-ləri ⏳» deyir | ✔ kod; spesifikasiyanın özü ⏳ → icad olunmur |
| Uğursuz giriş / kilid / deaktiv hesab cəhdləri auditə düşmür (`auth.service.ts:76-97`) | 3.01:58, 3.15:18; owner izahı 8 yalnız uğurlu girişi əhatə edib | agent |
| Xərc (`OWED`) `due_date` daşıya bilmir (DB CHECK qeyri-INCOME üçün NULL) | B8 a: alışda «istəyə bağlı» | agent |
| Biznes rədd jurnalı (OVERDRAFT, STOCK_INSUFFICIENT…) yazılmır — yalnız RBAC/scope | 3.15:68 (siyahı özü ⏳) | agent |
| Hesab başına giriş limiti (429) yoxdur — throttle yalnız IP üzrə | 3.01:18, 3.01:104 | agent |

## §C. Go-live və çarpaz məsələlər (roadmap susur)

- **`org_settings` (3.16) yoxdur:** saat qurşağı `ORG_TIME_ZONE = 'Asia/Baku'` sabitidir (`common/constant/org-time.constant.ts`); norma/doza həddi 20 sərt yazılıb (`field-work.constant.ts:53-62`); R-52 dövr kilidi üçün yer yoxdur. (agent + ✔ sabit)
- **Açılış vəziyyəti:** açılış kassa var (`OPENING`); kontragent/açılış borcu/işçi idxalı var; **açılış stoku idxalı yoxdur** (retro alış və ya sayım artığı ilə olur); **mövcud əkmələr idxalı, mövsüm tarixçəsi, jurnal idxalı yoxdur**; açılış borcu üçün siyahı/ləğv yoxdur. (agent)
- **Deploy:** Dockerfile/prod artefaktı yoxdur; Brevo real açarla sınanmayıb; `/parol-teyin-et` frontend səhifəsi yoxdur; Redis app tərəfi və BullMQ yoxdur; CI nəticəsi məlum deyil (`gh` yoxdur). (agent + [[code-sessions/SESSION-STATE]])
- **Provisional hədlər:** `PARCEL_LIMIT`, `PLANTING_LIMIT`, `LOSS_LIMIT`, `PRICE_OVERRIDE_LIMIT`, `STOCKTAKE_LIMIT` (500), səhifələmə 20/100, dəvət təkrar interval 300 s. (agent)
- **Sənəd köhnəlməsi (✔):** `3.08-finance.md` «Kodda» hələ merge-i gözləyən kimi yazılmışdı (yeniləndi); `3.03-land.md:141` «impact-gate 423 hələ yoxdur» — agentə görə kodda var (`parcel.service.ts:220`).

## §D. Elan olunmuş MVP-2 (boşluq deyil)

`accounts` aging/nisyə/interNet/sayım/sahibkar hesabı · `agronomy` · `machinery` · `alerts` · `dashboard` · `tenure` · `audit` ekranı · `users` ekranı ([[syntheses/mvp-roadmap]]:37) və finance-dən: aylıq maaş MW-, maya + mövsüm bağlama, «Xidmət/Digər gəlir», məhsul qalığı, beh, ixrac, R-52. Ölçü və asılılıqlar: [[code-sessions/PLAN-mvp2]].

## Yoxlanmayanlar

- Agentlərin «kodda yoxdur» iddiaları `grep` əsaslıdır; yalnız yuxarıda «✔» olanları özüm açdım.
- Spesifikasiyanın özündəki ⏳ bəndləri (məs. 3.06 tabel backend-i) kodlaşdırma üçün əsas deyil.
