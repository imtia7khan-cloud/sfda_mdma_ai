from pathlib import Path


def test_required_project_files_exist() -> None:
    root = Path(__file__).resolve().parents[1]
    required = [
        "requirements.txt",
        "Dockerfile",
        "docker-compose.yml",
        ".env.example",
        "init.sql",
        "alembic/env.py",
        "app/main.py",
        "app/core/config.py",
        "app/models/__init__.py",
        "app/schemas/__init__.py",
        "app/workers/celery_app.py",
    ]
    missing = [path for path in required if not (root / path).exists()]
    assert not missing
