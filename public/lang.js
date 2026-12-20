"use strict";
let language=localStorage.getItem("language")||"az";
document.documentElement.lang=language;
document.documentElement.dataset.theme=localStorage.getItem("theme")||"light";
function preferences(){
  return `<select id="lang" aria-label="Dil">${["az","en","ru"].map(k=>opt(k,k.toUpperCase(),k===language)).join("")}</select>`+button("theme",document.documentElement.dataset.theme==="light"?"☾":"☀","ghost theme");
}
function toggleTheme(){
  const root=document.documentElement;
  root.dataset.theme=root.dataset.theme==="light"?"dark":"light";
  localStorage.setItem("theme",root.dataset.theme);render();
}
const dictionary=`Menyu|Menu|Меню
Sifarişlər|Orders|Заказы
İstehsal|Production|Производство
Anbar|Inventory|Склад
Çatdırılma|Delivery|Доставка
Kassa|Checkout|Касса
Hesablar|Accounts|Пользователи
Hesabat|Report|Отчёт
Jurnal|Log|Журнал
Məhsullar|Products|Продукция
Heyət|Team|Персонал
Administrator|Administrator|Администратор
Aşpaz|Baker|Кондитер
Müştəri|Customer|Клиент
Kuryer|Courier|Курьер
Anbardar|Storekeeper|Кладовщик
Kassir|Cashier|Кассир
Gözləyir|Pending|Ожидает
Hazırlanır|In progress|Готовится
Hazırdır|Ready|Готово
Kuryer götürdü|Claimed|У курьера
Yoldadır|On the way|В пути
Çatdırıldı|Delivered|Доставлено
Təhvil verildi|Collected|Выдано
Anbara verildi|Stocked|На складе
Ləğv edildi|Cancelled|Отменено
Mağazadan götürmə|Pickup|Самовывоз
Onlayn|Online|Онлайн
Gündəlik plan|Daily plan|План на день
50% beh|50% deposit|Аванс 50%
Təhvil zamanı|Pay on receipt|При получении
Kart · demo|Card · demo|Карта · демо
Nağd|Cash|Наличные
Sorğu yoxdur|No request|Нет запроса
Təsdiqləndi|Approved|Подтверждено
Rədd edildi|Rejected|Отклонено
Anbarın cavabı gözlənilir|Awaiting stock approval|Ожидает ответа склада
Daxil ol|Sign in|Войти
Yenilə|Refresh|Обновить
Səbət|Cart|Корзина
Hesab yarat|Create account|Создать аккаунт
Ad və soyad|Full name|Имя и фамилия
Telefon|Phone|Телефон
Gmail ünvanı|Gmail address|Адрес Gmail
E-poçt|Email|Электронная почта
Şifrə|Password|Пароль
Ən azı 10 simvol seçin.|Use at least 10 characters.|Не менее 10 символов.
Qeydiyyatdan keç|Register|Зарегистрироваться
Hesabım var|I have an account|Есть аккаунт
Yeni müştəri hesabı yarat|Create customer account|Создать аккаунт клиента
Hamısı|All|Все
Sevimlilər|Favorites|Избранное
BAKI|BAKU|БАКУ
ŞİRNİYYAT EVİ|PASTRY HOUSE|КОНДИТЕРСКАЯ
Şirin anların|Sweet moments,|Сладкие моменты
öz dadı var.|baked in Baku.|со вкусом Баку.
Seçimini et, təhvil gününü özün müəyyənləşdir.|Choose a dessert and set your pickup or delivery date.|Выберите десерт и дату получения.
Şirniyyat axtar…|Search desserts…|Поиск десертов…
Bu axtarışa uyğun məhsul tapılmadı.|No desserts found.|Ничего не найдено.
böyük|large|большой
kiçik|small|маленький
Allergenlər|Allergens|Аллергены
Səbətə|Add|Добавить
Bitib|Sold out|Распродано
Cəmi|Total|Итого
Sifarişi tamamla|Checkout|Оформить
Daxil ol və davam et|Sign in to continue|Войдите для продолжения
Səbətin hələ boşdur.|Your cart is empty.|Корзина пуста.
Sifariş detalları|Order details|Детали заказа
Təhvil tarixi|Due date|Дата выдачи
Təhvil üsulu|Fulfilment|Способ получения
Ünvan|Address|Адрес
Xüsusi sifariş|Custom order|Индивидуальный заказ
Ən çox 10 böyük və 200 kiçik məhsul. Xüsusi sifariş üçün istəklərinizi yazın.|Up to 10 large and 200 small items. Describe your custom order.|До 10 больших и 200 маленьких изделий. Опишите пожелания.
Qeyd və dizayn istəyi|Notes and design|Пожелания и оформление
Ödəniş|Payment|Оплата
Tam ödəniş · kart|Full payment · card|Полная оплата картой
Kart simulyasiyası|Card simulation|Имитация оплаты
Uğurlu|Success|Успешно
Uğursuz|Failure|Ошибка
Demo rejimi. Real pul tutulmur.|Simulation only. You will not be charged.|Демо. Деньги не списываются.
Sifarişi təsdiqlə|Confirm order|Подтвердить заказ
Təsdiqlə|Approve|Подтвердить
Ləğv et|Cancel|Отменить
Təhvil ver|Hand over|Выдать
Səbətə yenidən əlavə et|Order again|Повторить заказ
Qəbz|Receipt|Чек
Xammal|Ingredients|Сырьё
Anbara sorğu göndər|Request materials|Запросить сырьё
Faktiki sərfi yaz|Enter usage|Ввести расход
Rədd et|Reject|Отклонить
Təhvil al|Claim|Забрать
Yola çıx|Start delivery|Выехать
Mağaza|Store|Магазин
Qalıq|Balance|Остаток
Bu bölmədə hələ sifariş yoxdur.|No orders yet.|Заказов пока нет.
Sifarişlərim|My orders|Мои заказы
sifariş · avtomatik yenilənir|orders · auto refresh|заказов · автообновление
Bütün mərhələlər|All stages|Все этапы
Xammal anbarı|Ingredient stock|Склад сырья
Partiya qəbul et|Receive lot|Принять партию
Gözləyən sorğular|Pending requests|Активные запросы
Partiyalar və qalıqlar|Lots and balances|Партии и остатки
Az qalıb|Low stock|Мало
Sərbəst|Free|Доступно
Partiyalar|Lots|Партии
Rezerv|Reserved|Резерв
Satış kassası|Point of sale|Касса продаж
Növbəni bağla|Close shift|Закрыть смену
Növbə aç|Open shift|Открыть смену
Hazır məhsullar|Finished goods|Готовая продукция
Satış|Sales|Продажи
Satışı tamamla|Complete sale|Завершить продажу
Satışa başlamaq üçün növbə açın.|Open a shift to sell.|Откройте смену для продажи.
Son növbələr · Z-hesabat|Recent shifts · Z report|Последние смены · Z-отчёт
Bağlı|Closed|Закрыто
Aktiv|Active|Активно
Satış sayı|Sales count|Число продаж
Başlanğıc|Opening cash|Начало
Kassa qalığı|Cash balance|Остаток в кассе
İşçi yarat|Add staff|Добавить сотрудника
İdarə et|Manage|Управлять
CSV endir|Download CSV|Скачать CSV
Çap|Print|Печать
7 gün|7 days|7 дней
Ayı göstər|Month|Месяц
Günü göstər|Day|День
Tamamlanmış sifariş|Completed orders|Завершённые заказы
Faktiki sərf|Actual usage|Фактический расход
Sərf qeydə alınmayıb.|No usage recorded.|Расход не зарегистрирован.
Satışlar|Sales|Продажи
Əməliyyat jurnalı|Activity log|Журнал операций
Endirim|Discount|Скидка
Məbləğ|Amount|Сумма
Ödənilib|Paid|Оплачено
Sınaq qəbzi · fiskal sənəd deyil.|Demo receipt only.|Демо-чек без фискальной силы.
Çap et|Print|Печать
Çıxış et|Sign out|Выйти
Hesabdan çıxıldı.|Signed out.|Вы вышли.
Keyfiyyət yoxlaması|Quality check|Проверка качества
Gündəlik istehsal|Daily production|Дневное производство
Təhvil günü|Due date|Дата выдачи
Planı yarat|Create plan|Создать план
Mal qəbulu|Receive stock|Приём товара
Partiya nömrəsi|Lot number|Номер партии
Təchizatçı|Supplier|Поставщик
Miqdar|Quantity|Количество
Son istifadə tarixi|Expiry date|Срок годности
Qəbul et|Receive|Принять
Yeni işçi|New employee|Новый сотрудник
Rol|Role|Роль
Yarat|Create|Создать
Yadda saxla|Save|Сохранить
Şifrəni yenilə|Reset password|Сбросить пароль
Arzu olunan çəki|Desired weight|Желаемый вес
Nəfər sayı|Guests|Количество гостей
Şəkil|Photo|Фото
Çəki və dizayn arzu kimi ötürülür. Qiymət və sərf səbətdəki ədədə əsaslanır.|Weight and design are preferences. The number of items determines price and ingredients.|Вес и дизайн — пожелания. Цена и расход зависят от количества изделий.
Kupon|Coupon|Купон
Sessiyalar|Sessions|Сеансы
İşi bitir|Clock out|Закончить работу
İşə başla|Clock in|Начать работу
Şifrəni dəyiş|Change password|Изменить пароль
Bütün sessiyaları bağla|End all sessions|Завершить все сеансы
Dizayna bax|View design|Посмотреть дизайн
Gecikir|Late|Опоздание
Aşpaz və vaxt|Assign baker and time|Кондитер и время
Keyfiyyət|Quality|Качество
Rəy yaz|Leave a review|Оставить отзыв
Sorğu üçün|To request|К запросу
Anbarda|In warehouse|На складе
Son istifadə|Expiry|Срок годности
Alış siyahısı|Shopping list|Список закупок
Təchizatçılar|Suppliers|Поставщики
Hərəkətlər|Movements|Движения
Məhsul|Product|Продукт
Qiymət|Price|Цена
Maya dəyəri|Cost|Себестоимость
Marja|Margin|Маржа
Redaktə et|Edit|Изменить
Gizlət|Hide|Скрыть
Aktiv et|Activate|Включить
Kateqoriya|Category|Категория
Ölçü|Size|Размер
Kiçik|Small|Маленький
Böyük|Large|Большой
Resept|Recipe|Рецепт
Saatlıq|Per hour|В час
Saat|Hours|Часы
Əməkhaqqı|Wages|Зарплата
Giriş və çıxış|Time records|Вход и выход
Dövriyyə|Revenue|Выручка
Ümumi mənfəət|Gross profit|Валовая прибыль
Əməkhaqqından sonra|After wages|После зарплаты
Satış dinamikası|Sales trend|Динамика продаж
Ən çox satılanlar|Best sellers|Лидеры продаж
İşçi üzrə istehsal|Output per employee|Выпуск по сотрудникам
Gecikmə|Delay|Задержка
Satış proqnozu|Sales forecast|Прогноз продаж
Son 28 günün həftəlik ortası, yuxarı yuvarlaq|Weekly average of the past 28 days, rounded up|Среднее за неделю за 28 дней с округлением вверх
Artıq sərf|Excess use|Перерасход
Cari şifrə|Current password|Текущий пароль
Yeni şifrə|New password|Новый пароль
Prioritet|Priority|Приоритет
Təcili|Urgent|Срочно
Müddət|Duration|Длительность
Rəy|Review|Отзыв
Sayım|Stocktake|Пересчёт
Səbəb|Reason|Причина
Əlaqə|Contact|Контакт
Ehtiyat nüsxələri|Backups|Резервные копии
Tortlar|Cakes|Торты
Milli|Traditional|Традиционные
Peçenye|Cookies|Печенье
Çiyələkli tort|Strawberry cake|Клубничный торт
Bakı paxlavası|Baku baklava|Бакинская пахлава
Şokoladlı tort|Chocolate cake|Шоколадный торт
Ballı tort|Honey cake|Медовик
Qozlu peçenye|Walnut cookies|Ореховое печенье
Şəkərbura|Shekerbura|Шекербура
Şəkər|Sugar|Сахар
Kərə yağı|Butter|Масло
Qoz|Walnuts|Орехи
Un|Flour|Мука
Qaymaq|Cream|Сливки
Kakao|Cocoa|Какао
Çiyələk|Strawberries|Клубника
Bal|Honey|Мёд
Semestr layihəsi · Ödənişlər sınaq rejimindədir|Semester project · Simulated payments|Семестровый проект · Демо-оплата`.split("\n").map(x=>x.split("|")).sort((a,b)=>b[0].length-a[0].length);
const words=new Map(dictionary.map(x=>[x[0],x[language==="en"?1:2]]));
const terms=new RegExp("(?<![\\p{L}\\p{N}])("+dictionary.map(x=>x[0].replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")(?![\\p{L}\\p{N}])","gu");
const translate=s=>language==="az"?s:s.replace(terms,x=>words.get(x));
function localize(node){
  if(node.nodeType===3){
    const v=translate(node.data);if(node.data!==v)node.data=v;
  }else if(node.nodeType===1){
    if(node.placeholder)node.placeholder=translate(node.placeholder);
    node.childNodes.forEach(localize);
  }
}
document.addEventListener("change",e=>{
  if(e.target.id==="lang"){
    language=e.target.value;localStorage.setItem("language",language);
    document.documentElement.lang=language;render();
    document.querySelector("footer span").textContent=translate(dictionary.find(x=>x[0].startsWith("Semestr"))[0]);
  }
});
new MutationObserver(changes=>{
  if(language!=="az")for(const change of changes)change.addedNodes.forEach(localize);
}).observe(document.body,{childList:true,subtree:true});
localize(document.querySelector("footer"));
