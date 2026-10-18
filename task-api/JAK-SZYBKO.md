# Jak szybko wrzucić to na CV (PL)

## Dziś (1–2 h)

1. Skopiuj folder `task-api` na **swój** GitHub (nowe repo publiczne).
2. Uruchom lokalnie, zrób screenshot `/docs` — opcjonalnie w README.
3. Sprawdź, że na GitHubie działa **Actions** (zielony CI).

## Jutro (2–4 h) — żeby wyglądało „twoje”

- Zmień tytuł/opis w `app/main.py` (np. *Student Task Planner API*).
- Dodaj **1 funkcję od siebie**, np.:
  - filtr `?done=true` na liście zadań, albo
  - pole `due_date` na tasku, albo
  - endpoint `GET /tasks/stats` (ile open/done).
- Zaktualizuj README po angielsku (2 akapity + link).

## Na CV wpisz (EN)

```
Task Planner API — Python, FastAPI, SQLAlchemy, JWT, Docker, pytest
github.com/TWOJ_USER/task-api
• REST API with authentication and user-specific task CRUD; OpenAPI documentation.
• Integration tests and GitHub Actions CI; Dockerized for local and deployment.
```

## Drugi projekt „na szybko” (weekend)

Wybierz **jeden**:

| Projekt | Czas | Plus na CV |
|---------|------|------------|
| Prosty frontend (React/Vite) do tego API | 1 dzień | full-stack |
| Ten sam backend + PostgreSQL w Docker Compose | pół dnia | bazy danych |
| CLI w Pythonie (`httpx`) do logowania i listy tasków | 3–4 h | automation |

**Nie rób** trzeciego projektu, dopóki pierwszy nie ma: README, testów, działającego GitHuba.

## Norwegia

- README i bullet points **po angielsku**.
- Link do GitHub obowiązkowo; live demo (deploy) mocno pomaga, ale nie jest wymagane.
