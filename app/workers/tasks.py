import asyncio
from uuid import UUID

from app.core.database import AsyncSessionLocal
from app.core.logger import get_logger
from app.services.ai_analysis_service import analyze_document
from app.workers.celery_app import celery_app

logger = get_logger(__name__)


@celery_app.task(name="documents.analyze", autoretry_for=(Exception,), retry_backoff=True, retry_kwargs={"max_retries": 3})
def analyze_document_task(document_id: str) -> str:
    async def _run() -> str:
        async with AsyncSessionLocal() as db:
            analysis = await analyze_document(db, UUID(document_id))
            return str(analysis.id)

    result = asyncio.run(_run())
    logger.info("Celery document analysis finished", document_id=document_id, analysis_id=result)
    return result
