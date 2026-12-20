# Arxitektura

## C4 · səviyyə 1 · sistem konteksti

```mermaid
flowchart TB
  C["Müştəri və qonaq · şəxs"] -->|Kataloq, sifariş, izləmə| S["Şirnabat · proqram sistemi"]
  A["Administrator · şəxs"] -->|Təsdiq, plan, hesabat| S
  K["Kassir · şəxs"] -->|Növbə, satış, təhvil| S
  B["Aşpaz · şəxs"] -->|Sorğu, sərf| S
  W["Anbardar · şəxs"] -->|Partiya və təsdiq| S
  D["Kuryer · şəxs"] -->|Götürmə və çatdırılma| S
```

Ödəniş nəticəsi simulyasiya olunur. Banka və ya SMS operatoruna sorğu getmir. Müştəri yalnız öz sifarişlərini görür.

## C4 · səviyyə 2 · konteynerlər

```mermaid
flowchart TB
  P["Müştəri və əməkdaşlar"] -->|HTTPS| U
  subgraph S["Şirnabat"]
    U["Brauzer · HTML, CSS, JavaScript"] -->|JSON, HttpOnly sessiya| A["Python WSGI · HTTP API"]
    A -->|SQL tranzaksiyası| D[("PostgreSQL · əsas baza")]
    A -.->|Yerli sürətli sınaq| L[("SQLite · alternativ")]
  end
  A -->|JSON| G["Vercel və ya Docker logları"]
```

Brauzer sifariş, istehsal və çatdırılma bölmələrini aktiv pəncərədə 15 saniyədən bir yeniləyir. Yazıdan sonra cədvəl dərhal yenidən oxunur. Vercel-də statik faylları `public/`, API-ni `api/service.py` verir. Compose daxilində Waitress eyni WSGI tətbiqini işlədir.

## Modul interfeysləri

| Modul | Açıq funksiyalar | Məsuliyyət |
|---|---|---|
| accounts | create, login, current, change | Kimlik, sessiya və rollar |
| inventory | catalog, stock, receive, reserve, release, consume | FIFO/FEFO və lot qalıqları |
| orders | place, transition, shift | Satış, plan, status və icazələr |
| views | state, order_list | Rol üzrə cavab və məxfilik |
| db | transaction, migrate | Atomiklik və versiyalı SQL |

## ERD · fiziki əlaqələr

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : owns
  USERS ||--o{ SHIFTS : opens
  USERS ||--o{ ORDERS : places
  USERS o|--o{ ORDERS : carries
  USERS ||--o{ EVENTS : acts
  SHIFTS o|--o{ ORDERS : includes
  INGREDIENTS ||--o{ LOTS : grouped
  PRODUCTS {
    text id PK
    integer price
    text recipe
    integer stock
  }
  ORDERS {
    text id PK
    text uid FK
    text courier FK
    text shift_id FK
    text items
    text needs
    text allocation
    text used
    text stage
  }
  LOTS {
    text id PK
    text ingredient FK
    integer amount
    integer held
    text expires
  }
```

`recipe`, `items`, `needs`, `allocation` və `used` JSON mətnidir. Sifariş sətrində ad və qiymət anlıq nüsxə kimi saxlanır. Resept xammal koduna, rezerv partiya ID-sinə istinad edir. Bu məntiqi əlaqələri tətbiq yoxlayır. SQL məhdudiyyətləri hər partiyada 0 ≤ held ≤ amount, sifarişdə 0 ≤ paid ≤ total, istifadəçi üzrə tək açıq növbə və təkrar sorğu açarı üçün unikallıq təmin edir.

## Sifarişin həyatı

```mermaid
flowchart TD
  P[Gözləyir] -->|Admin| B[Hazırlanır]
  P --> X[Ləğv edildi]
  B --> X
  B -->|Aşpaz| Q[Xammal sorğusu]
  Q -->|Rədd| B
  Q -->|Anbar təsdiqi| F[Faktiki sərf]
  F -->|Plan| S[Hazır məhsul stoku]
  F -->|Müştəri| R[Hazırdır]
  R -->|Mağaza| H[Təhvil verildi]
  R -->|Kuryer| T[Təhvil alındı]
  T --> Y[Yoldadır]
  Y --> D[Çatdırıldı]
  Y --> X
  T --> X
```

Sorğu və təsdiq `material` sahəsindədir, əsas status bu vaxt `preparing` qalır. Kuryer mərhələsində ləğv bişmiş məhsulun sərfini geri qaytarmır. Plan birbaşa hazırlıqda başlayır. Kassa hazır məhsulu dərhal satır.

## Paralellik

Yazı tranzaksiyaları PostgreSQL-də eyni `pg_advisory_xact_lock(740130)` kilidini, SQLite-da `BEGIN IMMEDIATE` istifadə edir. Bütün proseslər sərbəst miqdarı kiliddən sonra oxuyur. Bu, kiçik bir sex üçün sadədir, paralel yazıları məhdudlaşdırır. Fiziki stok yalnız istehsal bağlananda azalır. Yeni və ya artıq sərf çatmırsa istisna bütün dəyişiklikləri geri qaytarır. Qramlar tam ədəddir, məbləğlər qəpiklədir, vaxt Bakı vaxtıdır.

## 003_studio.sql

`bakery/studio.py` məhsul kartlarını, iş vaxtını, qiymətləndirmə və bonusları, sayım və ixracı idarə edir. Gündə ilk uğurlu səlahiyyətli biznes əməliyyatından əvvəl eyni bazada son 7 aktiv günün JSON nüsxəsi saxlanır. Şifrə həzmləri, sessiyalar və uğursuz cəhd cədvəli çıxarılır. Ayrıca bazaya bərpa üçün tam pg_dump lazımdır. Nüsxə ixracı şəxsi məlumat ehtiva etdiyindən GitHub-a yüklənmir.
