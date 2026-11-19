# Backend vault analizi — sahibə açıq suallar (18.10 ilk iş)

17.10.2026-da hazırlanıb, sahib 18.10-a saxladı. Default = məsləhətçi tövsiyəsi. Mənbələr: `hesabat/Backend vault analizi - Hissə 1…6 - 2026-10-17.md`.

## 1. v1-ə (indiki prototipə) hansılar girsin? (çoxlu seçim)
- [ ] Kassa sayımı: fiziki pul ↔ sistem, fərq səbəblə, mayaya girmir. **Tövsiyə: bəli**
- [ ] Torpaq sahibləri reyestri: sərbəst mətn əvəzinə Reyestr tərəfi. **Tövsiyə: bəli**
- [ ] Kvartalın tam tarixçəsi: işlər, material, yığım, gəlir bir zaman xəttində. **Tövsiyə: bəli**
- [ ] Gözlənilən qiymət → gözlənilən gəlir (Maya proqnozuna bir sahə). **Tövsiyə: bəli**
- [ ] Yardım düyməsi (WhatsApp)
- [ ] Verəcəyin yaşı (0–30 / 31–60 / 61–90 / 90+)
- [ ] Aylıq anbar sayımı rejimi

## 2. v2 siyahısına hansılar yazılsın? (qalanı rədd)
- [ ] İllik plan / büdcə (plan ↔ fakt)
- [ ] Ümidsiz borcun silinməsi
- [ ] Dərmanların son istifadə tarixi (FEFO)
- [ ] Alış vahidi ≠ anbar vahidi (kanistr → litr)
- [ ] İcarə ödəniş xatırlatması
- [ ] Hava inteqrasiyası (külək / yağış)
- [ ] Fenologiya, t/ha, il-il müqayisə
- [ ] Bağ xəritəsi (2D sxem)

## 3. Tək seçimli suallar
3. Operator hansı pul məlumatını görə bilər? — **default: heç birini, yalnız günəmuzd haqqı** · haqq da gizli · indiki kimi (Maliyyə açıq)
4. Aqronom PHI / doza / norma-altı xəbərdarlıqlarını görsün? — bəli / xeyr
5. Tənzimləmələri Menecer dəyişə bilsin? — bəli / xeyr, yalnız Sahib
6. Yığımı və ya iş qeydi olan əkmə silinə bilərmi? — **default: xeyr, yalnız arxiv** · bəli, səbəb + audit ilə
7. Səhv yazılmış ağac itkisi necə düzəlsin? — **default: ləğv (səbəb + audit), sonra yenisi** · əks qeyd · indiki kimi (geri alınmır)
8. İcarə haqqı hansı sahə ilə hesablansın? — müqavilədəki ha · sistemin hesabladığı ha · hər ikisi, fərq amber
9. İcarədə «Aylıq» ödəniş və «Subicarə» tipi — ikisi də qalsın, məntiqi yazılsın · **default: siyahıdan çıxarılsın** · yalnız Subicarə qalsın
10. «Köhnə qeyd» üçün tarix həddi olsunmu? — yox (indiki kimi) · bəli, sezon başlanğıcından əvvəl yox
11. İxrac müştəriniz var / olacaq? (çiləmə sertifikasiya jurnalı) — bəli → v1 · sonra → v2 · xeyr
12. Başqa qeyd / sual (məs. Göllər və Aqronom «tam forma» üçün istəklər)

## Cavabdan sonra (məsləhətçi işi)
- Cavablar → `wiki/Decisions.md` (tarixli) + `wiki/Backlog.md` (v1 tasklar ☐, v2 siyahısı).
- 14 «yoxlanmalı» bəndi (Hissə 2) + Hissə 2b/2c/6 yoxlamaları (FIFO sırası, «Fərq» sütunu CSV-də, i/ı/İ/I dublikat yoxlaması, material silmə şərti, «Bütün bağlar» net-0) → bir test sessiyası, real kliklə.
- Sonra kod: Backlog «17.10 — Backend vault» ☐ 1–7 + v1 seçimləri.
