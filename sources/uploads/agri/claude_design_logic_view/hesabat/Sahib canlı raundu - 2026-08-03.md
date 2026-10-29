# Sahib canlı raundu — 2026-08-03 (S5-dən sonra, 8 tapıntı → v2–v11)

**Nəticə:** sahib S5-i canlı sıxdı, 8 tapıntı verdi — hamısı eyni gün bağlandı; 1 KRİTİK bug tapıldı və itən data bərpa olundu. Hamısı [[log]]-da v-nömrələri ilə.

## Tapıntılar və həllər
1. **«İnputa yazmaqla nə azaldı?»** → Material ziyanı REAL anbar əməliyyatı oldu: seçim + qalıq-kap + FIFO dəyər + matDeltas/yararsız sətri (v2).
2. **«Kvartal seçirəm, anbardan azalır?»** → mənbə kontekstli: kvartal seçilibsə HƏMİN kvartalın sahə materialları, boşsa anbar (v3).
3. **«Texnikada texnikalar çıxmalıdır»** → reyestrdən maşın seçimi məcburi; İnfrastruktur (sahib qərarsız idi) → sərbəst mətn + «şpaler/tros → Material+kvartal» yönləndirməsi — məsləhətçi qərarı (v4).
4. **«Qeyd jurnala düşmür»** → KRİTİK: persistUser açar xəritəsində userZiyan/userLossMeta/userForecast yox idi; düzəldildi + sahibin 2 itən qeydi anbar izindən bərpa (v5). DƏRS Checklist-ə yazıldı: yeni persist açarı = state default + K1 + persistUser (3 yer).
5. **«Sayım əskiyi hara düşdü?»** → mənfi sayım fərqi Ziyan jurnalına avto (v6).
6. **«Turbaların olduğu bilinmir; dəyər niyə boş?»** → material adı sətirdə həmişə; bərpa qeydlərinə FIFO dəyər geri yazıldı (23+23 ₼) (v7).
7. **«Tabı dizayner kimi düzəlt»** → redizayn: kateqoriya çipləri, axtarış+aralıq, seçimə-tabe kartlar, sətir-detal modalı (kvartala keçid), CSV; sonra kartlar loss-run standartına (ümumi dəyər birinci, ağac itkisi kateqoriya sətrinə) (v8–v9).
8. **«Texnikaya yazdım, görünmür» + «klikdə sol xətt itir»** → machineId sətirdə/detalda görünür (v10); border shorthand bugu (v11).

## Sabaha (04.08+)
- Sahib klik-turu: Ziyan (filtr/detal/CSV) · replant («Yenidən əkin» real qeydlə) · proqnoz «Saxla» — persist yolları indi xəritədədir, real yazı testi sahibindir.
- **S6 import** — cavab lazım: (i) v1 = CSV + Excel copy-paste təsdiqi; (ii) hansı reyestrdən başlayaq (işçi/material/sort/kontragent).
- Açıq: ziyan default-dəyər təklifi lazımdır? · proqnoz sort səviyyəsi? · S2d maaş qrafiki (28.07 narazılıq) · aqronom 3 cavabı · G3 telefon qalıqları.

**Vəziyyət:** root + mobil ×4 sinxron; bütün testlər YAZISIZ (real storage toxunulmaz), yalnız bərpa yazıları sahibin öz datası üçün edildi (auditdə izi var).
