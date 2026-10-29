---
type: hesabat
updated: 2026-08-14
tags: [agromanager, demo, claude-code, çıxarış]
---
# Agromanager DEMO — Claude Code çıxarış tapşırığı · 2026-08-14

> Giriş: sahibdə (demo access, 13.08 verilib). Bu sənəd Claude Code sessiyasına verilir — məqsəd EKRAN ÇIXARIŞI + MODEL CAVABLARI, kod deyil.
> Kontekst: research/Rəqib — Agromanager (BE) 2026-08-12.md (sayt+5 transkript analizi hazırdır — TƏKRAR ETMƏ, yalnız aşağıdakı boşluqları doldur).
> Bizim həll ediləcək dizayn: **N8 satışsız saxlama lotu · satış/lot close-lock · N9 ixrac təyinatı** — hər sual bunlardan birinə xidmət edir.

## Çıxarış qaydası
- Hər bənd üçün: ekran görüntüsü (tam səhifə) + sahə-sahə qeyd (sahə adı · tip · məcburi? · default) + axının addım sırası.
- Demo datası ilə REAL axın icra et (qeyd yarat-bax-bağla), yalnız baxmaqla kifayətlənmə — icazə verirsə.
- Tapılmayan/olmayan şeyi «YOXDUR» kimi açıq yaz — sükut «baxılmadı» sayılır.

## A. LOT MODELİ (N8 üçün — ən vacib)
1. Yığım qeydi lot/partiya YARADIRMI? Lot-un identifikatoru nədir (№, tarix, sort, sahə)? Yığım→lot ekranı.
2. Lot satışsız soyuducuya necə düşür? Giriş qəbzi ekranı: hansı sahələr var, sahiblik/lokasiya necə qeyd olunur.
3. Lot-a XƏRC necə bağlanır satış OLMADAN: soyuducu haqqı (aylıq? gün-yeşik tarifi?), çeşidləmə xərci, nəqliyyat. Xərc→lot bağlama ekranı + bölgü qaydası (çəki? yeşik sayı?).
4. Lot BÖLÜNƏNDƏ (yarısı satıldı, yarısı qaldı) xərclər necə bölünür? Qismən satış axını.
5. Lot-un CARİ MAYASI harada görünür (soyuducuda ikən)? «Order analyses»dəki marja = satış − çeşidləmə − soyutma ekranının dəqiq görünüşü.

## B. CLOSE/LOCK (bizim «satış nə zaman bitməlidir» sualı)
6. Lot və ya satış sənədində BAĞLANMA statusu varmı? Kim bağlayır, nə vaxt (əl? avto?), ekranda necə görünür?
7. Bağlıya retro-xərc gələndə nə olur — blok? xəbərdarlıq? yenidən açma axını? (Transkriptdə maaş-saatları «ödənişdən sonra kilidli» idi — eyni prinsip lot/fakturada varmı?)
8. «Faktura statusu» ekranı (fakturalanıb/lanmayıb) — bağlanma ilə əlaqəsi.

## C. İXRAC TƏYİNATI (N9)
9. Export/çıxış qəbzində TƏYİNAT (ölkə/bazar/müştəri ünvanı) sahəsi varmı, məcburidirmi? Ekran + sahə siyahısı.
10. Təyinat üzrə hesabat kəsimi (hara nə qədər getdi) varmı?

## D. İKİNCİ DƏRƏCƏLİ (vaxt qalsa)
11. Tərəf-balans ekranı (leeggoed «kimdə nə var») — bizim tara balansla müqayisə üçün 1 ekran.
12. Soyuducu stok icmalı (lokasiya-lokasiya) — 1 ekran.
13. Yeni lot yaradılanda köhnə AÇIQ lotlara siqnal/xatırlatma varmı (bizim «köhnə açıq satış» siqnal fikri).

## Nəticə formatı
`hesabat/Agromanager çıxarış — nəticələr.md`: bənd-bənd cavab + screenshot qovluğu. Sonra bizdə: N8+close/lock dizayn formu sahibə → spec → kod.
