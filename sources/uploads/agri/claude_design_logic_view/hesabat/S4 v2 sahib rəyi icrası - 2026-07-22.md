# S4 v2 — sahib canlı-test rəyinin icrası — 2026-07-22

**Nəticə:** 4 tənqidin dördü də icra olundu + sahibin ssenarisi 1 KRİTİK gizli buğu üzə çıxardı (düzəldildi). Özün-yoxlama: **17 scripted assert PASS · ERR 0 · storage bayt-dəqiq 728 463 (yazı yox)**. MOBİL ×2 (1 102 965 bayt) + iphone bundle, load ERR 0.

## Sahib tənqidləri → nə edildi

### ① «Yaşıl xana doldurulmayınca başa düşülmür»
Dolu cərgə seçilən KİMİ amber panel çıxır: hər cərgə qrupu üçün **«Golden — 100 ağac · tutum ~100 · boş yer ~0»** + «Seçdiyiniz sortu ƏLAVƏ etmək üçün YAŞIL xanaya ağac sayını yazın». Yaşıl xana həmin anda **sarıya** boyanır, placeholder «ağac sayını yazın!». Köhnə qarışıq tək-mesaj silindi.

### ② «Cərgə doludursa +100 necə əkirəm — məntiq səhvi?»
Haqlısan — tutum heç yoxlanmırdı. İndi: ƏLAVƏ zamanı **mövcud + yeni > nominal tutum** → amber xəbərdarlıq «mövcud 100 + yeni 200 = 300 — nominal tutum ~100-dən artıqdır». **Qəsdən BLOK deyil** [Əminəm]: tozlayıcı/sınaq ağacları mövcud ağacların ARASINA əkilir (interplanting real praktikadır), nominal tutum həndəsi təxmindir. Xəbərdarlıqda düzəliş yolları: sayı düzəlt / çıxarılmış ağac varsa əvvəl itki yaz.

### ③ «Fuji-dən sonra yenə əlavə etmək istəyəndə qırmızı çıxır — belə olmalıdır?»
Screenshot-da **Golden** seçmişdin — Golden artıq həmin cərgənin əsas sortudur: üst-üstə yazılmır, bu DÜZDÜR. Problem mesajın generik olması idi. İndi: «Golden onsuz da bu cərgə(lər)dədir — sayı dəyişmək üçün köhnə qeydi redaktə edin (qələm ikonu)». Üçüncü FƏRQLİ sort (məs. Rozblov) isə sayla normal ƏLAVƏ olunur — test edildi.

### ④ «Heç vaxt məcbur etmə — istəyən bütün cərgə boyu, istəyən seksiyaya»
İcra: bütöv-cərgə çoxsort **istənilən kvartalda** açıldı (seksiyalı daxil). Klassifikasiya cərgədəki BÜTÜN sortları görür. Dürüstlük qeydi: seksiyalı kvartalda bütöv-cərgə əlavəsi xəritədə 1-ci seksiyanın xanasında göstərilir, banner açıq yazır «real yerləşmə: bütün cərgə boyu» — cəm düz, yer təqribidir. Bu, məlumatı uydurmaqdan (sortu hansısa seksiyaya «bərabər bölmək») daha dürüst yoldur.

### D-11 modal təkmilləşməsi («məcbur iki iş gördürür»)
- Kontekst çipləri modalın başında: **KVARTAL · CƏRGƏLƏR · SORT · HAZIRDA** — axtarmağa ehtiyac qalmır.
- Cərgə №si yanında daimi hint: «Bu əkmə: cərgə 3».
- **Səbəb kataloqu AÇIQ:** «+ Başqa səbəb…» → yazdığın mətn qeydə düşür VƏ yadda saxlanılır (növbəti dəfə siyahıda). Boş yazsan save sönük.
- Audit diff-inə «cərgə N» əlavə olundu. **Düzəliş etirafı:** 21.07 hesabatında bu «var» yazılmışdı — səhv idi, kod yalnız bu gün yazır.

## Sahib ssenarisinin üzə çıxardığı KRİTİK bug
Törəmə yalnız SƏNİN yaratdığın qeydləri sayırdı; **baza Golden + sənin Fuji cütün xəritə cəminə düşmürdü**. Sənin real datanla (f1k2, Fuji ×2, cərgə 3) tutuldu → indi baza+user qeydləri birgə törənir; cərgə 3 «×102 ağac · −1 itki» düz görünür.

## Test xülasəsi
17 PASS: baza+user törəmə · amber panel/təlimat/sarı xana · yaşıl ƏLAVƏ + seksiyalı izah · overcap 100+200=300 · eyni-sort mesajı · panellərin qarışmaması · çiplər · custom səbəb (boş→sönük, dolu→aktiv) · storage bayt-dəqiq. «Təmizlik FAIL» yalançı — sənin öz Fuji qeydinin legitim törəməsi.

## Qeyd (S5-ə daşınan)
İtki = ZİYAN fikrin Backloga yazıldı: D-23 ziyan jurnalı dizaynında itki qeydlərinin ziyanda görünməsi/seçilməsi birgə qərara bağlanacaq.
