# SFDA MDMA AI Dynamic Compliance Platform

Enterprise FastAPI backend for Saudi FDA Medical Device Marketing Authorization dossier management, dynamic technical-file generation, document versioning, AI compliance review, deficiency-query handling, and readiness scoring.

## Stack

- Python 3.11
- FastAPI async routes
- PostgreSQL with SQLAlchemy ORM
- Alembic migrations
- Celery with Redis
- Local file storage
- JWT authentication
- Pydantic schemas
- Structured JSON logging

## Docker Run

```bash
cp .env.example .env
docker compose up --build
```

The backend runs at:

- API: `http://localhost:8001`
- Swagger docs: `http://localhost:8001/docs`
- ReDoc: `http://localhost:8001/redoc`
- Health: `http://localhost:8001/health`

Default seeded admin:

- Email: `admin@sfda.local`
- Password: `Admin123!ChangeMe`

Change these values before production use.

## Local Run

```bash
python -m venv .venv
. .venv/Scripts/activate
pip install -r requirements.txt
cp .env.example .env
```

Start PostgreSQL and Redis locally, then update `.env` if your connection details differ.

Run migrations:

```bash
alembic upgrade head
```

Run the API:

```bash
uvicorn app.main:app --reload
```

### Run automatically on Windows startup

A helper script is available at `run_on_startup.ps1`.

1. Make sure the virtual environment is created and dependencies are installed.
2. Create a Windows scheduled task that runs this script at user logon.

The task launches the app on port `8001`.

For an API-only smoke test without a reachable PostgreSQL database, set `SEED_ON_STARTUP=false` before running Uvicorn. Database-backed routes still require PostgreSQL.

Run Celery worker:

```bash
celery -A app.workers.celery_app.celery_app worker --loglevel=INFO
```

## API Flow

1. Login at `POST /api/auth/login`.
2. Create an MDMA application at `POST /api/applications/create`.
3. Review generated sections and required items with `GET /api/applications/{application_id}`.
4. Upload evidence against a required item with `POST /api/documents/upload/{required_item_id}`.
5. Celery extracts and analyzes the document, then updates item, section, and application scores.
6. View readiness with `GET /api/dashboard/overview/{application_id}`.

## AI Providers

The dispatcher attempts providers in this order:

1. OpenRouter using `OPENROUTER_API_KEY` and `OPENROUTER_MODEL`, default `openai/gpt-4o-mini`
2. OpenAI using `OPENAI_API_KEY`
3. xAI using `XAI_API_KEY`

If no provider is configured, the service still runs and uses an offline deterministic regulatory review so uploads and scoring remain operational in development.

## Alembic

Create a new migration after model changes:

```bash
alembic revision --autogenerate -m "describe change"
alembic upgrade head
```

## Storage

Uploaded files are stored under:

```text
storage/applications/{application_no}_{application_id}/{section}/{field_code}/
```

Each upload receives a SHA-256 hash, version number, previous-version link, extracted text record, and audit log.
