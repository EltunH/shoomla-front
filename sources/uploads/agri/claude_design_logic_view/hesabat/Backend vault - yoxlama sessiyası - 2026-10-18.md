# Backend vault — «yoxlanmalı» bəndləri · 18.10.2026

Üsul: kod oxunuşu + real datanın yalnız oxunması (yazı yoxdur, snapshot lazım olmadı). Data: 350 092 bayt, audit 1287 — toxunulmayıb.

## Nəticə — kodla bağlananlar
| # | Bənd | Prototip | Qiymət |
|---|---|---|---|
| A3 | Kilidli tarixli GÖZLƏYƏN işin ləğvi icazəli (backend) | `fwcConfirm` statusa baxmadan bloklayır (~13825) | **fərq** — sahib qərarı |
| A4 | Kilidli ayın materialına gec qiymət olmur | «Toplu qiymət ver» (`priceFixSave` ~11156) kilidi YOXLAMIR → bağlı dövrün mayası dəyişir | **boşluq** [Əminəm] |
| A8 | Maaş fərqli məbləğdə → qeyd məcburi | məbləğ kartdan sabitdir, dəyişdirilə bilmir (yalnız «indi ödənilən») | prototip daha sərtdir — uyğun |
| FIFO | Alış tarixi ilə | Yanacaq: tarix + id ilə sıralanır ✓ · **Material: massiv (yazılış) sırası** (`cFarmStock` ~13902, sort yoxdur) → keçmiş tarixli alış sonra yazılsa FIFO səhv | **boşluq** [Əminəm] |
| Fərq | Sahə işləri CSV-də köhnə «Fərq» sütunu | var (`w.diff`, ~13285); real datada 34 işdən heç birində dolu deyil → həmişə boş sütun | **nit** — çıxarılmalı |
| i/ı/İ/I | Dublikat yoxlaması | yalnız iş növü `_nrmNm` ilə; maliyyə kat., itki səbəbi `toLowerCase` — «QOZ-FINDIQ» ≠ «Qoz-fındıq», «İ…» ≠ «i…» | **boşluq** [Əminəm]; real datada dublikat 0 |
| net-0 | «Bütün bağlar»da Olacaq şişirmi | Alacaq və Verəcək bağlararasını simmetrik daxil edir → Olacaqda net 0 | uyğun [Ehtimal — canlı rəqəmlə təsdiq edilməyib] |

## Kodla əlavə bağlananlar (hissə 2)
| A16 | Gələcək tarixli plan tamamlanır; anbar və haqq planın gününü daşıyır | Tamamlamada tarix bloku tapılmadı (icazəli [Ehtimal]); **günəmuzd və sürücü haqqı `_todayIso()` ilə yazılır** (~14166, 14175), planın günü ilə yox | **fərq** — sahib qərarı |
| A17 | Silinmiş/deaktiv tərəfin sənədinin ləğvi qadağan | `fcConfirm` (~15134) tərəfin statusunu yoxlamır | **fərq** [Ehtimal] |
| A18 | Yanacaqlı gözləyən iş ləğv olunmur | `fwcConfirm` (~13824) yanacaq bağlantısını yoxlamır | **fərq** [Ehtimal] — yanacaq verilməsi işə bağlanırsa |
| A27 | Nağd satışda müştəri ixtiyari | `giOk` (~14543) tərəfi HƏMİŞƏ tələb edir (≥2 hərf) | **fərq** — prototip sərtdir |

## Klik testi (hissə 3, real kliksə, snapshot → bərpa)
| A22 | MA/YN nisyə gecikmə siqnalı | Xəbərdarlıqlarda «Yara Azerbaijan — ödəniş gecikib 93 gün» ✓ | uyğun |
| net-0 | «Bütün bağlar» | Alacaq bağlararası 6 485 = Verəcək bağlararası 6 485; Olacaq −34 271,50 = 51 227,50 + 12 515 − 98 014 ✓ | uyğun [Əminəm] |
| A25 | Baxış rolu davamiyyət kartını görmür | Mühasib (baxış) «Davamiyyət — cari ay» kartını GÖRÜR | **fərq** |
| A29 | Audit scope | Mühasib nav-ında Audit jurnalı yoxdur | uyğun (daha sərt) |
| A13 | Operator günəmuzd tarifini dəyişə bilmir | Operator (kamran) formasında «25 ₼/gün» xanası açıqdır | **fərq** |
Əlavə müşahidə: Mühasib nav-ında «Tənzimləmələr» və «Sistem girişi & Rollar» görünür (baxış rejimi olsa da) — 18.10 qərarı «Tənzimləmələr yalnız Sahib» ilə yoxlanmalıdır (☐ 13). Girişdə «Yadda saxlanıldı» toast-u çıxır (nit).
Bərpa bayt-dəqiq ✓ (350 092, audit 1287) → reload ✓. Snapshot sessionStorage-da idi (localStorage-a yazılmayıb).
**Qalır (yazı tələb edir):** A10 · A14 · A24 · A28 · material silmə.

## Hissə 4 (kod oxunuşu, yazı lazım olmadı)
| A24 | Doza kənarlaşması norma-altı ilə eyni dövrdə | norma-altı `_naInWin0` pəncərəsinə tabedir, **doza kənarı pəncərəsiz — həmişə görünür** (~13686) | **fərq** [Əminəm] |
| A28 | Alacağın yaşı qeydin tarixindən, gecikmə `dueDate`-dən | nisyə sətri `iso` = qeyd tarixi, `dueDate` ayrıca; Xəbərdarlıqda «gecikib N gün» due-dan | uyğun [Ehtimal] |
| Material silmə | Canlı əkmədəki ting / qalığı olan material | silmə yalnız tərəf balansında bloklanır; materialda yalnız «N anbar sətri» xəbərdarlığı, əkmə bağlantısı sayılmır (~9166) | **boşluq** [Əminəm] |
| A14 | Köçürmə ləğvi — hər iki bağ scope-da | `fcConfirm` scope yoxlaması yoxdur (~15134) | **fərq** [Ehtimal] — bir bağlı istifadəçinin Maliyyədə ləğv hüququ varsa |
| A10 | Bağlı sezonun məhsul satışı öz sezonuna (qalığı olan ən köhnə sezon) | satışın sezonu = **satış TARİXİNƏ düşən sezon** (`seasonAt(farm, product, date)`, ~11641) — köhnə sezonun məhsulu yeni sezon açılandan sonra satılsa, yeni sezona düşür | **fərq** [Əminəm] — sahib qərarı |

## Klik testi tələb edənlər (kodda birmənalı tapılmadı)
A10 bağlı sezonun məhsul satışı · A13 Operator günəmuzd tarifi · A14 bağlararası köçürmə ləğvi scope · A22 MA/YN nisyə gecikmə siqnalı · A24 doza kənarlaşması dövrü · A25 baxış rolu davamiyyət kartı · A28 alacağın yaşı / gecikib çipi · A29 audit scope · material silmə (ting canlı əkmədə).
Qeyd: A23 («gördüm/gizlət» yoxdur) — prototipdə «Görüldü» var, Decisions 06.10 ilə QƏSDƏN; prototip qaydası qalır.
