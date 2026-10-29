---
title: "Odoo Accounting — deep dive (praktik setup + iş axını)"
type: source
status: active
created: 2026-05-20
updated: 2026-05-20
sources:
  - "söhbətdə təqdim olunan video transkripti (Odoo Accounting deep dive; raw fayl yoxdur)"
tags: [finance, accounting, odoo, reference, source, transcript, workflow]
---

# Odoo Accounting — deep dive

> İstifadəçi 2026-05-20-də Odoo Accounting **deep-dive** videosunun transkriptini təqdim etdi. Funksional Odoo bələdçisidir (universitet "Accounting 101" deyil). Nümunə şirkət: kiçik market (deli, bakery, shelf-stable).
>
> Bu səhifə **yalnız transkript faktlarını** əks etdirir. Rəqəmlər transkriptdə səs-küylüdür → nümunə/təxmini kimi verilib. **Çərçivə**: agri Odoo üzərində qurulmur ([[decisions/0002-tech-stack]]); referans olaraq ingest edilir. Praktik patternlər: [[concepts/odoo-accounting-workflow]].

## Əhatə sırası (təqdim olunduğu kimi)
setup (chart of accounts, journals, contacts, products) → sales process → purchasing process → bank reconciliation → reports → historical transactions import.

## Bookkeeping əsası (01:33–02:23)
- Gündəlik mühasibat = **bookkeeping**, transaction-lar ətrafında fırlanır: customer invoice, vendor bill, payment və s.
- Odoo-da transaction-lar həm **chart of accounts**, həm **journals**-a toxunur → əvvəlcə bunlar qurulmalıdır.
- Quraşdırma: Apps → "accounting" axtar → install.

## Journals (02:23–09:59)
- Dashboard-dakı hər kart = bir **journal**. Journal oxşar transaction-ları (oxşar journal entry-ləri) qruplaşdırır.
- Tiplər: **sales, purchase, bank, cash** (cash vault = nağd kassa), **miscellaneous**.
- Konfiqurasiya: kartın sağ üst "üç nöqtə" → Configuration.

| Journal | Əsas parametrlər (transkriptdən) |
|---|---|
| **Sales** | type=sales; default **income account** (adətən product category-də qoyulur, bu fallback-dır); dedicated credit note sequence (adətən işarələ); **short code** (məs. "IV"). Advanced: allowed accounts, email alias (sales üçün az faydalı). |
| **Purchase (vendor bills)** | type=purchase; default **expense account**; credit note sequence; prefix (məs. "Bill"). Advanced: **email alias çox faydalı** — vendor bill-i e-poçta göndərir → PDF-li draft bill yaranır. |
| **Bank** | **bank account** (chart of accounts-da bank balansını saxlayan hesab); **suspense account** (journal entry-nin o biri tərəfi, payment-ə bağlanana qədər); incoming/outgoing payment methods (manual / batch deposit — method-u dəyişmə, yalnız adı dəyiş, məs. "check"); check printing/layout (QuickBooks-a bənzər); NACHA (əhatə olunmadı). **Bank sync**: canlı bank bağlantısı (kənar servis). |
| **Cash** | bank-a çox bənzəyir. **Petty cash** (bank idarə etmir) → öz bank statement-ini özün yaradırsan. |
| **Miscellaneous** | digər tiplərə uyğun gəlməyən qeyri-müntəzəm şeylər; **historical transaction-lar üçün ayrıca misc journal** yaradılır. |

**Neçə journal lazımdır?**
- Əlavə sales/purchase journal **lazım deyil**, yalnız bölmək istəyəndə (məs. branch üzrə ayrıca borc görmək).
- **Bank / cash / credit card**: **bir-bir (1:1)** — hər bank hesabı / kredit kartı / kassa öz journal-ına ehtiyac duyur. (Bank və credit card hər ikisi "Bank" tipidir.)

## Accounts / Chart of accounts (09:59–17:20)
- Transaction-lar journal-da qruplaşır; transaction parçaları (**journal items**) chart of accounts-da bir hesaba dəyir.
- **Hər transaction ən azı 2 hesaba toxunur.** Məs. invoice: income/sales artır **və** accounts receivable artır.
- Debit/credit detalı bu videoda əhatə olunmadı (scope-dan kənar).
- Naviqasiya: Accounting → Configuration → Chart of accounts.
- **Prinsiplər**:
  - Hesabları **silmə** — əlavə etmək asandır və problem yaratmır; silmək ciddi problemlərə səbəb ola bilər. Tam başa düşənə qədər toxunma.
  - Yalnız lazım olduqda hesab əlavə et (historical import, ya da P&L / balance sheet-də daha çox detal üçün).
