# Şirnabat · Vercel quraşdırması

Bu versiyada statik müştəri interfeysi və bir Python WSGI funksiyası eyni repozitoriyadadır. Onlayn məlumatlar xarici PostgreSQL bazasında saxlanır.

## 1. PostgreSQL hazırlayın

Boş, ayrıca baza seçin. Məsələn, [Neon](https://console.neon.tech) layihəsində **Connect** bölməsindən PostgreSQL bağlantı sətrini götürün. Mümkündürsə pooled bağlantı seçin, təminatçının verdiyi SSL parametrlərini saxlayın. Vercel Marketplace inteqrasiyası ilə qoşulmuş bazadan da istifadə edə bilərsiniz. Test üçün ayrıca baza təyin edin.

## 2. GitHub-dan import edin

1. [Vercel New Project](https://vercel.com/new) səhifəsinə keçin və GitHub hesabınızı bağlayın.
2. **Import Git Repository** siyahısında [Sanan2030/Shirnabat](https://github.com/Sanan2030/Shirnabat) seçin. Görünmürsə GitHub tətbiqinə bu repozitoriyaya giriş verin.
3. Framework Preset üçün **Other**, Root Directory üçün **./**, Production Branch üçün **main** seçin.
4. Build və Install əmrlərinin override seçimlərini bağlı saxlayın. Output Directory `public` olaraq `vercel.json` faylında göstərilib. Layihənin kökü `public` və ya `api` seçilməməlidir.

## 3. Environment Variables

| Açar | Dəyər |
|---|---|
| DATABASE_URL | PostgreSQL bağlantı sətri. Alternativ olaraq POSTGRES_URL də oxunur |
| ADMIN_PASSWORD | İlk açılışda ən azı 12 simvolluq unikal, təsadüfi şifrə |
| ADMIN_EMAIL | İstəyə bağlıdır. Standart ünvan admin@shirnabat.az |

Dəyərləri **Production** üçün təyin edin. Preview mühitinə ayrıca test bazası verin. Şifrəni və baza ünvanını GitHub-a yazmayın. `VERCEL` dəyişənini platforma özü təyin edir. Dəyişənlərin adında əlavə prefiks yaratmayın.

## 4. Deploy və yoxlama

**Deploy** seçin. Dəyişənlər sonra əlavə olunubsa **Deployments → Redeploy** istifadə edin. İlk API sorğusu SQL miqrasiyalarını və sınaq kataloqunu tətbiq edir. Bazanın ilk qoşulma üçün CREATE hüququ olmalıdır.

- Saytın sonuna `/health` əlavə edin. Gözlənilən cavab `{"ok":true,"database":"postgresql"}` şəklindədir.
- `/v1/state` qonaq üçün altı məhsul və boş sifariş siyahısı qaytarır.
- **Daxil ol** ilə öz admin ünvanınızı və şifrənizi işlədin. İlk girişdən sonra **Hesablar → İşçi yarat** bölməsindən işçi yaradın.
- Ayrı brauzer pəncərəsində müştəri kimi qeydiyyatdan keçin. Bir məhsul sifariş edin. Admin panelində təsdiqləyin və səhifəni yeniləyərək saxlandığını yoxlayın.

## Xəta axtarışı

| Əlamət | Həll |
|---|---|
| 404 və ya boş sayt | Root Directory, main, public/index.html və vercel.json faylını yoxlayın. /api/service?route=health yolunu da sınayın |
| 503 | DATABASE_URL və ya ilk açılışda ADMIN_PASSWORD çatışmır. Düzgün mühitə yazıb redeploy edin |
| 500 | Functions logunda requestId-ni tapın. Bağlantını, SSL parametrini, boş bazanı və CREATE hüququnu yoxlayın |
| 401 | Şifrə ilk dəfə admin yaradılarkən oxunur. Sonradan dəyişəni yeniləmək mövcud hesabın şifrəsini dəyişmir |
| 409 | Qalıq, tarix, təkrar lot kodu və statusu yoxlayın. Səhifəni yeniləyin |

İctimai istifadədən əvvəl giriş tezliyi limiti, hesab doğrulaması, bərpa və ehtiyat nüsxələri qurulmalıdır. Bu versiya semestr nümayişi üçündür. Uydurma məlumat işlədin.

## İstinadlar

- [Python Functions in /api](https://vercel.com/docs/functions/runtimes/python)
- [Vercel Postgres inteqrasiyaları](https://vercel.com/docs/postgres)
- [Environment Variables](https://vercel.com/docs/environment-variables)
- [Vercel konfiqurasiyası](https://vercel.com/docs/project-configuration/vercel-json)
