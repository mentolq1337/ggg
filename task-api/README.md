# Task API

REST API for personal tasks with **JWT authentication**, built with **FastAPI**, **SQLAlchemy**, and **pytest**.

Designed as a **portfolio project** for junior / internship applications (IT, Norway/EU).

## Features

- User registration and login (JWT bearer tokens)
- CRUD for tasks (per-user isolation)
- OpenAPI docs at `/docs`
- Automated tests with `pytest`
- Docker support
- GitHub Actions CI

## Quick start

```bash
cd task-api
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs

### Docker

```bash
docker compose up --build
```

### Tests

```bash
pytest -q
```

## API overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Create account (`email`, `password`) |
| POST | `/auth/login` | OAuth2 form: `username` = email, `password` |
| GET | `/tasks` | List your tasks (Bearer token) |
| POST | `/tasks` | Create task |
| PATCH | `/tasks/{id}` | Update task |
| DELETE | `/tasks/{id}` | Delete task |

## CV bullets (copy and adapt)

**Task API** — Python, FastAPI, SQLAlchemy, JWT, Docker, pytest  
https://github.com/YOUR_USER/task-api

- Built a REST API with JWT auth and user-scoped CRUD for tasks; documented endpoints with OpenAPI.
- Wrote integration tests with pytest and TestClient; added GitHub Actions CI on push.
- Containerized the service with Docker; SQLite for local dev (easy to swap to PostgreSQL).

## Make it yours (30–60 min)

1. Push to **your** GitHub (`YOUR_NAME/task-api`).
2. Add 1–2 sentences in README: why you built it, what you learned.
3. Optional: deploy free on [Render](https://render.com) or [Railway](https://railway.app) and put the live URL on your CV.
4. Optional second project: tiny React or CLI client that calls this API (another CV line).

## License

MIT — use freely for your portfolio.
