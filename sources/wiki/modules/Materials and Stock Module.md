---
type: module
updated: 2026-09-24
tags: [module, inventory]
---
# Materials & Stock (Materiallar & Anbar)

> **2026-09-24 — TARA bağ-bağ (v2):** növ tək bağa məxsus (`t.farm`), eyni ad başqa bağda ayrı növ; köçürmədə `typeIdTo` = qəbul edənin eyni adlı növü, yoxdursa göndərənin qiyməti ilə yeni + audit. «Bağlararası köçürmə» bloku (netto; geri köçürmə = qaytarma) + «Qaytar». Modal/cədvəl bağ adını göstərir. Alış tarixi xərcdir — kataloq qiyməti dəyişəndə SR dəyişmir. → [[Backend Handoff]] R-54, [[log]] 24.09·13–14, ·18.

> **2026-07-10 — «silinmiş cərgəyə istinad» nişanı (F-4, sahib qərarı):** kvartal redaktəsində cərgə sayı
> azaldılanda kəsilmiş cərgəyə istinadlı «sahədə» qeydləri QALIR (kağız-dəftər) — indi belə loc-sətirlərində
> amber çip + tooltip: tarix qorunur; düzgün yol ağac üçün **itki qeydi**, material üçün **anbara qaytar /
> yararsız**. Avto-köçürmə QƏSDƏN yoxdur (uydurma olardı). Yalnız `rowRange` möhürlü qeydlər yoxlanır
> (köhnə qeydlərdə möhür yoxdur). Praktika təsdiqi: tarixçə silinmir, ağac çıxarılması ayrıca hadisə kimi
> qeydə alınır. → [[Decisions]] 2026-07-10 (gecə), Checklist #51

> **2026-07-04:** «Yeni anbar elementi» tam ALIŞ sənədidir: miqdar + qiymət + **Sərmayə/Məsrəf təsnifatı**
> + ödəniş (nağd/köçürmə → kassa−, overdraft blok; nisyə → təchizatçı borcu, ad məcburi; «köhnə qeyd» →
> pul hərəkətsiz) + təchizatçı/tarix + MA-№. Təsnifatlı alış Sərmayə/Məsrəf siyahılarına avtomatik düşür.
> **Toplu qiymət ekranı** (sarı banner → modal) qiymətsiz köhnə qeydlərə retro qiymət yazır
> (priceOverrides, pul hərəkətsiz — maya üçün). Eyni yer+qiymətli partiyalar göstərişdə birləşir;
> material adı Reyestr modalından genişlənir. Qalan: alış düzəlişi/ləğvi, FIFO partiya uçotu, sayım.

Implements [[Materials and Stock]] (3-state inventory).

## Layout
- **3 state chips** (Sahədə işlək / Anbarda / Yararsız) with counts — clicking a chip **filters** to
  that state.
- Per state: materials **aggregated by name** into one row with total qty; click a row to **expand**
  the per-location (kvartal) breakdown.
- Warning note about un-marked "yararsız" causing stock mismatch.

## Intake form ("Yeni anbar elementi")
Material (from the **catalog** in [[Registry]]), Vəziyyət (default **Anbarda** — enters warehouse first),
Miqdar, Alış qiyməti, **Tip** (Sərmayə/Məsrəf → [[Finance Model]]), Ödəniş (Nağd/Köçürmə/Nisyə), and a
live **Xərc = miqdar × qiymət**. Top-right button is "Anbar elementi əlavə et".

## Other inflows
- **Kvartal creation** ([[Orchards and Land]] wizard step 4): trellis materials computed from norms enter
  directly as **sahədə işlək** located at the new kvartal — the "ready-orchard integration" case (material
  already standing in the field must still appear in stock). "Anbar first" applies to **purchases**, not
  to integrating an existing orchard.

## Field issue & consumption loop (2026-07-02)
Work quantity and material consumption are **different numbers in different units** (25 cərgə sprayed vs
48 L consumed) — parsinka only coincidentally shares the unit. The loop → [[Field Work]]:
1. **Morning take**: material lines on "Yeni iş qeydi" draw from **anbarda** stock (live availability,
   over-take blocked) → anbar row decreases, a **sahədə işlək** row appears (loc = kvartal).
2. **Evening consume** (Tamamla): per-material *faktiki işlənən* (default = taken, 0≤used≤taken) →
   consumed qty leaves stock, **leftover auto-returns to anbar**.
These moves are session-scoped in the prototype (like the journal); kvartal-wizard intake and purchases
persist.