- **P&L hesabları** (Reporting → Profit and Loss): operating income altında bütün sales hesabları; expenses altında bütün xərc hesabları. Məqsəd: harada qazanırıq / xərcləyirik.
  - Nümunə: product sales çox ümumidir → ayrıca **bakery sales / deli sales / shelf-stable sales**. Yeni hesab: name, type=income, **code** product sales-dan sonra (product sales=400000 → bakery=410000) — nömrələri qruplaşdırmaq üçün. Xərc nümunəsi: advertising expense=613000.
- **Balance sheet hesabları**: gündəlik işdə P&L daha vacibdir. AR, AP, bank/cash vacib, amma journal-lar bank hesabını yaradır, AR/AP onsuz da var.
- **Account type-lar**:
  - Balance sheet: **receivable, bank, cash, payables** düzgün yerdə olsun; qalanı CPA-na daha çox vacibdir. Assets / liabilities / equity → balance sheet.
  - P&L: **income, other income** (other income = gündəlik olmayan "sürpriz" pul), **expenses, cost of revenue** (cost of revenue = satılan məhsulla birbaşa bağlı, məs. məhsulun alışı). Əmin deyilsənsə → expenses-ə qoy (net profit-ə hər halda daxil olur).
  - **Allow reconciliation**: əmin deyilsənsə söndür. İki transaction-ı bağlamaqdır (invoice ↔ customer payment, bill ↔ vendor payment).
- **Mövcud chart of accounts import**: Actions → Export (yalnız account **name, code, type** lazım) → Excel template → Import → Import COA → upload → import.

## Contacts (17:20–19:23)
- Contacts app-ı quraşdır. Contact = iş apardığın istənilən entity (şirkət və ya şəxs).
- **Customer**: düzgün **accounts receivable** hesabı; **payment terms** (nə qədər tez ödəyəcəyi: immediate / 15 / 30 gün). Nümunə: 30 gün.
- **Vendor**: düzgün **accounts payable** hesabı; onların sənə verdiyi payment terms (30 gün / immediate).

## Products (19:23–22:49)
- Lazımi app-lar: Sales, Purchase, Inventory.
- Income/expense hesabını **birbaşa məhsulda qoyma** (tövsiyə olunmur) → **product category** vasitəsilə qur.
- Product category: parent = "All Salable", məs. "Deli items"; income account = Deli sales; costing method = standard price. Məhsul kateqoriyadan hesabları **miras alır**; kateqoriyada yoxdursa parent-dən götürür.
- **Invoicing policy** (invoice nə zaman): **ordered quantities** (SO təsdiqlənən kimi istənilən vaxt) vs **delivered quantities** (təhvil verilənə görə). Çox şirkət delivered seçir, amma "nothing invoiceable yet" problemi ola bilər → əmin deyilsənsə **ordered**.
- **Purchase control policy** (bill nə zaman ödənilir): **ordered** (istənilən vaxt — tövsiyə olunmur) vs **on received quantities** (mal alınana qədər ödəmə — tövsiyə olunan).
- Sales price (müştəridən alınan); pricelist-lər var (əhatə olunmadı); sales tax invoicing üçün vacib.

## Purchasing flow (22:49–27:59)
- Purchase → New. 3 mərhələ: **RFQ** (request for quotation) → təsdiq → **Purchase Order** (razılaşma).
- Nümunə alış: canned dog food (20 × $1, vergi yox — resale üçün), 50 sandwich, 100 donut (50 sent). Confirm.
- **Create bill**: əgər mal alınmayıbsa "no invoiceable lines" (control policy = received). Mal alındıqdan sonra → bill yarat.
- Bill: vendor və sətirlər avtomatik gəlir; **bill reference** (vendorun referensi, məs. "Bill 21568"); **bill date** (PDF-dən, məs. 25-i → 30 gün ərzində ödəniş); PO-dan autocomplete mümkün.
- Sətirlər product category əsasında düzgün hesaba gedir (məs. 6000 expenses).
- **Journal items**: debit = credit, ≥2 sətir. 1 məhsul olsaydı: 1 sətir expenses, 1 sətir accounts payable. Nümunə (təxmini): **expenses $170**, Andrew vendor-a AP öhdəliyi **$170**.
- Reports: posted (confirmed) olmayınca P&L-də görünmür. Confirm sonrası: P&L expenses $170; **Aged Payables**: Andrew vendor-a $170 borc, gecikmə yox.

