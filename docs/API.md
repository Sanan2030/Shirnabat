# HTTP API

Sorğu və cavablar UTF-8 JSON formatındadır. Yazı sorğusunda `Content-Type: application/json` göndərin. Girişdə server 12 saatlıq `sid` HttpOnly sessiya kukisi qaytarır. Vercel-də Secure bayrağı əlavə olunur. Sessiya açarının yalnız həzm dəyəri bazadadır.

| Metod və yol | Kim | Məzmun |
|---|---|---|
| GET /health | Hamı | Baza sorğusu və mühərrikin adı |
| GET /v1/state | Hamı | Kataloq, aktiv hesab, rolun görə bildiyi sifariş və stok |
| POST /v1/register | Qonaq | name, email, phone, password. Həmişə customer |
| POST /v1/login | Hamı | email, password |
| POST /v1/logout | Hamı | Boş obyekt. Sessiya silinir |
| POST /v1/staff | Admin | Qeydiyyat məlumatları və role |
| POST /v1/accounts | Admin | id, role, active. Dəyişiklik sessiyanı bağlayır |
| POST /v1/lots | Anbardar, admin | ingredient, code, supplier, amount, minimum, expires |
| POST /v1/orders | Müştəri, kassir, admin | web, pos və ya plan üzrə yeni sifariş |
| POST /v1/transition | Səlahiyyətli rol | id, action, finish üçün actual və quality |
| POST /v1/shift | Kassir, admin | open və opening qəpiklə və ya close |

## Nümunə sifariş

`due` üçün mövcud lotların yararlılıq müddətinə uyğun cari və ya gələcək tarix seçin. Hər yeni sifarişə ayrıca `request` açarı verin. Eyni istifadəçinin eyni açarla təkrar göndərişi əvvəlki ID-ni qaytarır.

```json
{
  "request": "demo-request-0001",
  "channel": "web",
  "items": {"berry": 1},
  "due": "2026-12-20",
  "delivery": "courier",
  "address": "Nümunə küçəsi 1",
  "phone": "0501112233",
  "custom": true,
  "note": "Tortun üzərində 20 yazılsın",
  "payment": "half",
  "simulate": "ok"
}
```

`delivery` üçün pickup və courier, `payment` üçün later, half və card mümkündür. Son iki halda simulate dəyəri ok və ya fail seçilir. Server qiyməti məhsullar cədvəlindən götürür. POS üçün cash və terminal, plan üçün items və due istifadə olunur. Heç bir sorğuda kart rekviziti göndərməyin.

## Keçidlər

| action | Kim | Şərt və nəticə |
|---|---|---|
| approve | Admin | pending → preparing |
| request | Aşpaz | none və ya rejected → requested |
| grant / reject | Anbardar | requested → approved və ya rejected |
| finish | Aşpaz | approved tələb edir. ready və ya stocked |
| claim | Kuryer | ready, kuryer ünvanı → claimed |
| depart / deliver | Təyin edilən kuryer | claimed → road → delivered |
| pickup | Kassir | ready və mağazada təhvil → collected |
| cancel | Müştəri, admin və ya kuryer | Müştəri yalnız öz pending sifarişini, kuryer öz claimed və ya road sifarişini ləğv edir. Admin pending, preparing, claimed və road mərhələlərində ləğv edə bilər |

Admin işçi əməliyyatlarını həyata keçirə bilər. Yola çıxma və çatdırılma üçün cari hesab təyin edilmiş kuryer olmalıdır. Nümunə sərf sorğusunda ID-ni real cavabdan götürün.

```json
{"id":"EXAMPLE12345","action":"finish","quality":"Görünüş yoxlanıb","actual":{"flour":300,"sugar":160,"cream":450,"berry":250}}
```

## Nəticələr

Uğur 200, yeni sifariş üçün `{"id":"…"}`. Xəta `{"error":"…","requestId":"…"}` formatındadır. 400 yanlış məlumat, 401 sessiya və ya giriş, 402 demo ödəniş, 403 səlahiyyət, 404 mövcud olmayan resurs, 405 metod, 409 stok və ya status münaqişəsi, 413 həcm, 415 format, 503 konfiqurasiya, 500 gözlənilməz server xətasıdır. JSON sorğusu 480 000 baytdan böyük ola bilməz.

## Yeni əməliyyatlar

[İnteraktiv kataloq](https://shirnabat.vercel.app/api.html) · [OpenAPI JSON](../public/openapi.json)

`GET /v1/qr?id=…` qəbz sahibi və adminə `matrix` verir. QR-də sifariş kodu, məbləğ, status və demo işarəsi var. `GET /v1/design?id=…` JPEG dizaynını sahibinə, adminə və aktiv istehsalda aşpaza göstərir. Məhsul fotosu hamıya açıqdır. `POST /v1/orders` veb kanalında `coupon`, `points` (qəpik), `photo`, `weight` (qram) və `people` qəbul edir. Qeyd və çəki resepti dəyişmir. `POST /v1/lots` üçün `cost` 1 kq-a düşən qəpikdir. 429 cavabı 10 dəqiqəlik giriş pəncərəsində beş uğursuz cəhddən sonra qaytarılır.

`POST /v1/ops` üçün JSON obyektində `action` və aşağıdakı sahələr göndərilir. Uğur cavabı adətən `id` qaytarır.

| action | Rol | Sahələr |
|---|---|---|
| favorite | Müştəri | id məhsul kodudur. Təkrar seçim çıxarır |
| review | Sifariş sahibi | id, rating 1–5, comment. Yalnız tamamlanmış veb sifariş |
| password, revoke | Sessiya sahibi | password üçün old və password. Hər iki əməliyyat bütün sessiyaları bitirir |
| reset | Admin | id, password. Admin öz şifrəsini password ilə dəyişir |
| in, out | İşçi | İşə giriş və çıxış, vaxtı server verir |
| strategy | Anbar, admin | id olaraq FIFO və ya FEFO |
| count | Anbar, admin | id lot kodu, before, amount, reason. Qalıq dəyişibsə 409 |
| supplier | Anbar, admin | name, contact, notes. Açar təchizatçı adıdır |
| product | Admin | id istəyə bağlı, name, category, size S/L, price, recipe, allergens, overhead, photo |
| toggle | Admin | id. Kataloqda görünmə və yeni satış icazəsi |
| wage | Admin | id, wage saatlıq qəpik. Sonrakı girişdən qüvvədədir |
| coupon | Admin | code, percent 1–80, active 0/1 |
| assign | Admin | id, baker, priority 0/1, minutes 1–1440 |
| snapshot | Admin | id tarixdir. JSON nüsxəsi qaytarılır |
| excel | Admin | rows sətirlər massivi. file Base64 kodlu XLSX-dir |

`{"action":"assign","id":"ORDER_ID","baker":"USER_ID","priority":1,"minutes":45}`
