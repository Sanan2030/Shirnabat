# İstifadəçi hekayələri və qəbul meyarları

Mənbələr “Kishmish” biznes sənədi (s. 3–18), təqdim olunmuş iki BPMN sxemi və semestr tapşırığıdır. Məhsullar, resept miqdarları, qiymətlər və ilkin qalıqlar nümayiş verilənləridir. BPMN-dəki bm və km işarələri böyük və kiçik məhsul kimi şərh olunub. Bərabərlik sərhədi icazəlidir.

## US-01 · Kataloq və giriş

Qonaq kimi məhsul axtarmaq, səbətə əlavə etmək və hesab açdıqdan sonra sifariş vermək istəyirəm.

**Qəbul meyarları**

Ad və tərkib üzrə axtarış işləyir. Səbət giriş zamanı saxlanır. Sessiyasız sifariş 401, təkrar e-poçt 409 qaytarır.

**Yoxlama**

test_signup_sessions_and_roles · browser.cjs

## US-02 · Xüsusi sifariş və ödəniş

Müştəri kimi miqdarı, təhvil gününü, dizayn qeydini və ödəmə üsulunu seçmək istəyirəm.

**Qəbul meyarları**

Kuryer üçün ünvan, xüsusi sifariş üçün qeyd məcburidir. Qiyməti server hesablayır. Uğursuz ödənişdə sifariş yaranmır.

**Yoxlama**

test_rollback_missing_or_payment · test_limit_inclusive

## US-03 · Təkrar göndəriş və ləğv

Müştəri kimi bağlantı kəsilsə sifarişi təkrarlamaq və təsdiqdən əvvəl ləğv etmək istəyirəm.

**Qəbul meyarları**

Eyni hesab və sorğu açarı üçün yalnız bir ID verilir. Gözləyən sifariş ləğv olunanda rezerv açılır, demo ödəniş sıfırlanır.

**Yoxlama**

test_cancel_and_duplicate

## US-04 · Partiyalar və FIFO

Anbardar kimi malı partiya və yararlılıq tarixi ilə qəbul etmək, nə qədər ehtiyatın sərbəst olduğunu görmək istəyirəm.

**Qəbul meyarları**

Eyni xammalda partiya kodu təkrarlanmır. Vaxtı keçmiş partiya istifadə edilmir. Az qalıq minimum həddində işarələnir.

**Yoxlama**

test_fifo_lots_and_expiry

## US-05 · Paralel sifarişlər

Administrator kimi iki müştərinin eyni son ehtiyatı ala bilməməsini istəyirəm.

**Qəbul meyarları**

Bir tortluq ehtiyata iki paralel sorğudan biri uğurlu olur. Digəri 409 alır. Uğursuz sorğunun başqa xammal üzrə rezervi qalmır.

**Yoxlama**

test_two_orders_for_last_cocoa

## US-06 · İstehsal və faktiki sərf

Aşpaz kimi gündəlik siyahını görmək, xammal istəmək və real sərfi qeyd etmək istəyirəm.

**Qəbul meyarları**

Rədd edilmiş sorğu yenidən göndərilir. Təsdiqsiz istehsal bağlanmır. Artıq sərf yalnız sərbəst qalıqdan çıxılır.

**Yoxlama**

test_production_to_delivery · test_pickup_more_than_reserved

## US-07 · Kassa və gündəlik plan

Kassir kimi hazır məhsulu satmaq, növbəni bağlamaq və nağd qalığı hesablamaq istəyirəm.

**Qəbul meyarları**

Plan tamamlananda məhsul stoka artır. Satış üçün açıq növbə lazımdır. Nağd və terminal məbləğləri Z-hesabatda ayrıca görünür.

**Yoxlama**

test_plan_and_pos

## US-08 · Çatdırılma və izləmə

Kuryer kimi hazır sifarişi götürmək, müştəri kimi son mərhələni izləmək istəyirəm.

**Qəbul meyarları**

İkinci kuryer eyni sifarişi götürə bilmir. Mağaza sifarişi kuryerə verilmir. Çatdırılmış sifariş yenidən yola çıxmır.

**Yoxlama**

test_production_to_delivery · browser.cjs

## US-09 · Hesablar və hesabat

