# Funksional tələblər və yoxlama matrisi

M mütləq, S vacib, C əlavə imkandır. Ssenari və nəticələrin izahı [yekun sənəddə](Shirnabat-AzTU.pdf) verilib.

|FR|Funksiya|Qəbul meyarı|Prioritet|BR|US|Sınaq|
|---|---|---|---|---|---|---|
|FR-01|Giriş və kataloq|Müştəri Gmail ilə qeydiyyatdan keçir. Qonaq məhsulu ada və tərkibə görə tapır.|M|BR-02|US-01|T01|
|FR-02|Məhsul kartı|Admin qiymət, ölçü, resept, foto, allergen və əlavə xərci saxlayır. Gizli məhsul satılmır.|M|BR-06|US-10|T10|
|FR-03|Xüsusi sifariş|Ölçü həddi yoxlanır. Qeyd məcburidir. Şəkil, çəki və nəfər sayı istək kimi görünür.|M|BR-02|US-02|T02|
|FR-04|Rezerv|Reseptin hər maddəsi təhvil gününə uyğun lotdan ayrılır. Çatışmazlıqda sifariş yazılmır.|M|BR-01|US-05|T04|
|FR-05|Demo ödəniş|Kart, yarı beh və təhvildə ödəniş dəstəklənir. Kart uğursuzdursa rezerv geri alınır.|M|BR-02|US-02|T02|
|FR-06|Təkrar və ləğv|Eyni hesab və açar eyni sifarişi qaytarır. Ləğv edilən rezerv açılır.|M|BR-01|US-03|T03|
|FR-07|Partiya qəbulu|Anbar eyni xammalın təkrar lot kodunu rədd edir. FIFO və FEFO seçilir.|M|BR-04|US-04|T04|
|FR-08|İstehsal lövhəsi|Admin icraçı, prioritet və vaxt təyin edir. Digər aşpaz təyinli işə sorğu verə bilmir.|S|BR-03|US-12|T12|
|FR-09|Xammal sorğusu|Aşpaz tələb göndərir. Anbar rədd edərsə yenidən sorğu mümkündür.|M|BR-03|US-06|T05|
|FR-10|İstehsalın bağlanması|Faktiki sərf və keyfiyyət qeydi tələb olunur. Sərf normanı aşırsa əlavə stok yoxlanır.|M|BR-03|US-06|T05|
|FR-11|İstehsal planı|Mağaza planı gəlir yaratmır. Tamamlananda hazır məhsul artır.|M|BR-03|US-07|T06|
|FR-12|Kassa və növbə|Yalnız açıq növbədə satış edilir. Nağd və terminal məbləğləri ayrılır.|M|BR-05|US-07|T06|
|FR-13|Təhvil|Mağazada kassir, çatdırılmada sifarişi götürən kuryer əməliyyatı bağlayır.|M|BR-02|US-08|T07|
|FR-14|Təchizatçı və sayım|Kontakt saxlanır. Sayım səbəblə qeyd olunur. Rezervdən aşağı qalıq qəbul edilmir.|S|BR-04|US-10|T10|
|FR-15|Kupon və bonus|Aktiv kupon qiyməti azaldır. Bonus məbləği balansla məhduddur. Təhvildə 3% hesablanır.|S|BR-02|US-11|T11|
|FR-16|Sevimlilər və rəy|Müştəri məhsulu saxlayır. Öz tamamlanmış sifarişinə bir dəfə 1–5 ulduz verir.|S|BR-02|US-11|T11|
|FR-17|Hesab nəzarəti|Admin işçi yaradır, rolu və aktivliyi dəyişir. Rol dəyişəndə sessiya bağlanır.|M|BR-01|US-09|T08|
|FR-18|Şifrə və sessiya|Şəxsi şifrə cari şifrə ilə yenilənir. Admin digər hesabda bərpa aparır.|M|BR-01|US-13|T13|
|FR-19|İş vaxtı|Hər əməkdaşın bir açıq iş qeydi olur. Bağlanan müddət giriş tarifi ilə hesablanır.|S|BR-07|US-12|T12|
|FR-20|Gəlirlilik|Dövr üzrə satış, maya, marja, əməkhaqqı, gecikmə və artıq sərf görünür.|S|BR-06|US-09|T09|
|FR-21|Proqnoz|28 günlük satışdan 7 günlük miqdar və resept üzrə alış ehtiyacı hesablanır.|C|BR-04|US-14|T14|
|FR-22|Jurnal və nüsxə|Admin son 500 hadisəni axtarır. Son 7 aktiv günün mövcud nüsxələrini endirir.|S|BR-01|US-13|T13|
|FR-23|İxrac və qəbz|İdarəçi CSV, Excel və çapdan PDF alır. QR-də məbləğ, status və kod görünür.|S|BR-05|US-09|T09|
|FR-24|Dil və görünüş|AZ, EN, RU arasında keçid var. Tünd rejim və seçilmiş dil cihazda saxlanır.|C|BR-02|US-14|T14|

## Sınaq kartları

|ID|Ssenari və giriş|Gözlənilən|Faktiki|
|---|---|---|---|
|T01|Qeydiyyat və təkrar Gmail|200, sonra 409|Uyğundur|
|T02|11 böyük məhsul və kart xətası ayrı-ayrı|400 və 402, rezerv 0|Uyğundur|
|T03|Eyni açar iki dəfə, sonra ləğv|Tək ID, qalıq bərpa|Uyğundur|
|T04|10 vahidə 100 iddia, 12 icra yeri|10 uğur, 90 imtina|10 / 90|
|T05|Təsdiqsiz və ya boş keyfiyyətlə bağlama|409 və ya 400|Uyğundur|
|T06|Növbəsiz satış, sonra 2 peçenye|409, sonra 3,60 AZN|Uyğundur|
|T07|Başqa kuryer yola çıxır|403|403|
|T08|Hesab bağlandıqdan sonra köhnə kuki|Sessiya tanınmır|Uyğundur|
|T09|Brauzer, QR matrisi və Excel ixracı|Qəbz, XLSX yüklənir|Keçdi|
|T10|FEFO, 15 q rezerv, sayım 10 q|Tez bitən lot, 409|Uyğundur|
|T11|BAKI10, 38,00 AZN, rəy təkrarı|102 xal və 409|Uyğundur|
|T12|İkinci giriş, təyinsiz aşpaz|409 və 403|Uyğundur|
|T13|5 səhv şifrə, sonra giriş. Nüsxə ixracı|429. Şifrə yoxdur|Uyğundur|
|T14|Dil və bir satış proqnozu üzrə baxış|AZ, EN, RU və 1 tort|Baxış keçdi|
