# Şirnabat

[![CI](https://github.com/Sanan2030/Shirnabat/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Sanan2030/Shirnabat/actions/workflows/ci.yml)

Bir şirniyyat evində onlayn sifariş, istehsal, xammal anbarı, kassa və çatdırılmanı birləşdirən semestr layihəsi. Müştəri sifariş verdikdə resept üzrə xammal rezerv olunur. Aşpaz faktiki sərfi təsdiqlədikdə qalıq azalır. Eyni ehtiyat iki sifarişə ayrıla bilməz.

**[AzTU · Yekun PDF, 50 səhifə](docs/Shirnabat-AzTU.pdf)** · [Müdafiə təqdimatı, 10 slayd](docs/Shirnabat-AzTU-Mudafie.pptx) · [FR və sınaq matrisi](docs/TRACEABILITY.md) · [API kataloqu](https://shirnabat.vercel.app/api.html) · **[Vercel təlimatı](docs/Shirnabat-Vercel.pdf)** · [Bütün sənədlər](docs/README.md)

## Bir əmrlə demo

Docker və Compose v2 quraşdırılmış kompüterdə repozitoriyanın kökündə işlədin.

```sh
docker compose up
```

[Mağaza](http://127.0.0.1:3000) və [baza yoxlaması](http://127.0.0.1:3000/health). İlk yığım internet tələb edir. Tətbiq PostgreSQL hazır olanda başlayır. İlk açılışda Docker admin və baza üçün ayrıca təsadüfi şifrələr yaradır. Admin ünvanı `admin@shirnabat.az` olaraq qalır. Lokal ilkin şifrəni yalnız şəxsi terminalda `docker compose exec app cat /keys/app/password` ilə oxuyun. Onu GitHub-a və ya jurnala əlavə etməyin. Mövcud verilənlər həcmini yeniləyərkən ilk işəsalmadan əvvəl köhnə bazanın parolunu `LOCAL_DB_PASSWORD` kimi lokal mühitdə verin. Əvvəlki administrator şifrəsi yalnız profil vasitəsilə dəyişir. `docker compose down` verilənləri həcmdə saxlayır. Kodu dəyişdikdən sonra `docker compose up --build` işlədin.

Müştəri üçün **Daxil ol → Yeni müştəri hesabı yarat** seçin. İşçiləri administrator **Hesablar** bölməsindən yaradır. Kart və beh simulyasiyadır. Yalnız uydurma sınaq məlumatlarından istifadə edin.

## Vercel

[Şirnabatı aç](https://shirnabat.vercel.app/) · [PostgreSQL bağlantısını yoxla](https://shirnabat.vercel.app/health)

Canlı nümayişdə yalnız sınaq məlumatlarından istifadə edin. Lokal Docker şifrəsi bu saytda keçərli deyil.

1. [Vercel](https://vercel.com/new) üzərindən `Sanan2030/Shirnabat` repozitoriyasını import edin. Production Branch `main`, Root Directory `./`, Framework Preset `Other`. Build və Install əmrlərinə əlavə dəyər yazmayın. Çıxış qovluğu konfiqurasiyada `public` seçilib.
2. Boş PostgreSQL bazasının bağlantı sətrini `DATABASE_URL` kimi, ilk administrator şifrəsini `ADMIN_PASSWORD` kimi daxil edin. `ADMIN_EMAIL` istəyə bağlıdır. Şifrə ən azı 12 simvol olmalıdır.
3. Deploy edin. Dəyişənlər sonradan əlavə edilibsə, yenidən deploy edin. `/health` səhifəsində `ok` doğru və `database` dəyəri `postgresql` olmalıdır. İlk sorğu cədvəlləri və nümunə məhsulları yaradır.

Ətraflı addımlar və xəta həlləri [VERCEL.md](docs/VERCEL.md) faylındadır.

## Sürətli yerli sınaq və testlər

Python 3.12 ilə QR və Excel daxil olmaqla bütün funksiyalar üçün asılılıqları quraşdırın. İlk açılışda terminalda yaranan yerli administrator şifrəsini saxlayın.

```sh
python3 -m pip install -r requirements.txt
python3 run.py
python3 -m unittest discover -v
```

Test əmrini ayrıca terminaldan işlədin. PostgreSQL testi yalnız ayrıca boş sınaq bazası ilə icra olunur. `TEST_DATABASE_URL` üçün canlı baza ünvanı istifadə etməyin.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements-dev.txt
git config core.hooksPath .githooks
ruff format .
ruff check .
coverage run --branch --source=bakery -m unittest discover -v
coverage report -m
```

## Kod xəritəsi

- `public/` — AZ, EN, RU interfeysi, açıq və tünd rejim, AI ilə hazırlanmış nümunə məhsul şəkilləri.
- `api/service.py`, `bakery/http.py` — WSGI giriş nöqtəsi, HTTP yoxlamaları və JSON loglar.
- `bakery/accounts.py` — parol və sessiya, işçi rolları.
- `bakery/inventory.py` — resept, partiya, FIFO/FEFO, rezerv və faktiki sərf.
- `bakery/orders.py` — sifariş, kassa, növbə, istehsal və çatdırılma keçidləri.
- `bakery/views.py` — rola uyğun məlumatlar və hesabatlar.
- `bakery/studio.py` — məhsullar, inventar, bonus, şəxsi kabinet, vaxt və nüsxələr.
- `bakery/db.py`, `bakery/migrations/` — tranzaksiya, sxem və ilkin məlumatlar.

Mənbə tələbləri “Kishmish” biznes sənədi, iki BPMN faylı və semestr qaydalarıdır. Xüsusi mövzunun müəllimlə razılaşdırılması, üzvlərin əlavə edilməsi, icmal və budaq qorunması komanda tərəfindən təsdiqlənməlidir. [AI və komanda prosesi](docs/PROCESS.md).
