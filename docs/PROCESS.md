# Keyfiyyət, istismar və müdafiə

## GitHub və AI

İlkin paket repozitoriya sahibinin göstərişi ilə birbaşa main budağına bölünmüş commit-lərlə əlavə edilib. Bu, müəllimin PR ilə icmal tələbindən kənara çıxır. Keçmiş işə saxta icmal və ya üzv töhfəsi aid edilmir.

ChatGPT / Codex ilkin Python kodunu, SQL miqrasiyalarını, JavaScript, CSS, vektor illüstrasiyalarını, testləri, CI, Docker, Vercel konfiqurasiyasını və sənədləri hazırlayıb. Komanda çətin hissənin testlərini sətir-sətir yoxlamalı, nəticəni PR təsvirində qeyd etməli və seçilmiş kodu izah edə bilməlidir.

1. Müəllimin xüsusi mövzunu təsdiqlədiyini yoxlayın. 3–4 nəfərlik komandanı və müəllimi uyğun GitHub hesabları ilə əlavə edin.
2. **Settings → Rules → Rulesets** bölməsində main üçün aktiv qayda yaradın. PR, ən azı bir təsdiq və uğurlu **verify** yoxlaması tələb edin. Məcburi push və budağın silinməsini bağlayın.
3. Hər dəyişiklik üçün kiçik budaq açın. PR şablonunda məqsədi, dəyişən funksiyaları, AI töhfəsini, testləri və icmalçını yazın. İcmalı başqa üzv etsin.
4. Bu addımlar repozitoriyada ayrıca təsdiq edilməlidir. Komanda üzvləri, təsdiq verən şəxs və qoruma qaydası avtomatik təyin edilməyib.

## Test və CI

```sh
python3 -m unittest discover -v
python3 -m pip install -r requirements-dev.txt
git config core.hooksPath .githooks
ruff format .
ruff check .
coverage run --branch --source=bakery -m unittest discover -v
coverage report -m
coverage xml
```

Commit-dən əvvəl dəyişən Python fayllarını formatlayın və yenidən stage edin. Hook formatı, linteri və testləri yoxlayır. `tests/test_rules.py` ədədləri və sərhədləri, `tests/test_flow.py` HTTP/SQL inteqrasiyasını və iki paralel bağlantını sınaqdan keçirir. Birbaşa PostgreSQL sınağı yalnız ayrıca boş bazaya yönəldilən TEST_DATABASE_URL ilə aparılmalıdır.

GitHub Actions push, PR və manual işəsalmada Ruff və JavaScript sintaksisi, SQLite örtük hesabatı, PostgreSQL testləri, Compose yığımı, HTTP yoxlamaları, Chrome brauzer sınağı, Semgrep və Trivy işlədir. `coverage.xml` faylı Actions-da coverage artefaktıdır. Semgrep p/python üzrə ERROR, Trivy düzəlişi olan HIGH və CRITICAL səviyyələrində prosesi dayandırır. [Son nəticələr](https://github.com/Sanan2030/Shirnabat/actions/workflows/ci.yml). Brauzer sınağı CI-də təmiz lokal Compose bazasına qarşı işləyir.

## Asılılıq qeydi

| Birbaşa asılılıq | Versiya | Lisenziya və məqsəd |
|---|---|---|
| [psycopg](https://pypi.org/project/psycopg/3.2.13/) və [binary](https://pypi.org/project/psycopg-binary/3.2.13/) | 3.2.13 | LGPL-3.0-only · PostgreSQL adapteri |
| [qrcode](https://pypi.org/project/qrcode/8.2/) | 8.2 | BSD · qəbzin QR matrisi |
| [XlsxWriter](https://pypi.org/project/xlsxwriter/3.2.9/) | 3.2.9 | BSD-2-Clause · cədvəl ixracı |
| [Waitress](https://pypi.org/project/waitress/3.0.2/) | 3.0.2 | ZPL-2.1 · yalnız Docker HTTP serveri |
| [Ruff](https://pypi.org/project/ruff/0.14.10/) | 0.14.10 | MIT · format və lint |
| [coverage.py](https://pypi.org/project/coverage/7.12.0/) | 7.12.0 | Apache-2.0 · test örtüyü |
| [Playwright Core](https://github.com/microsoft/playwright/blob/main/LICENSE) | 1.56.1 | Apache-2.0 · CI brauzer sınağı |

Mənbə və lisenziya keçidlərini yeni versiya əlavə ediləndə yenidən yoxlayın. Veb müştəri üçün xarici paket tələb olunmur. Docker təsvirləri və CI alətləri icra mühitinə aiddir.

## İstismar

- Başlanğıc demo mühiti üçün 2 vCPU, 2 GB RAM və 3 GB boş disk tövsiyə olunur. Bunlar ölçülmüş minimumlar deyil. Resursları `docker stats`, sağlamlığı `/health`, tətbiq loglarını `docker compose logs app` ilə izləyin.
- JSON logda requestId, route, method, status və ms saxlanır. Administrator jurnalında son 500 əməliyyat görünür. Sifariş nömrəsi, istifadəçi, əməliyyat və tarix üzrə axtarış mümkündür.
- Məbləğlər qəpik, xammal qramla saxlanır. Tarixlər Bakı vaxtındadır. Təhvil tarixindən əvvəl vaxtı bitəcək partiya ayrılmır.
- Canlı məlumatdan əvvəl bazanın gündəlik avtomatik backup siyasətini aktiv edin. Bərpanı ayrıca boş bazada sınayın. Aşağıdakı nümunə lokal PostgreSQL üçündür. Nüsxəni repo qovluğundan kənarda saxlayın.

```sh
docker compose exec -T db pg_dump -U shirnabat -Fc shirnabat > ../shirnabat-backup.dump
docker compose exec -T db createdb -U shirnabat restore_check
docker compose exec -T db pg_restore -U shirnabat -d restore_check --exit-on-error < ../shirnabat-backup.dump
docker compose exec -T db psql -U shirnabat -d restore_check -c "SELECT count(*) FROM orders"
```

## Müdafiə planı

**Üç dəqiqəlik demo.** Təmiz mühitdə `docker compose up` işlədin və son yaşıl CI işini göstərin. Müştəri hesabında çiyələkli tort üçün sifariş verin. Admin təsdiqləsin. Aşpaz sorğu göndərsin, anbar təsdiqləsin. 320 q əvəzinə 300 q yazıb sərbəst qalıqdakı fərqi göstərin. Kassirdən təhvil verin və müştəri panelini yeniləyin.

**On dəqiqəlik canlı dəyişiklik.** Məşq üçün xüsusi sifarişin böyük məhsul limitini dəyişin. Əvvəlcə sərhəd testi yazın. Sonra custom_limit funksiyasını və sifariş formasındakı açıqlamanı uyğunlaşdırın. Testi yenidən başladın.

**Fərdi suallar.** Hər üzv öz real commit-ində girişi, boş məlumat halını, tranzaksiya sərhədini, xətanı və uyğun testi izah etməlidir. Müəllimin bölgüsü sənədləşmə üçün 5, təqdimat üçün 5 baldır.
