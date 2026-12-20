# Arxitektura qərarları

## ADR-001 · Modul monolit

Qəbul edilib · 20 dekabr 2026

### Kontekst

Bir mağaza və bir sex eyni sifarişə, ehtiyata və işçi hesablarına müraciət edir. Sifarişlə bütün xammal rezervləri birlikdə təsdiqlənməlidir.

### Qərar

Kimlik, anbar, sifariş və oxu modulları bir Python tətbiqində işləyir. HTTP qatı bir tranzaksiya açır və əməliyyatı uyğun modulun açıq funksiyasına ötürür.

### Alternativ

Mikroservislər müstəqil buraxılış verərdi. Bunun qarşılığında şəbəkə xətalarını, paylanmış rezervi və geri qaytarmanı ayrıca idarə etmək lazım gələcəkdi.

### Nəticə

Atomiklik və bir əmrlə demo sadələşir. Ümumi yazı kilidi paralel yazı sayını məhdudlaşdırır. Yük artarsa partiya səviyyəsində kilidləmə yenidən qiymətləndirilməlidir.

## ADR-002 · Python, WSGI və PostgreSQL

Qəbul edilib · 20 dekabr 2026

### Kontekst

Müəllim HTTP API, miqrasiyalar, konteyner və avtomatik testlər tələb edir. Eyni kod Vercel-də də işləməlidir.

### Qərar

Python 3.12, standart WSGI interfeysi, psycopg 3 və PostgreSQL seçildi. Waitress Compose-da tətbiqi işlədir. SQLite yalnız sürətli yerli sınaq üçündür. Brauzer hissəsi sadə JavaScript-dir.

### Alternativ

Lokal SQLite faylı daimi serverdə sadədir. Vercel funksiyalarının müxtəlif nüsxələrinə ümumi, davamlı məlumat bazası lazımdır. Ayrı frontend yığımı bu miqyasda əlavə iş yaradır.

### Nəticə

PostgreSQL ünvanı və ilkin admin şifrəsi buludda ayrıca verilməlidir. İki SQL mühərrikində eyni inteqrasiya testləri işləyir. WSGI giriş yoxlamaları və marşrutlar tətbiqdə açıq yazılır.
