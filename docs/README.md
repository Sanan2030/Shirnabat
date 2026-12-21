# Şirnabat sənədləri

Tətbiq reseptə əsasən xammalı sifariş anında rezerv edir, istehsal bitəndə faktiki sərfi silir. Eyni sistem hazır məhsul satışını, kuryeri və növbəni izləyir.

- **[AzTU · Yekun sənəd, 50 səhifə](Shirnabat-AzTU.pdf)**
- [Müdafiə təqdimatı və spiker qeydləri, 10 slayd](Shirnabat-AzTU-Mudafie.pptx)
- [24 funksional tələb və yoxlama matrisi](TRACEABILITY.md)
- [OpenAPI 3.0.3](../public/openapi.json)
- [Əvvəlki PDF ünvanında da yekun nəşr](Shirnabat-Layihe.pdf)
- [Vercel üzrə PDF təlimat](Shirnabat-Vercel.pdf)
- [Quraşdırma, demo hesabı və kod xəritəsi](../README.md)
- [İstifadəçi hekayələri, qəbul meyarları və Given–When–Then](REQUIREMENTS.md)
- [ADR 001–005](ADR.md)
- [C4 kontekst və konteyner diaqramları, ERD və statuslar](ARCHITECTURE.md)
- [HTTP API, icazələr və nümunələr](API.md)
- [Testlər, AI, asılılıqlar, istismar və müdafiə](PROCESS.md)
- [Vercel-ə yerləşdirmə](VERCEL.md)

Başlatmaq üçün repozitoriyanın kökündə `docker compose up` işlədin, [mağazanı açın](http://127.0.0.1:3000). Əsas test əmri `python3 -m unittest discover -v` dir. CI həm SQLite, həm də PostgreSQL üzərində yoxlayır.
