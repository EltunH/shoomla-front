# Kateqoriyalar restrukturu — plan — 2026-08-05 (gecə)

Sahib: «hər şeyi bir taba soxmaq səhvdir (Gəlir/Kanal/Xərc/Sərmayə/Məhsul); üstəlik əlavə edəndə NƏ olduğunu seçə bilmirsən — köklü dəyişiklik, məntiq yenidən qurulsun».

## Diaqnoz (təsdiqlənən qüsurlar)
1. Kateqoriyalar tabı 5 fərqli domeni bir cədvəldə qarışdırır.
2. «+ Yeni qeyd» HƏMİŞƏ «Xərc kateqoriyası» modalı açır — tip seçimi YOXDUR (Gəlir tipi ümumiyyətlə yaradıla bilmir).
3. Məhsul kateqoriyası maliyyə lüğətinin içində — istifadəçinin axtardığı yerdə deyil.

## Praktika
- Lüğət cədvəlləri (reference tables) domen-domen saxlanır — hamısını bir yerə yığmaq MDM anti-patternidir.
- Kontekstual yerləşdirmə: idarə elementi istifadəçinin İŞLƏDİYİ axının içində olmalıdır, ayrı ekranda gizlənməməlidir → Məhsul kateqoriyaları Məhsullar tabında idarə olunmalıdır.

## Plan
**K1 — «Kateqoriyalar» tabı = yalnız MALİYYƏ:**
- Tab adı: «Maliyyə kateqoriyaları».
- Üstdə tip çipləri: Hamısı · Gəlir · Xərc · Sərmayə · Kanal (say ilə, klik = filtr).
- «+ Yeni qeyd» → TƏK modal: **Tip seçicisi** (Gəlir/Xərc/Sərmayə/Kanal) + Ad. Qüsur 2 bağlanır; Gəlir tipi də yaradıla bilir. Maliyyə formalarındakı «__new» qısayolları dəyişmir.

**K2 — Məhsul kateqoriyaları ÖZ DOMENİNƏ köçür:**
- Kateqoriyalar tabından ÇIXIR.
- Məhsullar tabının üstündə «Kateqoriyalar» çip-zolağı: çip klik → cədvəl həmin kateqoriyaya filtrlənir; çipdə qələm (ad dəyişmə → məhsullara yayılır) və sil (istifadə sayı ilə təsdiq); «+ Yeni kateqoriya» düyməsi. Məhsul modalındakı «+ Yeni…» yolu da qalır — ikisi eyni kataloga yazır.

**K3 — Texniki uzlaşma:** del/edit/switch yolları, seçim filtrləri, wiki + Checklist.

## Suallar
1. K2 forması: çip-zolaq (tövsiyəm — az yer, filtr bonusu) yoxsa Məhsullar içində «Kateqoriyalar» alt-seqmenti (cədvəl)?
2. Tab adı «Maliyyə kateqoriyaları» — razı?
3. Təsdiqdirsə indi icra edim?