## Sales flow (27:59–31:09)
- Sales → customer (Andrew customer, 30 gün payment terms görünür).
- Sətirlər: canned dog food (5 × $3, vergili), sandwich (2), donut (1). Confirm.
- Ordered quantities olduğu üçün sətirlər mavi (təhvil verilməsə də) → **Create Invoice** tam invoice icazə verir (nümunə cəm "$42.55"). Delivered quantities olsaydı icazə verməzdi.
- Draft invoice → journal = customer invoices. **Journal items** product category-dən: shelf-stable sales income, deli sales income, bakery sales income, balance sheet **tax received** hesabı, **accounts receivable** (Andrew customer öhdəliyi).
- Confirm. Reports: P&L (bakery/shelf-stable/deli sales) + **Aged Receivables** (kim, nə qədər müddətdir borcludur).

## Payments (31:09–32:49)
- **Register payment**: Customers → Invoices → invoice(ləri) seç → Register Payment (qruplaşdırmaq və ya tək-tək). Nümunə: cash, manual, məbləğ (təxmini $530.15).
- **Payment status "in payment"**: payment yaradılıb, amma **uyğun journal-da reconcile olunmayıb** (bank sətrinə bağlanmayıb). Reconcile sonrası "in payment" yox olur → "paid".
- Vendor tərəfi eyni: Bills → Register Payment (cash/petty cash, manual) → "in payment".

## Bank reconciliation (32:49–37:22)
- Accounting → reconcile gözləyən payment-lər.
- **Petty cash**: öz qeydlərini saxlayırsan, **öz bank statement-ini yaradırsan** (View transactions → New → tarix, label, məbləğ; məs. +530.15 customer-dən, −170 vendor-a). Adətən çap olunub kassa qutusunda saxlanır; dövr sonu sayımla tutuşdurulur.
- "X to reconcile" → outstanding item-ləri tutuşdur → balanslaşırsa **validate**. Effekt: bill "in payment" → **paid**; aged payable-da öhdəlik qalmır.
- Payment-ə bağlı olmayan transaction (məs. $20 **bank fees**): manual operations ilə push etmək olar, ya da daha sürətli: gear → **create model** → reconciliation model (button/automatic; məs. 100% bank fees-ə) → gələcəkdə bir düymə ilə validate. Bill/payment yaratmadan birbaşa expense kimi.

## Əsas maliyyə hesabatları (37:22–39:26)
3 əsas hesabat:
1. **Profit and Loss** — dövr üzrə hara qazanc/xərc. Net profit = total income − expenses. Nümunə: 190 expenses, 461 income → mənfəət (favorable).
2. **Aged Receivable** — kim, nə qədər müddətdir borcludur (sağa getdikcə daha gecikmiş). Yığım idarəsi.
3. **Aged Payable** — vendor-lara qalıq öhdəliklər (sağa getdikcə daha gecikmiş).
- Aged receivable + aged payable balance sheet-in ən vacib hissələrini xülasə edir.

## Historical transactions import (39:26–41:21)
- Odoo-da transaction tam **trail** yaradır: SO → invoice → payment → bank-a bağlanma. Çətinlik: başqa sistemdən bitmiş tarixçəni "bitmiş" kimi gətirmək. Odoo bunun üçün yaxşı yol verməyib.
- Tövsiyə:
  - Bütün detalın lazım olduğu fikrindən əl çək — çox vaxt lazım deyil (məqsəd: keçən il/ay ilə müqayisə).
  - QuickBooks/Sage-dən detalı yüklə → **aylıq xülasə** et → hər ay üçün hesabları yeniləyən bir **journal entry** yarat (P&L və balance sheet düzgün olsun).
  - İkinci hissə: **sales history** və **purchasing history** import → "fully billed/invoiced" və "fully received" kimi qur ki, açıq trail qalmasın, amma vendor/customer tarixçəsi qalsın.

## Bağlantılar
- [[concepts/odoo-accounting-workflow]] — bu transkriptdən çıxarılan praktik patternlər
- [[concepts/odoo-accounting-model]] — anlayış strukturu (journal item/entry/journal/ledger)
- [[concepts/accounting-vs-operational-finance]] — payment lifecycle, AR/AP
- [[concepts/financial-ratios]] — aged receivable/payable ↔ debtor/payable days
- [[decisions/0002-tech-stack]] — agri custom stack (Odoo deyil)