Administrator kimi işçi hesabını bağlamaq və günün satışını, istehsalını, xammal sərfini görmək istəyirəm.

**Qəbul meyarları**

Bağlanmış hesabın sessiyası ləğv edilir. Hesabatda tamamlanan satışlar cəmlənir. CSV ixracı və çap görünüşü mövcuddur.

**Yoxlama**

test_signup_sessions_and_roles · browser.cjs · əl ilə CSV yoxlaması

## Çətin hissə · Given–When–Then

### G-01 · Son ehtiyat

- **Given** — Stokda 95 q kakao var. Bir tort 95 q tələb edir.
- **When** — İki ayrı sorğu eyni anda bir tort istəyir.
- **Then** — Bir 200, bir 409 cavabı gəlir. Rezerv 95 q, sərbəst qalıq 0 q olur.

### G-02 · FIFO və bölünmə

- **Given** — İlk partiyada 80 q, ikincidə 400 q yararlı bal var.
- **When** — Resept üzrə 145 q bal ayrılır.
- **Then** — İlk partiyadan 80 q, ikincidən 65 q ayrılır. Vaxtı keçmiş lot buraxılır.

### G-03 · Atomik geri dönüş

- **Given** — Un kifayətdir, qaymaq çatmır.
- **When** — Sistem əvvəl un, sonra qaymaq ayırmağa çalışır.
- **Then** — 409 qaytarılır. Un rezervi də əvvəlki vəziyyətinə qayıdır.

### G-04 · Ödəniş xətası

- **Given** — Səbətdə bir tort və 50% beh seçimi var.
- **When** — Kart simulyasiyası uğursuz olur.
- **Then** — 402 qaytarılır. Sifariş və rezerv bazaya yazılmır.

### G-05 · İcazəli keçid

- **Given** — İstehsalın xammal sorğusu verilib.
- **When** — Anbar cavabından əvvəl aşpaz işi bağlayır.
- **Then** — 409 qaytarılır. Aşpaz rədd cavabından sonra yenidən sorğu verə bilir.

### G-06 · Faktiki sərf

- **Given** — 320 q un rezerv olunub, anbar təsdiqləyib.
- **When** — Aşpaz 300 q və ya 350 q faktiki sərf qeyd edir.
- **Then** — İlk halda 20 q azad olur. İkinci halda əlavə 30 q yoxlanır. Çatmasa bütün əməliyyat geri alınır.

### G-07 · Təkrar cəhd

- **Given** — İlk sorğu tamamlanıb, bağlantı kəsilib.
- **When** — Eyni istifadəçi eyni sorğu açarını göndərir.
- **Then** — Mövcud ID qaytarılır. İkinci rezerv və ya satış yaranmır.

### G-08 · Son status

- **Given** — Kuryer sifarişi artıq çatdırıb.
- **When** — Kuryer yenidən yola çıxmağa çalışır.
- **Then** — 409 qaytarılır. Status delivered qalır. İkinci ödəniş yazılmır.

### G-09 · Xüsusi sifariş

- **Given** — Sifariş xüsusi kimi işarələnib.
- **When** — Böyük və kiçik məhsullar ayrıca cəmlənir.
- **Then** — 10 və 200 daxildir. 11 böyük və ya 201 kiçik məhsuldan etibarən limit xətası verilir. Stok ayrıca yoxlanır.

## Sərhədlər

Mağaza üçün plan hazır stoku artırır, kassada satış həmin stokdan silinir. Onlayn sifariş resept üzrə ayrıca hazırlanır. Xüsusi istək qeyddir. Resepti və allergenləri avtomatik dəyişmir. İstifadəçiyə çatdırılmanın statusu göstərilir. Ödəniş, geri ödəniş və terminal yalnız simulyasiyadır. Real OTP, bank, fiskal POS, kart saxlama, biometrika, GPS, aylıq abunə, bazadan kənar avtomatik ehtiyat nüsxəsi və hüquqi uyğunluq sertifikatı daxil deyil. Eyni anda başlayan 100 müştəri ilə 12 icra yerində rezervin bütövlüyü sınaqdan keçirilib. Bu sınaq canlı saytın sürət zəmanəti vermir.
