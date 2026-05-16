from contextlib import asynccontextmanager
from datetime import UTC, datetime

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import ORJSONResponse

from app.api.routes.ai import router as ai_router
from app.api.routes.applications import dashboard_router, router as applications_router
from app.api.routes.auth import router as auth_router
from app.api.routes.documents import router as documents_router
from app.api.routes.local_files import router as local_files_router
from app.api.routes.master import router as master_router
from app.api.routes.queries import router as queries_router

from app.api.routes.users import router as users_router
from app.api.routes.workspace import router as workspace_router
from app.core.config import settings
from app.core.database import AsyncSessionLocal, engine
from app.core.exceptions import register_exception_handlers
from app.core.logger import configure_logging, get_logger
from app.models import Base
from app.services.seed_service import seed_initial_data

configure_logging()
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.storage_path.mkdir(parents=True, exist_ok=True)
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables ensured")
    except Exception as e:
        logger.error("Failed to create database tables", error=str(e))
    if settings.seed_on_startup:
        async with AsyncSessionLocal() as db:
            await seed_initial_data(db, settings.admin_email, settings.admin_password)
    else:
        logger.warning("Startup seed skipped by configuration")
    logger.info("Application startup completed", app=settings.app_name)
    yield
    logger.info("Application shutdown completed")


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Enterprise AI-powered SFDA MDMA dossier management and compliance intelligence platform.",
    default_response_class=ORJSONResponse,
    lifespan=lifespan,
    openapi_tags=[
        {"name": "Authentication"},
        {"name": "Applications"},
        {"name": "Dashboard"},
        {"name": "Documents"},
        {"name": "AI Compliance"},
        {"name": "SFDA Queries"},
        {"name": "Master Knowledge Base"},
        {"name": "Health"},
    ],
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

settings.storage_path.mkdir(parents=True, exist_ok=True)

register_exception_handlers(app)

app.mount("/static", StaticFiles(directory="app/static"), name="static")


@app.get("/storage/{path:path}", include_in_schema=False)
async def serve_storage_file(path: str):
    storage = settings.storage_path.resolve()
    requested = (storage / path).resolve()
    if not str(requested).startswith(str(storage)):
        raise HTTPException(status_code=404, detail="Path not allowed")
    if not requested.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(requested)

app.include_router(auth_router, prefix=settings.api_prefix)
app.include_router(applications_router, prefix=settings.api_prefix)
app.include_router(dashboard_router, prefix=settings.api_prefix)
app.include_router(documents_router, prefix=settings.api_prefix)
app.include_router(local_files_router, prefix=settings.api_prefix)
app.include_router(ai_router, prefix=settings.api_prefix)
app.include_router(queries_router, prefix=settings.api_prefix)
app.include_router(users_router, prefix=settings.api_prefix)
app.include_router(workspace_router, prefix=settings.api_prefix)
app.include_router(master_router, prefix=settings.api_prefix)


@app.get("/health", tags=["Health"])
async def health() -> dict:
    return {
        "status": "ok",
        "app": settings.app_name,
        "environment": settings.environment,
        "timestamp": datetime.now(UTC).isoformat(),
    }


@app.get("/", include_in_schema=False)
async def web_app() -> FileResponse:
    return FileResponse("app/static/index.html")
